// 기존 링크 전용 목록이 브라우저에 남아 있어도 검색 경로가 포함된 목록을 읽는다.
import {catalog} from './catalog-088.js?v=089-13';

import {connected, activeSites, read, quotaWait, prepareSearch} from './client.js?v=089-13';
import {openBook, closeBook, showPane, syncBookAuthor} from './reader.js?v=089-13';
import {initQueue} from './downloads.js?v=089-13';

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
const languageOrder = ['중어권', '베트남권', '영어권', '일어권', '한국어권'];
const regionLabel = region => region === '일어권' ? '일본어권' : region;
const regions = new Map([['lang-zh','중어권'],['lang-vi','베트남권'],['lang-en','영어권'],['lang-ja','일어권']]);

// 표시용 문자열만 정규화한다. 실제 검색에는 원제와 기존 간체·번체 변환을 그대로 쓴다.
function detectRegion(title) {
  const text = title.normalize('NFKC');
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return '일어권';
  if (/\p{Script=Han}/u.test(text)) return '중어권';
  if (/\p{Script=Hangul}/u.test(text)) return '';
  if (/[ăđơưạ-ỹ]/iu.test(text) || /(?:^|\s)(?:tiên|tôi|thiên|tình|tâm|hôn|công|trùng|vô|võ)(?=\s|$)/iu.test(text)) return '베트남권';
  if (/\p{Script=Latin}/u.test(text)) return '영어권';
  return '';
}

const collator = new Intl.Collator('ko');

const sites = [...activeSites].sort((left, right) => {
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
// 같은 제목으로 범위를 넓힐 때 이미 확인한 출처를 다시 기다리지 않는다.
// 한 탭에서 최대 60초 동안만 보관하고 입력을 지우거나 페이지를 떠나면 폐기한다.
const recent = new Map();
let recentTitle = '', expireRecent;
function forgetResults() {
  clearTimeout(expireRecent);
  recent.clear();
  recentTitle = '';
}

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
function companionToc(site, url) {
  if (site.id==='twkan.com') return url.replace(/\.html$/, '/index.html');
  if (site.id==='www.quanben.io') return url+'list.html';
  if (site.id==='novel543.com') return url+'/dir';
  return null;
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
  if (site.externalIndex && term) {
    const index=new URL('https://www.google.com/search');
    index.searchParams.set('q','site:'+site.id+' '+term);
    return index.href;
  }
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
  if (address) return {url: address, label: site.externalIndex?'Google에서 찾기':'제목 검색'};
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

// 수동 범위는 자동 감지보다 우선한다. 베트남어 번역 전용 사이트는 중국어 검색에 섞지 않는다.
function searchSites(title) {
  const mode = scope.value;
  if (siteById.has(mode)) return [siteById.get(mode)];
  if (mode === 'custom') return matchingSites();
  const region = mode === 'auto' ? detectRegion(title) : regions.get(mode);
  if (!region) return sites;
  return sites.filter(s => s.region === region ||
    (mode === 'auto' && region === '중어권' && s.region === '베트남권' && s.rawChinese));
}

function matchingSites() {
  if (originalAddress) return sites.filter(site => site.id === originalAddress.siteId);
  return sites.filter(site => {
    if (kindFilter.value !== 'all' && site.kind !== kindFilter.value) return false;
    if (regionFilter.value !== 'all' && site.region !== regionFilter.value) return false;
    if (routeFilter.value === 'search' && (site.listOnly || site.route==='manual')) return false;
    if (routeFilter.value === 'readable' && !readable(site)) return false;
    if (routeFilter.value === 'menu' && !(readable(site) && site.txtMenu)) return false;
    if (routeFilter.value === 'page' && !site.pageOnly && !site.externalToc) return false;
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
  byId('source-region-label').textContent = regionLabel(site.region);
  const action = sourceAction(site);
  const primaryLink = byId('source-primary');
  const homeLink = byId('source-home');
  setLink(primaryLink, action, action.label === '제목 검색' ? ' 열기' : '');
  const home = permittedAddress(site.home, site);
  setLink(homeLink, {url: home, label: '첫 화면 열기'});
  homeLink.hidden = Boolean(action.url === home || !home);
  if (originalAddress?.siteId === site.id) {
    byId('source-link-hint').textContent = '입력한 등록 출처의 HTTPS 주소로 직접 이동합니다.';
  } else if (site.externalIndex) {
    byId('source-link-hint').textContent = '제목을 입력하면 Google에서 이 출처만 검색할 수 있습니다.';
  } else if (site.searchTemplate && searchTerm) {
    byId('source-link-hint').textContent = '현재 입력한 제목으로 해당 사이트의 검색 화면을 엽니다.';
  } else if (site.searchTemplate) {
    byId('source-link-hint').textContent = '제목을 입력하고 검색을 누르면 이 출처의 제목 검색 링크가 만들어집니다.';
  } else {
    byId('source-link-hint').textContent = '사이트에서 직접 작품 제목을 검색할 수 있습니다.';
  }
  cap('cap-link', site.externalIndex ? 'Google 검색' : site.searchTemplate ? '연결 지원' : '사이트 열기', Boolean(site.searchTemplate || site.externalIndex));
  cap('cap-search', site.route==='manual' ? '제목 검색 링크' : site.listOnly ? '공개 목록 안에서 검색' : '사이트 제목 검색', site.route === 'search');
  cap('cap-preview', site.externalToc ? '목차 · 원문 열기' : readable(site) ? '공개 회차' : '작품 정보', readable(site));
  cap('cap-download', readable(site) ? (site.txtMenu ? '공개 회차 · 원문 TXT 메뉴' : '공개 회차') : '원문 사이트 이용', readable(site));
  byId('source-availability').textContent = (site.note ? site.note.trim().replace(/[.]?$/,'. ') : '') +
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
  labels.append(element('span', '', kindLabel(site)), element('span', '', regionLabel(site.region)));
  if(site.route==='manual') labels.append(element('span','link-tag','직접 검색 ↗'));
  else if(site.externalToc) labels.append(element('span','link-tag','목차 · 원문 ↗'));
  else if(site.pageOnly) labels.append(element('span','link-tag','작품 페이지 ↗'));
  else if(site.txtMenu) labels.append(element('span','menu-tag','TXT 메뉴'));
  if(site.adultContent) labels.append(element('span','','성인 작품 포함'));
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
  const aliases = new Map([['oop.tw','www.oop.tw'],['quanben.io','www.quanben.io'],
    ['69shuba.com','www.69shuba.com'],['bilinovel.net','www.bilinovel.net'],['xsw.tw','www.xsw.tw']]);
  const bareHost = aliases.has(first) || sites.some(site => site.hosts.includes(first));
  const explicitAddress = /^(?:[a-z][a-z0-9+.-]*:\/\/|https?:|javascript:|data:|file:|\/\/)/i.test(raw);
  if (!explicitAddress && !bareHost) return {isAddress: false};
  try {
    const url = new URL(bareHost ? 'https://' + raw : raw);
    if (aliases.has(url.hostname)) url.hostname=aliases.get(url.hostname);
    const site = sites.find(item => item.id === url.hostname) ?? sites.find(item => item.hosts.includes(url.hostname));
    // 대만소설망 원문 목차를 붙여 넣으면 같은 번호의 작품과 목차를 함께 표시한다.
    if (site?.id==='twkan.com' && /^\/book\/\d{1,12}\/index\.html$/.test(url.pathname)) {
      url.pathname=url.pathname.replace('/index.html','.html');
    }
    if (site?.id==='novel543.com') url.pathname=url.pathname.replace(/^(\/\d+)\/(?:dir\/?)?$/, '$1');
    if (site?.id==='www.quanben.io') url.pathname=url.pathname.replace(/\/list\.html$/, '/');
    if (site?.id==='bilinovel.net') url.pathname=url.pathname.replace(/^(\/novel\/\d+)\/catalog$/, '$1.html');
    if (site?.id==='69shuba.com') url.pathname=url.pathname.replace(/^(\/book\/\d+)\/$/, '$1.htm');
    const allowed = site && permittedAddress(url.href, site);
    if (allowed) return {isAddress: true, siteId: site.id, url: allowed};
  } catch {
    // Invalid and unregistered addresses stay in the form without navigating.
  }
  return {isAddress: true, url: null};
}

function invalidateSearch() {
  activeSearch?.abort();
  authorObserver.disconnect();
  const lookup = byId('vn-lookup');
  lookup.hidden = true;
  lookup.removeAttribute('href');
  closeBook();
  results.hidden = true;
  workList.replaceChildren();
  byId('receipt-list').replaceChildren();
  const other=byId('other-sources');
  other.open=false;
  other.hidden=true;
  other.querySelector('div').replaceChildren();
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
  forgetResults();
  query.value = '';
  clearQuery.hidden = true;
  scope.value = 'auto';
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
  const option = element('option', '', regionLabel(name));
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
    group.label = kindLabel(s) + ' · ' + regionLabel(s.region);
    scope.append(group);
  }
  const option=new Option(s.name+(s.adultContent?' · 성인 작품 포함 ↗':s.route==='manual'?' · 직접 검색 ↗':s.externalToc?' · 목차 · 원문 ↗':s.pageOnly?' · 작품 페이지 ↗':s.listOnly?' · 공개 목록':''), s.id);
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
    scope.value = 'auto';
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
      const title=site.id==='twkan.com' ? '작품 번호 '+new URL(url).pathname.match(/([0-9]+)[.]html$/)[1] : '원문 작품 페이지 열기';
      works=[{title,domain:site.id,url,via:'작품 주소 입력'}];
      drawWorks();
      byId('result-count').textContent='1';
      showStatus(companionToc(site,url) ? '작품 페이지와 원문 목차를 새 탭에서 열 수 있습니다.' : site.txtMenu ? '검색 결과에서 작품 페이지를 열어 TXT 메뉴를 확인하세요.' : '검색 결과에서 작품 페이지를 열어 확인하세요.');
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
  updateScope();
  const selected = searchSites(searchTerm);
  searchWorks(searchTerm,selected);
});

// 검색창에 들어왔을 때 사이트 내 엔진 파일만 준비한다. 입력한 제목은 제출 전 전송하지 않는다.
query.addEventListener('focus',prepareSearch,{once:true});
query.addEventListener('input', () => {
  clearQuery.hidden = !query.value;
  if (query.value.trim() !== recentTitle) forgetResults();
  updateScope();
  if (submittedInput && query.value.trim() !== submittedInput) {
    invalidateSearch();
    renderList();
  }
  showStatus('');
});
clearQuery.addEventListener('click', () => {
  forgetResults();
  query.value = '';
  clearQuery.hidden = true;
  updateScope();
  invalidateSearch();
  showStatus('');
  renderList();
  query.focus();
});

for (const control of [kindFilter, regionFilter, routeFilter]) {
  control.addEventListener('change', () => {
    page = 1;
    scope.value = 'custom';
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

updateScope();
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
  if (scope.value === 'custom' && !filtered) scope.value = '';
  scope.querySelector('[value="custom"]').hidden = !filtered;
  const title = query.value.trim();
  const region = title && (parseAddress(title).isAddress ? '작품 주소' : regionLabel(detectRegion(title)) || '전체 출처');
  scope.options[0].textContent = '자동 · ' + (region || '검색어 기준');
  const han = region === '중어권' && scope.value === 'auto';
  scope.title = han ? '한자만 쓴 일본어 제목은 일본어권을 선택하세요.' : scope.selectedOptions[0]?.text || '';
  if (connected) byId('query-hint').textContent = (han
    ? '간체·번체를 함께 찾습니다. 한자만 쓴 일본어 제목은 일본어권을 선택하세요.'
    : '자동은 검색어에 맞춰 출처를 고릅니다.') + ' 검색어와 작품 주소, 작가 확인에 필요한 공개 필명은 검색 서버와 해당 출처에 전송됩니다.';
}

scope.addEventListener('change',()=>{
  resetFilters();
  invalidateSearch();
  showStatus('');
  renderList();
});

// 동명 작품을 합치지 않는다. 작가 확인과 새로 그린 행의 연결은 결과 객체 하나에만 유지한다.
const pendingAuthors = new WeakSet();
const authorRows = new WeakMap();
const authorLookups = new WeakMap();
const authorLoading = new WeakMap();
const indexSources = new Set(['ttks.tw','uukanshu.cc']);
const resultWorks = new WeakMap();
function authorLabel(value) {
  const name = typeof value==='string' ? value.trim() : '';
  return /^(?:佚名|未知|无名氏|無名氏|不详|不詳|unknown|n\/a|[-—]+)$/i.test(name) ? '' : name;
}

function paintAuthor(work) {
  const btn = authorRows.get(work);
  if (!btn) return;
  const name = authorLabel(work.author);
  const badge = btn.querySelector('.work-author');
  const loading = !name && authorLoading.get(work)===activeSearch?.signal && !!activeSearch;
  badge.setAttribute('aria-busy',String(loading));
  badge.classList.toggle('unknown',!name);
  badge.querySelector('.sr-only').textContent = name ? '작가 ' : '';
  badge.querySelector('bdi').textContent = name || (loading ? '작가 확인 중' : '작가 미상');
  badge.title = name ? '작가 · '+name : loading ? '작품의 공개 작가 정보를 확인하고 있습니다.' : '출처에서 작가명을 확인할 수 없습니다.';
  btn.title = [work.title,badge.title,btn.dataset.sourceInfo].join(' · ');
}

function applyAuthor(work, value) {
  const name=authorLabel(value);
  if (!name) return;
  work.author=name;
  paintAuthor(work);
  syncBookAuthor(work);
}

// 검색이 끝나면 익명 목차로 이동한 출처만 별도 대조한다. 다른 결과의 필명은 복사하지 않는다.
function verifyIndexes(found,signal) {
  for (const work of found) {
    if (!indexSources.has(work.domain) || !pendingAuthors.has(work) || work.author || authorLookups.get(work)===signal) continue;
    if (found.some(w=>w!==work && w.domain===work.domain)) continue;
    const peers = work.domain==='uukanshu.cc' ? found.filter(w=>w.domain!==work.domain && authorLabel(w.author))
      .map(w=>[w.title,w.author]) : [];
    if (work.domain==='uukanshu.cc' && !peers.length) continue;
    checkAuthor(work,signal,peers);
  }
}

function checkAuthor(work,signal,peers) {
  authorLookups.set(work,signal);
  authorLoading.set(work,signal);
  paintAuthor(work);
  read({action:'author',domain:work.domain,work,peers},signal).then(reply=>{
    if (!signal.aborted && !work.author) applyAuthor(work,reply.author);
  }).catch(()=>{}).finally(()=>{
    // 이전 검색이 늦게 끝나도 새 검색의 '확인 중' 표시와 목차를 보존한다.
    if (authorLoading.get(work)!==signal) return;
    authorLoading.delete(work);
    paintAuthor(work);
  });
}

// 목록에 작가가 없는 경우에만 화면에 보인 작품의 공개 소개를 한 번 확인한다.
// 검색과 같은 중지 신호를 전달해 다음 검색에 이전 응답이 끼어들지 않게 한다.
const authorObserver = new IntersectionObserver(entries=>{
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const btn=entry.target;
    authorObserver.unobserve(btn);
    const work=resultWorks.get(btn);
    const signal=activeSearch?.signal;
    if (!work || !btn.isConnected || !signal || signal.aborted || work.author || authorLookups.get(work)===signal) continue;
    checkAuthor(work,signal);
  }
},{root:workList});

function drawWorks() {
  authorObserver.disconnect();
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
    const btn=element(link?'a':'button',link||site.externalToc?'work-external':menu?'work-menu':'');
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
        openBook(work,startJob,applyAuthor);
      });
    }
    btn.dataset.work=work.url;
    const meta=element('span','work-meta');
    const badge=site.externalToc ? element('span','link-tag','목차 · 원문 ↗')
                     : link ? element('span','link-tag','작품 페이지 ↗')
                     : menu ? element('span','menu-tag','본문 + TXT 메뉴')
                     : element('span',site.kind==='official'?'official':'mirror',site.kind==='official'?'공식':'본문');
    meta.append(badge,element('span','work-site',sourceLabel(site)));
    const help=site.adultContent?'성인 작품 포함 · 원문 사이트에서 확인':site.originalTitle?'원제 검색 · 원문 사이트에서 확인':site.txtMenu?'원문 사이트의 TXT 메뉴 확인':'원문 사이트에서 읽기';
    btn.dataset.sourceInfo=[sourceLabel(site),link?help+' · 새 탭에서 열기':menu?'공개 본문 읽기 · 목차에서 사이트 TXT 메뉴 열기':work.via].filter(Boolean).join(' · ');
    const heading=element('span','work-heading');
    const title=element('strong','work-title',work.title);
    title.dir='auto';
    const author=byId('author-badge').content.firstElementChild.cloneNode(true);
    heading.append(title,author);
    btn.append(heading,meta);
    authorRows.set(work,btn);
    paintAuthor(work);
    // 주소만 받은 링크는 작가 정보가 없다는 의미가 아니므로 조회한 것처럼 표시하지 않는다.
    if (link && work.via==='작품 주소 입력') {
      author.remove();
      btn.title=work.title+' · '+btn.dataset.sourceInfo;
    }
    if (!work.author && pendingAuthors.has(work) && !indexSources.has(work.domain)) {
      resultWorks.set(btn,work);
      authorObserver.observe(btn);
    }
    const extra=[site.originalTitle && work.via?.split(' · ')[1],work.episodes && work.episodes+'회',link && !companionToc(site,btn.href) && help].filter(Boolean);
    if (extra.length) btn.append(element('span','work-extra',extra.join(' · ')));
    const directory=link && companionToc(site,btn.href);
    if (directory) {
      // 검증된 작품 번호로 원문 목차 링크만 만든다. 목차를 검색 서버로 요청하지 않는다.
      const pair=element('div','work-taiwan');
      const toc=element('a','work-external work-toc-link');
      setLink(toc,{url:directory,label:'원문 목차'});
      toc.setAttribute('aria-label',work.title+' 원문 목차 · 새 탭에서 열기');
      pair.append(btn,toc);
      items.append(pair);
    } else items.append(btn);
  }
  results.hidden=works.length===0;
  byId('result-empty').hidden=works.length>0;
  workList.replaceChildren(items);
  workList.scrollTop = start;
  if (lastFocus) Array.from(workList.querySelectorAll('[data-work]')).find(b=>b.dataset.work===lastFocus)?.focus({preventScroll:true});
  byId('next-results').hidden = shown >= works.length;
}

// 직접 검색이 끝난 뒤 보조 색인이 실패해도 직접 받은 결과는 보존한다.
// 직접 조회하지 못한 사이트와 웹 검색 서비스만 사용하는 사이트도 각각 내역에 남긴다.
const labels={hit:'작품 발견',empty:'검색 결과 없음',limited:'목록에 없음',index:'보조 검색 미확인',blocked:'접근 제한',error:'조회 오류',manual:'직접 확인'};
const counts={};
let filter='all';
function clearCounts() {
  for(const key of Object.keys(labels))counts[key]=0;
}
clearCounts();
function outcome(state, found, site) {
  if(found) return 'hit';
  // 공개 목록만 확인한 사이트와 제목 검색을 마친 사이트를 구분한다.
  if (site.listOnly && (state.outcome==='limited-empty'||state.direct_outcome==='empty')) return 'limited';
  const statuses=[state.outcome,state.direct_outcome,state.primary_outcome,state.index_outcome];
  if(statuses.some(v=>v==='empty'||v==='limited-empty'))return 'empty';
  if(!state.direct_outcome && state.index_outcome) return 'index';
  return [state.direct_outcome,state.primary_outcome].includes('restricted') ? 'blocked' : 'error';
}
function explain(state,kind) {
  const direct=state.direct_outcome||state.primary_outcome;
  const missing=['restricted','error'].includes(state.index_outcome);
  const details=[];
  if(kind==='limited')details.push('확인한 공개 목록에서 찾지 못했습니다.');
  if(kind==='empty')details.push(state.outcome==='limited-empty'
    ? '사이트 검색과 공개 목록에서 찾지 못했습니다.' : '검색 응답에 일치하는 제목이 없습니다.');
  if(direct && state.direct && state.direct!=='응답 받음' && kind!=='limited' && !(kind==='empty' && state.scope==='catalog'))details.push(state.direct);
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

// 원문을 자동 조회하지 않는 출처는 명시적으로 선택한 경우에만 공개 검색 색인을 새 탭에서 연다.
// 출처 수, 발견 건수, Worker 허용 목록에는 포함하지 않는다.
function manualLookups(title,region) {
  const mode=scope.value;
  const include=lang=>mode==='' || mode===lang || (mode==='auto' && region===regions.get(lang));
  const sources=[];
  if (include('lang-zh')) sources.push(
    ['전본소설망 번체','全本小說網','big5.quanben.io'], ['반하소설','半夏小說','www.xbanxia.cc'],
    ['필취각중문망','笔趣阁中文网','xbiquge.cc']);
  if (include('lang-vi')) sources.push(['위키CV','WikiCV','wikicv.org'],['엑스쭈옌','XTruyen','xtruyen.vn']);
  if (include('lang-en')) sources.push(
    ['팬엠티엘','FanMTL','www.fanmtl.com'], ['팬픽션','FanFiction','www.fanfiction.net'],
    ['코브노블','CoveNovel','covenovel.com']);
  if (include('lang-ja')) sources.push(['하멜른','ハーメルン','syosetu.org']);
  const other=byId('other-sources');
  other.hidden=!sources.length;
  other.querySelector('div').replaceChildren(...sources.map(([name,native,id])=>{
    const url=new URL('https://www.google.com/search');
    url.searchParams.set('q','site:'+id+' '+title);
    const a=element('a');
    setLink(a,{label:sourceLabel({name,native,id}),url:url.href});
    return a;
  }));
}

async function searchWorks(value,selected) {
  // 원제 검색을 지원해도 중국어 본문이 검증되지 않은 사이트는 자동으로 조회하지 않는다.
  // 새 탭 링크는 등록된 언어권을 바꾸지 않고 직접 검색할 때만 사용한다.
  const lookup = byId('vn-lookup');
  const region = detectRegion(value);
  manualLookups(value,region);
  const showLookup = (region==='중어권' && ['auto','','lang-zh','lang-vi'].includes(scope.value))
    || (region==='베트남권' && ['auto','','lang-vi'].includes(scope.value));
  if (showLookup) {
    const target = new URL('https://sangtacviet.vip/search/');
    target.search = new URLSearchParams({find:'',findinname:value,tag:''});
    lookup.href = target.href;
  }
  if (recentTitle !== value) {
    forgetResults();
    recentTitle = value;
    expireRecent = setTimeout(forgetResults,60000);
  }
  let reused = 0;
  const controller = activeSearch = new AbortController();
  const signal = controller.signal;
  const ranks = new Map();
  const editions = new WeakMap();
  // 응답 대기가 긴 출처를 먼저 시작한다. 같은 사이트에 대한 요청 간격은 client.js에서 계속 지킨다.
  const priority = s => s.id==='ttks.tw' || s.id==='novelfull.net' ? 0 : s.listOnly ? 2 : 1;
  const queue = selected.filter(site=>site.route==='search').sort((a,b)=>priority(a)-priority(b));
  for (const site of selected) {
    if (site.route!=='search') receipt(site,site.externalIndex ? 'Google에서 이 사이트만 검색' : site.route==='manual' ? '원문 사이트에서 직접 확인' : '작품 주소를 입력하세요.');
  }
  showPane('results');
  byId('receipts-open').hidden=false;
  byId('result-message').textContent=queue.length ? '작품을 찾고 있습니다' : '제목 검색을 지원하지 않습니다';
  byId('result-hint').textContent=queue.length ? '확인된 작품부터 표시됩니다.' : '검색 내역에서 출처를 열어 보세요.';
  // 링크는 발견 작품에 포함하지 않는다. 한 출처만 선택했으면 내역을 열지 않고 바로 쓸 수 있게 한다.
  if (!queue.length && selected.length===1 && selected[0].route==='manual') {
    const site=selected[0];
    const direct=element('a','button primary');
    setLink(direct,{url:searchAddress(site,value),label:site.externalIndex?'Google에서 '+site.name+' 검색':site.name+'에서 제목 검색'});
    byId('result-message').textContent=sourceLabel(site);
    byId('result-hint').replaceChildren(direct);
    if (site.id==='twkan.com') {
      byId('result-hint').append(element('span','direct-guide','원문에서 사람 확인을 마친 뒤 작품 주소를 붙여 넣으면 작품과 목차를 바로 열 수 있습니다.'));
    }
  }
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
    if(counts.empty)parts.push('검색 결과 없음 '+counts.empty+'곳');
    if(counts.limited)parts.push('목록에 없음 '+counts.limited+'곳');
    if(counts.index)parts.push('보조 검색 미확인 '+counts.index+'곳');
    if(counts.blocked)parts.push('접근 제한 '+counts.blocked+'곳');
    if(counts.manual)parts.push('직접 검색 '+counts.manual+'곳');
    if(counts.error)parts.push('조회 오류 '+counts.error+'곳');
    if(reused)parts.push('최근 결과 '+reused+'곳');
    return parts.join(' · ');
  }
  showStatus(total ? '검색 엔진을 준비하고 '+total+'곳에 작품을 조회합니다.' : '사이트에서 직접 검색하세요. 웹 도구의 본문 읽기와 TXT 저장은 지원되지 않습니다.');
  // 매초 바뀌는 시간은 읽기 도구의 상태 안내와 분리하고, 취소·재검색 시 기존 타이머를 제거한다.
  const timer = byId('search-time');
  const started = performance.now();
  function tick() {
    const wait = quotaWait();
    timer.textContent = Math.floor((performance.now()-started)/1000)+'초 · ' +
      (wait ? '요청 한도 대기 '+wait+'초' : (total-done)+'곳 남음');
  }
  const clock = total ? setInterval(tick,1000) : null;
  function finishTimer() {
    clearInterval(clock);
    timer.hidden = true;
    signal.removeEventListener('abort',finishTimer);
  }
  if (total) {
    tick();
    timer.hidden = false;
    signal.addEventListener('abort',finishTimer,{once:true});
  }
  // 출처별 검색 요청만 병렬로 처리한다. 제외한 연재처에는 검색어를 보내지 않는다.
  async function run(pool) {
    while (pool.length && !signal.aborted) {
      const site = pool.shift();
      try {
        // 개별 출처를 고르면 바로 새로 조회할 수 있다.
        const saved = total>1 && recent.get(site.id);
        const update = saved || await read({action:'search',query:value,domain:site.id},signal);
        if (signal.aborted) return;
        const found = update.works.filter(w=>w.title && w.domain===site.id && (site.pageOnly ? pageAddress(w.url,site) : permittedAddress(w.url,site)));
        const state = update.state;
        const kind=outcome(state,found.length,site);
        if (saved) reused++;
        else if (recentTitle===value && ['hit','empty','limited'].includes(kind)
          && ![state.direct_outcome,state.primary_outcome,state.index_outcome].some(v=>v==='restricted'||v==='error')) {
          recent.set(site.id,update);
        }
        receipt(site,[found.length ? found.length+'건' : '',explain(state,kind)].filter(Boolean).join(' · '),kind);
        if (found.length) {
          const missing = new Set(update.missingAuthors);
          for (const entry of found) {
            ranks.set(entry.url, update.ranks?.[entry.url] ?? 3);
            if ((site.readable || site.externalToc || (site.pageOnly && site.txtMenu)) && missing.has(entry.url)) pendingAuthors.add(entry);
          }
          for (const entry of found) {
            // 두 언어판에 같은 번호와 제목이 함께 공개된 작품은 먼저 표시한 행만 유지한다.
            const edition=update.editions?.[entry.url];
            if (edition && works.some(w=>editions.get(w)===edition)) continue;
            if (edition) editions.set(entry,edition);
            works.push(entry);
          }
          works.sort((a,b)=>Number(siteById.get(a.domain).kind==='mirror')-
            Number(siteById.get(b.domain).kind==='mirror') ||
            ranks.get(a.url)-ranks.get(b.url) ||
            Number(siteById.get(a.domain).pageOnly)-Number(siteById.get(b.domain).pageOnly));
          drawWorks();
        }
      } catch(e) {
        if (signal.aborted) return;
        // 인증 거절과 일시적인 조회 실패는 검색 내역에서도 구분한다.
        receipt(site,e.message,['denied','limited'].includes(e.kind) ? 'blocked' : 'error');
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
  await Promise.all(Array.from({length:Math.min(14,total)},()=>run(queue)));
  if (!signal.aborted) {
    finishTimer();
    verifyIndexes(works,signal);
    if(total)showStatus(summary()+' · '+((performance.now()-started)/1000).toFixed(1)+'초');
    stopSearch.hidden=progress.hidden=true;
    lookup.hidden=!showLookup;
    if (!works.length && total) {
      byId('result-message').textContent=counts.empty ? '일치하는 작품이 없습니다' : '확인된 작품이 없습니다';
      byId('result-hint').textContent=scope.value==='auto'
        ? '왼쪽 검색 범위에서 언어권이나 전체 출처를 직접 선택해 보세요.'
        : '검색 내역에서 출처를 열거나 작품 주소를 입력하세요.';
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
  workList.querySelectorAll('[data-work]')[shown-pageSize]?.focus();
});
byId('close-book').addEventListener('click',()=>{
  closeBook();
  if (!results.hidden) drawWorks();
  (workList.querySelector('[data-work]') || query).focus({preventScroll:true});
});

// 출처와 내역은 독서 영역을 밀어내지 않도록 별도 대화상자에서 표시한다.
byId('receipt-note').textContent='‘베트남 원제 검색’은 상딱비엣(Sáng Tác Việt) sangtacviet.vip에서 같은 제목을 새 탭으로 찾습니다. 본문 언어와 로그인 조건은 작품별로 확인하세요. ‘목록에 없음’은 공개 목록에서 찾지 못한 경우입니다. 해당 사이트에 작품이 있을 수 있습니다. ‘본문’과 ‘본문 + TXT 메뉴’는 모두 웹 도구에서 TXT 저장을 지원합니다. 보라색은 목차 위에 원문 링크가 있습니다. 원문 사이트의 TXT 제공 여부와 로그인 조건은 작품마다 다릅니다. 청록색 ‘작품 페이지 ↗’는 원문 사이트를 새 탭으로 엽니다. ‘목차 · 원문 ↗’에서는 회차를 누르면 원문이 열립니다. 목록 밖의 작품은 작품 주소로 확인하세요. 출처 이름을 누르면 해당 사이트가 열립니다.';
byId('receipts-open').onclick=()=>receipts.showModal();
byId('sources-open').onclick=()=>{showList();registry.showModal();};
for(const btn of document.querySelectorAll('[data-close]'))btn.onclick=()=>btn.closest('dialog').close();
byId('reset-filter').onclick=()=>{scope.value='';resetFilters();showList();renderList();};
byId('apply-filter').onclick=()=>{registry.close();query.focus();};
