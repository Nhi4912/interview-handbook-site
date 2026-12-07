const menu = document.querySelector('.site-menu');
const wideScreen = matchMedia('(min-width: 50rem)');

function syncMenu() {
  menu.open = wideScreen.matches;
}
syncMenu();
wideScreen.addEventListener('change', syncMenu);

const scrollableContent = 'pre, .table-scroll';
function updateScrollFocus(pane) {
  pane.tabIndex = pane.scrollWidth > pane.clientWidth + 1 ? 0 : -1;
}

const lessonTabs = document.querySelector('.lesson-tabs');
if (lessonTabs) {
  const tabs = [...lessonTabs.querySelectorAll('button')].map(button => ({
    button,
    panel: document.getElementById(button.getAttribute('aria-controls')),
  }));
  for (const {button, panel} of tabs) {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    panel.tabIndex = 0;
  }

  function selectTab(selected) {
    for (const tab of tabs) {
      const active = tab === selected;
      tab.button.setAttribute('aria-selected', String(active));
      tab.button.tabIndex = active ? 0 : -1;
      tab.panel.hidden = !active;
    }
    for (const pane of selected.panel.querySelectorAll(scrollableContent)) updateScrollFocus(pane);
  }

  function followFragment() {
    if (!location.hash) {
      selectTab(tabs[0]);
      return;
    }
    let id = location.hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      return;
    }
    const target = document.getElementById(id);
    const tab = tabs.find(({button, panel}) => button === target || panel.contains(target));
    if (!tab) return;

    const wasHidden = tab.panel.hidden;
    selectTab(tab);
    if (wasHidden) target.scrollIntoView();
  }

  function activateTab(tab) {
    if (tab.button.getAttribute('aria-selected') === 'true') return;
    selectTab(tab);
    history.pushState(null, '', '#' + tab.panel.id);
  }

  for (const [index, tab] of tabs.entries()) {
    tab.button.addEventListener('click', () => activateTab(tab));
    tab.button.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activateTab(tabs[next]);
      tabs[next].button.focus();
    });
  }

  selectTab(tabs[0]);
  lessonTabs.hidden = false;
  followFragment();
  window.addEventListener('hashchange', followFragment);
}

const overflow = new ResizeObserver((entries) => {
  for (const {target} of entries) updateScrollFocus(target);
});
for (const pane of document.querySelector('main').querySelectorAll(scrollableContent)) overflow.observe(pane);
