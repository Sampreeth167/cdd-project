import { getBookmarks, toggleBookmark, isBookmarked, addRecent, getRecent, getTheme, setTheme, MAX_RECENT } from '../src/js/storage.js';

function fakeStore() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

describe('bookmarks', () => {
  test('toggle adds then removes', () => {
    const s = fakeStore();
    expect(toggleBookmark('revert', s)).toBe(true);
    expect(isBookmarked('revert', s)).toBe(true);
    expect(toggleBookmark('revert', s)).toBe(false);
    expect(getBookmarks(s)).toEqual([]);
  });
  test('newest bookmark first', () => {
    const s = fakeStore();
    toggleBookmark('a', s); toggleBookmark('b', s);
    expect(getBookmarks(s)).toEqual(['b', 'a']);
  });
  test('corrupt data is ignored', () => {
    const s = fakeStore();
    s.setItem('gitguide.bookmarks', '{oops');
    expect(getBookmarks(s)).toEqual([]);
  });
  test('works with no storage at all', () => {
    expect(getBookmarks(null)).toEqual([]);
    expect(() => toggleBookmark('x', null)).not.toThrow();
  });
});

describe('recent', () => {
  test('moves duplicates to the front', () => {
    const s = fakeStore();
    addRecent('a', s); addRecent('b', s); addRecent('a', s);
    expect(getRecent(s)).toEqual(['a', 'b']);
  });
  test(`keeps at most ${MAX_RECENT}`, () => {
    const s = fakeStore();
    for (let i = 0; i < 20; i++) addRecent(`c${i}`, s);
    expect(getRecent(s)).toHaveLength(MAX_RECENT);
    expect(getRecent(s)[0]).toBe('c19');
  });
});

describe('theme', () => {
  test('defaults to null and remembers a valid value', () => {
    const s = fakeStore();
    expect(getTheme(s)).toBeNull();
    setTheme('dark', s);
    expect(getTheme(s)).toBe('dark');
  });
  test('ignores invalid values', () => {
    const s = fakeStore();
    s.setItem('gitguide.theme', 'purple');
    expect(getTheme(s)).toBeNull();
  });
});
