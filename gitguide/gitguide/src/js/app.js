// Entry point: loads data, routes (hash-based), wires up events.
import { loadData } from './data.js';
import { buildIndex, search } from './search.js';
import { createHelper, countAnswers } from './helper.js';
import * as store from './storage.js';
import * as V from './views.js';

const app = document.getElementById('app');
const searchInput = document.getElementById('search');
const toast = document.getElementById('toast');

let data;
let index;
let helper;
let helperChoices = []; // option indexes chosen from the root

/* ---------- theme ---------- */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = document.getElementById('theme-toggle');
  btn.setAttribute('aria-pressed', String(theme === 'dark'));
  btn.textContent = theme === 'dark' ? '☀' : '☾';
}
const preferred = store.getTheme() || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyTheme(preferred);
document.getElementById('theme-toggle').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  store.setTheme(next);
});

/* ---------- toast + copy ---------- */
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  showToast('Copied to clipboard');
}

/* ---------- routing ---------- */
function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return { parts, params: new URLSearchParams(qs) };
}

function setActiveNav(name) {
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('is-active', a.dataset.nav === name));
}

function render() {
  const { parts, params } = parseHash();
  const [page, id] = parts;
  let html;
  let nav = 'home';
  let title = 'GitGuide';

  if (!page) {
    html = V.homeView({
      categories: data.categories,
      commands: data.commands,
      scenarios: data.scenarios,
      recent: store.getRecent().map(r => data.byId.get(r)).filter(Boolean).slice(0, 4),
      answerCount: countAnswers(data.tree),
    });
  } else if (page === 'search') {
    const q = params.get('q') || '';
    if (searchInput.value !== q) searchInput.value = q;
    html = V.searchView(q, search(index, q));
    title = `“${q}” – GitGuide`;
  } else if (page === 'category') {
    const cat = data.categories.find(c => c.id === id);
    html = cat ? V.categoryView(cat, data.commands.filter(c => c.category === id)) : V.notFoundView();
    title = cat ? `${cat.name} – GitGuide` : title;
  } else if (page === 'command') {
    const cmd = data.byId.get(id);
    if (cmd) {
      store.addRecent(cmd.id);
      html = V.commandView(cmd, {
        category: data.categories.find(c => c.id === cmd.category),
        related: (cmd.related || []).map(r => data.byId.get(r)).filter(Boolean),
        scenarios: data.scenarios.filter(s => s.commands.includes(cmd.id)),
        bookmarked: store.isBookmarked(cmd.id),
      });
      title = `${cmd.command} – GitGuide`;
    } else html = V.notFoundView();
  } else if (page === 'helper') {
    nav = 'helper';
    const { path, current } = helper.walk(helperChoices);
    html = V.helperView({ node: helper.get(current), path, byId: data.byId, step: path.length + 1 });
    title = 'Which command do I need? – GitGuide';
  } else if (page === 'scenarios') {
    nav = 'scenarios';
    html = V.scenariosView(data.scenarios);
    title = 'Fix my mistake – GitGuide';
  } else if (page === 'scenario') {
    nav = 'scenarios';
    const s = data.scenarios.find(x => x.id === id);
    html = s ? V.scenarioView(s, s.commands.map(c => data.byId.get(c)).filter(Boolean)) : V.notFoundView();
    title = s ? `${s.title} – GitGuide` : title;
  } else if (page === 'bookmarks') {
    nav = 'bookmarks';
    html = V.bookmarksView(store.getBookmarks().map(b => data.byId.get(b)).filter(Boolean));
    title = 'Bookmarks – GitGuide';
  } else {
    html = V.notFoundView();
  }

  app.innerHTML = html;
  document.title = title;
  setActiveNav(nav);
  if (page !== 'search') searchInput.value = '';
  if (page !== 'search') window.scrollTo(0, 0);
}

/* ---------- events ---------- */
let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const q = searchInput.value.trim();
    const target = q ? `#/search?q=${encodeURIComponent(q)}` : '#/';
    if (location.hash !== target) history.replaceState(null, '', target);
    render();
  }, 120);
});

document.getElementById('search-form').addEventListener('submit', e => {
  e.preventDefault();
  const first = app.querySelector('.cmd-row');
  if (first) first.click();
});

document.addEventListener('keydown', e => {
  const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  if (e.key === '/' && !typing) {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
    return;
  }
  if (e.key === 'Escape' && document.activeElement === searchInput) {
    searchInput.value = '';
    location.hash = '#/';
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const rows = [...app.querySelectorAll('.cmd-row')];
    if (!rows.length) return;
    const i = rows.indexOf(document.activeElement);
    if (document.activeElement === searchInput && e.key === 'ArrowDown') { e.preventDefault(); rows[0].focus(); return; }
    if (i === -1) return;
    e.preventDefault();
    if (e.key === 'ArrowDown') rows[Math.min(i + 1, rows.length - 1)].focus();
    else if (i === 0) searchInput.focus();
    else rows[i - 1].focus();
  }
});

app.addEventListener('click', e => {
  const copy = e.target.closest('[data-copy]');
  if (copy) { copyText(copy.dataset.copy); return; }

  const bm = e.target.closest('[data-bookmark]');
  if (bm) {
    const on = store.toggleBookmark(bm.dataset.bookmark);
    bm.classList.toggle('is-on', on);
    bm.setAttribute('aria-pressed', String(on));
    bm.textContent = on ? '★' : '☆';
    showToast(on ? 'Bookmarked' : 'Bookmark removed');
    return;
  }

  const opt = e.target.closest('[data-option]');
  if (opt) { helperChoices.push(Number(opt.dataset.option)); render(); app.querySelector('.option, .answer')?.focus?.(); return; }

  const h = e.target.closest('[data-helper]');
  if (h) {
    if (h.dataset.helper === 'back') helperChoices.pop();
    else helperChoices = [];
    render();
  }
});

window.addEventListener('hashchange', () => {
  // entering the helper from another page always starts fresh
  if (parseHash().parts[0] === 'helper' && !document.querySelector('.helper')) helperChoices = [];
  render();
});

/* ---------- start ---------- */
(async function init() {
  try {
    data = await loadData();
    index = buildIndex(data.commands);
    helper = createHelper(data.tree);
    render();
  } catch (err) {
    app.innerHTML = `<div class="empty"><h1 class="page-title">Could not load GitGuide</h1><p>${V.esc(err.message)}</p><p class="muted">If you opened index.html directly, run a local server instead (see README).</p></div>`;
  }
})();
