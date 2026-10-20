/* Rewind renderer: tabs, navigation, era switching. */
const $ = (s) => document.querySelector(s);
const NEWTAB = new URL('pages/newtab.html', location.href).href;
const ERAS = ['2000', '2010', '2020'];
const ERA_NAMES = { 2000: 'Rewind 1.0', 2010: 'Rewind 5', 2020: 'Rewind' };
const DEFAULT_BOOKMARKS = [
  { title: 'Wikipedia', url: 'https://www.wikipedia.org' },
  { title: 'YouTube', url: 'https://www.youtube.com' },
  { title: 'Reddit', url: 'https://www.reddit.com' },
  { title: 'Internet Archive', url: 'https://web.archive.org' },
];

const state = {
  tabs: [], active: null, nextId: 1,
  era: localStorage.getItem('era') || '2010',
  history: JSON.parse(localStorage.getItem('history') || '[]'),
  bookmarks: JSON.parse(localStorage.getItem('bookmarks') || 'null') || DEFAULT_BOOKMARKS,
};
const save = (k) => localStorage.setItem(k, JSON.stringify(state[k]));
const isNewTab = (url) => !url || url.startsWith(NEWTAB) || url === 'about:blank';
const active = () => state.tabs.find((t) => t.id === state.active);

/* ---------- tabs ---------- */
function createTab(url, { background = false } = {}) {
  const tab = { id: state.nextId++, title: 'New Tab', url: '', favicon: '', loading: false };
  const wv = document.createElement('webview');
  wv.setAttribute('allowpopups', '');
  wv.src = url || newTabUrl();
  tab.wv = wv;
  $('#pages').appendChild(wv);
  bindWebview(tab);
  state.tabs.push(tab);
  renderTabs();
  if (!background) activateTab(tab.id);
  return tab;
}

function closeTab(id) {
  const i = state.tabs.findIndex((t) => t.id === id);
  if (i < 0) return;
  const [tab] = state.tabs.splice(i, 1);
  tab.wv.remove();
  if (!state.tabs.length) return createTab();
  if (state.active === id) activateTab(state.tabs[Math.max(0, i - 1)].id);
  renderTabs();
}

function activateTab(id) {
  state.active = id;
  state.tabs.forEach((t) => t.wv.classList.toggle('active', t.id === id));
  renderTabs();
  syncChrome();
}

function renderTabs() {
  const tabs = $('#tabs'); tabs.innerHTML = '';
  const tasks = $('#task-items'); tasks.innerHTML = '';
  for (const t of state.tabs) {
    const el = document.createElement('div');
    el.className = 'tab' + (t.id === state.active ? ' active' : '') + (t.loading ? ' loading' : '');
    el.innerHTML = `<img class="t-icon" alt=""><span class="t-title"></span><button class="t-close" title="Close tab"><svg><use href="#i-x"/></svg></button>`;
    setIcon(el.querySelector('.t-icon'), t.favicon);
    el.querySelector('.t-title').textContent = t.title;
    el.onmousedown = (e) => { if (e.button === 1) closeTab(t.id); else if (!e.target.closest('.t-close')) activateTab(t.id); };
    el.querySelector('.t-close').onclick = (e) => { e.stopPropagation(); closeTab(t.id); };
    tabs.appendChild(el);

    const ti = document.createElement('button');
    ti.className = 'task-item' + (t.id === state.active ? ' active' : '');
    ti.innerHTML = `<img src="logo.svg" alt=""><span></span>`;
    ti.querySelector('span').textContent = `${t.title} - ${ERA_NAMES[2000]}`;
    ti.onclick = () => activateTab(t.id);
    tasks.appendChild(ti);
  }
}

function setIcon(img, src) {
  if (src) img.src = src; else img.removeAttribute('src');
}

function bindWebview(tab) {
  const wv = tab.wv;
  const touch = () => { renderTabs(); if (tab.id === state.active) syncChrome(); };
  wv.addEventListener('did-start-loading', () => { tab.loading = true; tab.favicon = ''; setStatus('Opening page ' + wv.getURL()); touch(); });
  wv.addEventListener('did-stop-loading', () => { tab.loading = false; setStatus('Done'); touch(); });
  wv.addEventListener('page-title-updated', (e) => { tab.title = e.title || tab.title; touch(); });
  wv.addEventListener('page-favicon-updated', (e) => { tab.favicon = e.favicons?.[0] || ''; touch(); });
  const nav = (e) => {
    tab.url = e.url;
    if (isNewTab(e.url)) { tab.title = 'New Tab'; tab.favicon = ''; }
    else addHistory(e.url, tab.title);
    touch();
  };
  wv.addEventListener('did-navigate', nav);
  wv.addEventListener('did-navigate-in-page', (e) => { if (e.isMainFrame) nav(e); });
  wv.addEventListener('update-target-url', (e) => showHover(e.url));
  wv.addEventListener('focus', () => hidePopup());
}

/* ---------- navigation ---------- */
function newTabUrl() { return `${NEWTAB}?era=${state.era}`; }

function toUrl(input) {
  const s = input.trim();
  if (!s) return newTabUrl();
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return s;
  if (/^localhost(:\d+)?(\/|$)/.test(s) || (!/\s/.test(s) && /\.[a-z]{2,}(\/|$|:)/i.test(s))) return 'https://' + s;
  return 'https://www.google.com/search?q=' + encodeURIComponent(s);
}

function navigate(input) {
  const t = active(); if (!t) return;
  t.wv.loadURL(toUrl(input)).catch(() => {});
}

function act(name) {
  const t = active(); if (!t) return;
  const wv = t.wv;
  const map = {
    back: () => wv.canGoBack() && wv.goBack(),
    forward: () => wv.canGoForward() && wv.goForward(),
    reload: () => (t.loading ? wv.stop() : wv.reload()),
    stop: () => wv.stop(),
    home: () => wv.loadURL(newTabUrl()),
    print: () => wv.print(),
    mail: () => wv.loadURL('https://mail.google.com'),
    search: () => openSidebar('Search'),
    favorites: () => openSidebar('Favorites'),
    history: () => openSidebar('History'),
  };
  (map[name] || (() => {}))();
}

function addHistory(url, title) {
  if (state.history[0]?.url === url) return;
  state.history.unshift({ url, title: title || url, at: Date.now() });
  state.history = state.history.slice(0, 500);
  save('history');
}

function toggleBookmark() {
  const t = active(); if (!t || isNewTab(t.url)) return;
  const i = state.bookmarks.findIndex((b) => b.url === t.url);
  if (i >= 0) state.bookmarks.splice(i, 1); else state.bookmarks.push({ title: t.title, url: t.url, icon: t.favicon });
  save('bookmarks'); renderBookmarks(); syncChrome();
}

function renderBookmarks() {
  const bar = $('#bookmarks'); bar.innerHTML = '';
  for (const b of state.bookmarks) {
    const el = document.createElement('button');
    el.className = 'bm';
    el.innerHTML = `<img alt=""><span></span>`;
    setIcon(el.querySelector('img'), b.icon || `https://www.google.com/s2/favicons?sz=32&domain=${new URL(b.url).hostname}`);
    el.querySelector('span').textContent = b.title;
    el.onclick = () => navigate(b.url);
    el.onauxclick = (e) => { if (e.button === 1) createTab(b.url, { background: true }); };
    bar.appendChild(el);
  }
}

/* ---------- chrome sync ---------- */
function syncChrome() {
  const t = active(); if (!t) return;
  const addr = $('#address');
  if (document.activeElement !== addr) addr.value = isNewTab(t.url) ? '' : t.url;
  const secure = t.url.startsWith('https://');
  $('.addr-lock').style.visibility = secure ? 'visible' : 'hidden';
  setIcon($('#addr-icon'), t.favicon);
  $('[data-act="back"]').disabled = !t.wv.canGoBack?.();
  $('[data-act="forward"]').disabled = !t.wv.canGoForward?.();
  $('#btn-reload').innerHTML = `<svg><use href="#i-${t.loading && state.era !== '2000' ? 'stop' : 'reload'}"/></svg><span class="lbl">Refresh</span>`;
  $('#btn-stop').disabled = !t.loading;
  $('#btn-star').innerHTML = `<svg><use href="#i-star${state.bookmarks.some((b) => b.url === t.url) ? '' : '-o'}"/></svg>`;
  $('#btn-star').classList.toggle('on', state.bookmarks.some((b) => b.url === t.url));
  document.body.classList.toggle('loading', !!t.loading);
  const name = ERA_NAMES[state.era];
  const title = (isNewTab(t.url) ? 'New Tab' : t.title) + ' - ' + name;
  $('#title-label').textContent = title; document.title = title;
  $('#st-progress-fill').style.width = t.loading ? '60%' : '0';
}

function setStatus(text) { $('#status-text').textContent = text; }

function showHover(url) {
  const b = $('#status-bubble');
  if (!url) { b.classList.remove('show'); if (!active()?.loading) setStatus('Done'); return; }
  b.textContent = url; b.classList.add('show'); setStatus(url);
}

/* ---------- era ---------- */
function setEra(era) {
  if (!ERAS.includes(era)) return;
  state.era = era; localStorage.setItem('era', era);
  document.body.dataset.era = era;
  document.querySelectorAll('.era-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.era === era)));
  $('#address').placeholder = { 2000: '', 2010: 'Type to search or enter a URL', 2020: 'Search Google or type a URL' }[era];
  for (const t of state.tabs) if (isNewTab(t.url) || isNewTab(t.wv.getAttribute('src'))) t.wv.loadURL(newTabUrl()).catch(() => {});
  window.retro?.setTheme(false);
  syncChrome();
}

/* ---------- sidebar (2000 explorer bar) & popups ---------- */
function openSidebar(kind) {
  const sb = $('#sidebar');
  if (state.era !== '2000') return showListPopup(kind, $('[data-act="menu"].o' + state.era) || $('.era-switch'));
  if (document.body.classList.contains('sidebar-open') && $('#sb-title').textContent === kind) return closeSidebar();
  $('#sb-title').textContent = kind;
  const list = $('#sb-list'); list.innerHTML = '';
  if (kind === 'Search') {
    list.innerHTML = `<div class="sb-search"><p>Choose a category for your search:</p><label><input type="radio" checked> Find a Web page</label><label><input type="radio"> Find a person's address</label><label><input type="radio"> Find a business</label><p>Find a Web page containing:</p><input id="sb-q"><button id="sb-search-go">Search</button></div>`;
    list.querySelector('#sb-search-go').onclick = () => navigate(list.querySelector('#sb-q').value);
    list.querySelector('#sb-q').onkeydown = (e) => { if (e.key === 'Enter') navigate(e.target.value); };
  } else {
    for (const item of listItems(kind)) list.appendChild(listRow(item, 'sb-item'));
  }
  document.body.classList.add('sidebar-open');
  sb.hidden = false;
}
function closeSidebar() { document.body.classList.remove('sidebar-open'); }

function listItems(kind) {
  if (kind === 'Favorites') return state.bookmarks;
  return state.history.slice(0, 40);
}
function listRow(item, cls) {
  const el = document.createElement('button');
  el.className = cls;
  el.innerHTML = `<img alt=""><span></span>`;
  let host = ''; try { host = new URL(item.url).hostname; } catch {}
  setIcon(el.querySelector('img'), item.icon || `https://www.google.com/s2/favicons?sz=32&domain=${host}`);
  el.querySelector('span').textContent = item.title || item.url;
  el.title = item.url;
  el.onclick = () => { navigate(item.url); hidePopup(); };
  return el;
}

function showPopup(anchor, items) {
  const p = $('#popup'); p.innerHTML = '';
  for (const it of items) {
    if (it === 'sep') { const s = document.createElement('div'); s.className = 'psep'; p.appendChild(s); continue; }
    if (it.header) { const h = document.createElement('div'); h.className = 'pi ph'; h.textContent = it.header; p.appendChild(h); continue; }
    if (it.url) { p.appendChild(listRow(it, 'pi')); continue; }
    const b = document.createElement('button'); b.className = 'pi';
    b.innerHTML = `<span></span>${it.shortcut ? `<kbd>${it.shortcut}</kbd>` : ''}`;
    b.querySelector('span').textContent = it.label;
    if (it.disabled) b.disabled = true;
    b.onclick = () => { hidePopup(); it.action?.(); };
    p.appendChild(b);
  }
  p.hidden = false;
  const r = anchor.getBoundingClientRect();
  const w = p.offsetWidth;
  p.style.top = r.bottom + 2 + 'px';
  p.style.left = Math.max(4, Math.min(r.left, innerWidth - w - 4)) + 'px';
}
function hidePopup() { $('#popup').hidden = true; }

function showListPopup(kind, anchor) {
  const items = listItems(kind);
  showPopup(anchor, [{ header: kind }, ...(items.length ? items : [{ label: '(empty)', disabled: true }])]);
}

function mainMenu(anchor) {
  showPopup(anchor, [
    { label: 'New tab', shortcut: 'Ctrl+T', action: () => createTab() },
    { label: 'Bookmark this page', shortcut: 'Ctrl+D', action: toggleBookmark },
    'sep',
    { label: 'History', action: () => showListPopup('History', anchor) },
    { label: 'Bookmarks', action: () => showListPopup('Favorites', anchor) },
    { label: 'Print…', action: () => act('print') },
    'sep',
    { header: 'Travel in time' },
    ...ERAS.map((e) => ({ label: `${e === state.era ? '● ' : '○ '}Look like ${e}`, action: () => setEra(e) })),
  ]);
}

function menubarMenu(name, anchor) {
  const t = active();
  const menus = {
    file: [{ label: 'New Window', shortcut: 'Ctrl+N', action: () => createTab() }, { label: 'Open…', shortcut: 'Ctrl+O', action: () => $('#address').focus() }, 'sep', { label: 'Print…', shortcut: 'Ctrl+P', action: () => act('print') }, 'sep', { label: 'Close', action: () => closeTab(state.active) }],
    edit: [{ label: 'Cut', shortcut: 'Ctrl+X', action: () => t?.wv.cut() }, { label: 'Copy', shortcut: 'Ctrl+C', action: () => t?.wv.copy() }, { label: 'Paste', shortcut: 'Ctrl+V', action: () => t?.wv.paste() }, 'sep', { label: 'Select All', shortcut: 'Ctrl+A', action: () => t?.wv.selectAll() }],
    view: [{ label: 'Stop', shortcut: 'Esc', action: () => act('stop') }, { label: 'Refresh', shortcut: 'F5', action: () => t?.wv.reload() }, 'sep', { label: 'Source', action: () => t && createTab('view-source:' + t.url) }, { label: 'Full Screen', shortcut: 'F11', action: () => window.retro?.window('maximize') }],
    favorites: [{ label: 'Add to Favorites…', action: toggleBookmark }, { label: 'Organize Favorites…', action: () => openSidebar('Favorites') }, 'sep', ...state.bookmarks],
    tools: [{ label: 'Mail and News', action: () => act('mail') }, 'sep', { header: 'Internet Options → Era' }, ...ERAS.map((e) => ({ label: `${e === state.era ? '● ' : '○ '}${e}`, action: () => setEra(e) }))],
    help: [{ label: 'About Rewind', action: () => showPopup(anchor, [{ header: 'Rewind' }, { label: 'The browser that rewinds time.', disabled: true }, { label: 'Version 0.1.0', disabled: true }]) }],
  };
  showPopup(anchor, menus[name]);
}

/* ---------- wiring ---------- */
document.querySelectorAll('[data-act]').forEach((b) => (b.onclick = (e) => {
  const a = b.dataset.act;
  if (a === 'menu') return mainMenu(b);
  if (a === 'pagemenu') return showPopup(b, [{ label: 'New tab', action: () => createTab() }, { label: 'Print…', action: () => act('print') }, { label: 'View page source', action: () => active() && createTab('view-source:' + active().url) }]);
  if (a === 'extensions') return showPopup(b, [{ header: 'Extensions' }, { label: 'No extensions installed', disabled: true }]);
  if (a === 'profile') return showPopup(b, [{ header: 'You' }, { label: 'Not signed in', disabled: true }]);
  act(a);
}));
document.querySelectorAll('.era-switch button').forEach((b) => (b.onclick = () => setEra(b.dataset.era)));
document.querySelectorAll('.win-controls button').forEach((b) => (b.onclick = () => window.retro?.window(b.dataset.win)));
document.querySelectorAll('#menubar [data-menu]').forEach((m) => (m.onclick = () => menubarMenu(m.dataset.menu, m)));
$('#newtab').onclick = () => createTab();
$('#btn-go').onclick = () => navigate($('#address').value);
$('#btn-star').onclick = toggleBookmark;
$('#sb-close').onclick = closeSidebar;
$('#start-btn').onclick = () => showPopup($('#start-btn'), [{ header: 'Rewind' }, { label: 'New Window', action: () => createTab() }, 'sep', ...ERAS.map((e) => ({ label: `Look like ${e}`, action: () => setEra(e) }))]);
$('#address').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { navigate(e.target.value); active()?.wv.focus(); }
  if (e.key === 'Escape') { syncChrome(); active()?.wv.focus(); }
});
$('#address').addEventListener('focus', (e) => setTimeout(() => e.target.select(), 0));
document.addEventListener('mousedown', (e) => { if (!e.target.closest('#popup')) hidePopup(); });
document.addEventListener('keydown', (e) => {
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key === 't') { e.preventDefault(); createTab(); $('#address').focus(); }
  else if (mod && e.key === 'w') { e.preventDefault(); closeTab(state.active); }
  else if (mod && e.key === 'l') { e.preventDefault(); $('#address').focus(); }
  else if (mod && e.key === 'r') { e.preventDefault(); active()?.wv.reload(); }
  else if (mod && e.key === 'd') { e.preventDefault(); toggleBookmark(); }
  else if (mod && e.key === 'Tab') { e.preventDefault(); const i = state.tabs.findIndex((t) => t.id === state.active); activateTab(state.tabs[(i + (e.shiftKey ? -1 : 1) + state.tabs.length) % state.tabs.length].id); }
  else if (e.key === 'F5') active()?.wv.reload();
  else if (e.key === 'Escape') { hidePopup(); act('stop'); }
});
window.retro?.onOpenInTab((url) => createTab(url));
window.retro?.onWindowState(({ maximized }) => document.body.classList.toggle('maximized', maximized));
window.retro?.platform === 'darwin' && document.body.classList.add('mac');

const tick = () => { const d = new Date(); $('#clock').textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
tick(); setInterval(tick, 15000);

const params = new URLSearchParams(location.search);
if (ERAS.includes(params.get('era'))) state.era = params.get('era');
renderBookmarks();
setEra(state.era);
createTab(params.get('url') || undefined);
