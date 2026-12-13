// Pure search functions — no DOM access, fully unit-tested (tests/search.test.js).

/** Lower-case, strip punctuation that users rarely mean, collapse spaces. */
export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[“”"'`]/g, '')
    .replace(/[^a-z0-9\-./@{}~^\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Levenshtein distance with an early exit once it exceeds `max`. */
export function editDistance(a, b, max = 2) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

const STOP_WORDS = new Set(['git', 'a', 'an', 'the', 'to', 'i', 'my', 'how', 'do', 'of', 'in', 'on', 'for', 'want', 'can']);

function tokens(text) {
  return normalize(text).split(' ').filter(t => t && !STOP_WORDS.has(t));
}

/** Pre-computes normalised fields for every command. */
export function buildIndex(commands) {
  return commands.map(cmd => {
    const command = normalize(cmd.command);
    const bare = command.replace(/^git /, '');
    const title = normalize(cmd.title);
    const tags = (cmd.tags || []).map(normalize);
    const description = normalize(cmd.description);
    const words = new Set([...tokens(cmd.command), ...tokens(cmd.title), ...tags.flatMap(t => t.split(' '))]);
    return { cmd, command, bare, title, tags, description, words: [...words] };
  });
}

function scoreToken(entry, tok) {
  if (entry.bare === tok || entry.bare.split(' ')[0] === tok) return 60;
  if (entry.bare.startsWith(tok)) return 45;
  if (entry.tags.some(t => t === tok)) return 40;
  if (entry.words.includes(tok)) return 30;
  if (entry.tags.some(t => t.includes(tok)) || entry.title.includes(tok)) return 20;
  if (tok.length >= 4 && entry.words.some(w => w.length >= 4 && editDistance(w, tok, 1) <= 1)) return 12;
  if (entry.description.includes(tok)) return 6;
  return 0;
}

/**
 * Search the index.
 * - exact phrase matches on command / tags get a large bonus
 * - every meaningful query word must match something (AND)
 * Returns [{ command, score }] sorted by score, highest first.
 */
export function search(index, query, { limit = 50 } = {}) {
  const q = normalize(query);
  if (!q) return index.slice(0, limit).map(e => ({ command: e.cmd, score: 0 }));

  const qBare = q.replace(/^git /, '');
  const toks = tokens(q);
  const results = [];

  for (const entry of index) {
    let score = 0;
    if (entry.command === q || entry.bare === qBare) score += 200;
    else if (entry.command.startsWith(q) || entry.bare.startsWith(qBare)) score += 90;
    if (entry.tags.includes(q)) score += 80;
    else if (entry.tags.some(t => t.includes(q)) || entry.title.includes(q)) score += 35;

    if (toks.length) {
      let all = true;
      let tokScore = 0;
      for (const tok of toks) {
        const s = scoreToken(entry, tok);
        if (s === 0) { all = false; break; }
        tokScore += s;
      }
      if (all) score += tokScore;
      else if (score < 90) score = 0;
    }
    if (score > 0) results.push({ command: entry.cmd, score });
  }

  results.sort((a, b) => b.score - a.score || a.command.command.localeCompare(b.command.command));
  return results.slice(0, limit);
}

/** Wraps matched query words in <mark>. Input must already be HTML-escaped. */
export function highlight(escapedText, query) {
  const toks = tokens(query).filter(t => t.length > 1);
  if (!toks.length) return escapedText;
  const pattern = new RegExp(`(${toks.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return escapedText.replace(pattern, '<mark>$1</mark>');
}
