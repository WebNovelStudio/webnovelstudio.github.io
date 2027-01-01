// 첫 검색 때만 자체 호스팅한 Python과 0.8.8 공개 문서 엔진을 읽는다.
async function init() {
  importScripts('pyodide.js', 'opencc.js');
  self.simplified = OpenCC.Converter({from:'tw',to:'cn'});
  self.traditional = OpenCC.Converter({from:'cn',to:'tw'});
  const [py, archive, bridge, sources, estar, routes, mirrors, recovery, bylines] = await Promise.all([
    loadPyodide({indexURL:new URL('./', self.location.href).href}),
    fetch('mod-088.zip'), fetch('bridge.py?v=089-11'),
    fetch('web_sources.py?v=089-11'), fetch('estar.py?v=089-11'),
    fetch('mirror_routes.py?v=089-11'), fetch('mirror_reader.py?v=089-11'), fetch('text_recovery.py?v=089-11'),
    fetch('bylines.py?v=089-11')
  ]);
  if (![archive, bridge, sources, estar, routes, mirrors, recovery, bylines].every(r=>r.ok)) throw Error('검색 엔진 파일을 읽을 수 없습니다.');
  py.unpackArchive(new Uint8Array(await archive.arrayBuffer()), 'zip');
  // PC 모듈 원본에 웹 전용 출처 처리만 덧붙인다.
  py.FS.writeFile('estar.py',await estar.text());
  py.FS.writeFile('web_sources.py',await sources.text());
  // 웹 0.8.9의 별도 주소 규칙과 판독기는 검색 작업자 안에서만 사용한다.
  py.FS.writeFile('mirror_routes.py',await routes.text());
  py.FS.writeFile('mirror_reader.py',await mirrors.text());
  py.FS.writeFile('text_recovery.py',await recovery.text());
  py.FS.writeFile('bylines.py',await bylines.text());
  py.runPython(await bridge.text());
  return {step:py.globals.get('step'),release:py.globals.get('release')};
}

const engine = init();
const tasks = new Map();
onmessage = async ({data}) => {
  const {id, task, cancel, meta, body} = data;
  if (task) tasks.set(id, JSON.stringify(task));
  if (cancel) tasks.delete(id);
  try {
    const {step, release} = await engine;
    if (!tasks.has(id)) {release(id); return;}
    let reply;
    try {
      reply = JSON.parse(step(id, tasks.get(id), meta ? JSON.stringify(meta) : '', body));
      postMessage({id,...reply});
    } finally {
      if (!reply?.request) {tasks.delete(id); release(id);}
    }
  } catch (error) {
    console.error(error);
    tasks.delete(id);
    postMessage({id,error:'검색 엔진을 시작하지 못했습니다. 브라우저를 새로고침해 주세요.',kind:'engine'});
  }
};
