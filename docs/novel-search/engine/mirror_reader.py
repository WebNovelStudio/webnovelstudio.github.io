"""웹 0.8.9의 추가 출처. 공개 문서에 실제로 나타난 링크만 따라간다."""
import re
from dataclasses import asdict, replace
from functools import lru_cache
from time import monotonic
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit, urlencode, quote

import bylines
import chapter_sources as cs
import search_sources as ss
from chapter_integrity import validate_episode
from public_documents import Page, chapter_text, locate, matching, plain_text, require_document_order
from web_sources import collect_titles, title_rank, _feed
from mirror_routes import ROUTES, FAMILY, ARTICLES, local, origin


def _fetch(domain, address, form=None):
    def check(url):
        if not local(url,domain):
            raise ValueError('다른 출처로 이동하려는 주소입니다.')
        ss._authorize_search(url,domain)
    check(address)
    raw, final = ss._read(address, domain, limit=4194304, authorize=check, data=form)
    if not local(final,domain):
        raise ValueError('출처를 확인할 수 없습니다.')
    return Page(raw),final


def _document(domain, address):
    page, final = _fetch(domain, address)
    if final != address:
        raise ValueError('확인한 작품 또는 회차 주소가 변경됐습니다.')
    return page


def _links(node, address):
    for a in matching(node.nodes(),'a'):
        ref=(a.attrs.get('href') or '').strip()
        if not ref or ref.startswith(('#','javascript:')) or '\\' in ref:
            continue
        try:
            url=urljoin(address,ref).split('#',1)[0]
            if url.startswith('https://'):
                yield url,ss.normalized(plain_text(a))
        except ValueError:
            continue


def _key(domain, url):
    if local(url,domain) and '?' not in url:
        return ROUTES[domain].key(urlsplit(url).path)


def _section_title(label):
    # 제목 뒤의 (1-578)은 작품 내 장 범위다. 실제로 공개된 절의 수와 다르다.
    return re.sub(r'\s*[(（]\d+\s*[-~]\s*\d+[）)]$','',ss.normalized(label)).strip()


def _cards(domain,page,address):
    # 제목·필명·최신화·소개가 하나의 링크다. 다른 카드의 필명이 섞이지 않게 같은 링크 안에서만 읽는다.
    fields={'sjks88.com':('b','div.bookWriter'), 'm.xncwxw.net':('p.title','p.author'),
            'alicesw.com':('h3.book-title','p.book-feature__author')}
    heading,credit=fields[domain]
    found={}
    for anchor in matching(page.root.nodes(),'a'):
        path=anchor.attrs.get('href') or ''
        if not re.fullmatch(ROUTES[domain].book,path):
            continue
        title=ss.normalized(plain_text(next(matching(anchor.nodes(),heading),None)))
        if not title:
            continue
        field=next(matching(anchor.nodes(),credit),None)
        if domain=='sjks88.com':
            title=_section_title(title)
            field=next(matching(field.nodes(),'span'),None) if field else None
        author=plain_text(field).split('|')[-1].strip()
        if domain=='m.xncwxw.net' and not re.match('作者[:：]',author):
            author=''
        if 0<len(title)<=300:
            found[path]=ss.Work(title,urljoin(address,path),domain,'사이트 공개 검색',author=bylines._name(author))
    return tuple(found.values())


CATALOGS={'bilinovel.net','xsw.tw','ixdzs8.com'}


def _xsw_links(box,address,key):
    for url,title in _links(box,address):
        if not title or not local(url,'xsw.tw') or '?' in url:
            continue
        match=re.fullmatch(ROUTES['xsw.tw'].episode,urlsplit(url).path)
        if match and match[1]==key:
            yield url,title


def _listed(domain,page,address,latest):
    # 카드 전체 텍스트에는 순위·완결 상태·소개 등이 섞인다. 제목과 필명 영역을 분리한다.
    def text(box,selector):
        return ss.normalized(plain_text(next(matching(box.nodes(),selector),None)))
    if domain=='xsw.tw':
        for box in matching(page.root.nodes(),'div.title'):
            heading=next(matching(box.nodes(),'h2'),None)
            if heading:
                for url,title in _links(heading,address):
                    if latest is not None and box.parent and box.parent.has_class('info'):
                        links=list(_xsw_links(box.parent,address,_key(domain,url)))
                        if len(links)==1:
                            latest[url]=links[0]
                    yield url,title,text(box,'span')
        return
    for a in matching(page.root.nodes(),'a'):
        url=urljoin(address,a.attrs.get('href') or '')
        if not _key(domain,url):
            continue
        if domain=='bilinovel.net':
            yield url,text(a,'figcaption') or text(a,'h4.book-title'),text(a,'p.module-slide-author') or text(a,'span.book-author')
        elif domain=='69shuba.com':
            if a.parent and a.parent.tag=='h3':
                yield url,plain_text(a),''
            else:
                yield url,text(a,'h3.ranktit'),''
        elif a.attrs.get('title') and (a.has_class('rise-name') or a.parent and a.parent.tag=='h3'):
            yield url,a.attrs['title'],''


def _titles(domain, page, address, latest=None):
    if domain in CATALOGS or domain=='69shuba.com':
        titles={}
        for url,title,author in _listed(domain,page,address,latest):
            title=ss.normalized(title)
            if _key(domain,url) and 0<len(title)<=300:
                titles.setdefault(url,ss.Work(title,url,domain,'사이트 공개 검색',author=bylines._name(author)))
        return tuple(titles.values())
    if (domain=='alicesw.com' or domain=='sjks88.com' and '/e/search/' in address or
            domain=='m.xncwxw.net' and address.endswith('/s.php')):
        return _cards(domain,page,address)
    data={}
    # 순위 페이지에는 작품마다 같은 주소의 '읽기' 링크가 붙는다. 제목과 필명을 카드 하나에서 읽는다.
    if domain=='sto66.com' and '/ranking/' in address:
        for box in matching(page.root.nodes(),'div.bookinfo'):
            title=next(matching(box.nodes(),'h2.bookname'),None)
            if not title:
                continue
            for url,name in _links(title,address):
                if _key(domain,url) and 0<len(name)<=300:
                    author=bylines._unique(plain_text(n) for n in matching(box.nodes(),'div.author')
                                           if re.match(r'作[者家][：:]',plain_text(n)))
                    data[url]=ss.Work(name,url,domain,'공개 순위',author=author)
        return tuple(data.values())
    # 就爱读의 추천 카드 안에는 제목, 소개, 작가가 함께 있다.
    cards={}
    if domain in ('95kxs.net','bqgnovels.com'):
        selector='span' if domain=='95kxs.net' else 'div.v-card__subtitle'
        for anchor in matching(page.root.nodes(),'a'):
            node=next(matching(anchor.nodes(),selector),None)
            if node and anchor.attrs.get('href'):
                cards[urljoin(address,anchor.attrs['href'])]=ss.normalized(plain_text(node))
    for url,title in _links(page.root,address):
        title=cards.get(url) or title
        key=_key(domain,url)
        if not key or not title or len(title)>300:
            continue
        if domain in ARTICLES or domain=='sjks88.com':
            title=re.sub(r'^\[[^\]]{1,23}\]\s*','',title)
        if domain in ('jingjiaoba.com','zei8.vip'):
            quoted=re.search('《([^》]+)》',title)
            if not quoted:
                continue
            title=quoted[1]
        if domain=='aoyedown.com':
            title=re.sub(r'(?i)txt(?:全集)?下载$','',title)
        title=title.strip('《》')
        if len(title)<2 or title in ('[目]','开始阅读','立即阅读','目录','书架','最新章节','点击阅读','点击查看','全部章节','小说详情'):
            continue
        # 한 작품의 소개와 목차가 동시에 노출되면 온전한 작품명을 우선한다.
        if key not in data or (not title.endswith('...') and data[key].title.endswith('...')):
            data[key]=ss.Work(title,url,domain,'사이트 공개 검색')
    return tuple(data.values())


@lru_cache(maxsize=32)
def _home(domain, stamp, path='/'):
    page, address=_fetch(domain,origin(domain)+path)
    items=_titles(domain,page,address)
    # 공개 목록만 볼 수 있는 출처는 목록 캐시에도 작품 주소별 필명을 함께 보관한다.
    if domain in ('aoyedown.com','m.hwtxt.com'):
        authors={}
        for a in matching(page.root.nodes(),'a'):
            href=a.attrs.get('href') or ''
            if not href or not plain_text(a):
                continue
            url=urljoin(address,href)
            if _key(domain,url) and (name:=bylines._row_name(a,domain)):
                authors[url]=name
        items=tuple(replace(w,author=authors.get(w.url,'')) for w in items)
    if not items:
        raise ValueError('공개 작품 목록이 비어 있습니다.')
    return items


def _vietnamese_titles(domain, query):
    # 검색 화면은 번역명만 보여 준다. 다른 작품의 번역명과 섞이지 않도록 원제와 대조한다.
    route = ROUTES[domain]
    chinese = bool(re.search(r'[\u3400-\u9fff]', query))
    def candidates(term):
        request = origin(domain) + route.search.replace('{query}', quote(term, safe=''))
        page, final = _fetch(domain, request)
        if final != request:
            raise ValueError('베트남 원제 검색 주소가 변경되었습니다.')
        for anchor in matching(page.root.nodes(), 'a.booksearch'):
            url = urljoin(final, anchor.attrs.get('href') or '')
            if _key(domain, url):
                title = next(matching(anchor.nodes(), 'b.searchbooktitle'), None)
                if title:
                    # 플랫폼 경로(qidian 등)는 필명이 아니다. 같은 카드에서 작가를 따로 확인한다.
                    writer=next(matching(anchor.nodes(),'span.searchbookauthor'),None)
                    yield url, (ss.normalized(plain_text(title)),ss.normalized(plain_text(writer)))
    terms = [query]
    if chinese:
        terms = list(dict.fromkeys([ss._localized_title(query), ss._localized_title(query, True), query]))
    urls = {}
    for term in terms:
        urls.update(candidates(term))
    found = []
    failed = False
    # 제목이 짧을 때 과도한 요청을 피한다. 동일 작품의 다른 등록본은 각각의 주소로 구분한다.
    for url, (translated, writer) in list(urls.items())[:6]:
        if not translated or len(translated)>300:
            continue
        title = translated
        if chinese:
            try:
                book = _document(domain, url)
                node = locate(book,'span#oriname')
                title = ss.normalized(plain_text(node)) if node else ''
                if not title:
                    failed = True
                    continue
            except ss.SourceBlocked:
                if found:
                    break
                raise
            except (OSError, ValueError, ss.HTTPException):
                failed = True
                continue
        if len(title)<=300 and ss.matches(title, query):
            source = urlsplit(url).path.split('/')[2]
            found.append(ss.Work(title, url, domain, '원제 검색 · '+source, author=writer[:160]))
    if failed and not found:
        raise ValueError('원제 대조에 실패했습니다. 베트남 원제 검색에서 직접 확인하세요.')
    status = 'found' if found else 'empty'
    return dict(works=[asdict(work) for work in found],state=dict(
        outcome=status,direct_outcome=status,scope='site',direct='작품 페이지 연결 · 최대 6개 원제 확인'))


# 표지·회차·추천 메뉴의 링크와 작품을 구분한다. 빈 결과에 다른 언어권의 보조 검색은 보내지 않는다.
_VI_TITLES={'truyenfull.live':'h3.truyen-title', 'truyenyy.mobi':'h3.truyen-title',
            'truyenyy.online':'h3', 'docln.sbs':'div.series-title'}


def _vi_search(domain,query):
    route=ROUTES[domain]
    address=origin(domain)+route.search.replace('{query}',quote(query,safe=''))
    page,final=_fetch(domain,address)
    if _key(domain,final):
        title=plain_text(locate(page,'span.series-name')) if domain=='docln.sbs' else _name(page,domain)
        links=[(final,ss.normalized(title))]
    elif urlsplit(final).path==urlsplit(address).path:
        links=(link for box in matching(page.root.nodes(),_VI_TITLES[domain]) for link in _links(box,final))
    else:
        raise ValueError('검색이 다른 페이지로 이동했습니다.')
    works={}
    for url,title in links:
        if (_key(domain,url) and re.fullmatch(route.book,urlsplit(url).path) and
                0<len(title)<=300 and ss.matches(title,query)):
            works[url]=ss.Work(title,url,domain,'사이트 공개 검색')
    # Mobi의 검색은 본문까지 대조해 관련 없는 작품을 앞에 내보내는 경우가 있다.
    if not works and domain=='truyenyy.mobi':
        home,base=_fetch(domain,origin(domain)+'/')
        for item in _titles(domain,home,base):
            if ss.matches(item.title,query):
                works[item.url]=replace(item,via='공개 작품 목록')
    rows=sorted(works.values(),key=lambda w:title_rank(w.title,query))
    status='found' if rows else 'empty'
    return dict(works=[asdict(w) for w in rows[:60]],state=dict(
        outcome=status,direct_outcome=status,scope='site',direct='사이트 공개 검색'))


def _taiwan(domain,query):
    # 제목 검색이 한 건이면 소개 화면으로 이동한다. 여러 건이면 제목 옆 첫 작가 라벨만 사용한다.
    def find(term):
        form=urlencode(dict(searchkey=term,searchtype='all')).encode('ascii')
        page,address=_fetch(domain,origin(domain)+'/search',form)
        if _key(domain,address):
            name=_name(page,domain)
            if name and ss.matches(name,term):
                yield ss.Work(name[:300],address,domain,'공개 제목 검색',author=page.meta('og:novel:author'))
            return
        listing=locate(page,'ul#article_list_content')
        if not listing:
            return
        for row in matching(listing.nodes(),'li'):
            head=next(matching(row.nodes(),'h3'),None)
            labels=next(matching(row.nodes(),'div.labelbox'),None)
            if head is None:
                continue
            author=plain_text(next(matching(labels.nodes(),'label'),None)) if labels else ''
            for url,title in _links(head,address):
                if _key(domain,url) and 0<len(title)<=300 and ss.matches(title,term):
                    yield ss.Work(title,url,domain,'공개 제목 검색',author=author[:160])
    works=collect_titles(query,lambda term:list(find(term)),True)
    state='found' if works else 'empty'
    return dict(works=[asdict(w) for w in works],state=dict(outcome=state,direct_outcome=state,
        scope='site',direct='작품과 목차는 원문에서 확인'))


def search(domain, query):
    if domain=='twkan.com':
        return _taiwan(domain,query)
    if domain in _VI_TITLES:
        return _vi_search(domain,query)
    if domain == 'sangtacviet.vip':
        return _vietnamese_titles(domain,query)
    r=ROUTES[domain]
    latest={}

    def find(term):
        request=origin(domain)+r.search.replace('{query}',quote(term,safe=''))
        # 구형 검색 폼은 글자를 GB 계열로 받아 UTF-8 요청이면 빈 목록이 나온다.
        codec='gb18030' if domain in ('qbtr.cc','jpxs123.com','wkzw.org','sjks88.com','m.xncwxw.net') else 'utf-8'
        keyword=term
        if domain=='sjks88.com':
            # 검색 폼 제한은 4~20바이트다. 글자를 자르지 않고 줄인 뒤 원래 입력 전체와 다시 대조한다.
            while keyword and len(keyword.encode(codec))>20:
                keyword=keyword[:-1]
            if len(keyword.encode(codec))<4:
                return []
        form=urlencode([(r.field,keyword),*r.extra],encoding=codec).encode('ascii') if r.field else None
        page, address=_fetch(domain,request,form)
        # 文客中文 등은 검색 결과가 한 건이면 작품 화면으로 곧바로 이동한다.
        direct=_name(page,domain) if _key(domain,address) else ''
        if direct and ss.matches(direct,term):
            return [ss.Work(direct,address,domain,'사이트 공개 검색')]
        return [w for w in _titles(domain,page,address,latest) if ss.matches(w.title,term)]

    failure=None
    try:
        matches = collect_titles(query, find, domain in ('sto55.com','jpxs123.com','xsw.tw'),
                                 lambda w: _key(domain, w.url) or w.url) if r.search else []
    except HTTPError as error:
        # 같은 형식의 공개 작품 목록도 제공하는 출처만 사용한다. 실패한 검색을 0건으로 바꾸지 않는다.
        if domain not in ARTICLES or error.code not in (408,500,502,503,504) or error.reason not in (
                '외부 서비스에 연결하지 못했습니다.', '서버 연결을 확인하세요.', f'출처 응답 · HTTP {error.code}'):
            raise
        matches=[]
        failure=error
    # 검색 메뉴가 비로그인으로 열리지 않는 사이트와 검색 결과가 비어 있는 경우에만 공개 목록을 이용한다.
    limited=not matches
    if domain in ('alicesw.com','xsw.tw'):
        limited=False  # 작품 목록·본문을 별도 요청하지 않는다.
    if limited:
        matches=[replace(w,via='공개 작품 목록') for w in _home(domain,int(monotonic()//600))
                 if ss.matches(w.title,query)]
    if not matches and domain in ('69shuba.com','bilinovel.net'):
        path='/novels/hot' if domain=='69shuba.com' else '/wenku/'
        matches=[replace(w,via='공개 작품 목록') for w in _home(domain,int(monotonic()//600),path)
                 if ss.matches(w.title,query)]
    if not matches and domain=='ixdzs8.com':
        feed=_feed(origin(domain)+'/sitemap/rss.xml',domain,int(monotonic()//600))
        matches=list({url:ss.Work(title,url,domain,'공개 작품 목록') for url,title in feed
                      if _key(domain,url) and len(title)<=300 and ss.matches(title,query)}.values())
    if failure and not matches:
        raise failure
    if not matches and domain=='sto66.com':
        # 공개 첫 화면과 겹치지 않는 순위 두 쪽만 보완하고, 같은 10분 안에는 목록을 재사용한다.
        for path in ('/ranking/hits/2.html','/ranking/words.html'):
            matches=[w for w in _home(domain,int(monotonic()//600),path) if ss.matches(w.title,query)]
            if matches:
                break
    if not matches and domain=='m.hwtxt.com':
        # 검색 폼은 세션을 요구하므로 공개 순위에 표시된 작품도 대조한다.
        matches=[replace(w,via='공개 순위') for w in _home(domain,int(monotonic()//600),'/paihangbang.html')
                 if ss.matches(w.title,query)]
    matches.sort(key=lambda w: title_rank(w.title, query))
    outcome='found' if matches else 'empty'
    direct='공개 작품 목록' if limited else '응답 받음'
    works=[asdict(w) for w in matches[:60]]
    for row in works:
        if row['url'] in latest:
            row['latest']=latest[row['url']]
    return dict(works=works,state=dict(
        outcome=('limited-' if limited else '')+outcome,direct_outcome='error' if failure else outcome,
        direct='제목 검색 지연 · 공개 작품 목록에서 확인' if failure else direct,
        scope='catalog' if limited else 'site'))


def _name(page,domain):
    name=page.meta('og:novel:book_name')
    if not name:
        node=locate(page,'h1')
        if domain=='sudugu.cc' and node:
            node=next(matching(node.nodes(),'a'),None)
        name=plain_text(node)
        if domain=='sto66.com':
            name=name.removesuffix('章节列表')
        if domain=='69shuba.com':
            name=name.removesuffix('最新章节')
        if domain in FAMILY or domain=='xsw.tw':
            name=re.split('作者[:：]',name)[0]
    return _section_title(name) if domain=='sjks88.com' else ss.normalized(name)


def _catalog(work, page, address, key):
    domain=work.domain
    route=ROUTES[domain]
    # 中文看의 첫 목록은 최신 회차 요약이다. 전체 목록을 고른 다음 마지막 링크도 대조한다.
    groups=list(matching(page.root.nodes(),route.listing))
    root=(groups[-1] if domain in ('zwkan.cc','m.hwtxt.com') else groups[0]) if groups else None
    if domain=='m.xncwxw.net':
        # 최신 5건과 전체 목록은 같은 클래스를 사용한다. '전체' 표제 바로 뒤의 목록만 쓴다.
        container=locate(page,'div.info_chapters')
        children=[c for c in container.children if not isinstance(c,str)] if container else []
        root=next((child for prev,child in zip(children,children[1:]) if child.tag=='ul' and
                   child.has_class('p2') and prev.tag=='p' and plain_text(prev).startswith('全部章节')),None)
    if root is None:
        raise ValueError('공개 목차를 찾을 수 없습니다.')
    if domain=='69shuba.com':
        entries=list(matching(root.nodes(),'li'))
        ordered=sorted((int(node.attrs['data-num']),i,node) for i,node in enumerate(entries)
                       if re.fullmatch(r'[0-9]{1,8}',node.attrs.get('data-num') or ''))
        if [n for n,_,_ in ordered]!=list(range(1,len(entries)+1)):
            raise ValueError('원문 목차의 순번이 빠지거나 중복됐습니다.')
        links=[pair for _,_,node in ordered for pair in _links(node,address)]
        if len(links)!=len(entries) or any(not re.fullmatch(route.episode,urlsplit(u).path) for u,_ in links):
            raise ValueError('회차별 본문 주소를 확인하지 못했습니다.')
    elif domain=='bilinovel.net':
        # 권 제목의 vol_ 링크는 회차가 아니다.
        links=((urljoin(address,a.attrs.get('href') or ''),ss.normalized(plain_text(a)))
               for a in matching(root.nodes(),'a.chapter-li-a'))
    elif domain in FAMILY:
        # 상단 12회 미리보기와 TXT 다운로드 링크가 같은 목록에 있다.
        # 전체 목차 표시 다음의 회차만 사용해 이중 저장을 막는다.
        anchor=next((node for node in matching(root.nodes(),'dt') if '正文' in plain_text(node)),None)
        if not anchor:
            raise ValueError('전체 목차의 시작을 확인하지 못했습니다.')
        nodes=iter(root.nodes())
        for node in nodes:
            if node is anchor:
                break
        links=(pair for node in nodes if node.tag=='dd' for pair in _links(node,address))
    else:
        links=_links(root,address)
    if domain=='truyenyy.online':
        # 목차 한 줄 안의 날짜와 별도 '최신화' 바로가기는 회차 제목에 포함하지 않는다.
        def chapter_links():
            for anchor in matching(root.nodes(),'a'):
                url=urljoin(address,anchor.attrs.get('href') or '').split('#',1)[0]
                if re.fullmatch(route.episode,urlsplit(url).path):
                    label=next(matching(anchor.nodes(),'span.truncate'),None)
                    if label is not None:
                        yield url,ss.normalized(plain_text(label))
        links=chapter_links()
    if domain=='sto55.com':
        # 첫 20개와 맨 끝 20개 사이의 빈 부분을 사이트의 전체 목차 링크로 보완한다.
        more=locate(page,'a#loadmore')
        if more:
            target=urljoin(address,more.attrs.get('href') or '')
            if target!=address+'ajax_index.html':
                raise ValueError('전체 목차 링크가 현재 작품과 다릅니다.')
            full=_document(domain,target)
            links=_links(full.root,target)
    seen=set()
    for url,label in links:
        match=re.fullmatch(route.episode,urlsplit(url).path)
        if not match:
            continue
        if not local(url,domain) or '?' in url or match[1]!=key or not label:
            raise ValueError('목차에 잘못된 회차 주소가 포함됐습니다.')
        if url in seen:
            raise ValueError('중복 회차가 포함된 목차입니다.')
        seen.add(url)
        yield url,label


def _page_no(work,address,key):
    if address==work.url:
        return 1
    route=ROUTES[work.domain]
    if route.pages=='sto':
        if address==origin(work.domain)+'/chapter/'+key+'.html':
            return 1
        pattern=re.escape(origin(work.domain)+'/chapter/'+key+'/')+r'([1-9]\d{0,3})\.html'
    elif route.pages=='xnc':
        pattern=re.escape(origin(work.domain)+'/'+key.split('_')[1])+r'_page_([1-9]\d{0,3})/'
    elif route.pages=='mobile':
        pattern=re.escape(work.url)+r'([1-9]\d{0,3})/'
    elif route.pages=='trang':
        pattern=re.escape(work.url)+r'trang-([1-9]\d{0,3})/'
    elif route.pages=='trang-query':
        pattern=re.escape(work.url)+r'\?trang=([1-9]\d{0,3})'
    elif route.pages=='muc-luc':
        if address==work.url+'/muc-luc':
            return 1
        pattern=re.escape(work.url)+r'/muc-luc\?p=([1-9]\d{0,3})'
    elif route.pages=='index':
        pattern=re.escape(work.url)+r'index_([1-9]\d{0,3})\.html'
    elif route.pages=='sort':
        pattern=re.escape(work.url)+r'\?sort=0&page=([1-9]\d{0,3})'
    elif route.pages=='query':
        pattern=re.escape(work.url)+r'\?chapter_page=([1-9]\d{0,3})'
    else:
        return 0
    match=re.fullmatch(pattern,address)
    return int(match[1]) if match else 0


def recent_tail(work, page, rows, offset):
    """두 출처의 전체 회차 수·최신 목록·마지막 주소가 모두 일치할 때만 끝을 잇는다."""
    if work.domain not in ('d8zw.com','xbiquge.info') or not rows:
        return ()
    counts={int(m[1]) for h in matching(page.root.nodes(),'h2')
            if (m:=re.search(r'共\s*([1-9]\d{0,6})\s*章',plain_text(h)))}
    if len(counts)!=1:
        return ()
    size=offset+len(rows)
    needed=counts.pop()-size
    box=locate(page,'div.book_list')
    if not 1<=needed<=12 or not box:
        return ()
    # 최신 목록은 역순이다. 빈 번호를 추측해 URL을 만들지 않고 실제 링크만 사용한다.
    recent=list(_links(box,work.url))
    if len(recent)<needed or (len(recent)>needed and recent[needed]!=(rows[-1].url, rows[-1].title)):
        return ()
    part=list(reversed(recent[:needed]))
    if part[-1][0]!=urljoin(work.url,page.meta('og:novel:latest_chapter_url') or ''):
        return ()
    def ordinal(url,title):
        path=re.fullmatch(re.escape(work.url)+r'([1-9]\d{0,15})\.html',url)
        label=re.match(r'^(?:第\s*)?([1-9]\d{0,6})(?:\s*章|\s|$)',title)
        return (int(path[1]),int(label[1])) if path and label else (0,0)
    start,number=ordinal(rows[-1].url,rows[-1].title)
    if not start or number!=size:
        return ()
    if any(ordinal(u,t)!=(start+i,size+i) for i,(u,t) in enumerate(part,1)):
        return ()
    return tuple(cs._chapter(u,t,size+i) for i,(u,t) in enumerate(part,1))


def _rows(work,page,address,key,offset=0,previous=None):
    domain=work.domain
    links=list(_catalog(work,page,address,key))
    # 화문 TXT의 다음 목록에는 앞쪽 마지막 회차가 한 번 더 나온다. 주소와 제목이 모두 같을 때만 제거한다.
    if domain=='m.hwtxt.com' and offset and links and previous and links[0][0]==previous['url']:
        if ss.normalized(links[0][1])!=ss.normalized(previous['title']):
            raise ValueError('앞쪽과 다음 목차의 회차명이 다릅니다.')
        links.pop(0)
    items=[cs._chapter(url,title,n) for n,(url,title) in enumerate(links,offset+1)]
    if not items:
        raise ValueError('작품에 맞는 공개 회차가 없습니다.')
    more=''
    if ROUTES[domain].pages:
        n=_page_no(work,address,key)
        # 숫자·화살표·현지어 표기를 모두 지원하되, 동일 작품의 바로 다음 쪽 주소만 따른다.
        later=False
        for url,_ in _links(page.root,address):
            target=_page_no(work,url,key)
            if target==n+1:
                more=url
                break
            if target>n+1:
                later=True
        if later and not more:
            raise ValueError(f'{n+1}번째 목차 링크가 빠져 있습니다. 원문 목차를 확인하세요.')
    if domain=='m.xncwxw.net':
        # 20개씩 공개되며 현재 쪽과 마지막 쪽을 선택 상자에도 표시한다. 다음 링크가 사라진 경우 조기 완료 금지.
        options=locate(page,'div.listpage')
        choices=list(matching(options.nodes(),'option')) if options else []
        numbers=[_page_no(work,urljoin(address,x.attrs.get('value','')).split('#')[0],key) for x in choices]
        selected=[num for x,num in zip(choices,numbers) if 'selected' in x.attrs]
        if (not numbers or numbers!=list(range(1,len(numbers)+1)) or selected!=[n] or
                offset!=20*(n-1) or bool(more)!=(n<len(numbers)) or more and len(items)!=20):
            raise ValueError('현재 목차와 공개된 쪽 순서가 일치하지 않습니다.')
        if not more:
            latest=locate(page,'ul.p2')
            last_link=next(_links(latest,address),None) if latest else None
            if not last_link or last_link[0]!=items[-1].url:
                raise ValueError('마지막 공개 회차를 확인할 수 없습니다.')
    if domain=='sjks88.com' and any(t!='第'+str(i)+'节' or not u.endswith('/'+str(i)+'.html')
                                    for i,(u,t) in enumerate(links,1)):
        raise ValueError('원문 목차의 절 순서가 일치하지 않습니다.')
    if more and (tail:=recent_tail(work,page,items,offset)):
        items.extend(tail)
        more=''
    if domain=='m.hwtxt.com':
        count=re.search(r'目录共(\d+)章',plain_text(locate(page,'h1')))
        if count:
            size=offset+len(items)
            if size>int(count[1]) or not more and size!=int(count[1]):
                raise ValueError('목차의 회차 수가 작품에 표시된 수와 다릅니다.')
            if size==int(count[1]):
                more=''
    last=page.meta('og:novel:latest_chapter_url')
    if last and not more and urlsplit(last).path!=urlsplit(items[-1].url).path:
        raise ValueError('목차 끝과 최신 회차가 일치하지 않습니다.')
    if not more and domain=='sto55.com':
        head=locate(page,'a.bookchapter')
        if not head or urljoin(address,head.attrs.get('href') or '')!=items[-1].url:
            raise ValueError('전체 목차의 마지막 회차를 확인하지 못했습니다.')
    return items,more


def _xsw_partial(work,key,latest,profile=None):
    # 전체 목차가 404인 작품은 소개에 공개된 최신순 목록만 역순으로 보여 준다.
    # 작품 페이지도 비어 있다면 검색 카드 자체에 있는 최신 회차 하나만 쓴다.
    box=locate(profile,'div.book_newchap') if profile else None
    links=list(_xsw_links(box,work.url,key)) if box else []
    if links:
        links.reverse()
        note=f'전체 목차를 열 수 없어 작품 소개의 최근 {len(links)}개 항목만 표시합니다.'
    elif latest:
        url,title=latest
        match=re.fullmatch(ROUTES['xsw.tw'].episode,urlsplit(url).path)
        if not (title and match and match[1]==key and local(url,work.domain) and '?' not in url):
            raise ValueError('현재 작품과 일치하는 최신 회차 링크가 없습니다.')
        links=[(url,title)]
        note='원문을 불러올 수 없어 검색 결과의 최신 회차만 표시합니다.'
    else:
        raise ValueError('원문 목차를 열 수 없습니다. 제목 검색으로 최근 회차를 확인하세요.')
    rows=tuple(cs._chapter(u,t,n) for n,(u,t) in enumerate(links,1))
    info=cs.Overview(work.title,work.author,work.summary,rows,complete=False,notice=note)
    return dict(work=asdict(work),bookPage=work.url,info=asdict(info))


def _profile(domain,url):
    try:
        page=_document(domain,url)
    except HTTPError as exc:
        if domain=='xsw.tw' and exc.code in (404,410):
            return None
        raise
    if domain=='xsw.tw' and plain_text(page.root).strip()=='info err.':
        return None
    return page


def overview(work,key,latest=None):
    domain=work.domain
    r=ROUTES[domain]
    page=_profile(domain,work.url)
    if page is None:
        return _xsw_partial(work,key,latest)
    name=_name(page,domain)
    if not name or (work.title and ss.title_key(work.title)!=ss.title_key(name)):
        raise ValueError('검색된 제목과 작품 페이지가 일치하지 않습니다.')
    summary=(page.meta('og:description') or page.meta('description') or work.summary)[:12000]
    if domain in FAMILY:
        summary=re.sub(r'点击阅读.*?收藏此书我要推荐[>》]?$', '', summary).strip()
        if summary.rstrip(' ：:') == '关于'+name:
            summary=''
    author=page.meta('og:novel:author') or work.author or bylines.profile_author(domain,page)
    work=replace(work,title=name,author=author,summary=summary)
    address=work.url
    if not re.fullmatch(r.contents,urlsplit(address).path):
        address=next((u for u,t in _links(page.root,address) if _key(domain,u)==key
                      and re.fullmatch(r.contents,urlsplit(u).path)),None)
        if not address:
            if domain=='xsw.tw':
                return _xsw_partial(work,key,latest,page)
            raise ValueError('작품과 일치하는 목차 링크가 없습니다.')
        contents=_profile(domain,address)
        if contents is None:
            return _xsw_partial(work,key,latest,page)
        page=contents
        if ss.title_key(_name(page,domain))!=ss.title_key(work.title):
            raise ValueError('목차가 다른 작품으로 연결됩니다.')
    rows,more=_rows(work,page,address,key)
    # 다운로드 메뉴가 있는 소개 화면으로 돌아갈 때에는 실제 목차 문서의 동일 작품 링크를 쓴다.
    book_page=next((u for u,t in _links(page.root,address) if _key(domain,u)==key
                    and re.fullmatch(r.book,urlsplit(u).path)
                    and ss.title_key(t)==ss.title_key(name)),work.url)
    return dict(work=asdict(work),bookPage=book_page,info=asdict(cs.Overview(work.title,work.author,work.summary,
                tuple(rows),more=more,total=None if more else len(rows))))


def _next(work,key,cursor,offset,previous=None):
    if not 2<=_page_no(work,cursor,key)<=9999 or not 1<=offset<=50000:
        raise ValueError('목차를 이어서 불러올 주소를 확인하세요.')
    page=_document(work.domain,cursor)
    if ss.title_key(_name(page,work.domain))!=ss.title_key(work.title):
        raise ValueError('다음 목록의 작품명이 다릅니다.')
    rows,more=_rows(work,page,cursor,key,offset,previous)
    return dict(chapters=[asdict(row) for row in rows],more=more)


def _xnc_text(text,has_next):
    # 각 쪽에 반복되는 사이트 공지와 주소만 제거한다. 주소 다음에 공백 없이 첫 문장이 이어지기도 한다.
    text=re.sub(r'^(?:搜索，用户注册与阅读记录，书架等功能重新开放\s*)?'
                r'百度搜索新暖才文学网,即可找到我们,网址为拼音缩写https://www\.xncwxw\.me\s*'
                r'\(前面加https，http可能无法访问\),\s*即将改版,更多精彩小说请点击"首页-分类-其他小说"\s*'
                r'书架功能已恢复，可注册登录账号\s*','',text)
    text=re.sub(r'^翠微居\s+新暖才文学网\s+H小说\s+未删节\s+全文阅读\s+尽在\s+http://www\.xncwxw\.com/'
                r'(?:\.xsxsb\.info)?\s*','',text)
    text=re.sub(r'\.cang[－-]?jia\.','',text)
    if has_next:
        text=re.sub(r'\s*本章未完，请点击下一页继续阅读》》$','',text)
    if re.search(r'正在手打中，请稍等|xncwxw\.|\.xsxsb\.info|百度搜索新暖才文学网|书架功能已恢复|\.cang[－-]?jia',text,re.I):
        raise ValueError('작성 중 안내 또는 사이트 문구가 남아 온전한 본문을 확인하지 못했습니다.')
    return text


def _body(page,domain,has_next):
    box=locate(page,ROUTES[domain].body)
    if not box:
        raise ValueError('공개 회차 본문이 없습니다.')
    # 이 사이트의 숨김 클래스는 외부 스타일시트에 있다. 글 안의 숨겨진 안내문만 제외한다.
    if domain=='truyenyy.online':
        for node in matching(box.nodes(),'span.hidden'):
            node.attrs['hidden']=''
    if domain=='69shuba.com':
        box.children=[x for x in box.children if isinstance(x,str) or not
                      (x.tag=='h1' or x.attrs.get('id')=='txtright' or
                       any(x.has_class(c) for c in ('txtinfo','contentadv','bottom-ad')))]
    require_document_order(page,box)
    for node in list(box.nodes()):
        node.children=[part for part in node.children if isinstance(part,str) or not
                       (part.has_class('bottem') or part.has_class('linkcontent') or
                        part.tag=='ins' or part.tag=='a' and plain_text(part) in ('↑返回顶部↑','返回頂部'))]
        if domain=='zwkan.cc':
            # 이 사이트는 같은 문단 안에서 임의의 문장부호 뒤에 개행을 삽입한다.
            # <p>와 <br>로 나뉜 실제 문단과 원래의 공백은 유지한다.
            node.children=[re.sub(r'(?<=[，。！？：；、”’…])\r?\n[ \t]*(?=[一-龥“‘])','',part)
                           if isinstance(part,str) else part for part in node.children]
    text=chapter_text(box)
    if domain=='m.xncwxw.net':
        text=_xnc_text(text,has_next)
    if domain=='truyenfull.live':
        # 회차마다 위치와 문구가 다른 독립된 안내 행만 뺀다. 대사·본문의 사이트 이름은 유지한다.
        promo=(r'(?:Đọc tiếp các chương mới nhất tại|Theo dõi bản đầy đủ, cập nhật nhanh nhất tại|'
               r'Truyện được đăng tải tại|Ủng hộ tác giả bằng cách đọc truyện tại|'
               r'Nguồn truyện:|Đọc thêm nhiều Truyện Full tại:) (?:TruyenFull(?:\.live)?|Truyện Full)[.!]?')
        text='\n'.join(line for line in text.splitlines() if not re.fullmatch(promo,line.strip(),re.I))
        text=re.sub(r'\n{3,}', '\n\n',text)
    if domain in _VI_TITLES and re.search(
            r'(?:vui lòng |bạn (?:phải|cần) )?đăng nhập (?:để|mới) (?:xem|đọc)|'
            r'(?:mua|mở khóa) chương (?:này|để)|truyện đăng tại TruyenYY, vui lòng',text,re.I):
        raise ValueError('공개된 회차 본문을 온전히 확인하지 못했습니다.')
    if domain in ('biquge678.com','xbiquge345.com'):
        text=re.sub(r'^一秒记住【笔趣阁小说网】(?:www\.)?(?:biquge678|xbiquge345)\.com，更新快，无弹窗！','',text)
    if domain=='sto55.com':
        text=re.sub(r'(?m)^\s*本章節來源于思兔yuedu\s*$','',text)
    if re.search(r'登录后阅读|本章为付费|需要订阅|本章内容未完|验证后继续|本章节为VIP',text,re.I):
        raise ValueError('로그인 없이 온전한 본문을 읽을 수 없습니다.')
    if domain in ('zwkan.cc','motiexs.com'):
        # 매번 다른 장식 기호가 붙는 안내와 본문 중간 광고를 분리한다.
        if '本章未完，点下一页继续阅读' in text and not has_next:
            raise ValueError('본문에 안내된 다음 페이지 링크가 없습니다.')
        name = r'[zｚ][wｗ][kｋ][aａ][nｎ]' if domain=='zwkan.cc' else r'[mｍ][oｏ][tｔ][iｉ][eｅ][xｘ][sｓ]'
        suffix = r'[cｃ][cｃ]' if domain=='zwkan.cc' else r'[cｃ][oｏ][mｍ]'
        host = name + r'[.．]' + suffix
        tail = r'\(' + name + r'\)[•·.]\(' + suffix + r'\)'
        # 문장 안 광고의 첫 장식 한 글자부터 사이트 표기 끝까지만 지운다. 인접한 인용부호와 말줄임표는 보존한다.
        # 광고의 앞쪽 도메인 대신 장식된 사이트 이름만 붙는 변형도 있다.
        brand=(r'中.{0,3}文.{0,3}看，看.{0,3}中.{0,3}文' if domain=='zwkan.cc'
               else r'磨.{0,3}铁.{0,3}小.{0,3}说')
        short=(r'[^一-龥\s，。！？、“”‘’…()\[\]][(（]\[?'+brand+r'\]?[)）]'
               r'.{0,65}?看最新章节.{0,5}?完整章节.{0,5}?'+tail)
        inline=(r'[^一-龥\s，。！？、“”‘’…()\[\]](?:[（(][^()\n]{1,32}[)）][^一-龥\s，。！？、“”‘’…]{0,2})?'
                r'[(\[]{1,3}'+host+r'[)\]]{1,3}.{0,65}?看最新章节.{0,5}?完整章节.{0,5}?'+tail)
        cleaned=[]
        for line in text.splitlines():
            if re.fullmatch(r'(?:.{1,90}提醒您[：:])?本章未完，点下一页继续阅读。>*',line):
                continue
            if re.fullmatch(tail,line) or re.fullmatch(r'《.+?》[,，](?:牢记网址|记住网址|本文网址)[:：](?:www\.)?zwkan\.cc',line):
                continue
            if re.search(tail,line) and not re.search(host,line):
                line=re.sub(short,'',line)
            if re.search(host,line):
                # 사이트가 문단 사이에 무작위로 삽입하는 ‘작가 알림’과 ‘도메인 안내’다.
                if ('完整章节' in line and '看最新章节' in line and
                        not re.search(tail,line) and re.fullmatch(r'.{0,250}完整章节.{0,3}',line)):
                    continue
                line=re.sub(inline,'',line)
            line=re.sub(r'(?<=[，。！？：；、”’]) +(?=[一-龥“‘])','',line)
            if re.search(name,line) or '下一页继续阅读' in line or '完整章节' in line and '看最新章节' in line:
                raise ValueError('회차 안에서 본문과 사이트 안내를 구분하지 못했습니다.')
            cleaned.append(line)
        # 빠진 사이트 안내 문단 수에 따라 같은 회차의 줄 간격이 바뀌지 않게 한다.
        text=re.sub(r'\n{3,}', '\n\n', '\n'.join(cleaned))
    return text.strip()


def _latest_mobile(page):
    labels={plain_text(a) for a in matching(page.root.nodes(),'a')}
    return '想看更多，请求更新' in labels and not labels.intersection(('下一章','下一页'))


def _mobile_ending(page,text,confirm):
    if not _latest_mobile(page):
        return text
    # 최신 회차 아래에만 추가되는 작가의 다른 책 광고다. 소개의 시작·끝, 실제 다른 작품 링크를 모두 확인한다.
    before,_,tail=text.rpartition('\n')
    titles=list(matching(locate(page,'div#nr1').nodes(),'a'))
    mark=re.search(r'(?m)^[^\n]{1,55}向你推荐[他她]的其他作品[：:]\s*$',before)
    if (mark and before[:mark.start()].strip() and before.rstrip().endswith('希望你也喜欢')
            and any(re.fullmatch(r'https://m[.]hwtxt[.]com/\d+_\d+/',a.attrs.get('href','')) for a in titles)):
        return before[:mark.start()].rstrip()
    # 공유 안내 문구는 매번 바뀐다. 확인한 문구면 추가 요청이 필요 없다.
    if not before.strip() or not 5<=len(tail)<=64:
        return text
    if re.fullmatch(
            r'(?:你的朋友正在书荒，快去帮帮他吧|你身边有不少朋友还没看到本章呢，快去给他们剧透吧|'
            r'恭喜你可以去书友们那里给他们剧透了，他们一定会“羡慕嫉妒恨”的|'
            r'你怎么这么“好看”，你的颜值已经爆表，快去书友群里炫耀吧|'
            r'听说看这本书的人都是很幸运的，分享后你的运气会更棒|'
            r'听说和异性朋友讨论本书情节的，很容易发展成恋人哦)[！!。]?',tail.strip()):
        return before.rstrip()
    # 마지막 한 줄만 달라지고 제목과 앞의 본문 전체가 같을 때만 제외한다. 불확실하면 원문을 보존한다.
    if confirm and len(before.strip())>=80:
        other=confirm()
        if (other and _latest_mobile(other) and locate(other,'div#nr1')
                and plain_text(locate(page,'h1'))==plain_text(locate(other,'h1'))):
            prefix,_,tip=chapter_text(locate(other,'div#nr1')).rpartition('\n')
            if prefix==before and 5<=len(tip)<=64 and tip!=tail:
                return before.rstrip()
    return text


def _mobile_parts(page,base,n,text,confirm=None):
    # 원문에 적힌 정적 다음 쪽 주소만 읽는다. 임의 스크립트는 실행하지 않으며 회차 변경은 거절한다.
    parts=[]
    more=False
    for line in text.splitlines():
        if re.fullmatch(r'《[^\n]+》[,，]牢记网址[:：]m[.]hwtxt[.]com',line.strip()):
            continue
        if re.fullmatch(r'本章未完，点下一页继续阅读。>*',line.strip()):
            more=True
            continue
        parts.append(line)
    notes={ref for node in matching(page.root.nodes(),'script')
           for script in node.children if isinstance(script,str)
           for ref in re.findall(r'(?m)^\s*//next_page_ye\s*=\s*"([^"\s]+)"\s*;',script)}
    more_link=any(plain_text(a)=='下一页' for a in matching(page.root.nodes(),'a'))
    expected=base+'?page='+str(n+1)
    if more or more_link or notes:
        if not (more and more_link and len(notes)==1 and
                next(iter(notes)) in (expected,expected.replace('https://','http://',1))):
            raise ValueError('분할 회차의 다음 쪽과 본문 표시가 일치하지 않습니다.')
        return '\n'.join(parts).strip(),{expected}
    return _mobile_ending(page,'\n'.join(parts).strip(),confirm),set()


def article_text(domain, text, mark):
    """공개 문서에 명시된 상·하단 쪽 번호로 같은 회차가 모두 이어졌는지 확인한다."""
    if domain not in ARTICLES and domain not in ('xbiquge.info','bxwx9.org','ibiquku.com'):
        return text
    markers=list(re.finditer(r'(?m)^[ \t　]*第[（(]([1-9]\d?)/([1-9]\d?)[)）]页[ \t　]*$',text))
    if not markers:
        return text
    total=int(markers[0][2])
    if total>24 or len(markers)!=2*total:
        raise ValueError('표시된 본문 쪽 수와 읽은 쪽 수가 다릅니다.')
    parts=[]
    end=0
    for i in range(total):
        first,last=markers[2*i:2*i+2]
        part=text[first.end():last.start()].strip()
        if (text[end:first.start()].strip() or not part or first.groups()!=last.groups()
                or int(first[1])!=i+1 or int(first[2])!=total):
            raise ValueError('회차의 본문 쪽 번호가 순서대로 이어지지 않습니다.')
        parts.append(part)
        end=last.end()
    if text[end:].strip():
        raise ValueError('마지막 쪽 표시 뒤에 다른 본문이 있습니다.')
    if domain=='d8zw.com' and total>=2:
        # 3쪽에 걸쳐 50문단이 8번씩 되풀이된 사례. 쪽 경계를 넘어 마지막까지 정확히
        # 3번 이상 되풀이되는 긴 구간만 한 벌 남긴다. 일반 대사와 단일 문단 반복은 유지한다.
        rows=[row for part in parts for row in part.splitlines() if row.strip()]
        last_count=sum(bool(s.strip()) for s in parts[-1].splitlines())
        for width in range(12,min(128,len(rows)//3)+1):
            block=rows[-width:]
            if block!=rows[-2*width:-width] or len(set(block))<10 or sum(map(len,block))<450:
                continue
            start=len(rows)-2*width
            while start>=width and rows[start-width:start]==block:
                start-=width
            if start<len(rows)-last_count and len(rows)-start>=3*width:
                mark('원문 끝의 반복 구간 정리 · 원문 대조 권장')
                return '\n\n'.join(rows[:start+width])
    return '\n\n'.join(parts)


def _chapter_body(parts,domain):
    if domain not in ('m.hwtxt.com','m.xncwxw.net'):
        return '\n\n'.join(parts)
    # 모바일 페이지가 한 단어를 두 쪽으로 나눌 수 있다. 문장부호로 끝난 문단의 줄바꿈은 보존한다.
    result=[parts[0]]
    for left,right in zip(parts,parts[1:]):
        if not (re.search(r'[一-鿿]$',left) and re.match(r'[一-鿿，。、！？；：”’]',right)):
            result.append('\n\n')
        result.append(right)
    return ''.join(result)


def read_chapter(work,chapter,key,confirm=None):
    d=work.domain
    base=chapter.url
    match=re.fullmatch(ROUTES[d].episode,urlsplit(base).path)
    if not match or match[1]!=key or not local(base,d) or '?' in base or chapter.id!=cs._chapter(base,'',0).id:
        raise ValueError('선택한 회차와 작품 주소가 일치하지 않습니다.')
    url=base
    parts=[]
    total=None
    for n in range(1,25):
        page=_document(d,url)
        selector={'95kxs.net':'div.atitle','wkzw.org':'h1.title'}.get(d,'h1')
        # 두 사이트는 h1에 작품명을, 본문 바로 위 링크에 회차명을 표시한다.
        if d in ('truyenfull.live','truyenyy.mobi'):
            selector='a.chapter-title'
        heading=ss.normalized(plain_text(locate(page,selector)))
        if d=='sjks88.com':
            heading=heading.removeprefix(work.title+' ')
        if d=='m.xncwxw.net':
            # 탭 제목이나 h1은 작품명이다. 본문 바로 위에서 회차명과 분할 쪽 번호를 함께 대조한다.
            if ss.title_key(heading)!=ss.title_key(work.title):
                raise ValueError('회차 페이지가 다른 작품입니다.')
            label=ss.normalized(plain_text(locate(page,'div#nr_title')))
            split=re.fullmatch(r'(.+?)\(第(\d+)/(\d+)页\)',label)
            if not split:
                raise ValueError('회차 이름이나 쪽 번호를 확인할 수 없습니다.')
            heading=split[1]+'('+split[2]+'/'+split[3]+')'
        if d=='qbtr.cc':
            number=urlsplit(base).path.rsplit('/',1)[-1].split('.')[0]
            if heading==work.title+' 第'+number+'章' and chapter.title=='第'+number+'节':
                heading=chapter.title
        if d in ARTICLES:
            heading=heading.removesuffix('-《'+work.title+'》')
        if d=='m.hwtxt.com':
            heading=heading.removesuffix(' '+work.title).strip()
        if d=='sudugu.cc':
            heading=heading.removeprefix(work.title+' > ')
        count=re.search(r'[（(](\d+)\s*/\s*(\d+)[）)]$',heading)
        # 思兔阅读에서 목차와 본문에 똑같이 적힌 (2/2)는 독립 회차의 부제일 수 있다.
        # 실제로 이어 읽을 쪽이 있거나 제목이 다르면 아래의 순서·주소 검증을 그대로 거친다.
        targets={a for a,t in _links(page.root,url) if t in ('下一页','下一頁','下页','下頁')}
        if d in ARTICLES:
            # ‘다음 장’으로 표시해도 같은 회차의 _2.html 등으로 이어지는 경우가 있다.
            # 다른 회차, 작품 소개, 번호가 건너뛴 페이지는 이어 붙이지 않는다.
            next_link=page.find(id='next')
            target=urljoin(url,next_link.attrs.get('href') or '') if next_link else ''
            if target.startswith(base.removesuffix('.html')+'_'):
                targets.add(target)
        if count and not (d=='sto66.com' and n==1 and not targets and heading==ss.normalized(chapter.title)):
            total=total or int(count[2])
            if int(count[1])!=n or int(count[2])!=total or n>total:
                raise ValueError('회차의 페이지 순서가 다릅니다.')
            heading=heading[:count.start()].strip()
        if ss.title_key(heading)!=ss.title_key(chapter.title):
            raise ValueError('목차와 본문의 회차 제목이 다릅니다.')
        text=_body(page,d,bool(targets))
        if d=='m.hwtxt.com':
            text,targets=_mobile_parts(page,base,n,text,confirm)
        if d=='xbiquge345.com':
            # 한 HTML에 여러 쪽이 합쳐져 있다. 같은 회차 제목과 전체 쪽 순서를 확인하고 안내만 걷어낸다.
            marker=r'(?:（本章未完，请点击下一页继续阅读）)?([^\n]{1,160}?)\(第(\d+)/(\d+)页\)'
            pages=list(re.finditer('^'+marker+'$',text,re.M))
            if pages:
                if any(ss.title_key(m[1])!=ss.title_key(heading) or int(m[2])!=k or int(m[3])!=len(pages)
                       for k,m in enumerate(pages,1)):
                    raise ValueError('회차의 페이지 순서를 확인하지 못했습니다.')
                text=re.sub('^'+marker+'$', '',text,flags=re.M).strip()
        if d=='biquge78.cc':
            # 이 사이트의 일부 문장 부호는 HTML에서 두 번 이스케이프되어 있다.
            text=text.replace('&#039;',"'").replace('&quot;','"')
            text=re.sub(r'\n+&gt;\s*$', '',text)
        # 같은 페이지의 반복과 이전 쪽 끝 문단이 새 쪽에 다시 붙는 현상을 구별한다.
        if parts and len(last:=parts[-1].splitlines()[-1].strip())>=40 and last==text.split('\n',1)[0].strip():
            raise ValueError('페이지 경계에서 같은 문단이 중복됩니다.')
        if not text or text in parts:
            raise ValueError('회차가 비어 있거나 같은 페이지가 반복됩니다.')
        parts.append(text)
        # 다른 회차의 ‘다음 장’은 따라가지 않는다. 현재 회차의 실제 다음 쪽 링크만 허용한다.
        if d=='95kxs.net' and targets:
            # 이 출처의 ‘다음 페이지’는 다른 회차를 가리키기도 한다. 마지막 회차는 작품 소개로 돌아간다.
            targets={v for v in targets if v!=work.url and not (v!=base and local(v,d) and
                     (hit:=re.fullmatch(ROUTES[d].episode,urlsplit(v).path)) and hit[1]==key)}
        if not targets:
            if total and n!=total or re.search(r'本章未完|下[一页頁]+继续阅读',text[-160:]):
                raise ValueError('마지막 페이지까지 읽지 못했습니다.')
            title,body=validate_episode(chapter,heading,_chapter_body(parts,d))
            return dict(title=title,text=body)
        expected=re.sub(r'(?=\.s?html$)','_'+str(n+1),base)
        if d=='m.hwtxt.com':
            expected=base+'?page='+str(n+1)
        if targets!={expected} or expected==base:
            raise ValueError('본문이 같은 회차의 다음 페이지로 이어지지 않습니다.')
        url=expected
    raise ValueError('회차 페이지 수를 확인하세요.')


def dispatch(item,confirm=None):
    d=item['domain']
    action=item['action']
    if action=='search':
        return search(d,item['query'])
    fields=dict(item['work'])
    latest=fields.pop('latest',None) if d=='xsw.tw' else None
    work=ss.Work(**fields)
    key=_key(d,work.url)
    if not key or work.domain!=d or not (ROUTES[d].body or action=='open' and d in ('bilinovel.net','xsw.tw')):
        raise ValueError('해당 출처의 원문 작품 페이지에서 확인하세요.')
    if action=='open':
        return overview(work,key,latest)
    if action=='more':
        return _next(work,key,item['cursor'],item['offset'],item.get('previous'))
    if action=='chapter':
        return read_chapter(work,cs.Chapter(**item['chapter']),key,confirm)
    raise ValueError('지원하지 않는 읽기 방식입니다.')
