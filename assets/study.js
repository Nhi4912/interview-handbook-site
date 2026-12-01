const menu = document.querySelector('.site-menu');
const wideScreen = matchMedia('(min-width: 50rem)');

function syncMenu() {
  menu.open = wideScreen.matches;
}
syncMenu();
wideScreen.addEventListener('change', syncMenu);

const panes = document.querySelectorAll('main pre, .table-scroll');
const overflow = new ResizeObserver((entries) => {
  for (const {target} of entries) {
    target.tabIndex = target.scrollWidth > target.clientWidth + 1 ? 0 : -1;
  }
});
for (const pane of panes) overflow.observe(pane);
