import { createHelper, validateTree, countAnswers } from '../src/js/helper.js';
import { loadContent } from '../scripts/load-content.js';

const { tree, commands } = loadContent();
const helper = createHelper(tree);

describe('helper engine', () => {
  test('starts at the root question', () => {
    expect(helper.get(helper.root).type).toBe('question');
  });

  test('"undo pushed commit" path ends at git revert', () => {
    const start = helper.get('start');
    const undo = start.options.findIndex(o => o.label === 'Undo something');
    const lastCommit = helper.get('q-undo').options.findIndex(o => o.label === 'My last commit');
    const pushed = helper.get('q-undo-commit').options.findIndex(o => o.label.startsWith('Yes'));
    const { path, current } = helper.walk([undo, lastCommit, pushed]);
    expect(path).toHaveLength(3);
    expect(helper.get(current).commands).toContain('revert');
  });

  test('walk ignores invalid choices', () => {
    const { path, current } = helper.walk([99]);
    expect(path).toHaveLength(0);
    expect(current).toBe('start');
  });

  test('next() returns null for answers and bad indexes', () => {
    expect(helper.next('a-revert', 0)).toBeNull();
    expect(helper.next('start', 42)).toBeNull();
  });

  test('every path from the root ends in an answer', () => {
    const leaves = [];
    const walk = id => {
      const n = helper.get(id);
      if (n.type === 'answer') { leaves.push(id); return; }
      n.options.forEach(o => walk(o.next));
    };
    walk(helper.root);
    expect(leaves.length).toBeGreaterThan(20);
  });

  test('countAnswers counts answer nodes', () => {
    expect(countAnswers(tree)).toBe(tree.nodes.filter(n => n.type === 'answer').length);
  });
});

describe('validateTree', () => {
  const ids = commands.map(c => c.id);

  test('the real tree is valid', () => {
    expect(validateTree(tree, ids)).toEqual([]);
  });

  test('detects a missing target node', () => {
    const bad = { root: 'a', nodes: [{ id: 'a', type: 'question', question: '?', options: [{ label: 'x', next: 'nope' }, { label: 'y', next: 'b' }] }, { id: 'b', type: 'answer', title: 't', explain: 'e', steps: ['git status'], commands: ['status'] }] };
    expect(validateTree(bad, ids).join()).toMatch(/missing node "nope"/);
  });

  test('detects unreachable nodes and unknown commands', () => {
    const bad = { root: 'a', nodes: [
      { id: 'a', type: 'question', question: '?', options: [{ label: 'x', next: 'b' }, { label: 'y', next: 'b' }] },
      { id: 'b', type: 'answer', title: 't', explain: 'e', steps: ['x'], commands: ['not-a-command'] },
      { id: 'orphan', type: 'answer', title: 't', explain: 'e', steps: ['x'], commands: ['status'] },
    ] };
    const errs = validateTree(bad, ids).join('\n');
    expect(errs).toMatch(/unknown command "not-a-command"/);
    expect(errs).toMatch(/"orphan" is unreachable/);
  });

  test('detects cycles', () => {
    const bad = { root: 'a', nodes: [
      { id: 'a', type: 'question', question: '?', options: [{ label: 'x', next: 'b' }, { label: 'y', next: 'b' }] },
      { id: 'b', type: 'question', question: '?', options: [{ label: 'x', next: 'a' }, { label: 'y', next: 'a' }] },
    ] };
    expect(validateTree(bad, ids).join()).toMatch(/Cycle/);
  });
});
