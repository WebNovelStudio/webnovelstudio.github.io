const header = document.querySelector('#site-header');
const menu = header.querySelector('.menu-toggle');
const navigation = header.querySelector('.site-nav');
const compact = matchMedia('(max-width: 1050px)');

function setExpanded(expanded) {
  header.dataset.menuOpen = String(expanded);
  menu.setAttribute('aria-expanded', String(expanded));
}

function syncLayout() {
  menu.hidden = !compact.matches;
  setExpanded(false);
}

header.dataset.menuReady = '';
menu.addEventListener('click', () => setExpanded(menu.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', event => {
  if (compact.matches && event.target.closest('a')) setExpanded(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setExpanded(false);
    menu.focus();
  }
});
compact.addEventListener('change', syncLayout);
syncLayout();
