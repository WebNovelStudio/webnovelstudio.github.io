// MOD 0.8.8 등록 경로. 실제 접근 가능 여부는 각 요청의 응답으로 표시한다.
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
      "route": "address",
      "note": "작품 주소에서 전체 공개 목차와 TXT 확인"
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
      "note": "제목 검색·공개 작품 목록 및 다중 페이지 TXT 확인"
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
      "note": "제목 검색·공개 작품 목록 및 다중 페이지 TXT 확인"
    },
    {
      "id": "ixunshu.net",
      "name": "爱寻书",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://ixunshu.net/",
      "searchTemplate": "https://ixunshu.net/zhao/?keyword={query}",
      "hosts": [
        "ixunshu.net",
        "www.ixunshu.net"
      ],
      "route": "address",
      "note": "공개 자동 제목 검색 제한 · 작품 주소에서 목차와 TXT 확인"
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
      "note": ""
    },
    {
      "id": "www.woshuge.com",
      "name": "我书阁",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.woshuge.com/",
      "searchTemplate": "https://www.woshuge.com/search.html?keyword={query}",
      "hosts": [
        "woshuge.com",
        "www.woshuge.com"
      ],
      "route": "search",
      "note": ""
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
      "note": ""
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
      "note": ""
    },
    {
      "id": "www.fanmtl.com",
      "name": "FanMTL",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://www.fanmtl.com/",
      "searchTemplate": null,
      "hosts": [
        "fanmtl.com",
        "www.fanmtl.com"
      ],
      "route": "search",
      "note": "",
      "form": [
        "https://www.fanmtl.com/e/search/index.php",
        "keyboard",
        {
          "show": "title",
          "tempid": "1",
          "tbname": "news"
        }
      ]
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
      "note": ""
    },
    {
      "id": "www.quanben.io",
      "name": "全本小说网（简体）",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.quanben.io/",
      "searchTemplate": "https://www.quanben.io/index.php?c=book&a=search&keywords={query}",
      "hosts": [
        "quanben.io",
        "www.quanben.io"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "big5.quanben.io",
      "name": "全本小說網（繁體）",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://big5.quanben.io/",
      "searchTemplate": "https://big5.quanben.io/index.php?c=book&a=search&keywords={query}",
      "hosts": [
        "big5.quanben.io"
      ],
      "route": "search",
      "note": ""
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
      "note": ""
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
      "note": ""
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
      ]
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
      "note": ""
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
      "note": ""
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
      "note": ""
    },
    {
      "id": "qidian.com",
      "name": "qidian.com",
      "region": "중어권",
      "kind": "official",
      "home": "https://www.qidian.com/",
      "searchTemplate": "https://www.qidian.com/search/?kw={query}",
      "hosts": [
        "qidian.com",
        "www.qidian.com"
      ],
      "route": "manual",
      "note": ""
    },
    {
      "id": "jjwxc.net",
      "name": "jjwxc.net",
      "region": "중어권",
      "kind": "official",
      "home": "https://jjwxc.net/",
      "searchTemplate": null,
      "hosts": [
        "jjwxc.net",
        "www.jjwxc.net"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "fanqienovel.com",
      "name": "판치에 소설",
      "region": "중어권",
      "kind": "official",
      "home": "https://fanqienovel.com/",
      "searchTemplate": "https://fanqienovel.com/search/{query}",
      "hosts": [
        "fanqienovel.com",
        "www.fanqienovel.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "zongheng.com",
      "name": "종횡중문망",
      "region": "중어권",
      "kind": "official",
      "home": "https://zongheng.com/",
      "searchTemplate": "https://search.zongheng.com/s?keyword={query}",
      "hosts": [
        "search.zongheng.com",
        "www.zongheng.com",
        "zongheng.com",
        "book.zongheng.com",
        "huayu.zongheng.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "17k.com",
      "name": "17k.com",
      "region": "중어권",
      "kind": "official",
      "home": "https://www.17k.com/",
      "searchTemplate": "https://search.17k.com/search.xhtml?c.st=0&c.q={query}",
      "hosts": [
        "17k.com",
        "search.17k.com",
        "www.17k.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "ciweimao.com",
      "name": "ciweimao.com",
      "region": "중어권",
      "kind": "official",
      "home": "https://www.ciweimao.com/",
      "searchTemplate": "https://www.ciweimao.com/get-search-book-list/0-0-0-0-0-0/%E5%85%A8%E9%83%A8/{query}/1",
      "hosts": [
        "ciweimao.com",
        "www.ciweimao.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "sfacg.com",
      "name": "SF 경소설",
      "region": "중어권",
      "kind": "official",
      "home": "https://sfacg.com/",
      "searchTemplate": "https://s.sfacg.com/?S=1&SS=0&Key={query}",
      "hosts": [
        "s.sfacg.com",
        "sfacg.com",
        "www.sfacg.com",
        "book.sfacg.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "gongzicp.com",
      "name": "gongzicp.com",
      "region": "중어권",
      "kind": "official",
      "home": "https://gongzicp.com/",
      "searchTemplate": null,
      "hosts": [
        "gongzicp.com",
        "www.gongzicp.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "qimao.com",
      "name": "qimao.com",
      "region": "중어권",
      "kind": "official",
      "home": "https://www.qimao.com/",
      "searchTemplate": "https://www.qimao.com/search/index/?keyword={query}",
      "hosts": [
        "qimao.com",
        "www.qimao.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "read.douban.com",
      "name": "read.douban.com",
      "region": "중어권",
      "kind": "official",
      "home": "https://read.douban.com/",
      "searchTemplate": null,
      "hosts": [
        "read.douban.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "popo.tw",
      "name": "popo.tw",
      "region": "중어권",
      "kind": "official",
      "home": "https://www.popo.tw/",
      "searchTemplate": null,
      "hosts": [
        "popo.tw",
        "www.popo.tw"
      ],
      "route": "manual",
      "note": ""
    },
    {
      "id": "mirrorfiction.com",
      "name": "경문학",
      "region": "중어권",
      "kind": "official",
      "home": "https://www.mirrorfiction.com/",
      "searchTemplate": null,
      "hosts": [
        "mirrorfiction.com",
        "www.mirrorfiction.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "kadokado.com.tw",
      "name": "KadoKado",
      "region": "중어권",
      "kind": "official",
      "home": "https://www.kadokado.com.tw/",
      "searchTemplate": "https://www.kadokado.com.tw/search?keyword={query}",
      "hosts": [
        "kadokado.com.tw",
        "www.kadokado.com.tw"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "novelstar.com.tw",
      "name": "원창성구",
      "region": "중어권",
      "kind": "official",
      "home": "https://novelstar.com.tw/",
      "searchTemplate": null,
      "hosts": [
        "novelstar.com.tw"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "ncode.syosetu.com",
      "name": "소설가가 되자 (나로우)",
      "region": "일어권",
      "kind": "official",
      "home": "https://ncode.syosetu.com/",
      "searchTemplate": "https://yomou.syosetu.com/search.php?word={query}",
      "hosts": [
        "ncode.syosetu.com",
        "yomou.syosetu.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "kakuyomu.jp",
      "name": "카쿠요무",
      "region": "일어권",
      "kind": "official",
      "home": "https://kakuyomu.jp/",
      "searchTemplate": "https://kakuyomu.jp/search?q={query}",
      "hosts": [
        "kakuyomu.jp",
        "www.kakuyomu.jp"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "alphapolis.co.jp",
      "name": "알파폴리스",
      "region": "일어권",
      "kind": "official",
      "home": "https://www.alphapolis.co.jp/",
      "searchTemplate": "https://www.alphapolis.co.jp/search?query={query}",
      "hosts": [
        "alphapolis.co.jp",
        "www.alphapolis.co.jp"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "novelup.plus",
      "name": "novelup.plus",
      "region": "일어권",
      "kind": "official",
      "home": "https://novelup.plus/",
      "searchTemplate": "https://novelup.plus/search?q={query}&ai=1&length%5Bmin%5D=&length%5Bmax%5D=&point%5Bmin%5D=&point%5Bmax%5D=&point_pay%5Bmin%5D=&point_pay%5Bmax%5D=&update%5Bfrom%5D=&update%5Bto%5D=&open%5Bfrom%5D=&open%5Bto%5D=&e=&sort=1",
      "hosts": [
        "novelup.plus",
        "www.novelup.plus"
      ],
      "route": "manual",
      "note": ""
    },
    {
      "id": "estar.jp",
      "name": "estar.jp",
      "region": "일어권",
      "kind": "official",
      "home": "https://estar.jp/",
      "searchTemplate": "https://estar.jp/novels?sort=score_desc&writing=0&finished=0&tag_only=0&ex_r18=0&ex_paused=0&ex_ticket=0&is_book_p=0&awarded=0&in_selection=0&published=&keyword={query}",
      "hosts": [
        "estar.jp",
        "www.estar.jp"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "novema.jp",
      "name": "노베마",
      "region": "일어권",
      "kind": "official",
      "home": "https://novema.jp/",
      "searchTemplate": null,
      "hosts": [
        "novema.jp",
        "www.novema.jp"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "pixiv.net",
      "name": "pixiv.net",
      "region": "일어권",
      "kind": "official",
      "home": "https://www.pixiv.net/",
      "searchTemplate": null,
      "hosts": [
        "pixiv.net",
        "www.pixiv.net"
      ],
      "route": "manual",
      "note": ""
    },
    {
      "id": "berrys-cafe.jp",
      "name": "berrys-cafe.jp",
      "region": "일어권",
      "kind": "official",
      "home": "https://www.berrys-cafe.jp/",
      "searchTemplate": null,
      "hosts": [
        "berrys-cafe.jp",
        "www.berrys-cafe.jp"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "munpia.com",
      "name": "문피아",
      "region": "한국어권",
      "kind": "official",
      "home": "https://www.munpia.com/",
      "searchTemplate": "https://www.munpia.com/search?query={query}",
      "hosts": [
        "munpia.com",
        "www.munpia.com",
        "novel.munpia.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "joara.com",
      "name": "joara.com",
      "region": "한국어권",
      "kind": "official",
      "home": "https://www.joara.com/",
      "searchTemplate": "https://www.joara.com/search?target=subject&age_constrict=all&store=all&category=0&min_chapter=&max_chapter=&interval=&orderby=score&except_query=&except_target=&chk_finish=&word={query}&search=",
      "hosts": [
        "joara.com",
        "www.joara.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "novelpia.com",
      "name": "novelpia.com",
      "region": "한국어권",
      "kind": "official",
      "home": "https://novelpia.com/",
      "searchTemplate": null,
      "hosts": [
        "novelpia.com",
        "www.novelpia.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "novel.naver.com",
      "name": "novel.naver.com",
      "region": "한국어권",
      "kind": "official",
      "home": "https://novel.naver.com/",
      "searchTemplate": null,
      "hosts": [
        "novel.naver.com",
        "m.novel.naver.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "series.naver.com",
      "name": "네이버 시리즈",
      "region": "한국어권",
      "kind": "official",
      "home": "https://series.naver.com/novel/home.series",
      "searchTemplate": "https://series.naver.com/search/search.series?t=all&fs=novel&q={query}",
      "hosts": [
        "series.naver.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "page.kakao.com",
      "name": "카카오페이지",
      "region": "한국어권",
      "kind": "official",
      "home": "https://page.kakao.com/",
      "searchTemplate": null,
      "hosts": [
        "page.kakao.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "ridibooks.com",
      "name": "리디",
      "region": "한국어권",
      "kind": "official",
      "home": "https://ridibooks.com/",
      "searchTemplate": "https://ridibooks.com/search?tab=WEBNOVEL&q={query}",
      "hosts": [
        "ridibooks.com",
        "www.ridibooks.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "postype.com",
      "name": "postype.com",
      "region": "한국어권",
      "kind": "official",
      "home": "https://www.postype.com/",
      "searchTemplate": null,
      "hosts": [
        "postype.com",
        "www.postype.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "royalroad.com",
      "name": "Royal Road",
      "region": "영어권",
      "kind": "official",
      "home": "https://www.royalroad.com/",
      "searchTemplate": "https://www.royalroad.com/fictions/search?title={query}",
      "hosts": [
        "royalroad.com",
        "www.royalroad.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "wattpad.com",
      "name": "Wattpad",
      "region": "영어권",
      "kind": "official",
      "home": "https://www.wattpad.com/",
      "searchTemplate": "https://www.wattpad.com/search/{query}",
      "hosts": [
        "wattpad.com",
        "www.wattpad.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "inkitt.com",
      "name": "inkitt.com",
      "region": "영어권",
      "kind": "official",
      "home": "https://inkitt.com/",
      "searchTemplate": null,
      "hosts": [
        "inkitt.com",
        "www.inkitt.com"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "tapas.io",
      "name": "tapas.io",
      "region": "영어권",
      "kind": "official",
      "home": "https://tapas.io/",
      "searchTemplate": "https://tapas.io/search?q={query}",
      "hosts": [
        "tapas.io",
        "www.tapas.io"
      ],
      "route": "search",
      "note": ""
    },
    {
      "id": "webnovel.com",
      "name": "WebNovel",
      "region": "영어권",
      "kind": "official",
      "home": "https://webnovel.com/",
      "searchTemplate": null,
      "hosts": [
        "webnovel.com",
        "www.webnovel.com"
      ],
      "route": "search",
      "note": ""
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
      "note": ""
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
      "note": ""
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
      "note": ""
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
      "route": "address",
      "note": "공개 자동 제목 검색 제한 · 작품 주소로 목차와 TXT 확인"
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
      "note": "제목 검색과 TXT 확인 · 기본 자동 요청 간격 10초"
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
      ]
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
      "note": ""
    },
    {
      "id": "xbanxia.cc",
      "name": "半夏小說",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://www.xbanxia.cc/",
      "searchTemplate": null,
      "hosts": [
        "www.xbanxia.cc",
        "xbanxia.cc"
      ],
      "route": "search",
      "note": "",
      "form": [
        "https://www.xbanxia.cc/modules/article/search_t.php",
        "searchkey",
        {}
      ]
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
      "note": ""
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
      "note": ""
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
      "route": "address",
      "note": "제목 검색 응답 지연 반복 · 작품 주소로 전체 공개 목차 및 TXT 확인"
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
      "note": ""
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
      "note": "제목 검색과 공개 작품 목록 · 목차 및 TXT 확인",
      "form": [
        "https://die7.com/e/search/",
        "keyboard",
        {
          "show": "title,ftitle,writer"
        }
      ]
    },
    {
      "id": "ixdzs.tw",
      "name": "愛下電子書（繁體站）",
      "region": "중어권",
      "kind": "mirror",
      "home": "https://ixdzs.tw/",
      "searchTemplate": "https://ixdzs.tw/bsearch?q={query}",
      "hosts": [
        "ixdzs.tw",
        "www.ixdzs.tw"
      ],
      "route": "address",
      "note": "작품 주소로 전체 목차 확인 · 제목 검색 제외"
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
      "route": "address",
      "note": "작품 주소 목차 확인 · 제목 검색 제외",
      "form": [
        "https://www.ixs7.com/search.html",
        "searchkey",
        {
          "searchtype": "all",
          "Submit": ""
        }
      ]
    },
    {
      "id": "novelfull.net",
      "name": "NovelFull (net판)",
      "region": "영어권",
      "kind": "mirror",
      "home": "https://novelfull.net/",
      "searchTemplate": "https://novelfull.net/search?keyword={query}",
      "hosts": [
        "novelfull.net",
        "www.novelfull.net"
      ],
      "route": "address",
      "note": "작품 주소 목차 확인 · 제목 검색 제외"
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
      "note": "제목 검색 · 공개 목차 · 원문 TXT"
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
      "note": "제목 검색 · 공개 목차 · 원문 TXT"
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
      "note": "제목 검색 · 공개 목차 · 원문 TXT"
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
      "note": "제목 검색 · 공개 목차 · 원문 TXT"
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
      "note": "사이트 공개 제목 검색 · 전체 목차 · 회차 TXT"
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
      "note": "사이트 공개 제목 검색 · 전체 목차 · 회차 TXT"
    }
  ],
  "excluded": [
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
