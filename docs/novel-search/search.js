// 기존 링크 전용 목록이 브라우저에 남아 있어도 검색 경로가 포함된 목록을 읽는다.
import {catalog} from './catalog-088.js?v=089-3';

import {connected, read} from './client.js?v=089-3';
import {openBook, closeBook, showPane} from './reader.js?v=089-3';
import {initQueue} from './downloads.js?v=089-3';

const pageSize = 20;
const byId = id => document.getElementById(id);
const form = byId('search-form');
const query = byId('search-query');
const clearQuery = byId('clear-query');
const queryStatus = byId('query-status');
const kindFilter = byId('source-kind');
const regionFilter = byId('source-region');
const routeFilter = byId('source-route');
const list = byId('source-list');
const pages = byId('source-pages');
const workspace = byId('source-workspace');
const details = byId('source-details');
const searchTab = byId('search-tab');
const downloadsTab = byId('downloads-tab');
const compact = matchMedia('(max-width: 950px)');
const languageOrder = ['중어권', '베트남권', '일어권', '영어권', '한국어권'];
const collator = new Intl.Collator('ko');

const sites = catalog.sites.slice().sort((left, right) => {
  const kindOrder = Number(left.kind !== 'official') - Number(right.kind !== 'official');
  const language = regionOrder(left.region) - regionOrder(right.region);
  return kindOrder || language || collator.compare(left.name, right.name) || collator.compare(left.id, right.id);
});
const siteById = new Map(sites.map(site=>[site.id, site]));
const listCount = sites.filter(site => site.listOnly).length;
const readable = site => site.readable === true;
const scope = byId('scope');
const registry = byId('registry');
const results = byId('results');
const receipts = byId('receipts');
const stopSearch = byId('stop-search');
const workList = byId('work-list');
let activeSearch;
let works = [];
let shown = pageSize;
const regionNames = [...new Set(sites.map(site => site.region))].sort((a, b) => regionOrder(a) - regionOrder(b));

let selectedId = sites[0]?.id ?? null;
let page = 1;
let searchTerm = '';
let originalAddress = null;
let submittedInput = '';

function regionOrder(name) {
  const index = languageOrder.indexOf(name);
  return index < 0 ? languageOrder.length : index;
}

// 번역명, 원래 사이트 이름, 도메인을 고정 순서로 표시해 비슷한 이름의 출처를 구별한다.
function sourceLabel(site) {
  return site.name + '(' + site.native + ') ' + site.id;
}
function pageAddress(url, site) {
  const value=permittedAddress(url,site);
  if (!site.pageOnly || !value || !site.workPattern) return null;
  const parsed=new URL(value);
  return !parsed.search && !parsed.hash && new RegExp(site.workPattern).test(parsed.pathname) ? value : null;
}

function kindLabel(site) {
  return site.kind === 'official' ? '공식 연재처' : '미러';
}

function element(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function permittedAddress(value, site) {
  try {
    const address = new URL(value);
    if (address.protocol !== 'https:' || address.username || address.password || address.port
        || !site.hosts.includes(address.hostname)) return null;
    return address.href;
  } catch {
    return null;
  }
}

function searchAddress(site, term) {
  if (!site.searchTemplate || !term) return null;
  try {
    return permittedAddress(site.searchTemplate.replaceAll('{query}', encodeURIComponent(term)), site);
  } catch {
    return null;
  }
}

function sourceAction(site) {
  if (originalAddress?.siteId === site.id) return {url: originalAddress.url, label: '원문 열기'};
  const address = searchAddress(site, searchTerm);
  if (address) return {url: address, label: '제목 검색'};
  return {url: permittedAddress(site.home, site), label: '사이트 열기'};
}

function setLink(link, action, suffix = '') {
  const arrow = element('span', '', '↗');
  arrow.setAttribute('aria-hidden', 'true');
  link.replaceChildren(document.createTextNode(action.label + suffix + ' '), arrow);
  if (action.url) link.href = action.url;
  else link.removeAttribute('href');
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
}

function matchingSites() {
  if (originalAddress) return sites.filter(site => site.id === originalAddress.siteId);
  return sites.filter(site => {
    if (kindFilter.value !== 'all' && site.kind !== kindFilter.value) return false;
    if (regionFilter.value !== 'all' && site.region !== regionFilter.value) return false;
    if (routeFilter.value === 'search' && site.listOnly) return false;
    if (routeFilter.value === 'readable' && !readable(site)) return false;
    if (routeFilter.value === 'menu' && !(readable(site) && site.txtMenu)) return false;
    if (routeFilter.value === 'page' && !site.pageOnly) return false;
    if (routeFilter.value === 'home' && !site.listOnly) return false;
    return true;
  });
}

function showStatus(message, error = false) {
  queryStatus.textContent = message;
  byId('query-hint').hidden=Boolean(message);
  queryStatus.classList.toggle('error', error);
}

function showList() {
  workspace.dataset.view = 'list';
}

function showDetail(siteId, moveFocus = false) {
  selectedId = siteId;
  for (const button of list.querySelectorAll('.source-select')) {
    button.setAttribute('aria-pressed', String(button.dataset.id === selectedId));
  }
  renderDetail();
  if (compact.matches && moveFocus) {
    workspace.dataset.view = 'detail';
    byId('source-name').focus({preventScroll: true});
    details.scrollIntoView({block: 'start'});
  }
}

function cap(name, text, supported) {
  const cell = byId(name);
  cell.textContent = text;
  cell.dataset.supported = String(Boolean(supported));
}

function renderDetail() {
  const site = sites.find(entry => entry.id === selectedId);
  details.hidden = !site;
  if (!site) return;
  byId('source-name').textContent = site.name;
  byId('source-domain').textContent = site.native + ' · ' + site.id;
  byId('source-kind-label').textContent = kindLabel(site);
  byId('source-region-label').textContent = site.region;
  const action = sourceAction(site);
  const primaryLink = byId('source-primary');
  const homeLink = byId('source-home');
  setLink(primaryLink, action, action.label === '제목 검색' ? ' 열기' : '');
  const home = permittedAddress(site.home, site);
  setLink(homeLink, {url: home, label: '첫 화면 열기'});
  homeLink.hidden = Boolean(action.url === home || !home);
  if (originalAddress?.siteId === site.id) {
    byId('source-link-hint').textContent = '입력한 등록 출처의 HTTPS 주소로 직접 이동합니다.';
  } else if (site.searchTemplate && searchTerm) {
    byId('source-link-hint').textContent = '현재 입력한 제목으로 해당 사이트의 검색 화면을 엽니다.';
  } else if (site.searchTemplate) {
    byId('source-link-hint').textContent = '제목을 입력하고 검색을 누르면 이 출처의 제목 검색 링크가 만들어집니다.';
  } else {
    byId('source-link-hint').textContent = '사이트에서 직접 작품 제목을 검색할 수 있습니다.';
  }
  cap('cap-link', site.searchTemplate ? '연결 지원' : '사이트 열기', Boolean(site.searchTemplate));
  cap('cap-search', site.listOnly ? '공개 목록 안에서 검색' : '사이트 제목 검색', site.route === 'search');
  cap('cap-preview', readable(site) ? '공개 회차' : '작품 정보', readable(site));
  cap('cap-download', readable(site) ? (site.txtMenu ? '공개 회차 · 원문 TXT 메뉴' : '공개 회차') : '원문 사이트 이용', readable(site));
  byId('source-availability').textContent = (site.note ? site.note + '. ' : '') +
    (connected ? '사이트의 자동 조회 제한과 사람 확인 여부에 따라 달라질 수 있습니다.' : '검색 서버 연결 전 · 원문 링크만 이용할 수 있습니다.');
}

function createSourceRow(site) {
  const row = element('li', 'source-row');
  const select = element('button', 'source-select');
  select.type = 'button';
  select.dataset.id = site.id;
  select.setAttribute('aria-pressed', String(site.id === selectedId));
  select.append(element('strong', '', site.name), element('span', 'row-domain', site.id));
  const labels = element('span', 'row-labels');
  labels.append(element('span', '', kindLabel(site)), element('span', '', site.region));
  if(site.pageOnly) labels.append(element('span','link-tag','작품 페이지 ↗'));
  else if(site.txtMenu) labels.append(element('span','menu-tag','TXT 메뉴'));
  if(site.listOnly) labels.append(element('span','','공개 목록'));
  select.append(labels);
  select.addEventListener('click', () => showDetail(site.id, true));
  const target = sourceAction(site);
  const action = element('a', 'source-action');
  setLink(action, target);
  action.dataset.sourceId = site.id;
  action.setAttribute('aria-label', site.name + ' ' + target.label);
  row.append(select, action);
  return row;
}

function drawPages(total) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  pages.replaceChildren();
  pages.hidden = pageCount <= 1;
  for (let number = 1; number <= pageCount; number++) {
    const button = element('button', '', String(number));
    button.type = 'button';
    button.setAttribute('aria-label', number + '페이지');
    if (number === page) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => {
      page = number;
      const filtered = matchingSites();
      selectedId = filtered[(page - 1) * pageSize]?.id ?? null;
      showList();
      renderList();
      byId('source-list-title').focus({preventScroll: true});
      byId('source-list-panel').scrollIntoView({block: 'start'});
    });
    pages.append(button);
  }
}

function renderList() {
  const filtered = matchingSites();
  const maxPage = Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.max(1, Math.min(page, maxPage));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  if (!filtered.some(site => site.id === selectedId)) selectedId = visible[0]?.id ?? null;
  const fragment = document.createDocumentFragment();
  for (const site of visible) fragment.append(createSourceRow(site));
  list.replaceChildren(fragment);
  list.scrollTop = 0;
  byId('source-empty').hidden = Boolean(filtered.length);
  const linkCount = filtered.filter(site => site.listOnly).length;
  byId('source-count').textContent = '등록 출처 ' + filtered.length + '곳 · 공개 목록 검색 ' + linkCount + '곳';
  drawPages(filtered.length);
  renderDetail();
}

function parseAddress(raw) {
  const first = raw.split(/[/?#]/, 1)[0].toLowerCase();
  const bareHost = sites.some(site => site.hosts.includes(first));
  const explicitAddress = /^(?:[a-z][a-z0-9+.-]*:\/\/|https?:|javascript:|data:|file:|\/\/)/i.test(raw);
  if (!explicitAddress && !bareHost) return {isAddress: false};
  try {
    const url = new URL(bareHost ? 'https://' + raw : raw);
    const site = sites.find(item => item.id === url.hostname) ?? sites.find(item => item.hosts.includes(url.hostname));
    const allowed = site && permittedAddress(url.href, site);
    if (allowed) return {isAddress: true, siteId: site.id, url: allowed};
  } catch {
    // Invalid and unregistered addresses stay in the form without navigating.
  }
  return {isAddress: true, url: null};
}

function invalidateSearch() {
  activeSearch?.abort();
  closeBook();
  results.hidden = true;
  workList.replaceChildren();
  byId('receipt-list').replaceChildren();
  byId('receipts-open').hidden=byId('search-progress').hidden=stopSearch.hidden=true;
  byId('result-count').textContent='0';
  byId('result-empty').hidden=false;
  byId('result-message').textContent='어떤 작품을 찾으세요?';
  byId('result-hint').textContent='위 검색창에 작품 제목이나 연재처 주소를 입력하세요.';
  byId('next-results').hidden=true;
  byId('receipt-filters').replaceChildren();
  filter='all';
  clearCounts();
  works = [];
  shown = pageSize;
  searchTerm = '';
  originalAddress = null;
  submittedInput = '';
  page = 1;
  showList();
}

function resetFilters() {
  kindFilter.value = 'all';
  regionFilter.value = 'all';
  routeFilter.value = 'all';
  updateScope();
}

function clearWorkspace() {
  query.value = '';
  clearQuery.hidden = true;
  scope.value = '';
  resetFilters();
  invalidateSearch();
  selectedId = sites[0]?.id ?? null;
  showStatus('');
  selectWorkspace('search', false);
  renderList();
}

function selectWorkspace(view, focusTab = false) {
  const searchSelected = view === 'search';
  searchTab.setAttribute('aria-selected', String(searchSelected));
  downloadsTab.setAttribute('aria-selected', String(!searchSelected));
  searchTab.tabIndex = searchSelected ? 0 : -1;
  downloadsTab.tabIndex = searchSelected ? -1 : 0;
  byId('search-view').hidden = !searchSelected;
  byId('downloads-view').hidden = searchSelected;
  if (focusTab) (searchSelected ? searchTab : downloadsTab).focus();
}

for (const name of regionNames) {
  const option = element('option', '', name);
  option.value = name;
  regionFilter.append(option);
}
byId('registry-summary').textContent = '웹 ' + catalog.version + ' · 등록 출처 ' + sites.length + '곳 · 공개 목록 검색 ' + listCount + '곳';
byId('download-source-count').textContent = '공개 회차 저장 지원 ' + sites.filter(readable).length + '곳';
if (!connected) byId('query-hint').textContent = '검색 서버가 아직 연결되지 않았습니다. 등록된 사이트의 링크는 이용할 수 있습니다.';
for (const s of sites) {
  const groupId = 'group-' + s.kind + regionOrder(s.region);
  let group = byId(groupId);
  if (!group) {
    group = element('optgroup');
    group.id = groupId;
    group.label = kindLabel(s) + ' · ' + s.region;
    scope.append(group);
  }
  const option=new Option(s.name+(s.pageOnly?' · 작품 페이지 ↗':s.listOnly?' · 공개 목록':''), s.id);
  option.title=sourceLabel(s);
  group.append(option);
}
for (const item of catalog.excluded) byId('excluded').append(element('li','',item.id+' · '+item.reason));
byId('excluded').closest('details').hidden = !catalog.excluded.length;
initQueue();


form.addEventListener('submit', event => {
  event.preventDefault();
  const value = query.value.trim();
  invalidateSearch();
  if (!value) {
    showStatus('작품 제목이나 등록된 원문 주소를 입력해 주세요.', true);
    renderList();
    return;
  }
  const address = parseAddress(value);
  if (address.isAddress && !address.url) {
    showStatus('등록 출처의 HTTPS 주소를 입력해 주세요.', true);
    renderList();
    return;
  }
  if (address.isAddress && value.length>400) { showStatus('작품 주소는 400자 이내로 입력하세요.',true);renderList();return; }
  if (address.isAddress) {
    scope.value = '';
    resetFilters();
    originalAddress = address;
    selectedId = address.siteId;
    submittedInput = value;
    renderList();
    const site=siteById.get(address.siteId);
    // 링크 전용 출처의 직접 입력도 검증된 작품 주소만 열도록 표시한다.
    if (site?.pageOnly) {
      const url=pageAddress(address.url,site);
      if (!url) {
        showStatus('해당 출처의 작품 소개 주소를 입력하세요.',true);
        return;
      }
      works=[{title:'원문 작품 페이지 열기',domain:site.id,url,via:'작품 주소 입력'}];
      drawWorks();
      byId('result-count').textContent='1';
      showStatus('검색 결과에서 작품 페이지를 열어 TXT 메뉴를 확인하세요.');
      return;
    }
    if (!connected) registry.showModal();
    byId('result-message').textContent='주소로 연 작품';
    byId('result-hint').textContent='다른 작품을 찾으려면 제목으로 검색하세요.';
    showStatus(connected ? '등록된 작품 주소를 확인합니다.' : '원문 주소를 확인했습니다. 검색 서버 연결 전입니다.');
    if (connected) openBook({title:'',domain:address.siteId,url:address.url,via:'작품 주소 입력'}, startJob);
    else showDetail(selectedId, true);
    return;
  }
  try {
    encodeURIComponent(value);
  } catch {
    showStatus('검색어에 올바른 글자를 입력해 주세요.', true);
    renderList();
    return;
  }
  if (value.length>200) {
    showStatus('작품 제목은 200자 이내로 입력하세요.',true);
    return;
  }
  searchTerm = value.normalize('NFC').replace(/\s+/g,' ');
  submittedInput = value;
  renderList();
  if (!connected) return showStatus('검색 서버 연결 전입니다. 아래에서 출처별 제목 검색 링크를 이용하세요.', true);
  const selected = scope.value ? sites.filter(s=>s.id===scope.value) : matchingSites();
  searchWorks(searchTerm,selected);
});

query.addEventListener('input', () => {
  clearQuery.hidden = !query.value;
  if (submittedInput && query.value.trim() !== submittedInput) {
    invalidateSearch();
    renderList();
  }
  showStatus('');
});
clearQuery.addEventListener('click', () => {
  query.value = '';
  clearQuery.hidden = true;
  invalidateSearch();
  showStatus('');
  renderList();
  query.focus();
});

for (const control of [kindFilter, regionFilter, routeFilter]) {
  control.addEventListener('change', () => {
    page = 1;
    scope.value = '';
    updateScope();
    if (originalAddress) {
      closeBook();
      originalAddress = null;
      submittedInput = '';
      showStatus('출처 필터가 변경되었습니다. 작품 주소로 이동하려면 검색을 다시 누르세요.');
    }
    showList();
    renderList();
  });
}

byId('back-to-sources').addEventListener('click', () => {
  showList();
  const selected = [...list.querySelectorAll('.source-select')].find(button => button.dataset.id === selectedId);
  if (selected) {
    selected.focus({preventScroll: true});
    selected.scrollIntoView({block: 'nearest'});
  } else byId('source-list-title').focus();
});
compact.addEventListener('change', () => { if (!compact.matches) showList(); });

searchTab.addEventListener('click', () => {
  if (compact.matches && !byId('search-view').hidden) showPane('results');
  selectWorkspace('search');
});
downloadsTab.addEventListener('click', () => selectWorkspace('downloads'));
byId('return-search').addEventListener('click', () => selectWorkspace('search', true));
for (const tab of [searchTab, downloadsTab]) {
  tab.addEventListener('keydown', event => {
    const destinations = {ArrowLeft: 'search', ArrowRight: 'downloads', Home: 'search', End: 'downloads'};
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    selectWorkspace(destinations[event.key], true);
  });
}

window.addEventListener('pagehide', clearWorkspace);
window.addEventListener('pageshow', event => { if (event.persisted) clearWorkspace(); });
renderList();

// 검색 중 도착하는 결과는 공식 연재처를 먼저 표시한다. 늦은 이전 요청은 반영하지 않는다.
function startJob() {
  selectWorkspace('downloads');
  downloadsTab.focus();
}

function updateScope() {
  const filtered = kindFilter.value !== 'all' || regionFilter.value !== 'all' || routeFilter.value !== 'all';
  scope.options[0].textContent = filtered ? '필터에 맞는 출처' : '전체 출처';
}

scope.addEventListener('change',()=>{
  resetFilters();
  invalidateSearch();
  showStatus('');
  renderList();
});

function drawWorks() {
  const items = document.createDocumentFragment();
  // 작품 소개 URL이 목차 URL과 달라도 검색 중에 선택한 행은 유지한다.
  const current = byId('book-link').dataset.resultUrl;
  const lastFocus = document.activeElement?.dataset?.work;
  const start = workList.scrollTop;
  for (const work of works.slice(0,shown)) {
    const site = siteById.get(work.domain);
    // TXT 메뉴를 직접 확인할 때는 실제 링크를 쓴다. 새 탭에서 열고 현재 검색과 저장 작업을 유지한다.
    const link=site.pageOnly;
    const menu=site.txtMenu && !link;
    const btn=element(link?'a':'button',link?'work-external':menu?'work-menu':'');
    if (link) {
      const href=pageAddress(work.url,site);
      if (!href) continue;
      btn.href=href;
      btn.target='_blank';
      btn.rel='noopener noreferrer';
      btn.referrerPolicy='no-referrer';
    } else {
      btn.type='button';
      btn.setAttribute('aria-pressed',String(current===work.url));
      btn.addEventListener('click',()=>{
        for (const row of workList.querySelectorAll('button')) row.setAttribute('aria-pressed',String(row===btn));
        openBook(work,startJob);
      });
    }
    btn.dataset.work=work.url;
    const meta=element('span','work-meta');
    const badge=link ? element('span','link-tag','작품 페이지 ↗')
                     : menu ? element('span','menu-tag','본문 + TXT 메뉴')
                     : element('span',site.kind==='official'?'official':'mirror',site.kind==='official'?'공식':'본문');
    meta.append(badge,element('span','work-site',sourceLabel(site)));
    btn.title=[work.title,sourceLabel(site),link?'원문 사이트의 TXT 메뉴 확인 · 새 탭에서 열기':menu?'공개 본문 읽기 · 목차에서 사이트 TXT 메뉴 열기':work.via].filter(Boolean).join(' · ');
    btn.append(element('strong','',work.title),meta);
    const extra=[work.author, work.episodes && work.episodes+'회',link && '원문 사이트에서 TXT 메뉴 확인'].filter(Boolean);
    if (extra.length) btn.append(element('span','work-extra',extra.join(' · ')));
    items.append(btn);
  }
  results.hidden=works.length===0;
  byId('result-empty').hidden=works.length>0;
  workList.replaceChildren(items);
  workList.scrollTop = start;
  if (lastFocus) Array.from(workList.children).find(b=>b.dataset.work===lastFocus)?.focus({preventScroll:true});
  byId('next-results').hidden = shown >= works.length;
}

// 직접 검색이 끝난 뒤 보조 색인이 실패해도 직접 받은 결과는 보존한다.
// 직접 조회하지 못한 사이트와 웹 검색 서비스만 사용하는 사이트도 각각 내역에 남긴다.
const labels={hit:'작품 발견',empty:'결과 없음',index:'보조 검색 미확인',blocked:'접근 제한',error:'조회 오류',manual:'직접 확인'};
const counts={};
let filter='all';
function clearCounts() {
  for(const key of Object.keys(labels))counts[key]=0;
}
clearCounts();
function outcome(state, found) {
  if(found) return 'hit';
  const statuses=[state.outcome,state.direct_outcome,state.primary_outcome,state.index_outcome];
  if(statuses.some(v=>v==='empty'||v==='limited-empty'))return 'empty';
  if(!state.direct_outcome && state.index_outcome) return 'index';
  return [state.direct_outcome,state.primary_outcome].includes('restricted') ? 'blocked' : 'error';
}
function explain(state,kind) {
  const direct=state.direct_outcome||state.primary_outcome;
  const missing=['restricted','error'].includes(state.index_outcome);
  const details=[];
  if(kind==='empty')details.push(state.outcome==='limited-empty' ? '공개 목록에서 일치하는 제목 없음' : '일치하는 제목 없음');
  if(direct && state.direct && state.direct!=='응답 받음' && !(kind==='empty'&&state.scope==='catalog'))details.push(state.direct);
  if(missing) {
    const note=state.index || '';
    details.push(note.includes('생략') ? '보조 검색 서비스 제한으로 추가 조회를 생략했습니다.' :
      note.includes('HTTP 202') ? '보조 검색 서비스가 결과를 반환하지 않았습니다(HTTP 202).' : '보조 검색을 완료하지 못했습니다.');
  }
  else if(!direct && state.index==='응답 받음')details.push('웹 검색 결과');
  if(!details.length && kind==='error')details.push(state.index || '응답을 읽을 수 없습니다.');
  return details.join(' · ');
}
function filters() {
  const container=byId('receipt-filters');
  for(const [key,name] of Object.entries({all:'전체',...labels})) {
    let button=byId('filter-'+key);
    if(!button) {
      button=element('button','flat');
      button.id='filter-'+key;
      button.type='button';
      button.onclick=()=>{
        filter=key;
        for(const row of byId('receipt-list').children)row.hidden=filter!=='all'&&row.dataset.kind!==filter;
        byId('receipt-list').scrollTop=0;
        filters();
      };
      container.append(button);
    }
    const n=key==='all'?Object.values(counts).reduce((a,b)=>a+b,0):counts[key];
    button.textContent=name+' '+n+'곳';
    button.setAttribute('aria-pressed',String(key===filter));
    button.hidden=!n&&key!=='all';
  }
}
function receipt(site, text, kind='manual') {
  const row = element('li');
  const link = element('a');
  setLink(link,{...sourceAction(site),label:sourceLabel(site)});
  row.dataset.kind=kind;
  row.hidden=filter!=='all'&&kind!==filter;
  row.append(link,element('span','result-type',labels[kind]),element('span','receipt-info',text));
  byId('receipt-list').append(row);
  counts[kind]++;
  filters();
}

async function searchWorks(value,selected) {
  const controller = activeSearch = new AbortController();
  const signal = controller.signal;
  const ranks = new Map();
  const queue = selected.filter(site=>site.route==='search');
  for (const site of selected) {
    if (site.route!=='search') receipt(site,site.route==='manual' ? '원문 사이트에서 직접 확인' : '작품 주소를 입력하세요.');
  }
  showPane('results');
  byId('receipts-open').hidden=false;
  byId('result-message').textContent=queue.length ? '작품을 찾고 있습니다' : '제목 검색을 지원하지 않습니다';
  byId('result-hint').textContent=queue.length ? '확인된 작품부터 표시됩니다.' : '검색 내역에서 출처를 열어 보세요.';
  stopSearch.hidden = !queue.length;
  const progress = byId('search-progress');
  const total = queue.length;
  progress.hidden = !total;
  progress.max = total || 1;
  progress.value = 0;
  let done = 0;
  function summary() {
    const parts=[done+' / '+total+'곳 조회'];
    if(counts.hit)parts.push(counts.hit+'곳에서 '+works.length+'건 발견');
    if(counts.empty)parts.push('결과 없음 '+counts.empty+'곳');
    if(counts.index)parts.push('보조 검색 미확인 '+counts.index+'곳');
    if(counts.blocked)parts.push('접근 제한 '+counts.blocked+'곳');
    if(counts.error)parts.push('조회 오류 '+counts.error+'곳');
    return parts.join(' · ');
  }
  showStatus(total ? '검색 엔진을 준비하고 '+total+'곳에 작품을 조회합니다.' : '제목 자동 검색 대상이 없습니다. 출처별 검색 내역을 확인하세요.');
  // 출처별 검색 요청만 병렬로 처리한다. 제외한 연재처에는 검색어를 보내지 않는다.
  async function run(pool) {
    while (pool.length && !signal.aborted) {
      const site = pool.shift();
      try {
        const update = await read({action:'search',query:value,domain:site.id},signal);
        if (signal.aborted) return;
        const found = update.works.filter(w=>w.title && w.domain===site.id && (site.pageOnly ? pageAddress(w.url,site) : permittedAddress(w.url,site)));
        const state = update.state;
        const kind=outcome(state,found.length);
        receipt(site,[found.length ? found.length+'건' : '',explain(state,kind)].filter(Boolean).join(' · '),kind);
        if (found.length) {
          for (const entry of found) ranks.set(entry.url, update.ranks?.[entry.url] ?? 3);
          works.push(...found);
          works.sort((a,b)=>Number(siteById.get(a.domain).kind==='mirror')-
            Number(siteById.get(b.domain).kind==='mirror') ||
            ranks.get(a.url)-ranks.get(b.url) ||
            Number(siteById.get(a.domain).pageOnly)-Number(siteById.get(b.domain).pageOnly));
          drawWorks();
        }
      } catch(e) {
        if (signal.aborted) return;
        receipt(site,e.message,'error');
        if (e.kind==='engine') {
          controller.abort();
          showStatus(e.message,true);
          stopSearch.hidden=progress.hidden=true;
          byId('result-message').textContent='검색 엔진을 시작하지 못했습니다';
          byId('result-hint').textContent=e.message;
          return;
        }
      }
      progress.value = ++done;
      byId('result-count').textContent=works.length;
      showStatus(summary());
    }
  }
  await Promise.all(Array.from({length:6},()=>run(queue)));
  if (!signal.aborted) {
    stopSearch.hidden=progress.hidden=true;
    if (!works.length && total) {
      byId('result-message').textContent=counts.empty ? '일치하는 작품이 없습니다' : '확인된 작품이 없습니다';
      byId('result-hint').textContent='검색 내역에서 출처를 열거나 작품 주소를 입력하세요.';
    }
  }
}
stopSearch.addEventListener('click',()=>{
  activeSearch?.abort();
  showStatus('검색 중지 · '+works.length+'건을 유지합니다.');
  stopSearch.hidden=byId('search-progress').hidden=true;
  byId('result-message').textContent='검색을 중지했습니다';
  byId('result-hint').textContent='다시 검색하려면 검색 버튼을 누르세요.';
});
byId('next-results').addEventListener('click',()=>{
  shown+=pageSize;
  drawWorks();
  workList.children[shown-pageSize]?.focus();
});
byId('close-book').addEventListener('click',()=>{
  closeBook();
  if (!results.hidden) drawWorks();
  (workList.querySelector('[data-work]') || query).focus({preventScroll:true});
});

// 출처와 내역은 독서 영역을 밀어내지 않도록 별도 대화상자에서 표시한다.
byId('receipt-note').textContent='‘공개 목록’은 사이트에서 제공하는 목록에 있는 작품만 찾습니다. ‘본문’과 ‘본문 + TXT 메뉴’는 모두 웹 도구에서 TXT 저장을 지원합니다. 보라색은 목차 위에 원문 링크가 있습니다. 원문 사이트의 TXT 제공 여부와 로그인 조건은 작품마다 다릅니다. 청록색 ‘작품 페이지 ↗’는 원문 사이트를 새 탭으로 엽니다. 목록 밖의 작품은 작품 주소로 확인하세요. 출처 이름을 누르면 해당 사이트가 열립니다.';
byId('receipts-open').onclick=()=>receipts.showModal();
byId('sources-open').onclick=()=>{showList();registry.showModal();};
for(const btn of document.querySelectorAll('[data-close]'))btn.onclick=()=>btn.closest('dialog').close();
byId('reset-filter').onclick=()=>{scope.value='';resetFilters();showList();renderList();};
byId('apply-filter').onclick=()=>{registry.close();query.focus();};
