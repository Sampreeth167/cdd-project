// Decision-tree engine for the "Which command do I need?" helper.
// Pure functions — tested in tests/helper.test.js and used by CI data validation.

export function createHelper(tree) {
  const nodes = new Map(tree.nodes.map(n => [n.id, n]));
  return {
    root: tree.root,
    get(id) {
      return nodes.get(id) || null;
    },
    /** Returns the id of the next node for the chosen option index, or null. */
    next(id, optionIndex) {
      const node = nodes.get(id);
      if (!node || node.type !== 'question') return null;
      const opt = node.options[optionIndex];
      return opt ? opt.next : null;
    },
    /** Given a list of option indexes from the root, returns the visited path. */
    walk(choices) {
      const path = [];
      let id = tree.root;
      for (const choice of choices) {
        const node = nodes.get(id);
        if (!node || node.type !== 'question') break;
        const opt = node.options[choice];
        if (!opt) break;
        path.push({ nodeId: id, question: node.question, answer: opt.label });
        id = opt.next;
      }
      return { path, current: id };
    },
  };
}

/**
 * Validates the helper tree. Returns an array of human-readable error strings.
 * Checks: unique ids, root exists, every `next` exists, no unreachable nodes,
 * no cycles, questions have >= 2 options, answers reference real commands.
 */
export function validateTree(tree, commandIds = []) {
  const errors = [];
  const ids = new Set();
  for (const n of tree.nodes) {
    if (ids.has(n.id)) errors.push(`Duplicate node id "${n.id}"`);
    ids.add(n.id);
  }
  if (!ids.has(tree.root)) errors.push(`Root node "${tree.root}" does not exist`);
  const known = new Set(commandIds);
  const byId = new Map(tree.nodes.map(n => [n.id, n]));

  for (const n of tree.nodes) {
    if (n.type === 'question') {
      if (!n.options || n.options.length < 2) errors.push(`Question "${n.id}" needs at least 2 options`);
      for (const o of n.options || []) {
        if (!byId.has(o.next)) errors.push(`Option "${o.label}" in "${n.id}" points to missing node "${o.next}"`);
      }
    } else if (n.type === 'answer') {
      if (!n.commands || !n.commands.length) errors.push(`Answer "${n.id}" has no commands`);
      for (const c of n.commands || []) {
        if (known.size && !known.has(c)) errors.push(`Answer "${n.id}" references unknown command "${c}"`);
      }
    } else {
      errors.push(`Node "${n.id}" has invalid type "${n.type}"`);
    }
  }

  // reachability + cycle detection (DFS with colours)
  const state = new Map(); // 1 = visiting, 2 = done
  const visit = id => {
    const node = byId.get(id);
    if (!node) return;
    if (state.get(id) === 1) { errors.push(`Cycle detected at node "${id}"`); return; }
    if (state.get(id) === 2) return;
    state.set(id, 1);
    if (node.type === 'question') for (const o of node.options || []) visit(o.next);
    state.set(id, 2);
  };
  if (byId.has(tree.root)) visit(tree.root);
  for (const id of ids) if (!state.has(id)) errors.push(`Node "${id}" is unreachable from the root`);
  return errors;
}

/** Counts answer leaves reachable from the root (used on the home page). */
export function countAnswers(tree) {
  return tree.nodes.filter(n => n.type === 'answer').length;
}
