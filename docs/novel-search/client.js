import {catalog} from './catalog-088.js?v=089-13';
// 배포 시 connect.mjs가 지정한 한 곳에만 전송한다. 주소를 검색어에서 읽지 않는다.
export const local = ['localhost','127.0.0.1'].includes(location.hostname);
// 연결 환경별 지원 범위를 출처 설정과 작품 화면이 함께 사용한다.
export const activeSites = catalog.sites.map(site => {
  if (local && site.localRead) return {...site,readable:true,externalToc:false,note:'공개 추천과 인기 순위에서 찾습니다. 이 컴퓨터에서 공개된 회차만 읽고 저장합니다.'};
  if (!local && site.hostedManual) return {...site,route:'manual',pageOnly:true,readable:false,
    note:'홈페이지 중계기에서 접근이 제한됩니다. 원문에서 제목을 찾거나 작품 주소를 붙여 넣으세요.'};
  if (!local && ['docln.sbs','twkan.com'].includes(site.id)) return {...site,route:'manual',
    note:'사람 확인이 필요한 사이트입니다. 검색 내역에서 사이트 이름을 눌러 제목을 직접 검색하세요.'};
  return site;
});
const base = local ? location.origin : document.querySelector('meta[name="search-api"]').content;
export const connected = Boolean(base);
const tasks = new Map();
const delays = new Map();
const pending = new Map();
let engine, counter = 0;

export function setIntervalFor(domain, value) {
  const state = pacing(domain);
  state.manual = value;
  state.wake?.();
}

function pacing(domain) {
  if (!delays.has(domain)) delays.set(domain, {
    last:0, manual:0, minimum:domain === 'ttks.tw' ? 10 : local && domain === '69shuba.com' ? 8 : domain === 'docln.sbs' ? 5 : 2, until:0
  });
  return delays.get(domain);
}

function delay(ms, signal, state) {
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      if (state) state.wake = null;
      signal.removeEventListener('abort',done);
      if (signal.aborted) reject(signal.reason);
      else resolve();
    }
    if (state) state.wake = done;
    signal.addEventListener('abort',done,{once:true});
  });
}

// 한 탭의 검색·저장 요청이 겹쳐도 Worker의 분당 한도에 여유를 둔다.
const sent = [];
// 실제로 한도에 걸려 대기 중인 경우에만 남은 시간을 알린다.
let waiting = 0;
export function quotaWait() {
  return waiting && sent.length>=165 ? Math.max(0,Math.ceil((sent[0]+61000-Date.now())/1000)) : 0;
}
async function post(path, data, signal) {
  if (!connected) throw Error('검색 서버 연결 전입니다. 등록 출처 링크로 이동할 수 있습니다.');
  for (;;) {
    signal.throwIfAborted();
    const now = Date.now();
    while (sent.length && sent[0] <= now - 61000) sent.shift();
    if (sent.length < 165) {
      sent.push(now);
      if (path==='/document' && new URL(data.url).pathname!=='/robots.txt') {
        const state=pacing(data.site);
        state.last=now;
        if (data.renderSlots) state.lastCanvas=now;
      }
      break;
    }
    waiting++;
    try { await delay(Math.max(1,sent[0]+61000-now),signal); }
    finally { waiting--; }
  }
  return fetch(base + path, {method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
    signal:AbortSignal.any([signal,AbortSignal.timeout(data.renderSlots ? 42000 : 27000)])});
}

// 나로우는 공식 브라우저 API를 우선 사용한다. 격리가 불가능하거나 응답이 없으면 기존 Worker를 사용한다.
function narouDocument(address, signal) {
  const frame = document.createElement('iframe');
  if (!('credentialless' in frame) || address.origin !== 'https://api.syosetu.com' ||
      address.pathname !== '/novelapi/api/') return null;
  const key = address.searchParams.has('ncode') ? 'ncode' : 'word';
  const value = address.searchParams.get(key);
  if (!value) return null;
  return new Promise(resolve => {
    frame.hidden = true;
    frame.credentialless = true;
    frame.sandbox = 'allow-scripts';
    frame.referrerPolicy = 'no-referrer';
    frame.src = 'narou.html#' + new URLSearchParams({[key]:value});
    const stop = () => finish(null);
    const timer = setTimeout(stop,12000);
    function finish(body) {
      clearTimeout(timer);
      signal.removeEventListener('abort',stop);
      window.removeEventListener('message',receiveRows);
      frame.remove();
      resolve(body);
    }
    function receiveRows(event) {
      if (event.source !== frame.contentWindow || event.origin !== 'null') return;
      const rows = event.data;
      if (typeof rows !== 'string' || rows.length > 1048576 || !rows.startsWith('[')) return stop();
      const body = new TextEncoder().encode(rows);
      finish(body.length <= 1048576 ? body : null);
    }
    window.addEventListener('message',receiveRows);
    signal.addEventListener('abort',stop,{once:true});
    document.body.append(frame);
  });
}

// 여러 연재처가 동일한 보조 검색 서비스를 이용한다. 한 검색에서 이 서비스가
// 결과 대신 제한 응답을 보내면 그 서비스에만 남은 재요청을 멈춘다. 다음 검색에서는 다시 확인한다.
const pausedIndexes = new WeakMap();
async function documentReply(request, task) {
  if (task.item.action!=='search' || !['duckduckgo.com','bing.com'].includes(request.site))
    return fetchDocument(request,task);
  let paused=pausedIndexes.get(task.signal);
  if (!paused) pausedIndexes.set(task.signal,paused=new Map());
  const reason=paused.get(request.site);
  if (reason) return {meta:{...request,...reason},body:new Uint8Array()};
  const reply=await fetchDocument(request,task);
  const {status,error}=reply.meta;
  if ([401,403,429,451].includes(status) || (status===502 && error?.includes('HTTP 202'))) {
    const service=request.site==='duckduckgo.com' ? 'DuckDuckGo' : 'Bing';
    paused.set(request.site,{status,error:service+' 응답 제한으로 이번 보조 검색 생략'});
  }
  return reply;
}

async function fetchDocument(request, task) {
  const {signal, notify} = task;
  const state = pacing(request.site);
  const robots = new URL(request.url).pathname === '/robots.txt';
  const meta = {...request};
  // 읽기 전용 요청만 복구한다. 폼 전송, 인증·사람 확인 거절, 작가 부가 조회는 반복하지 않는다.
  const chapter = task.item.action === 'chapter' && !robots;
  const tocRetries = task.item.action==='more' ? [3,6,12] : task.item.action==='open' ? [3,6] : [3];
  const retries = request.form || request.verifyEnding || task.item.action==='author' ? [] : chapter ? [5,10,20] : tocRetries;
  for (let attempt = 0;;attempt++) {
    signal.throwIfAborted();
    // 요청 간격은 동일 출처의 미리보기와 저장 작업 전체가 공유한다.
    while (!robots || attempt || state.until>Date.now()) {
      // 무료 화면 판독 요청이 연달아 도착해도 같은 출처에서 분당 3건을 넘기지 않는다.
      const nextCanvas = request.renderSlots && state.lastCanvas ? state.lastCanvas+23000 : 0;
      const wait = Math.max(nextCanvas,state.until,state.last+1000*Math.max(state.manual,state.minimum))-Date.now();
      if (wait <= 0) break;
      notify?.((attempt ? '재시도 ' + attempt + '/' + retries.length + ' · ' : '') + Math.ceil(wait/1000)+'초 대기');
      await delay(task.item.action==='more' ? Math.min(wait,1000) : wait, signal, state);
    }
    if (!robots) state.last = Date.now();
    const started = Date.now();
    const ticker = task.item.action==='more' && notify ? setInterval(()=>{
      if (!signal.aborted) notify('응답 대기 '+Math.floor((Date.now()-started)/1000)+'초');
    }, 1000) : null;
    try {
      if (!attempt && request.site === 'syosetu.com' && !robots && !request.form) {
        const direct = narouDocument(new URL(request.url),signal);
        if (direct) {
          const body = await direct;
          signal.throwIfAborted();
          if (body) return {meta:{...meta,status:200,mime:'application/json; charset=utf-8'},body};
          await delay(Math.max(0,state.last + 1000*state.minimum - Date.now()),signal);
          state.last = Date.now();
        }
      }
      if (request.renderSlots) notify?.('캔버스 문장을 원문과 다시 대조하고 있습니다.');
      const reply = await post('/document',request,signal);
      meta.status = reply.status;
      state.minimum = Math.max(state.minimum,Number(reply.headers.get('X-Delay')) || 0);
      if (reply.ok) {
        meta.next = reply.headers.get('X-Next');
        meta.mime = reply.headers.get('X-Document-Type');
        return {meta,body:new Uint8Array(await reply.arrayBuffer())};
      }
      meta.error = (await reply.json().catch(()=>null))?.error || 'HTTP '+reply.status;
      if (/사람 확인/.test(meta.error)) state.minimum = Math.max(state.minimum,10);
      const after = reply.headers.get('Retry-After');
      if (after) state.until = Math.max(state.until,Number.isFinite(+after) ? Date.now()+1000*Number(after) : Date.parse(after)||0);
      if (reply.status === 429) state.until = Math.max(state.until, Date.now()+30000);
      if (![408,429,500,502,503,504].includes(reply.status)) break;
      // 429는 출처가 정한 대기 시간 이후에만 재확인한다. 서버가 계속 바쁘면 작업은 보류한다.
      if (reply.status===429 && attempt>=1) break;
    } catch {
      signal.throwIfAborted();
      meta.status = 503;
      meta.error = '서버 연결을 확인하세요.';
    } finally {
      if (ticker!==null) clearInterval(ticker);
    }
    if (attempt >= retries.length) break;
    // 장애 후 여러 사용자의 재요청이 한꺼번에 몰리지 않도록 작은 시간차를 더한다.
    state.until = Math.max(state.until, Date.now()+1000*retries[attempt])+Math.floor(Math.random()*600);
  }
  return {meta,body:new Uint8Array()};
}

// 공개 문서에 포함된 본문 이미지 한 장씩만 요청한다. 인식한 글자는 현재 브라우저에만 남긴다.
let recognizer, idleTimer, pendingOCR=Promise.resolve();
function recognize(bytes,language,signal) {
  signal.throwIfAborted();
  clearTimeout(idleTimer);
  recognizer ||= new Worker(new URL('./engine/ocr/recognize.js?v=089-13',import.meta.url));
  return new Promise(resolve=>{
    const timer=setTimeout(stop,45000);
    function stop(){finish('',true);}
    function finish(value,discard) {
      clearTimeout(timer);signal.removeEventListener('abort',stop);
      if(discard) {recognizer.terminate();recognizer=null;}
      else idleTimer=setTimeout(()=>{recognizer?.terminate();recognizer=null;},60000);
      resolve(value);
    }
    recognizer.onerror=stop;
    recognizer.onmessage=({data})=>finish(data.text,false);
    signal.addEventListener('abort',stop,{once:true});
    recognizer.postMessage({image:bytes,language},[bytes.buffer]);
  });
}

async function picture(request,task) {
  const {site,url,ref}=request;
  const meta={site,url:ref,form:null,status:422};
  let body=new Uint8Array();
  const {signal}=task;
  try{
    const source=activeSites.find(s=>s.id===site&&s.readable);
    if(!source || task.item.action!=='chapter' || site!==task.item.domain)throw Error();
    task.notify?.('본문 이미지 문자 인식 중');
    let bytes;
    if(url.startsWith('data:')) {
      if(!/^data:image\/(?:png|jpeg|webp);base64,/i.test(url) || url.length>1460000) throw Error();
      bytes=Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),c=>c.charCodeAt(0));
    } else {
      const target=new URL(url);
      if(target.protocol!=='https:' || !source.hosts.includes(target.hostname))throw Error();
      const result=await fetchDocument({site,url,media:'text-image'},task);
      if(result.meta.status!==200)throw Error();
      bytes=result.body;
    }
    if(!bytes.length||bytes.length>1048576)throw Error();
    const code=({'영어권':'eng','일어권':'jpn','베트남권':'vie'})[source.region] ||
      (site.endsWith('.tw') || ['sto9.com','sto55.com','sto66.com','czbooks.net','tw.hjwzw.com'].includes(site)?'chi_tra':'chi_sim');
    const result=await (pendingOCR=pendingOCR.catch(()=>{}).then(()=>recognize(bytes,code,signal)));
    if(result) {body=new TextEncoder().encode(result);meta.status=200;}
  } catch {signal.throwIfAborted();}
  return {meta,body};
}

// 원문 문자열을 화면에 직접 삽입하지 않고 작업자 안에서만 판독한다.
async function receive({data}) {
  const {id,request,result,error,kind} = data;
  const task = tasks.get(id);
  if (!task) return;
  if (error) return task.finish(null,Object.assign(Error(error),{kind}));
  if (!request) return task.finish(result);
  const previous = pending.get(request.site) || Promise.resolve();
  const next = previous.catch(()=>{}).then(()=>request.media==='text-image' ? picture(request,task) : documentReply(request,task));
  pending.set(request.site,next);
  try {
    const {meta,body} = await next;
    if (tasks.has(id)) engine.postMessage({id,meta,body},[body.buffer]);
  } catch (e) {
    if (tasks.has(id)) task.finish(null,e);
  } finally {
    if (pending.get(request.site) === next) pending.delete(request.site);
  }
}

// 워커는 최초 입력 때 한 번만 준비해 제목을 입력하는 동안 초기화 시간을 줄인다.
export function prepareSearch() {
  if (connected && !engine) {
    engine = new Worker(new URL('./engine/runner.js?v=089-13',import.meta.url));
    engine.onmessage = receive;
    engine.onerror = () => {
      for (const task of tasks.values()) task.finish(null,Error('검색 엔진 파일을 확인하세요.'));
      engine.terminate();
      engine = null;
    };
  }
}

function run(item,signal,notify) {
  signal.throwIfAborted();
  prepareSearch();
  return new Promise((resolve,reject)=>{
    const id = ++counter;
    function finish(value, error) {
      tasks.delete(id);
      signal.removeEventListener('abort',stop);
      if (error) reject(error); else resolve(value);
    }
    function stop() {
      engine.postMessage({id,cancel:true});
      finish(null,signal.reason);
    }
    tasks.set(id,{item,signal,notify,finish});
    signal.addEventListener('abort',stop,{once:true});
    engine.postMessage({id,task:item});
  });
}

// 여러 페이지로 나뉜 회차는 마지막 페이지 확인 전까지 미리보기나 TXT에 내보내지 않는다.
// 페이지별로 요청을 나눠 출처별 지연·중지·재시도와 다른 출처의 동시 저장을 유지한다.
const previews = new Map();
export function clearPreviews() { previews.clear(); }

// 짧은 시간 안에 같은 작품·회차를 미리 본 뒤 저장하는 경우에만 재사용한다.
// 이미지 재확인, 미완성 본문, 문자 복구 기록은 반드시 원래 재검증 절차를 거친다.
export async function read(item, signal, notify) {
  if (item.action!=='chapter' || item.savedCanvas) return readComplete(item,signal,notify);
  signal.throwIfAborted();
  const {chapter,work}=item;
  const key=JSON.stringify([item.domain,work.url,work.title,chapter.id,chapter.url,chapter.title]);
  const saved=previews.get(key);
  if (item.deferCanvas && saved && saved.until>Date.now()) {
    previews.delete(key);
    return saved.body;
  }
  previews.delete(key);
  const body=await readComplete(item,signal,notify);
  if (!item.deferCanvas && !signal.aborted && body.text && body.text.length<=250000 &&
      !body.notes?.length && !body.canvasProof && !/이미지 확인 필요|문자 복구 불가|�/.test(body.text)) {
    if (previews.size>=8) previews.delete(previews.keys().next().value);
    previews.set(key,{body,until:Date.now()+120000});
  }
  return body;
}

async function readComplete(item, signal, notify) {
  const first = await readItem(item,signal,notify);
  if (item.action !== 'chapter' || item.domain !== 'estar.jp') return first;
  const parts = [], seen = new Set(), notes = new Set();
  let part = first;
  let current = Number(new URL(item.chapter.url).searchParams.get('page'));
  let length = 0;
  while (true) {
    signal.throwIfAborted();
    if (part.title !== item.chapter.title || (part.text && seen.has(part.text)))
      throw Error('회차 제목이 다르거나 같은 페이지가 반복됩니다.');
    for(const note of part.notes || [])notes.add(note);
    if (part.text) {
      length += part.text.length;
      if (length > 4000000) throw Error('한 회차가 너무 깁니다. 원문 사이트에서 확인하세요.');
      parts.push(part.text);
      seen.add(part.text);
    }
    if (part.nextPage == null) break;
    if (part.nextPage !== current + 1) throw Error('본문이 다음 페이지로 이어지지 않습니다.');
    current = part.nextPage;
    notify?.(current+'쪽 확인 중');
    part = await readItem({...item,page:current},signal,notify);
  }
  if (!parts.length) throw Error('이 회차의 전체 본문을 확인하지 못했습니다.');
  return {title:first.title,text:parts.join('\n\n'),notes:[...notes]};
}

async function readItem(item, signal, notify) {
  if (!connected) throw Error('검색 서버가 연결되지 않았습니다.');
  for (let attempt = 0;;attempt++) {
    try { return await run(item,signal,notify); }
    catch (e) {
      if (e.kind !== 'encoding' || item.action !== 'chapter') throw e;
      if (attempt === 3) throw Object.assign(e,{kind:'damaged'});
      const wait = [5,6,8][attempt];
      notify?.('인코딩 확인 · '+wait+'초 후 재시도');
      await delay(wait*1000,signal);
    }
  }
}

export async function translate(text, signal) {
  let output = '';
  while (text) {
    const newline = text.lastIndexOf('\n',3300);
    const size = text.length <= 3300 ? text.length : (newline>1700 ? newline+1 : 3300);
    const end = /[\uD800-\uDBFF]/.test(text[size-1]) ? size-1 : size;
    const part = text.slice(0,end);
    text = text.slice(end);
    if (!part.trim()) {output+=part;continue;}
    const response = await post('/translate',{text:part,language:'auto'},signal);
    if (!response.ok) throw Error('번역을 가져올 수 없어 원문을 표시합니다.');
    const data = await response.json();
    output += data.text + (part.endsWith('\n') && !data.text.endsWith('\n') ? '\n' : '');
  }
  return output;
}
