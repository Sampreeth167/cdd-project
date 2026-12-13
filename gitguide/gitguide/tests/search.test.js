import { buildIndex, search, normalize, editDistance, highlight } from '../src/js/search.js';
import { loadContent } from '../scripts/load-content.js';

const { commands } = loadContent();
const index = buildIndex(commands);
const top = (q, n = 3) => search(index, q).slice(0, n).map(r => r.command.id);

describe('normalize', () => {
  test('lower-cases, trims and collapses spaces', () => {
    expect(normalize('  Undo   LAST Commit ')).toBe('undo last commit');
  });
  test('handles null and undefined', () => {
    expect(normalize(null)).toBe('');
    expect(normalize(undefined)).toBe('');
  });
});

describe('editDistance', () => {
  test('identical strings are 0', () => expect(editDistance('commit', 'commit')).toBe(0));
  test('one typo is 1', () => expect(editDistance('comit', 'commit')).toBe(1));
  test('stops early when over the limit', () => expect(editDistance('abc', 'xyzxyz', 1)).toBeGreaterThan(1));
});

describe('search', () => {
  test('exact command name ranks first', () => {
    expect(top('git commit')[0]).toBe('commit');
    expect(top('rebase')[0]).toBe('rebase');
  });
  test('finds commands by intent', () => {
    expect(top('undo pushed commit')).toContain('revert');
    expect(top('discard changes')).toContain('restore');
    expect(top('unstage')).toContain('restore-staged');
    expect(top('rename branch')[0]).toBe('branch-rename');
  });
  test('tolerates a typo', () => {
    expect(top('comit', 5)).toContain('commit');
  });
  test('every query word must match (AND)', () => {
    const ids = search(index, 'stash zzzzqqq').map(r => r.command.id);
    expect(ids).toEqual([]);
  });
  test('empty query returns everything', () => {
    expect(search(index, '', { limit: 1000 })).toHaveLength(commands.length);
  });
  test('respects the limit option', () => {
    expect(search(index, 'branch', { limit: 2 })).toHaveLength(2);
  });
  test('results are sorted by score', () => {
    const scores = search(index, 'branch').map(r => r.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });
});

describe('highlight', () => {
  test('wraps matching words in <mark>', () => {
    expect(highlight('Undo a commit safely', 'undo')).toBe('<mark>Undo</mark> a commit safely');
  });
  test('returns text unchanged for empty query', () => {
    expect(highlight('abc', '')).toBe('abc');
  });
});
