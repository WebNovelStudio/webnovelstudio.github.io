"""0.8.8의 동기식 공개 문서 판독기를 브라우저 전용 작업자로 연결한다."""
import io
import time
import hashlib
import text_recovery as recovery
import chapter_access
import estar
import web_sources
import mirror_reader as mirrors
import bylines
import json
from dataclasses import asdict, replace
from email.message import Message
from functools import lru_cache
from urllib.error import HTTPError
from urllib.parse import urljoin
import re

import chapter_sources as chapters
import search_sources as search
from chapter_integrity import DamagedChapter, PublicEncodingError, SystematicTextDamage
from js import simplified, traditional

# 네트워크 대기 중에는 다른 출처/다운로드를 진행한다. 같은 작업을 재개할 때는
# 이미 받은 문서를 메모리에서 재생한다. 원문, URL을 코드로 평가하지 않는다.
_sessions = {}
_current = None
# 다음 회차가 곧 다음 요청의 출발점인 경우, 방금 검증한 한 문서만 잠시 재사용한다.
_tail_page = {}


class FetchNeeded(BaseException):
    def __init__(self, params):
        self.params = params


class Relay:
    def __init__(self, redirect):
        self.redirect = redirect

    def open(self, req, timeout):
        address, form = req.full_url, req.data.decode('ascii') if req.data else None
        for _ in range(6):
            key = (address, form)
            if key not in _current:
                params=dict(site=self.redirect.domain, url=address, form=form)
                if _chapter_task.get('action')=='author' and self.redirect.domain in bylines.LINK_ONLY:
                    params['media']='author'
                saved=_chapter_task.get('savedCanvas')
                if saved and _source=='ttks.tw' and address==_chapter_task['chapter']['url']:
                    params['renderSlots']=[i for i,line in enumerate(saved['rows']) if line is None]
                raise FetchNeeded(params)
            meta, body = _current[key]
            if meta.get('next'):
                address, form = meta['next'], None
                if not search._belongs(address, self.redirect.domain):
                    raise ValueError('등록 출처 밖으로 이동했습니다.')
                if self.redirect.authorize:
                    self.redirect.authorize(address)
                continue
            status = meta['status']
            if status in (401, 403, 451):
                raise search.SourceBlocked(meta['error'], kind='access', address=address)
            if status != 200:
                raise HTTPError(address, status, meta['error'], {}, None)
            # 일부 95kxs 공개 문서는 헤더 없이 gzip으로 돌아오므로 해제 후에도 원래 크기 한도를 지킨다.
            if self.redirect.domain=='95kxs.net' and body.startswith(b'\x1f\x8b'):
                import gzip
                with gzip.GzipFile(fileobj=io.BytesIO(body)) as zipped:
                    body=zipped.read(4194305)
                if len(body)>4194304:
                    raise ValueError('원문 문서 크기를 초과했습니다.')
            global _document_url
            _document_url = address
            response = io.BytesIO(body)
            response.url = address
            response.status = status
            response.headers = Message()
            response.headers['Content-Type'] = meta.get('mime') or 'text/html'
            return response
        raise ValueError('주소가 반복해서 이동했습니다.')


@lru_cache(maxsize=512)
def chinese(value, traditional_form=False):
    return (traditional if traditional_form else simplified)(value)


def public_html(url, domain, *, encoding='utf-8', **kwargs):
    # 간격, 재시도, 취소는 비동기 전송 계층에서 처리한다.
    def check(target):
        search._authorize_search(target, domain)
    check(url)
    return search._read(url, domain, limit=4*1024*1024, encoding=encoding, authorize=check)


_mod_catalog = chapters._profile_catalog


def browser_catalog(page, work, address, offset):
    # 51书城의 새 목차 표시를 0.8.8이 아는 이름으로 연결한다. 기존 목차가 있으면 우선한다.
    # 파싱된 문서 한 건에서만 처리하고 회차 주소와 작품 일치 검사는 원본과 동일하게 유지한다.
    if work.domain == '51shucheng.net' and page.find(id='toc-list') is None:
        catalog = page.find(cls='mulu-list-2')
        if catalog is not None and catalog.tag == 'div' and not catalog.attrs.get('id'):
            catalog.attrs['id'] = 'toc-list'
    rows, more = _mod_catalog(page, work, address, offset)
    if more and work.domain == 'xbiquge.info':
        tail = mirrors.recent_tail(work, page, rows, offset)
        if tail:
            return rows + tail, ''
    return rows, more


chapters._profile_catalog = browser_catalog
# 웹 전용 출처는 등록된 호스트 안에서만 읽고 회차별 주소 검사는 mirror_reader에서 수행한다.
_pc_belongs = search._belongs
search._belongs = lambda url,domain: (mirrors.local(url,domain) if domain in mirrors.ROUTES
                                      else _pc_belongs(url,domain))
search.build_opener = lambda *handlers: Relay(handlers[-1])

# 제목 검색은 Relay /document만 사용한다. Worker가 각 요청과 이동 주소에 대해
# robots 규칙을 확인하고 차단 사유와 X-Delay를 돌려주므로 같은 규칙을 따로 요청하지 않는다.
# 직접 열기·회차·저장은 PC 엔진의 기존 검사도 유지한다.
_pc_authorize = search._authorize_search


def _authorize_document(url, domain):
    if _chapter_task.get('action') not in ('search','author'):
        return _pc_authorize(url, domain)
    if not search._belongs(url, domain):
        raise search.SourceBlocked('등록 출처의 공개 검색 주소가 아닙니다.')


# 같은 주소에 간체와 번체 검색 폼을 보낼 수 있다. 응답별로 보존하고 한 번의 판독이 끝나면 버린다.
_documents = []
_pc_read = search._read


def _remember_search(url, domain, *args, **kwargs):
    raw,address=_pc_read(url,domain,*args,**kwargs)
    if (_chapter_task.get('action')=='search' and domain==_chapter_task['domain']
            and '<' in raw[:512] and not address.endswith('/robots.txt')):
        _documents.append((address,raw))
    return raw,address


search._read = _remember_search
search._authorize_search = _authorize_document
search._localized_title = chinese
search.sleep = lambda seconds: None
# 공개 작품 목록 검증도 브라우저의 출처별 간격과 취소 처리를 사용한다.
chapter_access.public_html = chapters.public_html = public_html


class Task:
    def __init__(self, fn, args):
        self.fn, self.args = fn, args

    def add_done_callback(self, ready):
        ready(self)

    def result(self):
        return self.fn(*self.args)


class Pool:
    @staticmethod
    def submit(fn, *args):
        return Task(fn, args)


class BrowserWorkers:
    # 하나의 출처에 대한 폴백 순서는 원본 SearchJob에 맡긴다.
    direct = bing = duckduckgo = Pool()


def _dispatch(item):
    action, domain = item['action'], item['domain']
    if action=='author':
        return dict(author=bylines.lookup(domain,item['work'],item.get('peers',())))
    if domain=='ixdzs8.com' and action=='open':
        # 간체판이 직접 지정한 동일 작품의 번체판만 기존 판독기로 연다.
        source=item['work']
        url=source['url']
        key=mirrors._key(domain,url)
        if not key or source['domain']!=domain:
            raise ValueError('애하전자서 간체판 작품 주소를 확인하세요.')
        page=mirrors._document(domain,url)
        title=mirrors._name(page,domain)
        author=page.meta('og:novel:author')
        links={n.attrs.get('href') for n in mirrors.matching(page.root.nodes(),'link')
               if n.attrs.get('rel')=='alternate' and n.attrs.get('hreflang')=='zh-Hant-TW'}
        if links!={f'https://ixdzs.tw/read/{key}/'} or not title or (source.get('title') and
                search.title_key(title)!=search.title_key(source['title'])):
            raise ValueError('원문이 지정한 같은 작품의 번체판을 확인할 수 없습니다.')
        alternate=dict(title='',domain='ixdzs.tw',url=links.pop(),via='원문이 지정한 번체판')
        result=_dispatch(dict(item,domain='ixdzs.tw',work=alternate))
        target=result['work']
        if (search.title_key(title)!=search.title_key(target['title']) or author and target.get('author')
                and search.title_key(author)!=search.title_key(target['author'])):
            raise ValueError('간체판과 번체판의 제목 또는 작가가 다릅니다.')
        result['bookPage']=url
        return result
    if domain in mirrors.ROUTES:
        return mirrors.dispatch(item,confirm=_mobile_confirmation)
    row = search.SOURCE_ROWS[domain]
    if action == 'search':
        update = web_sources.find(domain, item['query'])
        if update is not None:
            return update
        job = search.SearchJob(item['query'], [row], BrowserWorkers())
        result = job.collect()[0]
        return asdict(result)
    work = search.Work(**item['work'])
    if domain == estar.DOMAIN and work.domain == domain:
        match = estar.BOOK.fullmatch(work.url)
        if not match:
            raise ValueError('에브리스타 작품 주소를 확인하세요.')
        work = replace(work, url=estar.ROOT+'/'+match[1])
        if action == 'open':
            work, info = estar.overview(work)
            return dict(work=asdict(work), info=asdict(info))
        if action == 'chapter':
            return estar.read_page(work, chapters.Chapter(**item['chapter']), item.get('page'))
    # 직접 입력은 PC판에서 회차 주소를 작품 주소로 복원하는 경로까지 사용한다.
    address = search.indexed_address(work.url, (domain,)) if action == 'open' else search.registered_work_url(work.url, (domain,))
    # 글 번호형 출처는 끝의 '/'까지 있어야 작품으로 인정한다. 회차의 상위 주소도 다시 검증한다.
    if not address and action == 'open' and domain in search.PAGED_ARTICLES and search._belongs(work.url, domain):
        address = search.registered_work_url(urljoin(work.url, './'), (domain,))
    if not address or work.domain != domain:
        raise ValueError('목록이나 회차 대신 등록된 작품의 HTTPS 주소를 입력하세요.')
    if action == 'open':
        work = replace(work, url=address[1])
        if domain in search.OFFICIAL:
            work, info = chapters.official_work(work)
        elif not work.title:
            work, info = chapters.work_from_link(domain, work.url)
        else:
            work = web_sources.normalize_result(work)
            info = chapters.open_work(work)
        result = dict(work=asdict(work), info=asdict(info))
        # 소설기의 목차와 작품 소개는 경로가 다르다. 이미 읽은 목차의 동일 작품 링크만 사용한다.
        if domain == 'ixs7.com' and (match := re.fullmatch(r'https://www[.]ixs7[.]com/shu/(\d+)/',work.url)):
            expected = 'https://www.ixs7.com/info-' + match[1] + '.html'
            raw, final = public_html(work.url,domain)
            if any(u == expected and search.title_key(t) == search.title_key(info.title or work.title)
                   for u,t in mirrors._links(mirrors.Page(raw).root,final)):
                result['bookPage'] = expected
        return result
    if action == 'more':
        cursor = item['cursor']
        if isinstance(cursor, dict):
            cursor['volumes'] = tuple(cursor['volumes'])
            cursor = chapters._LnmtlCatalog(**cursor)
        tail = (domain in ('ixdzs.tw','xbiquge.info') and item.get('previous')
                and item.get('lastPath') and cursor == item['previous']['url'])
        if tail:
            ref = (cursor, None)
            cached = _tail_page.get((domain, work.url, item['lastPath'], cursor))
            if cached and time.monotonic() < cached[0]:
                _current.setdefault(ref, cached[1])
        rows, more = chapters.next_chapters(
            work, cursor, item['offset'], previous=chapters.Chapter(**item['previous']) if item['previous'] else None,
            last_path=item['lastPath'])
        if tail:
            _tail_page.clear()
            if len(rows) == 1 and more == rows[0].url:
                doc = _current.get((more, None))
                if doc and doc[0].get('status') == 200 and not doc[0].get('next') and len(doc[1]) <= 1048576:
                    _tail_page[domain, work.url, item['lastPath'], more] = (time.monotonic() + 90, doc)
        return dict(chapters=[asdict(c) for c in rows], more=asdict(more) if isinstance(more,chapters._LnmtlCatalog) else more)
    if action == 'chapter' and domain in chapters.SUPPORTED:
        chapter = chapters.Chapter(**item['chapter'])
        title, text = chapters.read_chapter(work, chapter)
        if '[이미지 확인 필요]' in text:
            # 미완성 미리보기는 TXT 저장·원문 재확인 때 다시 읽는다.
            chapters._BODIES.pop(chapters._episode_key(work, chapter), None)
            _mark('이미지 확인 필요')
        return dict(title=title, text=text)
    raise ValueError('이 출처는 원문 사이트에서 열어 주세요.')


_source = ''
_document_url = ''
_notes = []
_ocr_notes = {}
_chapter_task = {}

def _mark(reason):
    if reason not in _notes:
        _notes.append(reason)

def _recognize(source):
    if not _source:
        return '[이미지 확인 필요]'
    address = source if source.startswith('data:') else urljoin(_document_url,source)
    data = address.startswith('data:')
    permitted = (data and len(address)<1460000 and re.match(r'data:image/(?:png|jpeg|webp);base64,',address,re.I)
                 or not data and address.startswith('https://') and len(address)<2048 and
                 search._belongs(address,_source) and re.search(r'[.](?:png|jpe?g|webp)(?:[?]|$)',address,re.I))
    if permitted:
        ref = 'image:' + hashlib.sha256(address.encode('utf-8')).hexdigest()
        key = (ref,None)
        if key not in _current:
            raise FetchNeeded(dict(site=_source,url=address,media='text-image',ref=ref))
        meta, content = _current[key]
        if meta['status']==200 and content:
            _mark('이미지 문자 인식 · 원문 대조 권장')
            return content.decode('utf-8')
    _mark('이미지 확인 필요')
    return '[이미지 확인 필요]'

def _canvas_rows(body):
    return [n for n in body.children if not isinstance(n,str) and n.tag in ('p','canvas')]


def _canvas_proof(page,article):
    rows=_canvas_rows(article)
    texts=[None if n.tag=='canvas' and n.has_class('sec-last') else mirrors.plain_text(n) for n in rows]
    return dict(title=mirrors.plain_text(mirrors.locate(page,'h1')),rows=texts)


def _mobile_confirmation():
    # 같은 공개 회차 마지막 쪽만 한 번 더 확인한다. 요청 간격·취소 및 접근 제한은 기존 경로를 따른다.
    if _source!='m.hwtxt.com' or not re.fullmatch(
            r'https://m[.]hwtxt[.]com/\d+_\d+/\d+[.]html(?:\?page=\d+)?',_document_url):
        return None
    key=('ending',_document_url)
    if key not in _current:
        raise FetchNeeded(dict(site=_source,url=_document_url,form=None,verifyEnding=True))
    meta,raw=_current[key]
    if meta.get('status')!=200 or meta.get('next') or not raw:
        return None
    try:
        return mirrors.Page(raw.decode('utf-8-sig'))
    except (ValueError,UnicodeError,RecursionError):
        return None


def _check_canvas(page,article):
    # 같은 작품 주소·회차 제목·문단 순서가 입증되었을 때만 빈 자리의 공개 문장을 복원한다.
    rows=_canvas_rows(article)
    if not re.fullmatch(r'https://ttks[.]tw/novel/chapters/[a-z0-9-]+/[0-9]+[.]html',_document_url):
        return
    current=_canvas_proof(page,article)
    targets=[i for i,t in enumerate(current['rows']) if t is None]
    saved=_chapter_task.get('savedCanvas')
    if not targets and not saved:
        return
    if _chapter_task.get('deferCanvas') and not saved:
        # 일괄 저장은 다음 회차를 먼저 읽는다. 문단 대조 자료는 해당 브라우저에만 보관한다.
        _chapter_task['pendingCanvas']=current
        return
    if saved:
        first,second=saved,current
        compare=rows
    else:
        # 단일 미리보기는 기다릴 다른 회차가 없어 같은 주소로 바로 한 번 더 조회한다.
        reference=('canvas',_document_url)
        if reference not in _current:
            raise FetchNeeded(dict(site=_source,url=_document_url,form=None,verifyCanvas=True,renderSlots=targets))
        meta,raw=_current[reference]
        if meta.get('status')!=200 or meta.get('next') or not raw:
            return
        try:
            other=mirrors.Page(raw.decode('utf-8-sig'))
            body=mirrors.locate(other,'div.content')
            if not body:
                return
            recovery.arrange(other,body,lambda _: '[이미지 확인 필요]',lambda _:None)
            first,second=current,_canvas_proof(other,body)
            compare=_canvas_rows(body)
        except (ValueError,UnicodeError,LookupError):
            return
    a,b=first['rows'],second['rows']
    same=first['title'] and first['title']==second['title'] and len(a)==len(b)
    shared=[(x,y) for x,y in zip(a,b) if x is not None and y is not None]
    if not same or len(shared)<2 or any(x!=y for x,y in shared):
        if saved:
            raise ValueError('원문이 바뀌어 기존 저장분을 유지합니다.')
        return
    for index in targets:
        value=(a if saved else b)[index]
        if not value or len(value)>4096 or '확인 필요]' in value or re.search(r'\ufffd|[\ue000-\uf8ff]|[<>]|loadAdv[(]|登录后阅读|請先登入',value):
            continue
        rows[index].tag='p'
        rows[index].children=[value]
    restored=any(x is None and y for x,y in zip(a,b))
    if restored:
        drawn=any(a[i] is None and n.attrs.get('data-wns-visible')=='1' for i,n in enumerate(compare))
        _mark('캔버스 화면 대조 복원' if drawn else '캔버스 문단 재조회 복원')
    if not any('[이미지 확인 필요]' in mirrors.plain_text(n) for n in article.nodes() if n.tag in ('img','span','canvas')):
        if '이미지 확인 필요' in _notes:
            _notes.remove('이미지 확인 필요')


def _arrange(page, article, **options):
    recovery.arrange(page,article,_recognize,_mark,**options)
    if _source=='ttks.tw' and article:
        _check_canvas(page,article)

def _decode(data,declared,preferred):
    if _source:
        return recovery.decode(data,declared,preferred,_mark)
    return recovery._original_decode(data,declared,preferred)

def _validate(chapter,title,text):
    return recovery.validate(chapter,title,text,_mark)

# 원본 PC 모듈은 보존하고 회차를 읽는 경로에서만 웹 전용 검증기를 사용한다.
chapters.require_document_order = mirrors.require_document_order = estar.require_document_order = _arrange
chapters.validate_episode = mirrors.validate_episode = estar.validate_episode = _validate
search._decode_public = _decode

def dispatch(item):
    global _source,_document_url,_notes,_chapter_task
    _chapter_task=item
    _source = item['domain'] if item['action']=='chapter' else ''
    _document_url = item.get('chapter',{}).get('url','')
    _notes = []
    try:
        result = _dispatch(item)
        if item['action']=='search':
            # 부가 정보 판독에 실패해도 이미 찾은 작품은 그대로 반환한다.
            try:
                result['missingAuthors']=bylines.fill(item['domain'],result['works'],_documents)
            except (ValueError,TypeError,IndexError,LookupError,RecursionError):
                result['missingAuthors']=[]
            if item['domain'] in ('ixdzs.tw','ixdzs8.com'):
                result['editions']={w['url']:m[1]+'|'+search.title_key(w['title']) for w in result['works']
                                    if (m:=re.search(r'/read/(\d+)/$',w['url']))}
            result['ranks'] = {w['url']: web_sources.title_rank(w['title'],item['query'])
                               for w in result['works']}
        if _source:
            if 'text' in result:
                result['text']=mirrors.article_text(_source,result['text'],_mark)
            # PC 모듈의 최근 회차 캐시에서도 같은 보정 기록을 돌려준다.
            memo = (_source,item['chapter']['url'],item.get('page'),hash(result.get('text','')))
            if _notes:
                if len(_ocr_notes)>=64:
                    _ocr_notes.pop(next(iter(_ocr_notes)))
                _ocr_notes[memo]=list(_notes)
            result['notes']=_ocr_notes.get(memo,[])
            if item.get('pendingCanvas'):
                result['canvasProof']=item['pendingCanvas']
        return result
    finally:
        _documents.clear()
        _source = ''
        _chapter_task = {}

def step(key, item, meta, body):
    global _current
    _current = _sessions.setdefault(key, {})
    try:
        if meta:
            data = json.loads(meta)
            ref=('canvas',data['url']) if data.get('verifyCanvas') else (data['url'], data.get('form'))
            if data.get('verifyEnding'):
                ref=('ending',data['url'])
            _current[ref] = data, bytes(body.to_py())
        result = dispatch(json.loads(item))
        return json.dumps({'result':result}, ensure_ascii=False)
    except FetchNeeded as request:
        if len(_current) < 48 and sum(len(entry[1]) for entry in _current.values()) < 20 * 1024 * 1024:
            return json.dumps({'request':request.params})
        return json.dumps({'error':'한 작업의 요청 한도를 초과했습니다.'})
    except Exception as error:
        # HTTP 상태를 메시지 번역과 분리한다. 접근 거부를 건너뛴 회차로 누적하지 않는다.
        kind = ('denied' if isinstance(error,search.SourceBlocked) else
                'limited' if isinstance(error,HTTPError) and error.code==429 else
                'systematic' if isinstance(error,SystematicTextDamage) else
                'damaged' if isinstance(error,DamagedChapter) else
                'encoding' if isinstance(error,PublicEncodingError) else 'source')
        return json.dumps({'error':str(error)[:240] or '응답을 확인하지 못했습니다.', 'kind':kind})
    finally:
        _current = None


def release(key):
    _sessions.pop(key, None)
