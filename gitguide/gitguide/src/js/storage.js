// Bookmarks, recently viewed and theme — stored in the browser (localStorage).
// Every function accepts an optional storage object so tests can pass a fake one.

const KEYS = { bookmarks: 'gitguide.bookmarks', recent: 'gitguide.recent', theme: 'gitguide.theme' };
const MAX_RECENT = 8;

function defaultStore() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

function readList(key, store) {
  try {
    const raw = store?.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function writeList(key, list, store) {
  try { store?.setItem(key, JSON.stringify(list)); } catch { /* storage full or blocked */ }
}

export function getBookmarks(store = defaultStore()) {
  return readList(KEYS.bookmarks, store);
}

export function isBookmarked(id, store = defaultStore()) {
  return getBookmarks(store).includes(id);
}

/** Adds or removes a bookmark. Returns true if it is now bookmarked. */
export function toggleBookmark(id, store = defaultStore()) {
  const list = getBookmarks(store);
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1); else list.unshift(id);
  writeList(KEYS.bookmarks, list, store);
  return i < 0;
}

export function getRecent(store = defaultStore()) {
  return readList(KEYS.recent, store);
}

/** Moves id to the front of the recent list, keeps at most MAX_RECENT entries. */
export function addRecent(id, store = defaultStore()) {
  const list = getRecent(store).filter(x => x !== id);
  list.unshift(id);
  writeList(KEYS.recent, list.slice(0, MAX_RECENT), store);
}

export function getTheme(store = defaultStore()) {
  try {
    const t = store?.getItem(KEYS.theme);
    return t === 'dark' || t === 'light' ? t : null;
  } catch { return null; }
}

export function setTheme(theme, store = defaultStore()) {
  try { store?.setItem(KEYS.theme, theme); } catch { /* ignore */ }
}

export { MAX_RECENT };
