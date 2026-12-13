// CI step: validates every content file. Exits with code 1 on any problem.
//   1. JSON Schema checks (shape, required fields, allowed values)
//   2. Cross-reference checks (related ids, helper tree paths, scenario commands)
import Ajv from 'ajv';
import { readFileSync } from 'node:fs';
import { loadContent } from './load-content.js';
import { validateContent } from '../src/js/validate.js';

const schema = name => JSON.parse(readFileSync(new URL(`../schema/${name}`, import.meta.url), 'utf8'));
const ajv = new Ajv({ allErrors: true });
const checkCommands = ajv.compile(schema('command.schema.json'));
const checkScenarios = ajv.compile(schema('scenario.schema.json'));
const checkHelper = ajv.compile(schema('helper.schema.json'));

const errors = [];
let content;
try {
  content = loadContent();
} catch (e) {
  console.error(`✖ Could not read content: ${e.message}`);
  process.exit(1);
}

const report = (file, validate, value) => {
  if (!validate(value)) {
    for (const err of validate.errors) errors.push(`${file}: ${err.instancePath || '/'} ${err.message}`);
  }
};

for (const { file, list } of content.commandFiles) report(file, checkCommands, list);
report('scenarios.json', checkScenarios, content.scenarios);
report('helper-tree.json', checkHelper, content.tree);
errors.push(...validateContent(content));

if (errors.length) {
  console.error(`✖ Content validation failed with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const answers = content.tree.nodes.filter(n => n.type === 'answer').length;
console.log(`✔ Content OK: ${content.commands.length} commands in ${content.categories.length} categories, ${answers} helper answers, ${content.scenarios.length} scenarios.`);
