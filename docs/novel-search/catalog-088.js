// 웹에서 검색·목차·공개 본문·TXT 경로를 확인한 출처만 등록한다. 제외 기록은 검색에 사용하지 않는다.
export const catalog = {
  "version": "0.8.8",
  "sites": [
    {
      "id": "xiaoshuo.com.tw",
      "name": "繁體小說網",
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
      "listOnly": true
    },
    {
      "id": "bxwx9.org",
      "name": "笔下文学网",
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
      "listOnly": false
    },
    {
      "id": "ibiquku.com",
      "name": "笔趣库小说网",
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
      "listOnly": false
    },
    {
      "id": "ixunshu.net",
      "name": "爱寻书",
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
      "listOnly": true
    },
    {
      "id": "novelori.com",
      "name": "Novelori (English)",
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
      "listOnly": false
    },
    {
      "id": "freewebnovel.net",
      "name": "FreeWebNovel (.net)",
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
      "listOnly": false
    },
    {
      "id": "wetruyen.com",
      "name": "WeTruyen",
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
      "listOnly": false
    },
    {
      "id": "sto9.com",
      "name": "思兔閱讀",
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
      "listOnly": false
    },
    {
      "id": "piaotian.cc",
      "name": "飄天文學（繁體站）",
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
      "listOnly": false
    },
    {
      "id": "novelfreely.com",
      "name": "NovelFreely",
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
      "listOnly": false
    },
    {
      "id": "biquge365.net",
      "name": "笔趣阁 365",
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
      "listOnly": false
    },
    {
      "id": "xbiquge.info",
      "name": "新笔趣阁小说网",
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
      "listOnly": false
    },
    {
      "id": "truyenhoan.com",
      "name": "Truyện Hoàn",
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
      "listOnly": false
    },
    {
      "id": "51shucheng.net",
      "name": "51书城",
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
      "listOnly": false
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
      "listOnly": false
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
      "listOnly": false
    },
    {
      "id": "novelfull.com",
      "name": "NovelFull",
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
      "listOnly": false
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
      "listOnly": false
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
      "listOnly": true
    },
    {
      "id": "ttks.tw",
      "name": "天天看小說",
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
      "listOnly": false
    },
    {
      "id": "uukanshu.cc",
      "name": "UU看書",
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
      "listOnly": false
    },
    {
      "id": "6ksu.app",
      "name": "6K小說網",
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
      "listOnly": false
    },
    {
      "id": "lnmtl.com",
      "name": "LNMTL",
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
      "listOnly": false
    },
    {
      "id": "mtlnovel.me",
      "name": "MTL Novel",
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
      "listOnly": false
    },
    {
      "id": "etruyen.io",
      "name": "eTruyen",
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
      "listOnly": false
    },
    {
      "id": "yeutruyen.vn",
      "name": "Yêu Truyện",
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
      "listOnly": false
    },
    {
      "id": "die7.com",
      "name": "D7小說網",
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
      "listOnly": false
    },
    {
      "id": "ixdzs.tw",
      "name": "愛下電子書（繁體站）",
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
      "listOnly": true
    },
    {
      "id": "ixs7.com",
      "name": "小说旗",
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
      "listOnly": false
    },
    {
      "id": "novelfull.net",
      "name": "NovelFull (net판)",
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
      "listOnly": true
    },
    {
      "id": "www.20moon.com",
      "name": "月亮小說網",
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
      "listOnly": false
    },
    {
      "id": "www.10sto.com",
      "name": "思兔小說 (10sto)",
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
      "listOnly": false
    },
    {
      "id": "qishuku.org",
      "name": "奇书库",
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
      "listOnly": false
    },
    {
      "id": "xbookcn.app",
      "name": "书阁 (XBookCN)",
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
      "listOnly": false
    },
    {
      "id": "tw.hjwzw.com",
      "name": "黃金屋中文",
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
      "listOnly": false
    },
    {
      "id": "tw.fxnzw.com",
      "name": "飛翔鳥中文",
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
      "listOnly": false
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
      "id": "d8zw.com",
      "reason": "두 작품에서 반복 HTTP 502/목차 불완전 · 홈페이지가 다른 사이트로 이동"
    },
    {
      "id": "truyen.tamhoan.com",
      "reason": "작품 페이지 열기 · HTTP 500 반복"
    },
    {
      "id": "69shuba.com",
      "reason": "작품 페이지 열기 · Qt 브라우저 연결 실패 반복 (HTTP 응답 없음)"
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
