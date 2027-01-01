"""웹 0.8.9. 실제 문서에서 확인한 작품·목차·회차 주소를 한 작품 번호에 묶는다."""
from dataclasses import dataclass
import re
from urllib.parse import urlsplit


@dataclass(frozen=True)
class Route:
    book: str
    contents: str
    episode: str
    listing: str
    body: str
    search: str = ''
    field: str = ''
    extra: tuple = ()
    pages: str = ''
    prefix: str = 'www.'

    # id는 작품 링크에서 검증한 키다. 새 회차 URL은 절대로 번호로 추측하지 않는다.
    def key(self, path):
        for pattern in (self.book, self.contents):
            hit = re.fullmatch(pattern, path)
            if hit:
                return hit[1]
        return None


# 검색 결과가 목차로 이어지고 사이트 첫 화면은 작품 소개로 이어지는 여섯 곳.
FAMILY = {
    '88xiaoshuo.net': (r'/book/(\d+)/index\.html', r'/Partlist/(\d+)/', 'shtml'),
    'ipaoshuba.net': (r'/Book/(\d+)/', r'/Partlist/(\d+)/', 'shtml'),
    'i25zw.com': (r'/book/(\d+)\.html', r'/(\d+)/', 'html'),
    'ilwxs.com': (r'/info-(\d+)\.html', r'/shu/(\d+)/', 'html'),
    'tushumi.cc': (r'/info-(\d+)\.html', r'/shu/(\d+)/', 'html'),
    'ttshu8.com': (r'/info/(\d+)\.html', r'/book/(\d+)/', 'html'),
}
ROUTES = {
    d: Route(book, toc, toc + r'\d+\.' + ext, 'div#list', 'div#content',
             '/search.html', 'searchkey', (('searchtype','all'),))
    for d,(book,toc,ext) in FAMILY.items()
}
ARTICLES = {'d8zw.com': r'/(\d+/\d+)/', 'jpshu.com': r'/shu(\d+)/',
            'yunxuange.com': r'/files/article/html/(\d+/\d+)/'}
for _d, _prefix in ARTICLES.items():
    ROUTES[_d] = Route(_prefix, _prefix, _prefix + r'\d+\.html', 'div.book_list2',
                       'article.font_max', '/search.php?q={query}', pages='index')
ARTICLES['biqu520.com'] = r'/(\d+/\d+)/'
ROUTES.update({
    'biqu520.com': Route(r'/(\d+/\d+)/',r'/(\d+/\d+)/',r'/(\d+/\d+)/\d+\.html',
        'div.book_list2','article.font_max','/search.php?q={query}',pages='index'),
    'biquge78.cc': Route(r'/go/(\d+)/',r'/go/(\d+)/',r'/go/(\d+)/\d+\.html',
        'div#list-chapterAll','div#rtext','/search/','searchkey'),
    'xbiquge345.com': Route(r'/book/(\d+)/',r'/book/(\d+)/',r'/chapter/(\d+)/\d+\.html',
        'ul.info','div#txt','/s.php','s',(('type','articlename'),('submit',''))),
    'bqgnovels.com': Route(r'/book/(\d+)',r'/book/(\d+)',r'/book/(\d+)/\d+',
        'div.v-list.list','div.text',pages='sort'),
    'aoyedown.com': Route(r'/txt/(\d+)\.html',r'/txt/(\d+)\.html','','',''),
    'zei8.vip': Route(r'/txt/(\d+)\.html',r'/txt/(\d+)\.html','','',''),
    'jingjiaoba.com': Route(r'/(\d+)\.html',r'/(\d+)\.html','','',''),
    'qbtr.cc': Route(r'/([a-z0-9_]+/\d+)\.html',r'/([a-z0-9_]+/\d+)\.html',
        r'/([a-z0-9_]+/\d+)/\d+\.html','div.book_list','div.read_chapterDetail',
        '/e/search/index.php','keyboard',(('show','title'),('classid','0'))),
    # 문자 손상이 관찰된 출처는 원문 페이지로만 연결한다.
    'jpxs123.com': Route(r'/([a-z0-9_]+/\d+)\.html',r'/([a-z0-9_]+/\d+)\.html',
        '','','','/e/search/indexsearch.php','keyboard',(('show','fantitle'),('classid','0'))),
    '95kxs.net': Route(r'/info/(\d+/\d+)\.html',r'/info/(\d+/\d+)\.html',
        r'/reader/(\d+/\d+)/\d+\.html','dl.index','div#acontent'),
    'wkzw.org': Route(r'/book/(\d+)/',r'/book/(\d+)/',r'/book/(\d+)/\d+\.html',
        'ul#section-list','div#content','/modules/article/search.php','searchkey'),
    'sto66.com': Route(r'/book/([a-zA-Z0-9]{10,40})\.html',r'/chapter/([a-zA-Z0-9]{10,40})\.html',
        r'/chapter/([a-zA-Z0-9]{10,40})/[a-zA-Z0-9]{10,40}\.html','div#allchapter','div#content',pages='sto'),
    'biquge678.com': Route(r'/book/(\d+)/',r'/newbook/(\d+)/',r'/chapter/(\d+)/\d+\.html','ul.info','div#txt'),
    'chunbaiwuya.com': Route(r'/wuya/(\d+)/',r'/wuya/(\d+)/',r'/wuya/(\d+)/\d+\.html',
        'div#list-chapterAll','div#rtext','/search/','searchkey'),
    'deqixss.com': Route(r'/books/(\d+)/',r'/books/(\d+)/',r'/books/(\d+)/\d+\.html',
        'div#list-chapterAll','div#rtext'),
    'hailangxiaoshuo.com': Route(r'/home/novel/index/id/(\d+)\.html',r'/home/novel/index/id/(\d+)\.html',
        r'/home/chapter/index/id/(\d+)/key/[a-zA-Z0-9]+\.html','section#hd-chapters',
        'div.reader-content','/home/search/index.html?keyword={query}',pages='query'),
    'motiexs.com': Route(r'/shu/(\d+)\.html',r'/shu/(\d+)/list\.html',r'/shu/(\d+)/\d+\.html',
        'div#readerlists','div#content'),
    'sto55.com': Route(r'/book/(\d+)/',r'/book/(\d+)/',r'/book/(\d+)/\d+\.html','div#allchapter',
        'div.readcotent','/search','searchkey',(('action','login'),), prefix=''),
    'sudugu.cc': Route(r'/(\d+)/',r'/(\d+)/',r'/(\d+)/\d+\.html','div#list','div.con',
        '/modules/article/search.php','searchkey',(('action','login'),('searchtype','articlename'))),
    'zwkan.cc': Route(r'/([a-z]+/[a-z0-9_-]+)/',r'/([a-z]+/[a-z0-9_-]+)/',
        r'/([a-z]+/[a-z0-9_-]+)/\d+\.html','div.book_list','div#htmlContent'),
    # 베트남어판은 제목 슬러그로 같은 작품인지 확인한다. 두 TruyenYY의 주소 형식이 다르다.
    'truyenfull.live': Route(r'/([a-z0-9-]+)/',r'/([a-z0-9-]+)/',r'/([a-z0-9-]+)/chuong-[a-z0-9-]+/',
        'div#list-chapter','div#chapter-c','/tim-kiem/?tukhoa={query}',pages='trang',prefix=''),
    'truyenyy.online': Route(r'/truyen/([a-z0-9-]+)',r'/truyen/([a-z0-9-]+)/muc-luc',
        r'/truyen/([a-z0-9-]+)/chuong-[0-9][a-z0-9-]*','main#noi-dung','div.reader-text',
        '/tim-kiem?q={query}',pages='muc-luc',prefix=''),
    'truyenyy.mobi': Route(r'/tieu-thuyet/([a-z0-9-]+)/',r'/tieu-thuyet/([a-z0-9-]+)/',
        r'/([a-z0-9-]+)/[0-9]+/','div#list-chapter','div#chapter-c','/?s={query}',pages='trang-query',prefix=''),
    # DocLN의 비로그인 문서에서는 회차의 본문을 확인할 수 없어 검색 결과만 연결한다.
    'docln.sbs': Route(r'/truyen/([0-9]+-[a-z0-9-]+)','','','','','/tim-kiem?keywords={query}',prefix=''),
    # 원제 검색과 공개 작품 주소만 검증했다. 목차·본문 요청은 하지 않는다.
    'sangtacviet.vip': Route(r'/truyen/([a-z0-9_-]{1,32}/[0-9]{1,3}/[0-9]{1,20})/',
        '', '', '', '', '/io/searchtp/searchBooks?find=&findinname={query}&tag=', prefix=''),
    # 전체 목차 자동 요청이 제한된 대만소설망은 공개 제목 검색과 외부 작품 링크만 지원한다.
    'twkan.com': Route(r'/book/([0-9]{1,12})\.html','','','','','/search','searchkey',(('searchtype','all'),),prefix=''),
    # 휴대폰독서망은 원문이 나눈 절, 신난재문학망은 작품별 전체 목차와 회차의 분할 쪽을 따른다.
    'sjks88.com': Route(r'/([A-Za-z][A-Za-z0-9]{0,19}/[0-9]{1,12})\.html',
        r'/([A-Za-z][A-Za-z0-9]{0,19}/[0-9]{1,12})\.html',
        r'/([A-Za-z][A-Za-z0-9]{0,19}/[0-9]{1,12})/[0-9]{1,8}\.html',
        'div.list','div.content','/e/search/indexsearch.php','keyboard',(('show','title'),('classid','0'))),
    'm.xncwxw.net': Route(r'/([0-9]{1,8}_[0-9]{1,12})/',r'/([0-9]{1,8}_[0-9]{1,12})/',
        r'/([0-9]{1,8}_[0-9]{1,12})/[0-9]{1,14}\.html','ul.p2','div#nr1',
        '/s.php','keyword',(('t','1'),),pages='xnc',prefix=''),
    # 공개 목차 전용 출처의 회차는 사용자가 원문에서 직접 연다.
    '69shuba.com': Route(r'/book/(\d+)\.htm',r'/book/(\d+)/',r'/txt/(\d+)/\d+','div#catalog','div.txtnav'),
    'bilinovel.net': Route(r'/novel/(\d+)\.html',r'/novel/(\d+)/catalog',
        r'/novel/(\d+)/\d+\.html','div#volumes',''),
    'xsw.tw': Route(r'/book/(\d+)\.html',r'/book/(\d+)/',r'/book/(\d+)/\d+\.html',
        'div.liebiao','','/modules/article/search.php','searchkey'),
    'ixdzs8.com': Route(r'/read/(\d+)/',r'/read/(\d+)/','','','',prefix=''),
    # 검색 카드에 공개된 작품 주소와 필명만 표시한다.
    'alicesw.com': Route(r'/books/([0-9]{1,12})','','','','','/search?q={query}&f=title'),
    # 화문 TXT의 최근 회차와 전체 목록을 구별하고 같은 회차의 공개 분할 페이지를 연결한다.
    'm.hwtxt.com': Route(r'/(\d+_\d+)/',r'/(\d+_\d+)/',r'/(\d+_\d+)/\d+\.html',
        'ul.chapter','div#nr1',pages='mobile',prefix=''),
})


def origin(domain):
    return 'https://' + ROUTES[domain].prefix + domain


def local(url, domain):
    if not isinstance(url,str) or not url.startswith(origin(domain)+'/') or len(url)>2048:
        return False
    try:
        return not re.search(r'[\s\\#]|(?:^|/)\.\.?(?:/|$)',url) and urlsplit(url).netloc==origin(domain)[8:]
    except ValueError:
        return False
