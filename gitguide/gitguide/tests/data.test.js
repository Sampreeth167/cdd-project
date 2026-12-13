import { loadContent } from '../scripts/load-content.js';
import { validateContent } from '../src/js/validate.js';

const content = loadContent();

describe('content data', () => {
  test('passes all cross-reference checks', () => {
    expect(validateContent(content)).toEqual([]);
  });
  test('has a healthy amount of content', () => {
    expect(content.commands.length).toBeGreaterThanOrEqual(40);
    expect(content.scenarios.length).toBeGreaterThanOrEqual(10);
  });
  test('destructive commands explain the risk', () => {
    for (const c of content.commands.filter(x => x.danger === 'destructive')) {
      expect(c.description).toMatch(/lose|delete|permanent|cannot|never|overwrite|replaces/i);
    }
  });
  test('the validator catches a broken related link', () => {
    const broken = structuredClone(content);
    broken.commands[0].related.push('does-not-exist');
    expect(validateContent(broken).join()).toMatch(/does-not-exist/);
  });
  test('the validator catches an invalid danger level', () => {
    const broken = structuredClone(content);
    broken.commands[0].danger = 'scary';
    expect(validateContent(broken).join()).toMatch(/invalid danger level/);
  });
});
