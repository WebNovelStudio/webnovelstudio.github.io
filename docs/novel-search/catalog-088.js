// 웹 검색기 0.8.9. PC 모드 0.8.8의 기존 모듈 경로를 유지하고 작품 링크 지원 여부를 따로 기록한다.
export const catalog = {
  "version": "0.8.9",
  "sites": [
    {
      "id": "xiaoshuo.com.tw",
      "name": "번체소설망",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.xiaoshuo.com.tw/",
      "searchTemplate": null,
      "hosts": [
        "www.xiaoshuo.com.tw",
        "xiaoshuo.com.tw"
      ],
      "route": "search",
      "note": "사이트가 공개한 추천·최신 목록 안에서 제목을 찾습니다",
      "readable": true,
      "listOnly": true,
      "native": "繁體小說網",
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "bxwx9.org",
      "name": "필하문학망",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.bxwx9.org/",
      "searchTemplate": "https://www.bxwx9.org/search.php?q={query}",
      "hosts": [
        "bxwx9.org",
        "www.bxwx9.org"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "笔下文学网",
      "pageOnly": false
    },
    {
      "id": "ibiquku.com",
      "name": "필취고소설망",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.ibiquku.com/",
      "searchTemplate": "https://www.ibiquku.com/search.php?q={query}",
      "hosts": [
        "ibiquku.com",
        "www.ibiquku.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "笔趣库小说网",
      "pageOnly": false
    },
    {
      "id": "ixunshu.net",
      "name": "애심서",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://ixunshu.net/",
      "searchTemplate": null,
      "hosts": [
        "ixunshu.net",
        "www.ixunshu.net"
      ],
      "route": "search",
      "note": "사이트가 공개한 추천·최신 목록 안에서 제목을 찾습니다",
      "readable": true,
      "listOnly": true,
      "native": "爱寻书",
      "pageOnly": false
    },
    {
      "id": "novelori.com",
      "name": "노벨오리",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://novelori.com/en/",
      "searchTemplate": "https://novelori.com/en/catalog/?q={query}",
      "hosts": [
        "novelori.com",
        "www.novelori.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "Novelori",
      "pageOnly": false
    },
    {
      "id": "freewebnovel.net",
      "name": "프리웹노벨",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://freewebnovel.net/",
      "searchTemplate": "https://freewebnovel.net/search?keyword={query}",
      "hosts": [
        "freewebnovel.net",
        "www.freewebnovel.net"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "FreeWebNovel",
      "pageOnly": false
    },
    {
      "id": "wetruyen.com",
      "name": "위쩐",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://wetruyen.com/",
      "searchTemplate": "https://wetruyen.com/tim-kiem/?tukhoa={query}",
      "hosts": [
        "wetruyen.com",
        "www.wetruyen.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "WeTruyen",
      "pageOnly": false
    },
    {
      "id": "sto9.com",
      "name": "사토열독",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://sto9.com/",
      "searchTemplate": "https://sto9.com/search/{query}/1.html",
      "hosts": [
        "sto9.com",
        "www.sto9.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "思兔閱讀",
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "piaotian.cc",
      "name": "표천문학",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.piaotian.cc/",
      "searchTemplate": null,
      "hosts": [
        "piaotian.cc",
        "www.piaotian.cc"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "飄天文學",
      "pageOnly": false
    },
    {
      "id": "novelfreely.com",
      "name": "노벨프릴리",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://novelfreely.com/",
      "searchTemplate": "https://novelfreely.com/search?q={query}",
      "hosts": [
        "novelfreely.com",
        "www.novelfreely.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "NovelFreely",
      "pageOnly": false
    },
    {
      "id": "biquge365.net",
      "name": "필취각 365",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.biquge365.net/",
      "searchTemplate": null,
      "hosts": [
        "biquge365.net",
        "www.biquge365.net"
      ],
      "route": "search",
      "note": "",
      "form": [
        "https://www.biquge365.net/s.php",
        "s",
        {
          "type": "articlename",
          "submit": ""
        }
      ],
      "readable": true,
      "listOnly": false,
      "native": "笔趣阁 365",
      "pageOnly": false
    },
    {
      "id": "xbiquge.info",
      "name": "신필취각소설망",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.xbiquge.info/",
      "searchTemplate": "https://www.xbiquge.info/search.php?q={query}",
      "hosts": [
        "www.xbiquge.info",
        "xbiquge.info"
      ],
      "route": "search",
      "note": "사이트 검색 후 일치하는 항목이 없으면 공개 목록도 확인합니다",
      "readable": true,
      "listOnly": false,
      "native": "新笔趣阁小说网",
      "pageOnly": false
    },
    {
      "id": "truyenhoan.com",
      "name": "쩐호안",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://truyenhoan.com/",
      "searchTemplate": "https://truyenhoan.com/tim-kiem/?tukhoa={query}",
      "hosts": [
        "truyenhoan.com",
        "www.truyenhoan.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "Truyện Hoàn",
      "pageOnly": false
    },
    {
      "id": "51shucheng.net",
      "name": "51서성",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.51shucheng.net/",
      "searchTemplate": "https://www.51shucheng.net/search?q={query}",
      "hosts": [
        "51shucheng.net",
        "www.51shucheng.net"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "51书城",
      "pageOnly": false
    },
    {
      "id": "estar.jp",
      "name": "에브리스타",
      "region": "일어권",
      "kind": "official",
      "home": "https://estar.jp/",
      "searchTemplate": "https://estar.jp/novels?keyword={query}",
      "hosts": [
        "estar.jp",
        "www.estar.jp"
      ],
      "route": "search",
      "note": "무료 공개 작품만 지원합니다. 여러 페이지는 한 회차로 묶어 저장합니다",
      "readable": true,
      "listOnly": false,
      "native": "エブリスタ",
      "pageOnly": false
    },
    {
      "id": "czbooks.net",
      "name": "소설광인",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://czbooks.net/",
      "searchTemplate": "https://czbooks.net/s/{query}?q={query}",
      "hosts": [
        "czbooks.net",
        "www.czbooks.net"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "小說狂人",
      "pageOnly": false
    },
    {
      "id": "novelfull.com",
      "name": "노벨풀",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://novelfull.com/",
      "searchTemplate": "https://novelfull.com/search?keyword={query}",
      "hosts": [
        "novelfull.com",
        "www.novelfull.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "NovelFull",
      "pageOnly": false
    },
    {
      "id": "pinellianovel.com",
      "name": "반하소설",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.pinellianovel.com/",
      "searchTemplate": "https://www.pinellianovel.com/so/{query}.html",
      "hosts": [
        "pinellianovel.com",
        "www.pinellianovel.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "半夏小說",
      "pageOnly": false
    },
    {
      "id": "trxs.cc",
      "name": "동인소설망",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://trxs.cc/",
      "searchTemplate": null,
      "hosts": [
        "trxs.cc",
        "www.trxs.cc"
      ],
      "route": "search",
      "note": "사이트가 공개한 추천·최신 목록 안에서 제목을 찾습니다",
      "readable": true,
      "listOnly": true,
      "native": "同人小说网",
      "pageOnly": false
    },
    {
      "id": "ttks.tw",
      "name": "천천간소설",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://ttks.tw/",
      "searchTemplate": "https://ttks.tw/novel/search?searchtype=all&searchkey={query}",
      "hosts": [
        "ttks.tw",
        "www.ttks.tw"
      ],
      "route": "search",
      "note": "사이트의 최소 요청 간격은 10초입니다",
      "readable": true,
      "listOnly": false,
      "native": "天天看小說",
      "pageOnly": false
    },
    {
      "id": "uukanshu.cc",
      "name": "유유간서",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://uukanshu.cc/",
      "searchTemplate": null,
      "hosts": [
        "uukanshu.cc",
        "www.uukanshu.cc"
      ],
      "route": "search",
      "note": "",
      "form": [
        "https://uukanshu.cc/search",
        "searchkey",
        {
          "searchtype": "all"
        }
      ],
      "readable": true,
      "listOnly": false,
      "native": "UU看書",
      "pageOnly": false
    },
    {
      "id": "6ksu.app",
      "name": "6K소설망",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.6ksu.app/",
      "searchTemplate": "https://www.6ksu.app/search.html?q={query}",
      "hosts": [
        "6ksu.app",
        "www.6ksu.app"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "6K小說網",
      "pageOnly": false
    },
    {
      "id": "lnmtl.com",
      "name": "엘엔엠티엘",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://lnmtl.com/",
      "searchTemplate": null,
      "hosts": [
        "lnmtl.com",
        "www.lnmtl.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "LNMTL",
      "pageOnly": false
    },
    {
      "id": "mtlnovel.me",
      "name": "엠티엘 노벨",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://mtlnovel.me/",
      "searchTemplate": "https://mtlnovel.me/search/?keyword={query}",
      "hosts": [
        "mtlnovel.me",
        "www.mtlnovel.me"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "MTL Novel",
      "pageOnly": false
    },
    {
      "id": "etruyen.io",
      "name": "이쩐",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://etruyen.io/",
      "searchTemplate": "https://etruyen.io/?post_type=tv6_story&s={query}",
      "hosts": [
        "etruyen.io",
        "www.etruyen.io"
      ],
      "route": "search",
      "note": "사이트 검색 후 일치하는 항목이 없으면 공개 목록도 확인합니다",
      "readable": true,
      "listOnly": false,
      "native": "eTruyen",
      "pageOnly": false
    },
    {
      "id": "yeutruyen.vn",
      "name": "예우쩐",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://yeutruyen.vn/",
      "searchTemplate": "https://yeutruyen.vn/search?q={query}",
      "hosts": [
        "www.yeutruyen.vn",
        "yeutruyen.vn"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "Yêu Truyện",
      "pageOnly": false
    },
    {
      "id": "die7.com",
      "name": "D7소설망",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://die7.com/",
      "searchTemplate": null,
      "hosts": [
        "die7.com",
        "www.die7.com"
      ],
      "route": "search",
      "note": "",
      "form": [
        "https://die7.com/e/search/",
        "keyboard",
        {
          "show": "title,ftitle,writer"
        }
      ],
      "readable": true,
      "listOnly": false,
      "native": "D7小說網",
      "pageOnly": false
    },
    {
      "id": "ixdzs.tw",
      "name": "애하전자서",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://ixdzs.tw/",
      "searchTemplate": null,
      "hosts": [
        "ixdzs.tw",
        "www.ixdzs.tw"
      ],
      "route": "search",
      "note": "공개 목록과 최신 RSS에서 제목을 찾습니다",
      "readable": true,
      "listOnly": true,
      "native": "愛下電子書",
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "ixs7.com",
      "name": "소설기",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.ixs7.com/",
      "searchTemplate": null,
      "hosts": [
        "ixs7.com",
        "www.ixs7.com"
      ],
      "route": "search",
      "note": "사이트 검색 후 일치하는 항목이 없으면 공개 목록도 확인합니다",
      "form": [
        "https://www.ixs7.com/search.html",
        "searchkey",
        {
          "searchtype": "all",
          "Submit": ""
        }
      ],
      "readable": true,
      "listOnly": false,
      "native": "小说旗",
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "novelfull.net",
      "name": "노벨풀 넷",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://novelfull.net/",
      "searchTemplate": null,
      "hosts": [
        "novelfull.net",
        "www.novelfull.net"
      ],
      "route": "search",
      "note": "공개 목록과 사이트맵에서 영문 제목을 찾습니다",
      "readable": true,
      "listOnly": true,
      "native": "NovelFull",
      "pageOnly": false
    },
    {
      "id": "www.20moon.com",
      "name": "월량소설망",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.20moon.com/",
      "searchTemplate": "https://www.20moon.com/so/{query}.html",
      "hosts": [
        "20moon.com",
        "www.20moon.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "月亮小說網",
      "pageOnly": false
    },
    {
      "id": "www.10sto.com",
      "name": "사토소설",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.10sto.com/",
      "searchTemplate": "https://www.10sto.com/so/{query}.html",
      "hosts": [
        "10sto.com",
        "www.10sto.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "思兔小說",
      "pageOnly": false
    },
    {
      "id": "qishuku.org",
      "name": "기서고",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://qishuku.org/",
      "searchTemplate": "https://qishuku.org/search/?searchkey={query}",
      "hosts": [
        "qishuku.org",
        "www.qishuku.org"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "奇书库",
      "pageOnly": false
    },
    {
      "id": "xbookcn.app",
      "name": "서각",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://xbookcn.app/",
      "searchTemplate": "https://xbookcn.app/search?q={query}",
      "hosts": [
        "www.xbookcn.app",
        "xbookcn.app"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "書閣",
      "pageOnly": false
    },
    {
      "id": "tw.hjwzw.com",
      "name": "황금옥중문",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://tw.hjwzw.com/index.html",
      "searchTemplate": "https://tw.hjwzw.com/List/{query}",
      "hosts": [
        "tw.hjwzw.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "黃金屋中文",
      "pageOnly": false
    },
    {
      "id": "tw.fxnzw.com",
      "name": "비상조중문",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://tw.fxnzw.com/",
      "searchTemplate": "https://tw.fxnzw.com/fxnlist/{query}.html",
      "hosts": [
        "tw.fxnzw.com"
      ],
      "route": "search",
      "note": "",
      "readable": true,
      "listOnly": false,
      "native": "飛翔鳥中文",
      "pageOnly": false
    },
    {
      "id": "qbtr.cc",
      "name": "전본동인소설망",
      "native": "全本同人小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.qbtr.cc/",
      "searchTemplate": null,
      "hosts": [
        "www.qbtr.cc"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.qbtr.cc/e/search/index.php",
        "keyboard",
        {
          "show": "title",
          "classid": "0"
        }
      ]
    },
    {
      "id": "95kxs.net",
      "name": "취애독소설망",
      "native": "就爱读小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.95kxs.net/",
      "searchTemplate": null,
      "hosts": [
        "www.95kxs.net"
      ],
      "route": "search",
      "note": "공개 목록 안의 작품을 검색합니다. 다른 작품은 주소를 붙여 넣으세요",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "jpxs123.com",
      "name": "정품소설망",
      "native": "精品小說網",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.jpxs123.com/",
      "searchTemplate": null,
      "hosts": [
        "www.jpxs123.com"
      ],
      "route": "search",
      "note": "검색 결과에서 작품 페이지를 엽니다. 해당 사이트에서 TXT 메뉴와 이용 조건을 확인하세요",
      "readable": false,
      "listOnly": false,
      "pageOnly": true,
      "txtMenu": true,
      "form": [
        "https://www.jpxs123.com/e/search/indexsearch.php",
        "keyboard",
        {
          "show": "fantitle",
          "classid": "0"
        }
      ],
      "workPattern": "^(?:/([a-z0-9_]+/\\d+)\\.html|/([a-z0-9_]+/\\d+)\\.html)$"
    },
    {
      "id": "wkzw.org",
      "name": "문객중문",
      "native": "文客中文",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.wkzw.org/",
      "searchTemplate": null,
      "hosts": [
        "www.wkzw.org"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.wkzw.org/modules/article/search.php",
        "searchkey",
        {}
      ]
    },
    {
      "id": "sto66.com",
      "name": "사토열독 66",
      "native": "思兔阅读",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.sto66.com/",
      "searchTemplate": null,
      "hosts": [
        "www.sto66.com"
      ],
      "route": "search",
      "note": "첫 화면에서 찾지 못하면 공개 인기 순위와 장편 순위에서도 찾습니다. 작품 주소도 입력할 수 있습니다.",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "twkan.com",
      "name": "대만소설망",
      "native": "台灣小說網",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://twkan.com/",
      "searchTemplate": "https://twkan.com/search/{query}/1.html",
      "hosts": [
        "twkan.com"
      ],
      "route": "search",
      "note": "공개 검색으로 제목과 작가를 확인합니다. 전체 목차와 본문은 원문 사이트에서 열어 보세요.",
      "readable": false,
      "listOnly": false,
      "pageOnly": true,
      "txtMenu": false,
      "workPattern": "^/book/([0-9]{1,12})\\.html$",
      "form": [
        "https://twkan.com/search",
        "searchkey",
        {
          "searchtype": "all"
        }
      ]
    },
    {
      "id": "88xiaoshuo.net",
      "name": "88소설망",
      "native": "88小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.88xiaoshuo.net/",
      "searchTemplate": null,
      "hosts": [
        "www.88xiaoshuo.net"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.88xiaoshuo.net/search.html",
        "searchkey",
        {
          "searchtype": "all"
        }
      ]
    },
    {
      "id": "biquge678.com",
      "name": "필취각 678",
      "native": "笔趣阁",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.biquge678.com/",
      "searchTemplate": null,
      "hosts": [
        "www.biquge678.com"
      ],
      "route": "search",
      "note": "공개 목록 안의 작품을 검색합니다. 다른 작품은 주소를 붙여 넣으세요",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": false
    },
    {
      "id": "chunbaiwuya.com",
      "name": "순백오아",
      "native": "纯白乌鸦小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.chunbaiwuya.com/",
      "searchTemplate": null,
      "hosts": [
        "www.chunbaiwuya.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "form": [
        "https://www.chunbaiwuya.com/search/",
        "searchkey",
        {}
      ]
    },
    {
      "id": "d8zw.com",
      "name": "제8중문망",
      "native": "第八中文网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.d8zw.com/",
      "searchTemplate": "https://www.d8zw.com/search.php?q={query}",
      "hosts": [
        "www.d8zw.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false
    },
    {
      "id": "deqixss.com",
      "name": "득기소설망",
      "native": "得奇小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.deqixss.com/",
      "searchTemplate": null,
      "hosts": [
        "www.deqixss.com"
      ],
      "route": "search",
      "note": "공개 목록 안의 작품을 검색합니다. 다른 작품은 주소를 붙여 넣으세요",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "hailangxiaoshuo.com",
      "name": "해랑소설",
      "native": "海浪小说",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.hailangxiaoshuo.com/",
      "searchTemplate": "https://www.hailangxiaoshuo.com/home/search/index.html?keyword={query}",
      "hosts": [
        "www.hailangxiaoshuo.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false
    },
    {
      "id": "i25zw.com",
      "name": "25중문망",
      "native": "25中文网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.i25zw.com/",
      "searchTemplate": null,
      "hosts": [
        "www.i25zw.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.i25zw.com/search.html",
        "searchkey",
        {
          "searchtype": "all"
        }
      ]
    },
    {
      "id": "ilwxs.com",
      "name": "낙문소설",
      "native": "乐文小说",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.ilwxs.com/",
      "searchTemplate": null,
      "hosts": [
        "www.ilwxs.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.ilwxs.com/search.html",
        "searchkey",
        {
          "searchtype": "all"
        }
      ]
    },
    {
      "id": "ipaoshuba.net",
      "name": "포서파",
      "native": "泡书吧",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.ipaoshuba.net/",
      "searchTemplate": null,
      "hosts": [
        "www.ipaoshuba.net"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.ipaoshuba.net/search.html",
        "searchkey",
        {
          "searchtype": "all"
        }
      ]
    },
    {
      "id": "jpshu.com",
      "name": "무명소설망",
      "native": "无名小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.jpshu.com/",
      "searchTemplate": "https://www.jpshu.com/search.php?q={query}",
      "hosts": [
        "www.jpshu.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false
    },
    {
      "id": "m.hwtxt.com",
      "name": "화문 TXT",
      "native": "华文小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://m.hwtxt.com/",
      "searchTemplate": null,
      "hosts": [
        "m.hwtxt.com"
      ],
      "route": "search",
      "note": "공개 목록과 순위에서 검색합니다. 작품 주소로도 목차를 열고 여러 쪽으로 나뉜 본문을 저장할 수 있습니다.",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": true,
      "workPattern": "^(?:/(\\d+_\\d+)/|/(\\d+_\\d+)/)$"
    },
    {
      "id": "motiexs.com",
      "name": "마철소설",
      "native": "磨铁小说",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.motiexs.com/",
      "searchTemplate": null,
      "hosts": [
        "www.motiexs.com"
      ],
      "route": "search",
      "note": "공개 목록 안의 작품을 검색합니다. 다른 작품은 주소를 붙여 넣으세요",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "sto55.com",
      "name": "사토열독 55",
      "native": "思兔閱讀",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://sto55.com/",
      "searchTemplate": null,
      "hosts": [
        "sto55.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "form": [
        "https://sto55.com/search",
        "searchkey",
        {
          "action": "login"
        }
      ]
    },
    {
      "id": "sudugu.cc",
      "name": "속독곡",
      "native": "速读谷",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.sudugu.cc/",
      "searchTemplate": null,
      "hosts": [
        "www.sudugu.cc"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.sudugu.cc/modules/article/search.php",
        "searchkey",
        {
          "action": "login",
          "searchtype": "articlename"
        }
      ]
    },
    {
      "id": "ttshu8.com",
      "name": "천천서파",
      "native": "天天书吧",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.ttshu8.com/",
      "searchTemplate": null,
      "hosts": [
        "www.ttshu8.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.ttshu8.com/search.html",
        "searchkey",
        {
          "searchtype": "all"
        }
      ]
    },
    {
      "id": "tushumi.cc",
      "name": "도서미",
      "native": "图书迷",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.tushumi.cc/",
      "searchTemplate": null,
      "hosts": [
        "www.tushumi.cc"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "form": [
        "https://www.tushumi.cc/search.html",
        "searchkey",
        {
          "searchtype": "all"
        }
      ]
    },
    {
      "id": "yunxuange.com",
      "name": "운헌각",
      "native": "云轩阁小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.yunxuange.com/",
      "searchTemplate": "https://www.yunxuange.com/search.php?q={query}",
      "hosts": [
        "www.yunxuange.com"
      ],
      "route": "search",
      "note": "작품 주소와 회차 제목을 대조한 뒤 본문을 저장합니다",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false
    },
    {
      "id": "zwkan.cc",
      "name": "중문간",
      "native": "中文看",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.zwkan.cc/",
      "searchTemplate": null,
      "hosts": [
        "www.zwkan.cc"
      ],
      "route": "search",
      "note": "공개 목록 안의 작품을 검색합니다. 다른 작품은 주소를 붙여 넣으세요",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": true
    },
    {
      "id": "bqgnovels.com",
      "name": "신필취각 노벨",
      "native": "新笔趣阁",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.bqgnovels.com/",
      "searchTemplate": null,
      "hosts": [
        "www.bqgnovels.com"
      ],
      "route": "search",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": false,
      "note": "공개 목록에서 제목을 찾거나 작품 주소를 붙여 넣으세요."
    },
    {
      "id": "xbiquge345.com",
      "name": "필취각 345",
      "native": "笔趣阁",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.xbiquge345.com/",
      "searchTemplate": null,
      "hosts": [
        "www.xbiquge345.com"
      ],
      "route": "search",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "note": "작품과 회차 제목을 확인하고 공개 본문을 저장합니다.",
      "form": [
        "https://www.xbiquge345.com/s.php",
        "s",
        {
          "type": "articlename",
          "submit": ""
        }
      ]
    },
    {
      "id": "biqu520.com",
      "name": "필취각 520",
      "native": "笔趣阁小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.biqu520.com/",
      "searchTemplate": "https://www.biqu520.com/search.php?q={query}",
      "hosts": [
        "www.biqu520.com"
      ],
      "route": "search",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "note": "작품과 회차 제목을 확인하고 공개 본문을 저장합니다."
    },
    {
      "id": "biquge78.cc",
      "name": "필취각 78",
      "native": "笔趣阁",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.biquge78.cc/",
      "searchTemplate": null,
      "hosts": [
        "www.biquge78.cc"
      ],
      "route": "search",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "note": "작품과 회차 제목을 확인하고 공개 본문을 저장합니다.",
      "form": [
        "https://www.biquge78.cc/search/",
        "searchkey",
        {}
      ]
    },
    {
      "id": "aoyedown.com",
      "name": "오야전자서",
      "native": "熬夜电子书",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.aoyedown.com/",
      "searchTemplate": null,
      "hosts": [
        "www.aoyedown.com"
      ],
      "route": "search",
      "readable": false,
      "listOnly": true,
      "pageOnly": true,
      "txtMenu": true,
      "note": "공개 목록의 작품을 새 탭으로 엽니다. 원문 사이트에서 TXT 메뉴와 이용 조건을 확인하세요.",
      "workPattern": "^/txt/(\\d+)\\.html$"
    },
    {
      "id": "zei8.vip",
      "name": "적파망",
      "native": "贼吧网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.zei8.vip/",
      "searchTemplate": null,
      "hosts": [
        "www.zei8.vip"
      ],
      "route": "search",
      "readable": false,
      "listOnly": true,
      "pageOnly": true,
      "txtMenu": true,
      "note": "공개 목록의 작품을 새 탭으로 엽니다. 원문 사이트에서 TXT 메뉴와 이용 조건을 확인하세요.",
      "workPattern": "^/txt/(\\d+)\\.html$"
    },
    {
      "id": "jingjiaoba.com",
      "name": "정교파",
      "native": "精校吧",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.jingjiaoba.com/",
      "searchTemplate": null,
      "hosts": [
        "www.jingjiaoba.com"
      ],
      "route": "search",
      "readable": false,
      "listOnly": true,
      "pageOnly": true,
      "txtMenu": true,
      "note": "공개 목록의 작품을 새 탭으로 엽니다. 원문 사이트에서 TXT 메뉴와 이용 조건을 확인하세요.",
      "workPattern": "^/(\\d+)\\.html$"
    },
    {
      "id": "sangtacviet.vip",
      "name": "상딱비엣",
      "native": "Sáng Tác Việt",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://sangtacviet.vip/",
      "searchTemplate": "https://sangtacviet.vip/search/?find=&findinname={query}&tag=",
      "hosts": [
        "sangtacviet.vip"
      ],
      "route": "search",
      "readable": false,
      "listOnly": false,
      "pageOnly": true,
      "txtMenu": false,
      "originalTitle": true,
      "note": "중국어 원제·베트남어 제목으로 작품을 찾습니다. 새 탭에서 공개 목차와 본문 제공 여부를 확인하세요.",
      "workPattern": "^/truyen/([a-z0-9_-]{1,32}/[0-9]{1,3}/[0-9]{1,20})/$"
    },
    {
      "id": "truyenfull.live",
      "name": "쭈옌풀",
      "native": "TruyenFull",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://truyenfull.live/",
      "searchTemplate": "https://truyenfull.live/tim-kiem/?tukhoa={query}",
      "hosts": [
        "truyenfull.live"
      ],
      "route": "search",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "note": "베트남어 제목으로 공개 회차를 찾습니다. 작품에 따라 일부 회차는 제공되지 않을 수 있습니다.",
      "workPattern": "^/([a-z0-9-]+)/$"
    },
    {
      "id": "truyenyy.online",
      "name": "쭈옌YY",
      "native": "TruyenYY",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://truyenyy.online/",
      "searchTemplate": "https://truyenyy.online/tim-kiem?q={query}",
      "hosts": [
        "truyenyy.online"
      ],
      "route": "search",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "note": "베트남어 제목으로 공개 회차를 찾습니다. 작품에 따라 일부 회차는 제공되지 않을 수 있습니다.",
      "workPattern": "^/truyen/([a-z0-9-]+)$"
    },
    {
      "id": "truyenyy.mobi",
      "name": "쭈옌YY 모바일",
      "native": "TruyenYY Mobi",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://truyenyy.mobi/",
      "searchTemplate": "https://truyenyy.mobi/?s={query}",
      "hosts": [
        "truyenyy.mobi"
      ],
      "route": "search",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "note": "베트남어 제목으로 공개 회차를 찾습니다. 작품에 따라 일부 회차는 제공되지 않을 수 있습니다.",
      "workPattern": "^/tieu-thuyet/([a-z0-9-]+)/$"
    },
    {
      "id": "docln.sbs",
      "name": "하코",
      "native": "DocLN · Hako",
      "region": "베트남권",
      "kind": "mirror",
      "home": "https://docln.sbs/",
      "searchTemplate": "https://docln.sbs/tim-kiem?keywords={query}",
      "hosts": [
        "docln.sbs"
      ],
      "route": "search",
      "readable": false,
      "listOnly": false,
      "pageOnly": true,
      "txtMenu": false,
      "note": "베트남어 제목으로 찾고 작품 페이지를 새 탭에서 엽니다. 웹 도구에서 본문 읽기와 TXT 저장은 지원하지 않습니다.",
      "workPattern": "^/truyen/([0-9]+-[a-z0-9-]+)$"
    },
    {
      "id": "sjks88.com",
      "name": "휴대폰독서망",
      "native": "手机看书",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.sjks88.com/",
      "searchTemplate": null,
      "hosts": [
        "www.sjks88.com"
      ],
      "route": "search",
      "note": "원문이 나눈 절(节) 순서로 표시합니다. 한 절에 여러 장이 포함될 수 있습니다. 목차 위에서 원문 TXT 메뉴가 있는 작품 페이지를 열 수 있습니다.",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": true,
      "workPattern": "^/[A-Za-z][A-Za-z0-9]{0,19}/[0-9]{1,12}\\.html$",
      "form": [
        "https://www.sjks88.com/e/search/indexsearch.php",
        "keyboard",
        {
          "show": "title",
          "classid": "0"
        }
      ]
    },
    {
      "id": "m.xncwxw.net",
      "name": "신난재문학망",
      "native": "新暖才文学网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://m.xncwxw.net/",
      "searchTemplate": null,
      "hosts": [
        "m.xncwxw.net"
      ],
      "route": "search",
      "note": "상단 최신 목록과 구분해 전체 목차를 순서대로 불러옵니다. 원문에 누락된 회차가 있거나 작성 중인 경우가 있습니다.",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "workPattern": "^/[0-9]{1,8}_[0-9]{1,12}/$",
      "form": [
        "https://m.xncwxw.net/s.php",
        "keyword",
        {
          "t": "1"
        }
      ]
    },
    {
      "id": "alicesw.com",
      "name": "앨리스서옥",
      "native": "爱丽丝书屋",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.alicesw.com/",
      "searchTemplate": "https://www.alicesw.com/search?q={query}&f=title",
      "hosts": [
        "www.alicesw.com"
      ],
      "route": "search",
      "note": "성인용 작품이 포함될 수 있습니다. 제목과 작가만 표시하며 작품은 원문 사이트에서 확인합니다.",
      "readable": false,
      "listOnly": false,
      "pageOnly": true,
      "txtMenu": false,
      "workPattern": "^/books/[0-9]{1,12}$",
      "adultContent": true
    },
    {
      "id": "oop.tw",
      "name": "단편소설 OOP",
      "native": "短篇小說",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.oop.tw/",
      "searchTemplate": "https://www.oop.tw/search/?searchkey={query}&searchtype=all",
      "hosts": [
        "www.oop.tw"
      ],
      "route": "manual",
      "note": "사이트에서 사람 확인을 요청합니다. 직접 검색으로 제목을 찾고 원문에서 읽어 보세요.",
      "readable": false,
      "listOnly": false,
      "pageOnly": true,
      "txtMenu": false,
      "workPattern": "^/abooka/a[0-9]{1,16}a/$"
    },
    {
      "id": "wfxs.tw",
      "name": "미풍소설망",
      "native": "微風小說網",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.wfxs.tw/",
      "searchTemplate": "https://www.wfxs.tw/s.html?type=articlename&s={query}",
      "hosts": [
        "www.wfxs.tw"
      ],
      "route": "manual",
      "note": "사이트에서 사람 확인을 요청합니다. 직접 검색으로 제목을 찾고 원문에서 읽어 보세요.",
      "readable": false,
      "listOnly": false,
      "pageOnly": true,
      "txtMenu": false,
      "workPattern": "^/(?:xiaoshuo/[0-9]{1,12}/|booklist/[0-9]{1,12}\\.html)$"
    },
    {
      "id": "69shuba.com",
      "name": "69서바",
      "native": "69书吧",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.69shuba.com/",
      "searchTemplate": "",
      "hosts": [
        "www.69shuba.com"
      ],
      "route": "search",
      "note": "공개 추천과 인기 순위에서 찾습니다. 홈페이지에서는 목차를 보고 원문에서 읽을 수 있습니다.",
      "readable": false,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": false,
      "workPattern": "^/book/\\d+\\.htm$",
      "externalToc": true,
      "localRead": true,
      "chapterPattern": "^/txt/(\\d+)/\\d+$"
    },
    {
      "id": "bilinovel.net",
      "name": "비리경소설",
      "native": "哔哩轻小说",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.bilinovel.net/",
      "searchTemplate": "",
      "hosts": [
        "www.bilinovel.net"
      ],
      "route": "search",
      "note": "공개 추천과 문고 목록에서 찾습니다. 본문 일부가 누락될 수 있어 회차를 원문에서 엽니다.",
      "readable": false,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": false,
      "workPattern": "^/novel/\\d+\\.html$",
      "externalToc": true,
      "chapterPattern": "^/novel/(\\d+)/\\d+\\.html$"
    },
    {
      "id": "xsw.tw",
      "name": "대만소설망 XSW",
      "native": "台灣小說網",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.xsw.tw/",
      "searchTemplate": "",
      "hosts": [
        "www.xsw.tw"
      ],
      "route": "search",
      "note": "공개 목차를 확인하고 회차는 원문에서 엽니다. 전체 목차가 없으면 확인된 최근 회차만 표시합니다.",
      "readable": false,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "workPattern": "^/book/\\d+(?:\\.html|/)$",
      "externalToc": true,
      "chapterPattern": "^/book/(\\d+)/\\d+\\.html$",
      "form": [
        "https://www.xsw.tw/modules/article/search.php",
        "searchkey",
        {}
      ]
    },
    {
      "id": "ixdzs8.com",
      "name": "애하전자서 간체",
      "native": "爱下电子书",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://ixdzs8.com/",
      "searchTemplate": "",
      "hosts": [
        "ixdzs8.com"
      ],
      "route": "search",
      "note": "간체판 공개 목록에서 찾습니다. 원문이 지정한 번체판의 작품과 일치할 때만 번체로 읽고 저장합니다.",
      "readable": true,
      "listOnly": true,
      "pageOnly": false,
      "txtMenu": true,
      "workPattern": "^/read/\\d+/$"
    },
    {
      "id": "www.quanben.io",
      "name": "전본소설망",
      "native": "全本小说网",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.quanben.io/",
      "searchTemplate": "https://www.quanben.io/index.php?c=book&a=search&keywords={query}",
      "hosts": [
        "www.quanben.io"
      ],
      "route": "search",
      "note": "공개 검색과 전체 목차를 확인합니다.",
      "readable": true,
      "listOnly": false,
      "pageOnly": false,
      "txtMenu": false,
      "workPattern": "^/n/[a-z0-9]+(?:-[a-z0-9]+)*/$",
      "hostedManual": true
    },
    {
      "id": "novel543.com",
      "name": "소설543",
      "native": "小說543",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://novel543.com/",
      "searchTemplate": "",
      "hosts": [
        "novel543.com",
        "www.novel543.com"
      ],
      "route": "manual",
      "note": "Google에서 이 사이트의 작품을 찾습니다. 작품 주소를 입력하면 원문과 목차를 새 탭에서 열 수 있습니다.",
      "readable": false,
      "listOnly": false,
      "pageOnly": true,
      "txtMenu": false,
      "workPattern": "^/[0-9]{1,16}$",
      "externalIndex": true
    }
  ],
  "excluded": [
    {
      "id": "我书阁",
      "reason": "본문 일부만 제공되어 완전한 회차를 저장할 수 없음"
    },
    {
      "id": "FanMTL",
      "reason": "자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "全本小说网（简体）",
      "reason": "자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "全本小說網（繁體）",
      "reason": "자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "半夏小說",
      "reason": "자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "소설가가 되자 (나로우)",
      "reason": "공식 API는 제목·소개만 제공하고 회차 사이트의 자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "카쿠요무",
      "reason": "자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "알파폴리스",
      "reason": "공개 목차는 확인했으나 비로그인 문서에 본문이 없음"
    },
    {
      "id": "novelup.plus",
      "reason": "자동 조회 규칙 확인 실패 (202)"
    },
    {
      "id": "노베마",
      "reason": "자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "pixiv.net",
      "reason": "자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "berrys-cafe.jp",
      "reason": "자동 조회 규칙 확인 실패 (403)"
    },
    {
      "id": "novelzh.com",
      "reason": "홈페이지와 제목 검색 · 응답이 다른 사이트로 반복 이동"
    },
    {
      "id": "truyen.tamhoan.com",
      "reason": "작품 페이지 열기 · HTTP 500 반복"
    },
    {
      "id": "fanfiction.net",
      "reason": "제목 검색과 작품 페이지 · HTTP 403 사람 확인"
    },
    {
      "id": "syosetu.org",
      "reason": "자동 조회 규칙·Qt 작품 페이지 · HTTP 403 사람 확인"
    },
    {
      "id": "covenovel.com",
      "reason": "두 작품과 홈페이지에서 사람 확인으로 공개 자동 조회 제한 반복"
    },
    {
      "id": "tongquet.com",
      "reason": "두 작품의 앞·중간·끝 공개 회차에서 대량 한자 치환이 반복됨 · 정상 본문 경로 확인 필요"
    }
  ]
};
