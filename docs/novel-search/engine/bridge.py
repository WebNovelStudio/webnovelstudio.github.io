"""0.8.8의 동기식 공개 문서 판독기를 브라우저 전용 작업자로 연결한다."""
import io
import chapter_access
import estar
import web_sources
import json
from dataclasses import asdict, replace
from email.message import Message
from functools import lru_cache
from urllib.error import HTTPError
from urllib.parse import urljoin

import chapter_sources as chapters
import search_sources as search
from chapter_integrity import DamagedChapter, PublicEncodingError, SystematicTextDamage
from js import simplified, traditional

# 네트워크 대기 중에는 다른 출처/다운로드를 진행한다. 같은 작업을 재개할 때는
# 이미 받은 문서를 메모리에서 재생한다. 원문, URL을 코드로 평가하지 않는다.
_sessions = {}
_current = None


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
                raise FetchNeeded(dict(site=self.redirect.domain, url=address, form=form))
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
    return _mod_catalog(page, work, address, offset)


chapters._profile_catalog = browser_catalog
search.build_opener = lambda *handlers: Relay(handlers[-1])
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


def dispatch(item):
    action, domain = item['action'], item['domain']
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
        return dict(work=asdict(work), info=asdict(info))
    if action == 'more':
        cursor = item['cursor']
        if isinstance(cursor, dict):
            cursor['volumes'] = tuple(cursor['volumes'])
            cursor = chapters._LnmtlCatalog(**cursor)
        rows, more = chapters.next_chapters(
            work, cursor, item['offset'], previous=chapters.Chapter(**item['previous']) if item['previous'] else None,
            last_path=item['lastPath'])
        return dict(chapters=[asdict(c) for c in rows], more=asdict(more) if isinstance(more,chapters._LnmtlCatalog) else more)
    if action == 'chapter' and domain in chapters.SUPPORTED:
        title, text = chapters.read_chapter(work, chapters.Chapter(**item['chapter']))
        return dict(title=title, text=text)
    raise ValueError('이 출처는 원문 사이트에서 열어 주세요.')


def step(key, item, meta, body):
    global _current
    _current = _sessions.setdefault(key, {})
    try:
        if meta:
            data = json.loads(meta)
            _current[(data['url'], data.get('form'))] = data, bytes(body.to_py())
        result = dispatch(json.loads(item))
        return json.dumps({'result':result}, ensure_ascii=False)
    except FetchNeeded as request:
        if len(_current) < 48 and sum(len(entry[1]) for entry in _current.values()) < 20 * 1024 * 1024:
            return json.dumps({'request':request.params})
        return json.dumps({'error':'한 작업의 요청 한도를 초과했습니다.'})
    except Exception as error:
        kind = ('systematic' if isinstance(error,SystematicTextDamage) else
                'damaged' if isinstance(error,DamagedChapter) else
                'encoding' if isinstance(error,PublicEncodingError) else 'source')
        return json.dumps({'error':str(error)[:240] or '응답을 확인하지 못했습니다.', 'kind':kind})
    finally:
        _current = None


def release(key):
    _sessions.pop(key, None)
