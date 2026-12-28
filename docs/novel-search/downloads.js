import {catalog} from './catalog-088.js?v=088-p7';
import {read, setIntervalFor} from './client.js?v=088-p7';

const el = id=>document.getElementById(id);
const jobs = new Map();
// 제외한 출처에 새 요청을 보내지 않는다. 이미 보관한 본문은 그대로 내려받을 수 있다.
const enabled = new Set(catalog.sites.filter(s=>s.readable).map(s=>s.id));
const active = new Map();
const intervals = new Map();
const cards = new Map();
let database;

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
function persist(job, body) {
  return transaction(['jobs','chapters'],'readwrite',(meta,text)=>{
    if (body) text.put(body,[job.id,job.next-1]);
    meta.put(job);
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
    box.append(node('h3',fileName(job)),node('p',site,'muted'),progress,state,controls,settings,details);
    el('jobs').prepend(box);
    cards.set(job.id,{box,progress,state,controls,input,details,skipped});
  }
  const card=cards.get(job.id);
  card.progress.max=job.rows.length;
  card.progress.value=job.next;
  const count=job.next-job.skipped.length;
  card.state.textContent=(job.notice || job.status)+' · '+count+' / '+job.rows.length+'회 저장 · 건너뜀 '+job.skipped.length;
  card.details.hidden=!job.skipped.length;
  card.skipped.textContent=job.skipped.map(c=>c.number+'번 · '+c.title+' · '+c.reason).join('\n');
  if (card.status===job.status && card.hasText===Boolean(count)) return;
  card.status=job.status;card.hasText=Boolean(count);
  const controls=card.controls;
  controls.replaceChildren();
  if (job.status==='저장 중' || job.status==='대기') {
    action(controls,'저장 중지',async()=>{
      if (job.status==='저장 중') active.get(site)?.abort();
      else {job.status='중지';display(job);await persist(job);}
    });
  } else {
    if (job.next<job.rows.length && enabled.has(site)) action(controls,'이어서 저장',()=>{
      job.status='대기';job.notice='';job.damage=0;
      display(job);schedule(site);
    },true);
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
      el('no-jobs').hidden=jobs.size>0;
    });
  }
}

// 동일 출처의 다음 작품은 현재 작업을 중지하거나 완료한 뒤에만 시작한다.
async function schedule(site) {
  if (!enabled.has(site) || active.has(site)) return;
  const job=[...jobs.values()].find(j=>j.status==='대기' && j.work.domain===site);
  if (!job) return;
  const controller=new AbortController();
  const {signal}=controller;
  active.set(site,controller);
  job.status='저장 중';job.notice='';
  display(job);
  try {
    while (job.next<job.rows.length) {
      signal.throwIfAborted();
      const chapter=job.rows[job.next];
      const updated={...job,next:job.next+1,notice:'',damage:0};
      let body;
      try {
        body=await read({action:'chapter',work:job.work,domain:site,chapter},signal,notice=>{
          if (!signal.aborted) {job.notice=notice;display(job);}
        });
      } catch(e) {
        if (!['damaged','systematic'].includes(e.kind)) throw e;
        updated.skipped=[...job.skipped,{number:chapter.number,title:chapter.title,reason:e.message}];
        if (e.kind==='systematic') updated.damage=job.damage+1;
      }
      signal.throwIfAborted();
      await persist(updated,body);
      Object.assign(job,updated);
      display(job);
      if (job.damage>=3) throw Error('연속 3회 한자 손상 감지 · 원문을 확인한 후 이어서 저장하세요.');
    }
    job.status='완료';
  } catch(e) {
    job.status='중지';
    job.notice=signal.aborted ? '' : '중지 · '+e.message;
  } finally {
    active.delete(site);
    display(job);
    await persist(job).catch(message);
    schedule(site);
  }
}

let ready;
export function initQueue() {
  database=openDatabase();
  ready=(async()=>{
    for (const {site,value} of await transaction(['delays'],'readonly',d=>d.getAll())) {
      intervals.set(site,value);setIntervalFor(site,value);
    }
    const saved=await transaction(['jobs'],'readonly',store=>store.getAll());
    for (const job of saved.sort((a,b)=>a.created-b.created)) {
      job.status=job.next===job.rows.length ? '완료' : '중지';
      if (job.status==='중지' && !enabled.has(job.work.domain)) job.notice='등록 제외 · 기존 저장분만 이용 가능';
      jobs.set(job.id,job);
      display(job);
    }
  })();
  ready.catch(()=>message(Error('브라우저에서 사이트 데이터 저장을 허용해야 이어서 저장할 수 있습니다.')));
  window.addEventListener('pagehide',()=>{
    for (const job of jobs.values()) if (job.status==='대기') {job.status='중지';display(job);}
    for (const c of active.values()) c.abort();
  });
}
export async function enqueue(work, rows, translation) {
  await ready;
  if (!enabled.has(work.domain)) throw Error('등록되지 않은 출처입니다.');
  if (!rows.length) throw Error('회차를 선택하세요.');
  const job={id:crypto.randomUUID(),created:Date.now(),work,translation,rows,next:0,skipped:[],damage:0,status:'대기',notice:''};
  await persist(job);
  jobs.set(job.id,job);
  display(job);schedule(work.domain);
}
