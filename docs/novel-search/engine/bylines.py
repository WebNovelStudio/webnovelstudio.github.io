"""동명 작품의 작가를 혼동하지 않도록 제목 대신 같은 출처의 작품 주소를 대조한다."""
import json
import re
from html import unescape
from urllib.parse import urljoin, urlsplit
from public_documents import Page, locate, matching, plain_text
import search_sources as ss


# 이 출처는 Worker가 작품 소개의 작가 필드만 허용하며 파일이나 본문을 반환하지 않는다.
LINK_ONLY={'jpxs123.com','zei8.vip','jingjiaoba.com','m.hwtxt.com'}
INDEX_ONLY={'ttks.tw','uukanshu.cc'}

_LABEL = re.compile(r'^(?:作\s*者|作\s*家|作\s*者名|Author|Writer|Tác giả|작가)\s*[:：]\s*', re.I)


def _name(raw):
    if not isinstance(raw,str):
        return ''
    value=_LABEL.sub('',ss.normalized(raw or '')).strip()
    if (not value or len(value)>160 or re.search(r'[<>\ufffd]|https?://',value)
            or re.fullmatch(r'\d[\d.,]*\s*(?:chương|chapters?|회|章)|作者|Author|Tác giả|佚名|未知|无名氏|無名氏|不详|不詳|unknown|n/a|[-—]+',value,re.I)):
        return ''
    return value


def _unique(names):
    distinct={name for text in names if (name:=_name(text))}
    return distinct.pop() if len(distinct)==1 else ''


def _key(url):
    try:
        u=urlsplit(url)
        if u.scheme in ('http','https') and u.hostname and not (u.username or u.password or u.port):
            return (u.hostname.removeprefix('www.'),u.path.rstrip('/'),u.query)
    except ValueError:
        pass
    return None


def _author_link(node):
    href=node.attrs.get('href') or ''
    return node.tag=='a' and re.search(r'(?:^|/)(?:authors?|tac-gia|writer|zuozhe)/|[?&]author=',href,re.I)


def _row_name(anchor,domain):
    # 제목 가까이의 단일 행만 본다. 표 전체나 옆 작품의 저자를 가져오지 않는다.
    box=anchor.parent
    if not box:
        return ''
    if domain=='6ksu.app' and anchor.has_class('mini'):
        return _unique(plain_text(n).split(' · ')[0] for n in matching(anchor.nodes(),'div.m.muted'))
    if domain=='ttks.tw' and box.tag=='li' and box.parent and box.parent.tag=='ul':
        return _unique(plain_text(n) for n in matching(box.parent.nodes(),'li') if _LABEL.match(plain_text(n)))
    if domain=='m.hwtxt.com' and box.tag=='dt':
        return _unique(plain_text(n) for n in matching(box.nodes(),'span'))
    if domain=='sto66.com' and box.tag=='dt':
        return _unique(plain_text(n) for n in matching(box.nodes(),'a')
                       if (n.attrs.get('aria-label') or '').startswith('搜索作者'))
    if domain=='qbtr.cc' and box.tag=='h3' and box.parent:
        return _unique(n.children[0] for n in matching(box.parent.nodes(),'div.booknews') if n.children)
    for _ in range(6):
        if not box or box.tag in ('ul','table','main','body','html'):
            break
        if (box.tag in ('li','dl','tr','article') or
                any(box.has_class(k) for k in ('novel-item','title','margin0h5','library-card-body','bookinfo','bk','row')) or
                (domain=='piaotian.cc' and box.has_class('search-info')) or
                (anchor.parent.tag=='h3' and anchor.parent.has_class('truyen-title') and box.tag=='div')):
            break
        box=box.parent
    else:
        return ''
    if not box or box.tag in ('table','main','body','html') or (box.tag=='ul' and domain!='piaotian.cc'):
        return ''
    fields=[]
    for n in box.nodes():
        # 일부 사이트의 author 클래스는 조회수·갱신 날짜에도 사용된다.
        if n.has_class('author') and re.match(r'^(?:字數|字数|阅读量|更新到|更新|状态|狀態|分類|分类)[：:]',plain_text(n)):
            continue
        if (n.attrs.get('itemprop')=='author' or _author_link(n) or
            any(n.has_class(k) for k in ('author','zuo','book-author','novel-item-author','library-card-author')) or
            (domain=='tw.fxnzw.com' and n.tag=='a' and (n.attrs.get('href') or '').startswith('/fxnlist/')) or
            (domain=='xbookcn.app' and n.tag=='p' and n.has_class('mt-0.5') and n.has_class('truncate'))):
            fields.append(plain_text(n))
        elif n.tag in ('span','li','dd','p','td') and n.children and isinstance(n.children[0],str):
            if _LABEL.match(n.children[0].lstrip()):
                fields.append(plain_text(n))
    return _unique(fields)


def _meta(page):
    return _name(page.meta('og:novel:author') or page.meta('book:author') or page.meta('novel:author'))


def profile_author(domain,page):
    # 직접 주소로 연 경우에도 작품 정보의 명시적인 작가 표기만 사용한다.
    if domain=='xsw.tw':
        return _name(plain_text(locate(page,'h1')).partition('作者：')[2])
    selector={'sjks88.com':'div.autor2','m.xncwxw.net':'p.p1'}.get(domain)
    if not selector:
        return ''
    return _unique(plain_text(n) for n in matching(page.root.nodes(),selector) if _LABEL.match(plain_text(n)))


def _book(domain,raw,address=''):
    # 작품별 메타데이터를 우선한다. 'meta author'는 사이트 운영자일 수 있다.
    head=Page(raw[:65536].split('</head>',1)[0])
    name=_meta(head)
    if name or (domain in INDEX_ONLY and head.meta('og:novel:author')):
        return name
    # 목차 아래의 추천 목록에 다른 작품의 저자가 포함되는 경우를 피한다.
    page=Page(raw[:240000])
    if name:=profile_author(domain,page):
        return name
    # 관련 작품과 본작을 섞지 않도록 최상위 Book의 author만 읽는다. 사이트 스크립트는 실행하지 않는다.
    # JSON-LD를 배열이나 @graph로 묶는 출처도 있다. 다른 작품 주소는 제외한다.
    credits=[]
    for n in matching(page.root.nodes(),'script'):
        if n.attrs.get('type')!='application/ld+json':
            continue
        try:
            data=json.loads(''.join(x for x in n.children if isinstance(x,str)))
        except (ValueError,RecursionError):
            continue
        items=data.get('@graph',[data]) if isinstance(data,dict) else data
        if not isinstance(items,list):
            continue
        for item in items:
            if not isinstance(item,dict) or item.get('@type') not in ('Book','Novel','CreativeWorkSeries'):
                continue
            ref=item.get('url')
            if address and ref:
                try:
                    if not isinstance(ref,str) or _key(urljoin(address,ref))!=_key(address):
                        continue
                except ValueError:
                    continue
            author=item.get('author')
            authors=author if isinstance(author,list) else [author]
            names=[_name(a.get('name') if isinstance(a,dict) else a) for a in authors]
            credits.append(', '.join(dict.fromkeys(filter(None,names))))
    if name:=_unique(credits):
        return name
    if domain=='bqgnovels.com':
        return _unique(plain_text(n) for n in matching(page.root.nodes(),'p.author'))
    if domain=='6ksu.app':
        return _unique(plain_text(n) for n in matching(page.root.nodes(),'span') if _LABEL.match(plain_text(n)))
    if domain in ('novelfull.net','freewebnovel.net'):
        # 일부 영문 출처는 같은 작가의 영문명과 원문명을 개별 링크로 표기한다.
        return ', '.join(dict.fromkeys(name for n in page.root.nodes() if n.has_class('a1') and
                                      _author_link(n) and (name:=_name(plain_text(n)))))[:160]
    names=[]
    for n in page.root.nodes():
        if n.attrs.get('itemprop')=='author' or _author_link(n):
            names.append(n.attrs.get('content') or plain_text(n))
    return _unique(names)


def fill(domain,works,documents):
    """검색에 이미 사용한 HTML만 다시 대조한다. 작품을 더 조회하는 일은 화면에 보일 때까지 미룬다."""
    for work in works:
        if work.get('author'):
            work['author']=_name(work['author'])
    missing={_key(w['url']):w for w in works if not w.get('author') and _key(w['url'])}
    inspected=set()
    for address,raw in documents:
        if not missing:
            break
        key=_key(address)
        if key in missing:
            inspected.add(key)
            name=_book(domain,raw,address)
            if name:
                missing.pop(key)['author']=name
            continue
        if '<a ' not in raw or '<urlset' in raw:
            continue
        page=Page(raw)
        # 검색 주소를 유지한 채 단일 작품 화면을 돌려주는 사이트가 있다.
        canonical=_key(page.meta('og:url'))
        if canonical in missing and (name:=_meta(page)):
            missing.pop(canonical)['author']=name
        for anchor in matching(page.root.nodes(),'a'):
            ref=anchor.attrs.get('href')
            if not missing:
                break
            if not ref:
                continue
            try:
                key=_key(urljoin(address,ref))
            except ValueError:
                continue
            if key in missing and (name:=_row_name(anchor,domain)):
                missing.pop(key)['author']=name
    return [w['url'] for key,w in missing.items() if key not in inspected or domain in INDEX_ONLY]


def _index_author(domain,work,peers):
    # 단일 결과가 익명 목차로 이동하는 두 출처는 공개 목록을 한 번만 추가 대조한다.
    # 다른 출처의 필명은 검색어 후보로만 쓴다. 해당 사이트에 같은 작품 주소·제목이 있어야 한다.
    title=ss.title_key(work['title'])
    if domain=='ttks.tw':
        term=work['title'][-2:] if len(title)>2 else ''
    else:
        term=next((author for name,author in peers if ss.title_key(name)==title
                   and _name(author) and re.fullmatch(r'[一-鿿A-Za-z0-9_·]{2,32}',author)), '')
    if not term or not title:
        return ''
    url,form=ss.PROFILES[domain].search_request(term)
    raw,address=ss._read(url,domain,data=form,authorize=lambda addr:ss._authorize_search(addr,domain))
    if _key(address)==_key(work['url']):
        return _meta(Page(raw[:65536]))
    page=Page(raw)
    return _unique(_row_name(a,domain) for a in matching(page.root.nodes(),'a')
                   if ss.title_key(plain_text(a))==title and
                   _key(urljoin(address,a.attrs.get('href') or ''))==_key(work['url']))


def lookup(domain,work,peers=()):
    import mirror_reader as mirrors
    # 출처가 허용한 작품 소개 주소 하나만 사용한다. 본문과 링크 전용 출처는 요청하지 않는다.
    url=work['url']
    if work.get('domain')!=domain:
        return ''
    if domain in mirrors.ROUTES:
        if (not mirrors.ROUTES[domain].body and domain not in LINK_ONLY and domain not in mirrors.CATALOGS) or not mirrors._key(domain,url):
            return ''
    elif domain in ss.OFFICIAL or ss._work_url(url,domain)!=url:
        return ''
    if not ss._belongs(url,domain):
        return ''
    if domain in INDEX_ONLY:
        return _index_author(domain,work,peers)
    profile=ss.PROFILES.get(domain)
    encoding=profile.encoding if profile else 'gb18030' if domain in ('qbtr.cc','wkzw.org','jpxs123.com') else 'utf-8'
    raw,final=ss._read(url,domain,encoding=encoding,limit=4194304,authorize=lambda addr:ss._authorize_search(addr,domain))
    if _key(final)!=_key(url):
        return ''
    return _name(unescape(raw)) if domain in LINK_ONLY else _book(domain,raw,final)
