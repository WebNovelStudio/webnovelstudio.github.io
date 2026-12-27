// 나로우가 제공하는 브라우저용 JSONP는 쿠키와 상위 문서 접근이 차단된 프레임에서만 실행한다.
// https://dev.syosetu.com/man/api/ 의 제목 검색과 작품 번호 조회 두 가지 조합만 만든다.
(() => {
  if (self === parent || self.origin !== 'null' || !self.credentialless) return;
  const input = new URLSearchParams(location.hash.slice(1));
  const word = input.get('word');
  const ncode = input.get('ncode');
  const url = new URL('https://api.syosetu.com/novelapi/api/');
  const options = {out:'jsonp',callback:'receiveBooks'};
  if (word && word.length <= 200) Object.assign(options,{title:'1',word,lim:'100',of:'t-n-w-s-ga'});
  else if (ncode && /^n\d{1,12}[a-z]{1,4}$/i.test(ncode)) Object.assign(options,{ncode,of:'t-n-w-s'});
  else return;
  url.search = new URLSearchParams(options);
  const send = data => parent.postMessage(data,location.origin);
  self.receiveBooks = rows => send(Array.isArray(rows) && rows.length <= 101 ? JSON.stringify(rows) : null);
  const script = document.createElement('script');
  script.src = url.href;
  script.onerror = () => send(null);
  document.head.append(script);
})();
