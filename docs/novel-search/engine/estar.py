"""에브리스타 공개 HTML 전용. 로그인, 구매, 연령 제한 작품은 수집하지 않는다."""
import json
import re
from dataclasses import replace
from urllib.parse import quote

import chapter_sources as cs
import search_sources as ss
from chapter_integrity import validate_episode
from public_documents import Element, Page, chapter_text, locate, matching, plain_text, require_document_order

DOMAIN = 'estar.jp'
ROOT = 'https://estar.jp/novels'
BOOK = re.compile(r'https://estar[.]jp/novels/([1-9][0-9]{0,11})(?:/viewer(?:[?]page=[1-9][0-9]{0,5})?)?/?')
MALFORMED = '에브리스타의 공개 작품 정보를 확인할 수 없습니다.'


def _page(url):
    text, final = cs.public_html(url, DOMAIN)
    if final != url:
        raise ValueError('공개 작품 주소가 변경되었거나 로그인이 필요합니다.')
    return Page(text)


class PublicData:
    """페이지에 표시되는 작품과 목차만 참조한다. 스크립트 실행이나 전체 객체 복원은 하지 않는다."""
    def __init__(self, page):
        script = locate(page, 'script#__NUXT_DATA__')
        if not script or script.attrs.get('type') != 'application/json':
            raise ValueError(MALFORMED)
        self.rows = json.loads(''.join(part for part in script.children if isinstance(part, str)))
        if not isinstance(self.rows, list):
            raise ValueError(MALFORMED)
        self.data = self.get(self.at(0), 'data')

    def at(self, i):
        if type(i) is not int or not 0 <= i < len(self.rows):
            return None
        v = self.rows[i]
        if isinstance(v, list) and len(v) == 2 and v[0] in ('ShallowReactive', 'ModelNovel'):
            r = v[1]
            return self.rows[r] if type(r) is int and 0 <= r < len(self.rows) else None
        return v

    def get(self, obj, *fields):
        for key in fields:
            obj = self.at(obj.get(key)) if isinstance(obj, dict) else None
        return obj

    def records(self, obj, *fields):
        indexes = self.get(obj, *fields, 'nodes')
        if not isinstance(indexes, list):
            raise ValueError(MALFORMED)
        return [self.at(i) for i in indexes]

    def public(self, novel, detail=False):
        price = self.get(novel, 'workPrice', 'price')
        return (self.get(novel, 'status') == 'published'
                and self.get(novel, 'isRestricted') is False
                and (price == 0 or (not detail and price is None)))


def find(query):
    doc = PublicData(_page(ROOT + '?keyword=' + quote(query, safe='')))
    result = {}
    for novel in doc.records(doc.data, 'novels', 'novels'):
        number = doc.get(novel, 'workId')
        title = doc.get(novel, 'title')
        if (not doc.public(novel) or not isinstance(title, str) or not ss.matches(title, query)
                or not re.fullmatch(r'[1-9][0-9]{0,11}', str(number))):
            continue
        writer = doc.get(novel, 'user', 'nickname') or ''
        result[number] = ss.Work(title[:300], ROOT + '/' + str(number), DOMAIN,
                                 '공식 공개 검색', str(writer)[:300])
    return sorted(result.values(), key=lambda w: ss.title_key(w.title) != ss.title_key(query))


def _catalog(work, page, viewer=False):
    doc = PublicData(page)
    number = work.url.rsplit('/', 1)[-1]
    novel = doc.get(doc.data, 'novel_viewer' if viewer else 'novel_' + number, 'novel')
    get = doc.get
    if (str(get(novel, 'workId')) != number or not doc.public(novel, detail=True)
            or get(novel, 'isNovel') is not True):
        raise ValueError('비로그인 무료 공개를 확인할 수 없는 작품입니다.')
    title = get(novel, 'title')
    if not title or work.title and ss.title_key(work.title) != ss.title_key(title):
        raise ValueError('검색 결과와 원문 작품 제목이 다릅니다.')
    count = get(novel, 'publishedPageCount')
    episodes = doc.records(novel, 'episodes')
    if (not episodes or len(episodes) != get(novel, 'episodeCount') or
            type(count) is not int or not 1 <= count <= 100000):
        raise ValueError('에브리스타의 전체 공개 목차를 확인하지 못했습니다.')
    rows, starts = [], []
    for n, item in enumerate(episodes, 1):
        start, label = get(item, 'pageNo'), get(item, 'title') or f'{n}話'
        if (get(item, 'episodeNo') != n or type(start) is not int or not 1 <= start <= count
                or (start <= starts[-1] if starts else start != 1)):
            raise ValueError('공개 목차의 회차 또는 페이지가 누락됐습니다.')
        starts.append(start)
        rows.append(cs._chapter(f'{work.url}/viewer?page={start}', label[:300], n))
    return replace(work, title=title[:300], author=get(novel, 'user', 'nickname') or work.author,
                   summary=str(get(novel, 'description') or work.summary)[:12000]), tuple(rows), starts+[count+1]


def overview(work):
    work, rows, _ = _catalog(work, _page(work.url))
    return work, cs.Overview(work.title, work.author, work.summary, rows, total=len(rows))


def _paragraphs(body):
    # 뷰어는 줄바꿈을 CSS로 표시한다. 본문 속 원래 개행만 br로 바꿔 후리가나와 숨김 안내는 계속 제외한다.
    for node in list(body.nodes()):
        children = []
        for child in node.children:
            if not isinstance(child, str) or '\n' not in child:
                children.append(child)
                continue
            for i, line in enumerate(child.split('\n')):
                if i:
                    children.append(Element('br', {}, parent=node))
                children.append(line)
        node.children = children
    return chapter_text(body)


def read_page(work, chapter, cursor):
    # 긴 회차는 한 페이지씩 검증한다. 다음 페이지 요청 중에는 다른 출처의 저장도 계속된다.
    if not BOOK.fullmatch(work.url) or not re.fullmatch(re.escape(work.url)+r'/viewer[?]page=[1-9][0-9]{0,5}', chapter.url):
        raise ValueError('작품과 회차의 주소가 다릅니다.')
    start = int(chapter.url.split('=')[-1])
    part = start if cursor is None else cursor
    if type(part) is not int or not start <= part <= 100000:
        raise ValueError('페이지 번호를 확인하세요.')
    page = _page(f'{work.url}/viewer?page={part}')
    _, rows, starts = _catalog(work, page, viewer=True)
    n = chapter.number
    if (not 1 <= n <= len(rows) or rows[n-1] != chapter or part >= starts[n]
            or page.meta('og:url') != work.url
            or f'｜{part}ページ' not in plain_text(locate(page, 'title'))):
        raise ValueError('공개 페이지가 현재 작품의 회차와 일치하지 않습니다.')
    container = locate(page, 'div.mainBody')
    body = next(matching(container.nodes(), 'div.content'), None) if container else None
    # 별도 표지 페이지는 본문으로 저장하지 않고 다음 실제 본문과 한 회차로 묶는다.
    if body is None:
        cover = locate(page, 'h1.titleOnly.subject')
        if not (part == start and part+1 < starts[n] and container and cover
                and ss.normalized(plain_text(cover)) == ss.normalized(chapter.title)):
            raise ValueError('로그인 없이 읽을 수 있는 본문을 확인하지 못했습니다.')
        text = ''
    else:
        require_document_order(page, body)
        _, text = validate_episode(chapter, chapter.title, _paragraphs(body))
    return dict(title=chapter.title, text=text, nextPage=part+1 if part+1 < starts[n] else None)
