"""웹에서 확인한 공개 경로만 보완한다. 원본 0.8.8 모듈과 저장 파일 형식은 유지한다."""
from dataclasses import asdict, replace
from functools import lru_cache
from time import monotonic
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree
import re

import chapter_sources as cs
import search_sources as ss
import estar
from public_documents import Page, Element, chapter_text, locate, matching, plain_text

# 제목 검색이 닫힌 출처에는 검색 폼을 전송하지 않는다. 실제 공개 목록에서만 일치하는 제목을 찾는다.
LISTS = {'xiaoshuo.com.tw', 'ixunshu.net', 'trxs.cc', 'ixdzs.tw', 'novelfull.net'}
FALLBACK = {'etruyen.io', 'ixs7.com', 'xbiquge.info'}
ARTICLES = ss.PAGED_ARTICLES | {'xbiquge.info'}


@lru_cache(maxsize=16)
def _titles(domain, period):
    url = ss.SOURCE_ROWS[domain].get('home') or 'https://'+domain+'/'
    raw, final = cs.public_html(url, domain, encoding='gb18030' if domain == 'trxs.cc' else 'utf-8')
    titles = {}
    for a in matching(Page(raw).root.nodes(), 'a'):
        target = ss._work_url(urljoin(final, a.attrs.get('href') or ''), domain)
        if not target:
            continue
        name = ss.normalized(a.attrs.get('title') or plain_text(a))
        if name and len(name) <= 300 and name not in ('目录', '閱讀', '立即閱讀', '查看詳情', '详情'):
            titles.setdefault(target, name)
    if not titles:
        raise ValueError('사이트의 공개 작품 목록을 확인할 수 없습니다.')
    return titles


@lru_cache(maxsize=12)
def _feed(url, domain, period):
    raw, final = cs.public_html(url, domain)
    if final != url or '<!DOCTYPE' in raw.upper():
        raise ValueError('공개 작품 목록 주소 또는 형식이 변경되었습니다.')
    doc = ElementTree.fromstring(raw)
    if domain in ('ixdzs.tw','ixdzs8.com'):
        return [(row.findtext('link', ''), row.findtext('title', '').split('》',1)[0].lstrip('《'))
                for row in doc.findall('./channel/item')]
    return [(el.text or '', '') for el in doc.findall('./{*}url/{*}loc')]


def _public_matches(domain, query):
    cached = int(monotonic() // 600)
    titles = _titles(domain, cached)
    selected = {url:name for url,name in titles.items() if ss.matches(name, query)}
    if not selected and domain == 'ixdzs.tw':
        for url, name in _feed('https://ixdzs.tw/sitemap/rss.xml', domain, cached):
            if ss.matches(name, query) and (work := ss._work_url(url, domain)):
                selected.setdefault(work, name)
    # 검색 폼 대신 사이트가 공개한 작품별 영문 슬러그를 읽는다. 목차 주소나 외부 URL은 받지 않는다.
    if not selected and domain == 'novelfull.net' and re.search('[a-z]', query, re.I):
        for n in range(1, 10):
            rows = _feed(f'https://novelfull.net/sitemap-reviewed-{n}.xml', domain, int(monotonic()//3600))
            for url, _ in rows:
                slug = urlsplit(url).path[1:].removesuffix('.html').replace('-', ' ')
                if ss.matches(slug, query) and url.startswith('https://novelfull.net/') and ss._work_url(url, domain) == url:
                    selected.setdefault(url, slug.title())
            if len(selected) >= 20:
                break
    # 제목 외의 부가 정보가 포함된 카드에서는 작품 페이지가 확인한 제목만 쓴다.
    found = []
    for url, name in list(selected.items())[:20]:
        if domain in ('ixdzs.tw', 'ixs7.com', 'xiaoshuo.com.tw', 'ixunshu.net', 'novelfull.net'):
            if domain == 'novelfull.net':
                raw, final = cs.public_html(url, domain)
                heading = plain_text(locate(Page(raw), 'h1.tit'))
                if final == url and ss.matches(heading, query):
                    found.append(ss.Work(heading[:300], url, domain, '공개 작품 목록'))
            else:
                checked = ss._verified_public_work(url, domain, query, '공개 작품 목록')
                if checked:
                    found.append(checked)
        else:
            found.append(ss.Work(name[:300], url, domain, '공개 작품 목록'))
    return found


# 원문 표기는 유지한다. 제목 검색의 우선순위만 정하고 작품·회차 일치 검사는 바꾸지 않는다.
def title_rank(title, query):
    key, name = ss.title_key(query), ss.title_key(title)
    if not key:
        return 4
    if name == key:
        return 0
    if any(ss.title_key(tail) == key for tail in re.split(r'[:：﹕]', title)[1:]):
        return 1
    return 2 if name.startswith(key) else 3 if key in name else 4


def collect_titles(query, fetch, traditional=False, identity=lambda work: work.url):
    # 한 표기에만 있는 작품도 남긴다. 입력한 한자와 변환한 두 표기가 모두 다르면 원문도 보존한다.
    terms = [query]
    if re.search(r'[\u3400-\u9fff]', query):
        terms = list(dict.fromkeys((ss._localized_title(query, traditional),
                                    ss._localized_title(query, not traditional), query)))
    found, failure = {}, None
    for term in terms:
        try:
            rows = fetch(term)
        except ss.SourceBlocked:
            if not found:
                raise
            break
        except (OSError, ValueError, ss.HTTPException) as error:
            failure = error
            if getattr(error, 'code', None) in (401, 403, 429, 451):
                break
            continue
        for work in rows:
            k = identity(work)
            if k not in found or title_rank(work.title, query) < title_rank(found[k].title, query):
                found[k] = work
    if not found and failure:
        raise failure
    return sorted(found.values(), key=lambda work: title_rank(work.title, query))


def _direct_titles(query, domain):
    row = ss.SOURCE_ROWS[domain]
    script = ss.LANGUAGE_CODES.get(row.get('region'))
    profile = ss.PROFILES.get(domain)
    if (script not in ('zh-Hans', 'zh-Hant') or row.get('feed') or
            profile and profile.search == row.get('home')):
        return ss._direct_search(query, domain)
    return collect_titles(query, lambda term: ss._direct_search(term, domain), script == 'zh-Hant')


ss.direct_search = _direct_titles


def find(domain, query):
    limited = domain in LISTS
    if domain == estar.DOMAIN:
        works = estar.find(query)
    elif domain == 'www.quanben.io':
        works = ss.direct_search(query,domain)
    elif limited:
        works = _public_matches(domain, query)
    elif domain in FALLBACK:
        try:
            works = ss.direct_search(query, domain)
        except ss.SourceBlocked:
            raise
        except (ValueError, OSError) as error:
            works = _public_matches(domain, query)
            if not works:
                raise error
            limited = True
        if not works:
            works = _public_matches(domain, query)
            limited = True
    else:
        return None
    state = 'found' if works else 'empty'
    return dict(works=[asdict(w) for w in works], state=dict(
        outcome=('limited-' if limited else '')+state, direct_outcome=state,
        scope='catalog' if limited else 'site', direct='공개 작품 목록' if limited else '응답 받음'))


# 일부 0번 서가도 유효하다. 작품 번호와 회차 번호는 여전히 양수만 허용한다.
_belongs = ss._belongs
def _route(url, domain):
    if domain == ss.QISHU and url.startswith('https://qishuku.org/book/0_'):
        return bool(re.fullmatch(r'https://qishuku[.]org/book/0_[1-9][0-9]{0,10}/(?:[1-9][0-9]{0,11}(?:_[2-9]|_1[0-2])?[.]html)?', url))
    return _belongs(url, domain)


def _multi_volume(work, page, address):
    # 书阁에서 권마다 목록이 나뉜다. 합친 뒤 기존 순번·작품 URL·마지막 회 확인을 모두 수행한다.
    lists = list(matching(page.root.nodes(), 'ol.grid'))
    if len(lists) > 1:
        for other in lists[1:]:
            lists[0].children.extend(other.children)
    return _xbook(work, page, address)


def _long_catalog(work, info, address, cancel):
    # 飛翔鳥中文 장편의 실제 목차는 1만 회를 넘는다. 작품과 회차의 대응으로 누락·중복을 검사한다.
    profile = ss.PROFILES[work.domain]
    directory = cs._directory_link(info, profile, work, address)
    if address != work.url or not directory:
        raise ValueError('작품의 목차 주소를 확인하지 못했습니다.')
    page, final = cs._public_page(directory, work.domain, cancel=cancel)
    def pairs(doc, base):
        return [(urljoin(base, a.attrs['href']), ss.normalized(plain_text(a)))
                for a in matching(doc.root.nodes(), 'a') if a.attrs.get('href')]
    listings, links = pairs(page, final), pairs(info, address)
    if (final != directory or not cs._directory_route(profile, work, final)
            or not any(u == address and ss.title_key(t) == ss.title_key(work.title) for u,t in listings)
            or any(t in ('下一頁','下一页','末頁','末页','更多章節') for _,t in listings)):
        raise ValueError('원문과 전체 목차가 일치하지 않습니다.')
    entries = [(u,t) for u,t in listings if '/fxnread/' in urlsplit(u).path]
    starts = {u for u,t in links if t == '開始閱讀' and cs._chapter_route(work,u)}
    if (not 2 <= len(entries) <= 50001 or entries[0] != entries[-1]
            or entries[-1] not in links or starts != {entries[1][0]}):
        raise ValueError('목차의 첫 회차와 마지막 회차를 확인하지 못했습니다.')
    rows, prev = [], 0
    for url, title in entries[1:]:
        if not title or not cs._chapter_route(work, url):
            raise ValueError('작품과 일치하지 않는 회차입니다.')
        key = int(urlsplit(url).path.rsplit('_',1)[1][:-5])
        if key <= prev:
            raise ValueError('중복 회차나 목차 순서 오류를 확인했습니다.')
        prev = key
        rows.append(cs._chapter(url, title, len(rows)+1))
    return cs.Overview(work.title, work.author or info.meta('author'), work.summary or info.meta('description'),
                       tuple(rows), total=len(rows))


# FanFicFare와 Lightnovel Crawler의 NovelFull 본문 범위, ixdzs의 section 구분을
# 참고해 실제 공개 페이지에서 확인된 탐색 메뉴·공유 버튼·오류 신고 문단만 제외한다.
def _text(page, domain):
    if domain == 'ttks.tw':
        body = locate(page, 'div.content')
        if body:
            body.children = [c for c in body.children if isinstance(c, str) or not (
                c.tag == 'ins' or any(c.has_class(cls) for cls in ('div_feedback','social_share_frame','txtad')))]
    if domain == 'ixdzs.tw':
        article = locate(page, 'article.page-content')
        prose = list(matching(article.nodes(), 'section')) if article else []
        if len(prose) == 1:
            section = prose[0]
            section.children = [c for c in section.children if isinstance(c,str) or not c.has_class('abg')]
            return ss.normalized(plain_text(locate(page,'h1.page-d-name'))), chapter_text(section)
    if domain == 'yeutruyen.vn':
        article = locate(page, 'article.chapter-content')
        if article:
            # 텍스트 노드의 실제 줄바꿈을 먼저 분리해야 문단이 하나로 뭉치지 않는다.
            article.children = [item for child in article.children for item in (
                [Element('p',{},[line]) for line in child.splitlines()] if isinstance(child,str) else [child])]
    title, text = _chapter_text(page, domain)
    # 숫자로 표시한 본문 쪽 번호는 모든 쪽을 이은 뒤 mirror_reader.article_text가 검증한다.
    if domain == 'xiaoshuo.com.tw':
        text = re.sub(r'^一秒記住【棉花糖小說網[^】\n]{0,80}】，為您提供精彩小說閱讀。\s*', '', text)
    elif domain == 'ixunshu.net':
        text = re.sub(r'\n+爱寻书为广大书友们提供好看的网络小说全文免费在线阅读，[^\n]*\s+'
                      r'如果您觉得《[^\n]{1,180}》小说很精彩的话，[^\n]*\s+'
                      r'（\s*本书网址：https://ixunshu[.]net/xs/\d+\s*）\s*$', '', text)
    elif domain == 'mtlnovel.me':
        text = re.sub(r'\bUU reading www[.]uukanshu[.]\s*com\s*', '', text, flags=re.I)
    elif domain == 'etruyen.io':
        text = re.sub(r'(?m)^Đọc truyện full tại https?://etruyen[.]io/?[ \t]*$', '', text).strip()
    elif domain == 'ixs7.com':
        text = re.sub(r'\n+投推荐票上一章章节目录下一章加入书签返回书架\s*$', '', text).strip()
    elif domain == 'novelfull.com':
        text = re.sub(r'\n+If you find any errors \( ?Ads popup[^\n]*?as soon as possible[.]\s*$', '', text, flags=re.I)
    return title, text


def normalize_result(work):
    if work.domain in ARTICLES:
        # 원문 h1과 일치할 때만 [역사] 등의 분류를 버린다. 원래 제목의 대괄호는 보존한다.
        raw, final = cs.public_html(work.url, work.domain)
        if final != work.url:
            raise ValueError('작품의 목차 주소가 바뀌었습니다.')
        heading = ss.normalized(ss.PROFILES[work.domain].work_heading(Page(raw)))
        if heading and ss.title_key(heading) == ss.title_key(re.sub(r'^\[[^\]]{1,30}\]\s*','',work.title)):
            return replace(work, title=heading)
    return work


_xbook, _chapter_text = cs._xbook_overview, cs._chapter_text
cs._xbook_overview = _multi_volume
cs._fxn_overview = _long_catalog
cs._chapter_text = _text
ss.PROFILES[ss.QISHU] = replace(ss.PROFILES[ss.QISHU], work=r'/book/(?P<book>(?:0|[1-9][0-9]{0,5})_[1-9][0-9]{0,10})')
ss._belongs = cs._belongs = _route


def _numbered_catalog(work, page, address):
    # 奇书库의 권말 후기와 같은 번호의 서로 다른 회차를 보존한다. 링크 ID와 게시 총수로 검증한다.
    box = locate(page,'div#list')
    info = locate(page,'div#info')
    if not box or not info or address != work.url or cs._cove_canonical(page) != address:
        raise ValueError('작품과 전체 목차의 주소를 확인할 수 없습니다.')
    total, previous, rows = None, 0, []
    for node in box.nodes():
        if node.tag == 'dt':
            marker = re.search(r'全部章节目录[（(]共([1-9][0-9]{0,4})章[）)]$', ss.normalized(plain_text(node)))
            if marker:
                if total is not None:
                    raise ValueError('전체 목차가 중복됩니다.')
                total = int(marker[1])
        if not total or node.tag != 'a':
            continue
        label = ss.normalized(plain_text(node))
        url = urljoin(address, node.attrs.get('href') or '')
        if label == '点击展开更多章节' and url == address:
            continue
        if not label or not cs._chapter_route(work, url):
            raise ValueError('다른 작품 또는 잘못된 회차가 포함되어 있습니다.')
        number = int(urlsplit(url).path.rsplit('/',1)[1][:-5])
        if number <= previous:
            raise ValueError('중복 회차나 목차 순서 오류를 발견했습니다.')
        previous = number
        rows.append(cs._chapter(url, label, len(rows)+1))
    last = next((u for a in matching(info.nodes(),'a') if
                 cs._chapter_route(work,u:=urljoin(address, a.attrs.get('href') or ''))), None)
    if not rows or len(rows) != total or last != rows[-1].url:
        raise ValueError('전체 목차의 수 또는 마지막 회차가 일치하지 않습니다.')
    return cs.Overview(work.title, work.author or page.meta('og:novel:author'),
                       work.summary or page.meta('og:description'), tuple(rows), total=total)


cs._qishu_overview = _numbered_catalog
