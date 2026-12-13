// Loads all JSON content at start-up. No server logic — files are served statically.

export async function loadData(base = './data/') {
  const get = async path => {
    const res = await fetch(base + path);
    if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
    return res.json();
  };
  const categories = await get('categories.json');
  const [lists, tree, scenarios] = await Promise.all([
    Promise.all(categories.map(c => get(c.file))),
    get('helper-tree.json'),
    get('scenarios.json'),
  ]);
  const commands = lists.flat();
  const byId = new Map(commands.map(c => [c.id, c]));
  return { categories, commands, byId, tree, scenarios };
}
