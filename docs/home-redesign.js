import {element} from './common.js';

const groups = [
  { name: '독서·탐색', items: [
    ['reader','독서 화면','TXT·EPUB·PDF를 열고 한 페이지·두 페이지 보기로 편하게 읽으세요. 읽던 위치와 책별 표시 설정을 이어갑니다.'],
    ['search','본문 검색','검색어·정규식과 결과 목록으로 원하는 곳을 찾습니다. 결과를 골랐을 때 그 위치로 이동합니다.'],
    ['reader-chapters','회차 탐색','회차 목록을 보고 원하는 곳으로 이동하세요. 본문과 연결된 회차 위치를 사용합니다.'],
    ['pdf','PDF 독서','PDF는 페이지 이미지로 읽습니다. 원본의 그림과 지면을 유지하며 보기 설정을 조절합니다.']
  ] },
  { name: '글 정리·광고', items: [
    ['cleanup','마법의 글 정리','인용부호·문장 연결·공백·빈 줄·문단 정리를 비교 화면에서 확인합니다. 저장할 결과를 먼저 살펴보세요.'],
    ['ads','광고 탐지','광고의 판정 근거와 원문 구간을 검토합니다. 확정과 모호한 항목을 구분해 정상 본문을 보호합니다.']
  ] },
  { name: '단어 치환', items: [
    ['replace','단어 치환','단어와 조사·어미를 함께 검토하고 제외할 위치를 선택하세요. 독서 표시 치환과 파일 치환의 역할을 구분합니다.']
  ] },
  { name: '회차·파일 도구', items: [
    ['chapters','스마트 회차','스마트 회차에서 제목 후보와 구성 정보를 확인합니다. 같은 회차 판단을 분할·병합·변환에 연결합니다.'],
    ['split','파일 분할','회차나 목표 글자 수에 맞춰 파일을 나눕니다. 제목·파일 이름과 결과를 검토한 뒤 새 파일로 저장합니다.'],
    ['merge','파일 병합','파일을 모아 회차 구성을 확인하고 병합합니다. 원본 파일은 남기고 새 결과를 만듭니다.'],
    ['epub_convert','TXT·EPUB 변환','변환 전후 본문과 목차를 비교하고 새 결과를 저장합니다. EPUB 본문·삽화와 원본 목차를 독서에 사용합니다.'],
    ['encoding','인코딩 복구','인코딩 복구 결과를 비교하고 저장합니다. Base64 도구로 선택한 텍스트를 인코딩·디코딩할 수 있습니다.'],
    ['base64','Base64 변환','Base64 인코딩과 디코딩, 저장 문구를 사용하는 도구입니다. 변환 내용을 확인한 뒤 활용하세요.']
  ] },
  { name: 'TTS·메모', items: [
    ['tts','로컬 TTS','동봉 로컬 TTS로 재생하고 문장을 이동합니다. 음성·속도·피치와 예약 종료를 설정할 수 있습니다.'],
    ['notes','메모 및 책갈피','포스트잇 메모와 색상, 책갈피·최근 독서 기록으로 읽던 흐름을 남깁니다.']
  ] },
  { name: '화면·설정', items: [
    ['quick-settings','독서 화면 설정','글꼴·크기·줄 간격·들여쓰기와 읽기 모양을 조절하세요. 앱의 밝은·어두운 테마와 독서 종이 설정은 독립적입니다.']
  ] }
];

const featureLabels = {
  reader: '독서 화면', search: '검색', 'reader-chapters': '회차 목록', pdf: 'PDF',
  cleanup: '글 정리', ads: '광고 탐지', replace: '단어 치환', chapters: '스마트 회차',
  split: '분할', merge: '병합', epub_convert: 'TXT ↔ EPUB', encoding: '인코딩',
  base64: 'Base64', tts: 'TTS', notes: '메모', 'quick-settings': '빠른 설정',
};
const groupRoot = document.querySelector('#feature-groups');
const options = document.querySelector('#feature-options');
const featurePanel = document.querySelector('#feature-panel');
const featureShot = document.querySelector('#feature-shot');
const featureImage = document.querySelector('#feature-image');
const featureDark = document.querySelector('#feature-dark');

function showFeature(item) {
  const [id, title, description] = item;
  document.querySelector('#feature-title').textContent = title;
  document.querySelector('#feature-copy').textContent = description;
  featureDark.srcset = `assets/screens/${id}-dark.webp`;
  featureImage.src = `assets/screens/${id}-light.webp`;
  featureImage.alt = title + ' — 실제 프로그램 화면';
  featureShot.dataset.shot = id;
  featureShot.setAttribute('aria-label', title + ' 화면 크게 보기');
  for (const button of options.children) {
    button.setAttribute('aria-pressed', String(button.dataset.id === id));
  }
}

function showGroup(index) {
  const group = groups[index];
  document.querySelector('#feature-overline').textContent = group.name;
  featurePanel.setAttribute('aria-labelledby', 'feature-tab-' + index);
  [...groupRoot.children].forEach((button, i) => {
    button.setAttribute('aria-selected', String(i === index));
    button.tabIndex = i === index ? 0 : -1;
  });
  options.replaceChildren();
  for (const item of group.items) {
    const button = element('button', featureLabels[item[0]]);
    button.type = 'button';
    button.dataset.id = item[0];
    button.addEventListener('click', () => showFeature(item));
    options.append(button);
  }
  showFeature(group.items[0]);
}

groupRoot.setAttribute('role', 'tablist');
for (const [index, group] of groups.entries()) {
  const button = element('button', group.name);
  button.type = 'button';
  button.id = 'feature-tab-' + index;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', featurePanel.id);
  button.addEventListener('click', () => showGroup(index));
  groupRoot.append(button);
}
groupRoot.addEventListener('keydown', event => {
  const index = [...groupRoot.children].indexOf(event.target);
  if (index < 0) return;
  const destinations = {
    ArrowRight: (index + 1) % groups.length,
    ArrowLeft: (index + groups.length - 1) % groups.length,
    Home: 0,
    End: groups.length - 1,
  };
  if (!Object.hasOwn(destinations, event.key)) return;
  event.preventDefault();
  const target = destinations[event.key];
  showGroup(target);
  groupRoot.children[target].focus();
});
showGroup(0);

const zoom = document.querySelector('#image-dialog');
for (const button of document.querySelectorAll('.screenshot-button')) {
  button.addEventListener('click', () => {
    const id = button.dataset.shot;
    const custom = button.dataset.image;
    document.querySelector('#zoom-dark').srcset = custom || `assets/screens/${id}-dark.webp`;
    const image = document.querySelector('#zoom-image');
    image.src = custom || `assets/screens/${id}-light.webp`;
    image.alt = button.getAttribute('aria-label') || '실제 프로그램 화면';
    zoom.showModal();
  });
}
zoom.querySelector('.dialog-close').addEventListener('click', () => zoom.close());
zoom.addEventListener('click', event => {
  if (event.target === zoom) zoom.close();
});

try {
  const response = await fetch('release-status.json', {cache: 'no-cache'});
  if (!response.ok) throw new Error('Release metadata is unavailable');
  const status = await response.json();
  if (status.download && status.latest) {
    const target = new URL(status.download);
    if (target.origin !== 'https://github.com'
        || !/^\/WebNovelStudio\/webnovelstudio\.github\.io\/releases\/(?:download\/|latest\/download\/)/i.test(target.pathname)) {
      throw new Error('Invalid release URL');
    }
    document.querySelector('#download-button').href = target.href;
    document.querySelector('#release-label').textContent =
      `전체 배포판 ${status.baseline} · 최신 패치 ${status.latest}`;
  }
  if (Array.isArray(status.releases) && status.releases.length) {
    const entries = document.createDocumentFragment();
    for (const release of status.releases) {
      const article = element('article', undefined, 'release-entry');
      article.append(element('h3', release.title || release.version));
      const list = element('ul');
      for (const line of release.changes || []) list.append(element('li', line));
      article.append(list);
      entries.append(article);
    }
    document.querySelector('#release-history').replaceChildren(entries);
  }
} catch {
  // Keep the static download link and version available during a metadata outage.
}
