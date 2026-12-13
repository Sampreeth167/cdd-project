// Reads all content JSON from disk (Node). Shared by the validator and the tests.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data');
const read = file => JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));

export function loadContent() {
  const categories = read('categories.json');
  const commandFiles = categories.map(c => ({ file: c.file, list: read(c.file) }));
  return {
    categories,
    commandFiles,
    commands: commandFiles.flatMap(f => f.list),
    tree: read('helper-tree.json'),
    scenarios: read('scenarios.json'),
  };
}
