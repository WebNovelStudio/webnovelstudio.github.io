import {read, translate, activeSites} from './client.js?v=089-13';
import {enqueue} from './downloads.js?v=089-13';

const el = id => document.getElementById(id);
let current;
let episode;

// 같은 DOM을 전환해 탭 사이를 오갈 때 스크롤 위치, 체크 상태와 번역을 유지한다.
export function showPane(pane) {
  el('panes').dataset.pane=pane;
  for (const tab of document.querySelectorAll('[data-go]'))
    tab.setAttribute('aria-pressed',String(tab.dataset.go===pane));
}
function showArticle(text) {
  el('info-tab').setAttribute('aria-pressed',String(!text));
  el('text-tab').setAttribute('aria-pressed',String(text));
  el('book').hidden=!current || text;
  el('preview').hidden=!text;
  el('detail-empty').hidden=Boolean(current);
}
function tocMessage(title, hint) {
  el('toc-message').textContent=title;
  el('toc-hint').textContent=hint;
}
for(const btn of document.querySelectorAll('[data-go]'))btn.onclick=()=>showPane(btn.dataset.go);
el('info-tab').onclick=()=>showArticle(false);
el('text-tab').onclick=()=>showArticle(true);
el('see-book').onclick=()=>{showArticle(false);showPane('detail');};
el('range-toggle').onclick=()=>{
  const visible=el('range-row').hidden;
  el('range-row').hidden=!visible;
  el('range-toggle').setAttribute('aria-expanded',String(visible));
  if(visible)el('from').focus({preventScroll:true});
};

function link(id, url, domain) {
  const host = new URL(url);
  const source = activeSites.find(s=>s.id===domain);
  if (host.protocol !== 'https:' || host.port || host.username || host.password || !source.hosts.includes(host.hostname))
    throw Error('등록된 원문 사이트 주소를 확인하세요.');
  el(id).href = host.href;
}

export function closeBook() {
  current?.controller.abort();
  episode?.controller.abort();
  current = episode = null;
  showPane('results');
  showArticle(false);
  el('close-book').hidden = el('reader').hidden = el('see-book').hidden = true;
  el('text-tab').disabled=true;
  el('toc-empty').hidden=false;
  el('toc-count').textContent=el('toc-status').textContent='';
  tocMessage('작품을 선택하세요','선택한 작품의 공개 회차를 여기서 확인할 수 있습니다.');
  el('range-row').hidden=true;
  el('range-toggle').setAttribute('aria-expanded','false');
  el('toc').replaceChildren();
  el('episode-text').textContent = '';
  el('book-status').textContent = '';
  el('book-link').removeAttribute('href');
  delete el('book-link').dataset.resultUrl;
  el('toc-book-page').hidden=true;
  el('toc-book-page').removeAttribute('href');
}

function resetPreview() {
  el('episode-title').textContent = '본문 미리보기';
  el('episode-status').textContent = '목차에서 회차 제목을 누르세요.';
  el('episode-text').textContent = '';
  el('episode-link').hidden = el('episode-translate').hidden = true;
}

// 목록의 작가 확인이 목차보다 늦게 끝나도 선택 중인 동일 작품만 갱신한다.
export function syncBookAuthor(work) {
  if (current?.selection!==work || !work.author) return;
  current.work.author=work.author;
  el('book-byline').textContent=[work.domain,work.author,work.episodes && work.episodes+'회'].filter(Boolean).join(' · ');
}

export async function openBook(work, onSave, onAuthor) {
  closeBook();
  const book = current = {controller:new AbortController(),selection:work,work,onSave,rows:[],checked:new Set(),
    seen:new Set(),links:new Set(),cursors:new Set(),complete:false};
  const {signal} = book.controller;
  showArticle(false);
  el('book').scrollTop=0;
  el('close-book').hidden=false;
  const source=activeSites.find(s=>s.id===work.domain);
  book.external=source?.externalToc ? source : null;
  el('reader').classList.toggle('external-toc',Boolean(book.external));
  const supported=source?.readable || book.external;
  showPane(supported ? 'toc' : 'detail');
  tocMessage('목차 확인 중',work.title || work.domain);
  el('see-book').hidden=false;
  el('reader').hidden = el('retry-book').hidden = el('book-translate').hidden = true;
  el('book-title').textContent = work.title || '작품 정보 확인 중';
  el('book-byline').textContent = [work.domain,work.author].filter(Boolean).join(' · ');
  el('synopsis').textContent = work.summary || '';
  el('book-status').textContent = '공개 작품 정보와 목차를 불러오고 있습니다.';
  el('from').value = el('to').value = '';

  resetPreview();
  try {
    link('book-link',work.url,work.domain);
    el('book-link').dataset.resultUrl=work.url;
    const reply = await read({action:'open',domain:work.domain,work},signal,notice=>{
      if (!signal.aborted) el('book-status').textContent='목차 확인 중 · '+notice;
    });
    if (signal.aborted) return;
    const {info} = reply;
    // 상세 화면에서 처음 확인한 필명은 클릭한 검색 결과에만 반영한다.
    onAuthor?.(work,info.author || reply.work.author);
    book.work = {...reply.work,author:work.author || reply.work.author,url:info.canonical_url || reply.work.url,title:info.title || reply.work.title};
    book.summary = info.description || reply.work.summary || '';
    book.total = info.total;
    book.lastPath = info.last_path;
    if (book.work.domain==='ixdzs.tw' && book.lastPath) {
      // 이 출처만 공개 주소의 번호가 1부터 연속이라는 점을 엔진에서 검증한다.
      const end = book.lastPath.match(/\/p([1-9]\d*)\.html$/);
      if (end) book.total=Number(end[1]);
    }
    // 목차 위에서는 원문 작품 소개로 이동한다. 파일 받기나 저장 대기열은 시작하지 않는다.
    const pageUrl=reply.bookPage || book.work.url;
    link('book-link',pageUrl,work.domain);
    if (source?.txtMenu || book.external) {
      el('toc-book-page').title=book.external ? '작품 페이지를 새 탭에서 엽니다' : '원문 사이트에서 TXT 다운로드 메뉴와 이용 조건을 확인하세요';
      link('toc-book-page',pageUrl,work.domain);
      el('toc-book-page').hidden=false;
    }
    el('book-title').textContent = book.work.title;
    el('book-byline').textContent = [work.domain,work.author || info.author || reply.work.author,work.episodes && work.episodes+'회'].filter(Boolean).join(' · ');
    el('synopsis').textContent = book.summary;
    const translateButton = el('book-translate');
    translateButton.textContent = '제목·소개 번역';
    translateButton.disabled = translateButton.hidden = false;
    book.status = info.notice || '';
    if (!info.chapters.length && !info.more) {
      book.status ||= source.kind==='official'
        ? '작품 정보 확인 완료 · 회차는 공식 연재처에서 확인하세요.' : '확인된 공개 회차가 없습니다.';
      el('book-status').textContent = book.status;
      tocMessage('공개 목차가 없습니다', '작품 정보에서 원문 페이지를 열어 보세요.');
      if (el('panes').dataset.pane==='toc') showPane('detail');
      return;
    }
    el('book-status').textContent='';
    el('chapter-work').textContent=(work.domain==='ixdzs8.com'?'번체판 · ':'')+book.work.title;
    append(book,info);
    el('toc-empty').hidden=true;
    el('reader').hidden=false;
    el('toc').scrollTop=0;
    // 일부 출처는 다음 회차를 직접 열어야 목차가 늘어난다. 일반 목록만 자동 전개한다.
    if (book.cursor && !info.notice && book.cursor!==book.rows.at(-1)?.url) await more(book);
  } catch (e) {
    if (signal.aborted) return;
    if (!work.title) el('book-title').textContent='작품 주소 확인';
    tocMessage('목차를 열 수 없습니다',e.message);
    if (el('panes').dataset.pane==='toc') showPane('detail');
    el('book-status').textContent=e.message;
    el('retry-book').hidden=false;
    el('retry-book').onclick=()=>openBook(work,onSave,onAuthor);
  }
}

function counts(book) {
  el('toc-count').textContent = (book.external && !book.complete?'일부 · ':'')+book.rows.length+'회';
  el('checked-count').textContent = book.checked.size+'회 선택';
  el('check-all').disabled = !book.complete;
  el('uncheck').disabled = el('save').disabled = book.checked.size===0;
  el('from').max = el('to').max = book.rows.length;
}

function progress(book) {
  return book.rows.length+(book.total ? ' / '+book.total : '')+'회 확인';
}

// 다음 목록이 이전 목록의 끝을 다시 싣는 경우만 허용한다. 새 페이지 전체를 검증한 뒤에만 추가한다.
function newChapters(book, rows, cursor) {
  const fail = () => { throw Error('목차가 반복되거나 앞쪽 회차와 일치하지 않습니다.'); };
  if (!rows.length || new Set(rows.map(c=>c.id)).size!==rows.length ||
      new Set(rows.map(c=>c.url)).size!==rows.length ||
      (cursor && book.cursors.has(JSON.stringify(cursor)))) fail();
  if (book.links.has(rows[0].url)) {
    const start=book.rows.findIndex(c=>c.url===rows[0].url);
    const length=book.rows.length-start;
    if (length>=rows.length) fail();
    for (let i=0;i<length;i++) {
      const prev=book.rows[start+i], next=rows[i];
      if (prev.id!==next.id || prev.url!==next.url || prev.title!==next.title) fail();
    }
    rows=rows.slice(length);
  }
  if (rows.some(c=>book.seen.has(c.id) || book.links.has(c.url))) fail();
  return rows;
}

function sequential(book) {
  return Boolean(book.cursor && book.cursor===book.rows.at(-1)?.url);
}

function append(book, info) {
  const cursor=info.more;
  const chapters=newChapters(book, info.chapters, cursor);
  const nodes = document.createDocumentFragment();
  for (const chapter of chapters) {
    const number = book.rows.length + 1;
    const row = {...chapter,number};
    book.rows.push(row);
    book.seen.add(row.id);
    book.links.add(row.url);
    const line = document.createElement('div');
    if (book.external) {
      const site=book.external;
      const destination=new URL(row.url);
      const match=destination.pathname.match(new RegExp(site.chapterPattern));
      const key=new URL(book.work.url).pathname.match(/\d+/)?.[0];
      if (destination.protocol!=='https:' || destination.username || destination.password || destination.port ||
          !site.hosts.includes(destination.hostname) || destination.search || destination.hash || !match || key!==match[1])
        throw Error('선택한 작품의 원문 회차 주소를 확인할 수 없습니다.');
      const anchor=document.createElement('a');
      anchor.href=destination.href;
      anchor.target='_blank';
      anchor.rel='noopener noreferrer';
      anchor.textContent=row.title;
      anchor.title='원문을 새 탭에서 열기';
      line.append(anchor);
      nodes.append(line);
      continue;
    }
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.setAttribute('aria-label',number+'번 '+row.title+' 선택');
    check.onchange=()=>{
      if (check.checked) book.checked.add(number); else book.checked.delete(number);
      counts(book);
    };
    const button = document.createElement('button');
    button.type='button';
    button.textContent=number+'. '+row.title;
    button.onclick=()=>preview(book,row,button);
    line.append(check,button);
    nodes.append(line);
  }
  el('toc').append(nodes);
  book.cursor = cursor;
  if (cursor) book.cursors.add(JSON.stringify(cursor));
  book.complete = !cursor && info.complete!==false;
  book.status = info.notice || '';
  if (cursor) book.status ||= sequential(book) && book.lastPath
    ? progress(book)+' · 이후 회차는 원문의 다음 링크를 따라 순서대로 확인합니다.'
    : '다음 목차를 확인할 수 있습니다.';
  else if (book.total!=null && book.total!==book.rows.length) {
    book.complete=false;
    book.status='전체 '+book.total+'회 중 '+book.rows.length+'회 확인';
  } else if (book.lastPath && new URL(book.rows.at(-1).url).pathname.replace(/\/+$/,'')!==book.lastPath.replace(/\/+$/,'')) {
    book.complete=false;
    book.status='마지막 공개 회차를 확인하지 못했습니다.';
  } else if (!book.complete) book.status ||= '목차 일부만 확인했습니다.';
  // 두 출처 모두 웹 도구의 선택 순번과 원문에 쓰인 장 번호가 다를 수 있다.
  if (!book.status && book.complete && book.work.domain==='sjks88.com')
    book.status='원문에서 나눈 절(节) 단위입니다. 한 절에 여러 장이 포함될 수 있습니다.';
  if (!book.status && book.complete && book.work.domain==='m.xncwxw.net')
    book.status='원문 목차에 있는 항목만 표시합니다. 왼쪽 순번과 원문 회차 번호가 다를 수 있습니다.';
  if (book.external) {
    book.status=[info.notice,'회차를 선택하면 원문을 새 탭에서 엽니다.'].filter(Boolean).join(' ');
    if (book.complete && book.work.domain==='xsw.tw') {
      const nums=book.rows.map(r=>Number(r.title.match(/^第\s*(\d+)\s*章/)?.[1]));
      const gap=nums.findIndex((n,i)=>i>0 && n>nums[i-1]+1);
      if (gap>0) book.status='원문 목차가 '+nums[gap-1]+'장에서 '+nums[gap]+'장으로 건너뜁니다. '+book.status;
    }
  }
  el('toc-status').textContent=book.status;
  el('more').hidden=!cursor;
  el('more').disabled=false;
  el('more').textContent=sequential(book) && book.lastPath ? '목차 끝까지 확인' : '목차 이어서 확인';
  counts(book);
}

async function more(book, requested=false) {
  if (book.loading) {book.loading.abort();return;}
  if (!book.cursor) return;
  book.loading=new AbortController();
  const signal=AbortSignal.any([book.controller.signal,book.loading.signal]);
  // 별도 회차를 열어야 하는 경로는 직접 선택하고 끝 주소가 확인된 경우에만 연속 진행한다.
  const follow=requested && sequential(book) && book.lastPath;
  try {
    do {
      el('more').textContent='목차 불러오기 중지';
      const notify=notice=>{
        if (!signal.aborted) el('toc-status').textContent=progress(book)+' · '+notice;
      };
      notify('다음 목차를 불러오고 있습니다.');
      const data=await read({action:'more',domain:book.work.domain,work:book.work,
        previous:book.rows.at(-1) || null,cursor:book.cursor,offset:book.rows.length,lastPath:book.lastPath},
        signal,notify);
      signal.throwIfAborted();
      append(book,data);
    } while (book.cursor && (!sequential(book) || follow));
  } catch (error) {
    if (book.controller.signal.aborted) return;
    book.status=progress(book)+' · '+(signal.aborted ? '여기서 멈췄습니다.' : error.message);
    el('toc-status').textContent=book.status;
    el('more').textContent=signal.aborted ? '목차 이어서 확인' : '목차 다시 시도';
  } finally {
    book.loading=null;
  }
}
el('more').onclick=()=>more(current,true);

function select(first,last) {
  for (let n=first; n<=last; n++) {
    current.checked.add(n);
    el('toc').children[n-1].firstChild.checked=true;
  }
  el('toc-status').textContent=current.status;
  counts(current);
}
// 마우스로 체크 칸을 쓸어 범위를 지정한다. 터치 스크롤은 가로채지 않는다.
let drag;
el('toc').addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse' && event.target.type==='checkbox' && event.button===0) {
    drag={start:event.target,checked:!event.target.checked};
  }
});
el('toc').addEventListener('pointerover',event=>{
  const line=event.target.closest('#toc > div');
  if (!drag || !line || !(event.buttons&1) || line.firstChild===drag.start) return;
  for (const box of [drag.start,line.firstChild]) {
    box.checked=drag.checked;
    box.dispatchEvent(new Event('change'));
  }
});
for (const type of ['pointerup','pointercancel','blur']) window.addEventListener(type,()=>{drag=null;});
el('check-all').onclick=()=>select(1,current.rows.length);
el('uncheck').onclick=()=>{
  for (const n of current.checked) el('toc').children[n-1].firstChild.checked=false;
  current.checked.clear();
  counts(current);
};
el('select-range').onclick=()=>{
  const a=el('from').valueAsNumber, b=el('to').valueAsNumber;
  if (!Number.isInteger(a) || !Number.isInteger(b) || a<1 || b<a || b>current.rows.length) {
    el('toc-status').textContent='목차 순번을 1부터 '+current.rows.length+' 사이로 입력하세요.';
    return;
  }
  select(a,b);
};
el('save').onclick=async()=>{
  const book=current;
  el('save').disabled=true;
  try {
    await enqueue(book.work,book.rows.filter(r=>book.checked.has(r.number)),book.translated?.title);
    if (current===book) book.onSave();
  } catch(e) {
    if (current===book) el('toc-status').textContent=e.message;
  } finally {
    if (current===book) counts(book);
  }
};

async function preview(book,chapter,button) {
  episode?.controller.abort();
  const item=episode={controller:new AbortController()};
  const {signal}=item.controller;
  resetPreview();
  el('toc').querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');
  el('episode-title').textContent=chapter.title;
  el('episode-status').textContent='회차를 확인하고 있습니다.';
  el('text-tab').disabled=false;
  el('episode-byline').textContent=book.work.title+' · '+chapter.number+'회';
  showArticle(true);
  showPane('detail');
  el('preview').scrollTop=0;
  try {
    link('episode-link',chapter.url,book.work.domain);
    el('episode-link').hidden=false;
    item.original=await read({action:'chapter',domain:book.work.domain,work:book.work,chapter},signal,
      status=>{if (!signal.aborted) el('episode-status').textContent=status;});
    if (signal.aborted) return;
    el('episode-title').textContent=item.original.title;
    el('episode-status').textContent=item.original.notes?.join(' · ') || '';
    el('episode-text').textContent=item.original.text;
    el('episode-text').scrollTop=0;
    el('episode-translate').hidden=el('episode-translate').disabled=false;
    el('episode-translate').textContent='번역';
  } catch(e) {
    if (!signal.aborted) el('episode-status').textContent=e.message;
  }
}

// 번역 실패나 선택 변경으로 원문 및 TXT 데이터가 덮이지 않게 별도로 보관한다.
async function toggleTranslation(target, type, original, field, label) {
  const {signal}=target.controller;
  const button=el(type+'-translate');
  const status=el(type+'-status');
  button.disabled=true;
  try {
    if (!target.translated) {
      status.textContent='한국어로 번역 중입니다.';
      const title=await translate(original.title,signal);
      const text=await translate(original.text,signal);
      target.translated={title,text};
    }
    if (signal.aborted) return;
    target.showTranslated=!target.showTranslated;
    const shown=target.showTranslated ? target.translated : original;
    el(type+'-title').textContent=shown.title;
    el(field).textContent=shown.text;
    button.textContent=target.showTranslated ? '원문 보기' : label;
    status.textContent=type==='book' && target.rows.length ? '' : target.status || '';
  } catch {
    if (!signal.aborted) status.textContent='번역을 가져오지 못해 원문을 유지합니다.';
  } finally {
    if (!signal.aborted) button.disabled=false;
  }
}
el('book-translate').onclick=()=>toggleTranslation(current,'book',{title:current.work.title,text:current.summary},'synopsis','제목·소개 번역');
el('episode-translate').onclick=()=>toggleTranslation(episode,'episode',episode.original,'episode-text','번역');
