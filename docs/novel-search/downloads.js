import {catalog} from './catalog-088.js?v=089-10';
import {read, setIntervalFor, clearPreviews} from './client.js?v=089-10';

const el = id=>document.getElementById(id);
const jobs = new Map();
// 제외한 출처에 새 요청을 보내지 않는다. 이미 보관한 본문은 그대로 내려받을 수 있다.
const enabled = new Set(catalog.sites.filter(s=>s.readable).map(s=>s.id));
const active = new Map();
const intervals = new Map();
const cards = new Map();
let database,resetting=false,leaving=false;
const updates=typeof BroadcastChannel==='function' ? new BroadcastChannel('wns-download-events') : null;
const resetButton=el('reset-jobs');

// 두 번 확인한 뒤에도 빈 문장이 있으면 기존 회차를 남기고 수동 재확인을 제공한다.
function imageRows(job) {
  if (job.work.domain!=='ttks.tw') return [];
  return (job.notes || []).filter(n=>n.message.includes('이미지 확인 필요')).map(n=>n.number);
}

function openDatabase() {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('wns-public-downloads',1);
    req.onupgradeneeded=()=>{
      const db=req.result;
      db.createObjectStore('jobs',{keyPath:'id'});
      db.createObjectStore('chapters');
      db.createObjectStore('delays');
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('다른 검색기 탭을 닫아 주세요.'));
  });
}

// 한 회차의 본문과 진행 순번은 같은 트랜잭션에서 확정한다.
async function transaction(stores, mode, fn) {
  const db=await database;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(stores,mode);
    const op=fn(...stores.map(store=>tx.objectStore(store)));
    tx.oncomplete=()=>resolve(op?.result);
    tx.onabort=()=>reject(tx.error || Error('저장 공간을 확인하세요.'));
  });
}
async function persist(job, body, index=job.next-1, create=false) {
  // 초기화 직후 다른 탭에서 끝난 요청도 이전 작업을 되살릴 수 없다.
  const db=await database;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['jobs','chapters'],'readwrite');
    const meta=tx.objectStore('jobs');
    const check=meta.get(job.id);
    check.onsuccess=()=>{
      if (!create && (!check.result || resetting)) {tx.abort();return;}
      if (body) tx.objectStore('chapters').put(body,[job.id,index]);
      meta.put(job);
    };
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error || new DOMException('작업이 삭제되었습니다.','AbortError'));
  });
}
function fileName(job) {
  const title=job.translation && job.translation!==job.work.title ? job.translation+'('+job.work.title+')' : job.work.title;
  return title.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,140).trim() || 'novel';
}
function partRange(id) {
  return IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER]);
}
async function stored(job) {
  const parts=await transaction(['chapters'],'readonly',text=>text.getAll(partRange(job.id)));
  if (!parts.length || parts.length!==job.next-job.skipped.length) throw Error('저장된 회차 수가 일치하지 않습니다.');
  return parts;
}
function output(parts) {
  return new Blob(['\uFEFF', ...parts.map(p=>p.title+'\r\n\r\n'+p.text.replace(/\r\n?|\n/g,'\r\n')+'\r\n\r\n')],
    {type:'text/plain;charset=utf-8'});
}
async function download(job) {
  const blob=output(await stored(job));
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=fileName(job)+'.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}

// 폴더 API가 있는 브라우저는 원본 합본과 회차별 파일을 함께 내보낸다.
// 기존 사용자 파일을 덮어쓰지 않도록 매번 독립된 하위 폴더를 사용한다.
async function exportFolder(job) {
  let dir;
  try {dir=await window.showDirectoryPicker({mode:'readwrite'});}
  catch(e) {if(e.name==='AbortError') return;throw e;}
  const folder=await dir.getDirectoryHandle(fileName(job).slice(0,48)+'-'+crypto.randomUUID().slice(0,10),{create:true});
  const parts=await stored(job);
  async function write(target,name,blob) {
    const file=await target.getFileHandle(name,{create:true});
    const stream=await file.createWritable();
    try {await stream.write(blob);await stream.close();}
    catch(e) {await stream.abort().catch(()=>{});throw e;}
  }
  await write(folder,fileName(job)+'.txt',output(parts));
  const source=[job.work.title,job.work.url,''];
  const chapters=await folder.getDirectoryHandle('회차별 원문',{create:true});
  let index=0;
  for (const row of job.rows.slice(0,job.next)) {
    const entry=job.skipped.find(skip=>skip.number===row.number);
    if (entry) source.push('건너뜀 · '+entry.number+' · '+entry.title+' · '+entry.reason+' · '+row.url);
    else {
      const name=String(row.number).padStart(5,'0')+'.txt';
      await write(chapters,name,output([parts[index++]]));
      source.push(name+' · '+row.title+' · '+row.url);
    }
  }
  await write(folder,'출처.txt',new Blob(['\uFEFF',source.join('\r\n')],{type:'text/plain;charset=utf-8'}));
  cards.get(job.id)?.state.append(' · 폴더 저장 완료');
}

function message(error) {
  el('queue-error').textContent=error.message || '브라우저 저장 공간을 확인하세요.';
}
function node(tag, text='', cls='') {
  const value=document.createElement(tag);
  value.textContent=text;
  value.className=cls;
  return value;
}
function action(parent,label,fn,primary=false) {
  const button=node('button',label,'button '+(primary?'primary':'quiet'));
  button.type='button';
  button.onclick=async()=>{
    button.disabled=true;
    try {await fn();} catch(e){message(e);}
    finally {button.disabled=false;}
  };
  parent.append(button);
  return button;
}
function display(job) {
  if (resetting || !jobs.has(job.id)) return;
  resetButton.disabled=false;
  el('no-jobs').hidden=jobs.size>0;
  const site=job.work.domain;
  if (!cards.has(job.id)) {
    const box=node('article','','job');
    const progress=node('progress');
    progress.setAttribute('aria-label',job.work.title+' 저장 진행률');
    const state=node('p');
    state.setAttribute('role','status');
    const controls=node('div','','actions');
    const settings=node('div','','actions');
    const label=node('label','출처 요청 간격(초) ');
    const input=node('input');
    input.type='number';
    input.min=2;input.max=300;
    input.placeholder='자동';
    input.value=intervals.get(site) || '';
    label.append(input);
    settings.append(label);
    async function apply(value) {
      if (value && (!Number.isInteger(value) || value<2 || value>300)) throw Error('2~300초 사이의 정수를 입력하세요.');
      await transaction(['delays'],'readwrite',delays=>delays.put({site,value},site));
      intervals.set(site,value);
      setIntervalFor(site,value);
      for (const [id,card] of cards) if (jobs.get(id).work.domain===site) card.input.value=value || '';
      el('queue-error').textContent='';
    }
    action(settings,'적용',()=>{
      if (!input.value || !input.valueAsNumber) throw Error('2~300초 사이의 정수를 입력하세요.');
      return apply(input.valueAsNumber);
    });
    action(settings,'자동 조정',()=>apply(0));
    const details=node('details');
    const skipped=node('p');
    details.append(node('summary','건너뛴 회차'),skipped);
    action(details,'전체 목록 복사',async()=>{
      await navigator.clipboard.writeText(skipped.textContent);
      details.querySelector('summary').textContent='건너뛴 회차 · 복사 완료';
    });
    const changes=node('details','','job-repairs');
    const notes=node('p');
    changes.append(node('summary','문자 복구 · 화면 순서 · 이미지 인식'),notes);
    box.append(node('h3',fileName(job)),node('p',site,'muted'),progress,state,controls,settings,details,changes);
    el('jobs').prepend(box);
    cards.set(job.id,{box,progress,state,controls,input,details,skipped,changes,notes});
  }
  const card=cards.get(job.id);
  card.progress.max=job.rows.length;
  card.progress.value=job.next;
  const count=job.next-job.skipped.length;
  // 이전 브라우저 저장 형식은 유지하면서 파일에 빈 회차가 있으면 부분 완료로 알린다.
  const label=job.status==='완료' && job.skipped.length ? '부분 완료' : job.status;
  card.state.textContent=(job.notice || label)+' · '+count+' / '+job.rows.length+'회 저장 · 건너뜀 '+job.skipped.length;
  card.changes.hidden=!job.notes?.length;
  card.notes.textContent=(job.notes || []).map(c=>c.number+'번 · '+c.message).join('\n');
  if (job.notes?.length) {
    const review = job.notes.filter(note=>/확인 필요|복구 불가|대조 권장/.test(note.message)).length;
    if (review) card.state.append(' · 원문 확인 필요 '+review+'회');
    if (job.notes.length > review) card.state.append(' · 보정 기록 '+(job.notes.length-review)+'회');
  }
  card.details.hidden=!job.skipped.length;
  card.skipped.textContent=job.skipped.map(c=>c.number+'번 · '+c.title+' · '+c.reason).join('\n');
  const missingImages=imageRows(job);
  if (card.status===job.status && card.hasText===Boolean(count) && card.missingImages===missingImages.length) return;
  card.missingImages=missingImages.length;
  card.status=job.status;card.hasText=Boolean(count);
  const controls=card.controls;
  controls.replaceChildren();
  if (job.status==='저장 중' || job.status==='대기') {
    action(controls,'저장 중지',async()=>{
      job.manual=true;
      const running=active.get(site);
      if (job.status==='저장 중' && running?.id===job.id) running.abort();
      else {job.status='중지';job.notice='';display(job);await persist(job);}
    });
  } else {
    if ((job.next<job.rows.length || job.skipped.length || job.repairImages) && enabled.has(site)) action(controls,
        job.repairImages?'이미지 재확인 계속':job.next<job.rows.length?'이어서 저장':'빠진 회차 다시 받기',async()=>{
      job.status='대기';job.notice='';job.manual=false;job.retryMissing=true;
      await persist(job);display(job);schedule(site);
    },true);
    if (missingImages.length && enabled.has(site) && job.status==='완료') {
      action(controls,'이미지 문장 다시 확인',()=>{
        job.imageRequest='manual';
        schedule(site);
      });
    }
    if (count) {
      action(controls,'TXT 받기',()=>download(job),true);
      if (window.showDirectoryPicker) action(controls,'폴더로 저장',()=>exportFolder(job));
    }
    action(controls,'삭제',async()=>{
      if (!confirm('이 브라우저에 보관한 회차와 저장 기록을 삭제할까요?')) return;
      await transaction(['jobs','chapters'],'readwrite',(meta,text)=>{
        meta.delete(job.id);text.delete(partRange(job.id));
      });
      cards.delete(job.id);
      jobs.delete(job.id);
      card.box.remove();
      el('no-jobs').hidden=jobs.size>0;resetButton.disabled=!jobs.size;
      updates?.postMessage({deleted:[job.id]});
    });
  }
}

function forget(ids) {
  for(const id of ids) {
    const job=jobs.get(id);
    if (!job) continue;
    const running=active.get(job.work.domain);
    if(running?.id===id) running.abort();
    jobs.delete(id);
    cards.get(id)?.box.remove();
    cards.delete(id);
  }
  resetButton.disabled=!jobs.size;
  el('no-jobs').hidden=jobs.size>0;
}

async function resetQueue() {
  if(resetting || !jobs.size || !confirm('이 브라우저의 모든 다운로드를 중지하고 목록과 저장된 회차를 삭제할까요?\n이미 받은 TXT 파일과 출처별 요청 간격 설정은 유지됩니다.'))return;
  resetting=true;resetButton.disabled=true;
  for(const c of active.values()) c.abort();
  try {
    // 두 저장소를 한 번에 정리한다. 다른 탭에만 보이는 작업도 함께 알린다.
    const removed=await transaction(['jobs','chapters'],'readwrite',(meta,text)=>{
      const ids=meta.getAllKeys();meta.clear();text.clear();return ids;
    });
    clearPreviews();
    forget([...jobs.keys()]);
    updates?.postMessage({deleted:removed});
    el('queue-error').textContent='';
  } catch(e) {
    resetting=false;
    for (const job of jobs.values()) {job.status='중지';display(job);}
    message(e);
  } finally {resetting=false;resetButton.disabled=!jobs.size;}
}

async function online(job,signal) {
  while(navigator.onLine===false) {
    signal.throwIfAborted();
    job.notice='인터넷 연결을 기다리는 중';display(job);
    await new Promise(resolve=>{
      function done(){
        window.removeEventListener('online',done);
        signal.removeEventListener('abort',done);
        resolve();
      }
      window.addEventListener('online',done);
      signal.addEventListener('abort',done);
    });
  }
  signal.throwIfAborted();
}

async function part(job,index,signal,repair) {
  const chapter=job.rows[index],site=job.work.domain;
  // 재검증용 문단은 중계기에 전송하지 않는다. 현재 브라우저의 판독 작업자만 비교한다.
  const old=repair==='image' ? await transaction(['chapters'],'readonly',s=>s.get([job.id,index])) : null;
  const savedCanvas=old?.canvasProof;
  let body,failed;
  for (;;) {
    await online(job,signal);
    job.notice=repair==='image'?'이미지 문장 재확인 중':repair?'빠진 회차 재확인 중':'';display(job);
    try {
      body=await read({action:'chapter',work:job.work,domain:site,chapter,
        deferCanvas:repair!=='image',savedCanvas},signal,notice=>{
        if (!signal.aborted) {job.notice=notice;display(job);}
      });
      break;
    } catch(e) {
      signal.throwIfAborted();
      if(navigator.onLine===false) continue;
      // 출처 전체가 닫혔을 때는 같은 거절을 모든 회차에 반복하지 않는다.
      if(['engine','denied','limited'].includes(e.kind) ||
         /사람 확인|자동 조회 규칙|자동 조회를 제한|HTTP (?:Error )?(?:401|403|429|451)|등록된 출처와 올바른 입력값/.test(e.message)) throw e;
      failed={number:chapter.number,title:chapter.title,reason:e.message,index};
      break;
    }
  }
  signal.throwIfAborted();
  if (repair==='image') {
    // 같은 회차가 나중에 바뀌어도 기존에 읽고 저장한 문장을 잃지 않는다.
    if (!body || body.text.includes('[이미지 확인 필요]')) return;
    if (!old || old.title!==body.title) return;
    const chunks=old.text.split('[이미지 확인 필요]');
    if (chunks.length<2 || !body.text.startsWith(chunks[0]) || !body.text.endsWith(chunks.at(-1))) return;
    let offset=chunks[0].length;
    for (const chunk of chunks.slice(1)) {
      const position=body.text.indexOf(chunk,offset);
      if (position<offset) return;
      offset=position+chunk.length;
    }
    if (!body.notes?.length) body.notes=['캔버스 문단 재조회 복원'];
  }
  const skipped=job.skipped.filter(s=>s.number!==chapter.number);
  if(failed) skipped.push(failed);
  skipped.sort((a,b)=>a.number-b.number);
  const notes=(job.notes || []).filter(s=>s.number!==chapter.number);
  if(body?.notes?.length) notes.push({number:chapter.number,message:body.notes.join(' · ')});
  const updated={...job,next:repair?job.next:index+1,skipped,notes,notice:''};
  await persist(updated,body,index);
  Object.assign(job,{next:updated.next,skipped,notes,notice:''});
  display(job);
  return failed;
}

async function workQueue(job,controller) {
  const {signal}=controller;
  if(!jobs.has(job.id)||job.manual||signal.aborted)return;
  const latest=await transaction(['jobs'],'readonly',m=>m.get(job.id));
  if(!latest) {forget([job.id]);return;}
  const request=job.imageRequest;
  delete job.imageRequest;
  Object.assign(job,latest);
  const images=Boolean((request==='manual' || job.repairImages) && imageRows(job).length);
  if (job.manual || job.status==='완료' && !job.retryMissing && !images) {display(job);return;}
  job.repairImages=images;
  job.status='저장 중';job.notice='';display(job);
  try {
    await persist(job);
    const retry=[];
    if(job.retryMissing) for(const miss of job.skipped) {
      const index=miss.index??job.rows.findIndex(r=>r.number===miss.number);
      if(index>=0)retry.push(index);
    }
    while(job.next<job.rows.length) {
      const index=job.next;
      const error=await part(job,index,signal,false);
      if(error && !/404|403|로그인|유료|구매|접근 제한|비공개/.test(error.reason))retry.push(index);
    }
    // 이미 성공한 회차를 다시 받지 않는다. 원래 순번의 빈 칸만 한 번 더 채운다.
    for (const index of retry)await part(job,index,signal,true);
    // 첫 순회와 빠진 회차 처리가 끝난 시점에만 가려진 회차를 원래 순번으로 다시 읽는다.
    const pending=new Set(imageRows(job));
    if (pending.size) {
      job.repairImages=true;
      for (let i=0;i<job.rows.length;i++) {
        if (!pending.has(job.rows[i].number)) continue;
        try {await part(job,i,signal,'image');}
        catch (error) {
          signal.throwIfAborted();
          if (error.name==='QuotaExceededError' || error.kind==='engine') throw error;
          if (['denied','limited'].includes(error.kind) || /자동 조회|HTTP (?:Error )?(?:401|403|429|451)|사람 확인/.test(error.message)) throw error;
        }
      }
    }
    job.repairImages=false;
    job.status='완료';job.retryMissing=false;job.notice='';
  } catch(e) {
    if(!jobs.has(job.id)||resetting)return;
    if(leaving && !job.manual) {job.status='대기';job.retryMissing=true;job.notice='';}
    else {
      job.status='중지';
      job.notice=signal.aborted?'':e.name==='QuotaExceededError'?'기기 저장 공간 부족 · 공간 확보 후 이어서 저장':'중지 · '+e.message;
    }
  } finally {
    if(!resetting&&jobs.has(job.id)) {
      display(job);
      await persist(job).catch(e=>{if(e.name==='AbortError')forget([job.id]);else message(e);});

      updates?.postMessage({changed:job.id});
    }
  }
}

// 다른 출처는 병행하고, 한 출처는 순서대로 받는다. 두 탭에서 동일 작업을 중복 실행하지 않는다.
async function schedule(site) {
  if(resetting || leaving || !enabled.has(site) || active.has(site))return;
  const job=[...jobs.values()].find(j=>!j.manual && j.work.domain===site && (j.status==='대기'||j.imageRequest));
  if(!job)return;
  const c=new AbortController();c.id=job.id;active.set(site,c);
  try {
    if(navigator.locks) await navigator.locks.request('wns-task-'+job.id,{signal:c.signal},()=>workQueue(job,c));
    else await workQueue(job,c);
  } catch(e) {
    if(!c.signal.aborted && jobs.has(job.id)) {job.status='중지';job.notice=e.message;display(job);}
  } finally {active.delete(site);schedule(site);}
}

let ready;
export function initQueue() {
  database=openDatabase();
  resetButton.onclick=()=>resetQueue().catch(message);
  ready=(async()=>{
    for (const {site,value} of await transaction(['delays'],'readonly',d=>d.getAll())) {
      intervals.set(site,value);setIntervalFor(site,value);
    }
    const saved=await transaction(['jobs'],'readonly',store=>store.getAll());
    for (const job of saved.sort((a,b)=>a.created-b.created)) {
      if (job.next===job.rows.length && !job.retryMissing && job.status==='완료') job.status='완료';
      else if (enabled.has(job.work.domain) && !job.manual && ['대기','저장 중'].includes(job.status)) {
        job.status='대기';job.notice='';
      } else {
        job.status='중지';
        if(!enabled.has(job.work.domain))job.notice='등록 제외 · 기존 저장분만 이용 가능';
      }
      jobs.set(job.id,job);display(job);
    }
    for(const job of jobs.values()) schedule(job.work.domain);
  })();
  ready.catch(()=>message(Error('브라우저에서 사이트 데이터 저장을 허용해야 이어서 저장할 수 있습니다.')));
  if(updates)updates.onmessage=async({data})=>{
    if(Array.isArray(data?.deleted))forget(data.deleted);
    if(data?.changed && jobs.has(data.changed)) {
      const job=jobs.get(data.changed);
      if(active.get(job.work.domain)?.id===job.id)return;
      const newer=await transaction(['jobs'],'readonly',m=>m.get(job.id));
      if(newer && jobs.has(job.id)){Object.assign(job,newer);display(job);}
    }
  };
  window.addEventListener('pagehide',()=>{leaving=true;for(const c of active.values())c.abort();});
  window.addEventListener('pageshow',()=>{leaving=false;for(const job of jobs.values()){schedule(job.work.domain);}});
}
export async function enqueue(work, rows, translation) {
  await ready;
  if(resetting)throw Error('다운로드 목록 초기화 중입니다.');
  if (!enabled.has(work.domain)) throw Error('등록되지 않은 출처입니다.');
  if (!rows.length) throw Error('회차를 선택하세요.');
  const job={id:crypto.randomUUID(),created:Date.now(),work,translation,rows,next:0,skipped:[],notes:[],status:'대기',notice:''};
  await persist(job,null,-1,true);
  jobs.set(job.id,job);
  display(job);schedule(work.domain);
}
