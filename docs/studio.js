// Move the single guestbook into a native modal on compact screens. Its forms
// and listeners survive each move, so drafts and comment actions stay intact.
const panel = document.querySelector('#guestbook-panel');
const dock = document.querySelector('#guestbook-dock');
const dialog = document.querySelector('#guestbook-dialog');
const open = document.querySelector('#guestbook-open');
const close = document.querySelector('#guestbook-close');
const compact = matchMedia('(max-width: 1050px)');

function syncLayout() {
  if (compact.matches) {
    dialog.append(panel);
    open.hidden = false;
  } else {
    if (dialog.open) dialog.close();
    dock.append(panel);
    open.hidden = true;
  }
}
open.addEventListener('click', () => {
  dialog.showModal();
  open.setAttribute('aria-expanded', 'true');
});
close.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  open.setAttribute('aria-expanded', 'false');
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
compact.addEventListener('change', syncLayout);
syncLayout();
