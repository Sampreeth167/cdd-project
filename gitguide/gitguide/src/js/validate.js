// Cross-reference checks for the content data. Used by scripts/validate-data.js (CI)
// and tests/data.test.js. JSON Schema checks are done separately with Ajv.

import { validateTree } from './helper.js';

const DANGER = new Set(['safe', 'careful', 'destructive']);

export function validateContent({ categories, commands, tree, scenarios }) {
  const errors = [];
  const catIds = new Set(categories.map(c => c.id));
  const ids = new Set();

  for (const c of commands) {
    const where = `command "${c.id}"`;
    if (ids.has(c.id)) errors.push(`Duplicate ${where}`);
    ids.add(c.id);
    if (!catIds.has(c.category)) errors.push(`${where} has unknown category "${c.category}"`);
    if (!DANGER.has(c.danger)) errors.push(`${where} has invalid danger level "${c.danger}"`);
    if (!c.command?.startsWith('git ')) errors.push(`${where} must start with "git "`);
    if (!c.examples?.length) errors.push(`${where} needs at least one example`);
    if (!c.tags?.length) errors.push(`${where} needs at least one tag`);
  }
  for (const c of commands) {
    for (const r of c.related || []) {
      if (!ids.has(r)) errors.push(`command "${c.id}" has related "${r}" that does not exist`);
      if (r === c.id) errors.push(`command "${c.id}" lists itself as related`);
    }
  }
  for (const cat of categories) {
    if (!commands.some(c => c.category === cat.id)) errors.push(`category "${cat.id}" has no commands`);
  }

  errors.push(...validateTree(tree, [...ids]).map(e => `helper: ${e}`));

  const sIds = new Set();
  for (const s of scenarios) {
    if (sIds.has(s.id)) errors.push(`Duplicate scenario "${s.id}"`);
    sIds.add(s.id);
    if (!s.steps?.length) errors.push(`scenario "${s.id}" has no steps`);
    for (const c of s.commands || []) {
      if (!ids.has(c)) errors.push(`scenario "${s.id}" references unknown command "${c}"`);
    }
  }
  return errors;
}
