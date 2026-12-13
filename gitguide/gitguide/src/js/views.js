// HTML templates for each screen. Every value from data is escaped with esc().
import { highlight } from './search.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const DANGER_LABEL = { safe: 'Safe', careful: 'Careful', destructive: 'Destructive' };
const DANGER_HELP = {
  careful: 'Rewrites history or deletes something. Read the description before running it, especially on branches other people use.',
  destructive: 'Can permanently lose work. Double-check before running — consider git stash or a backup branch first.',
};

export const badge = level => `<span class="badge badge--${esc(level)}">${esc(DANGER_LABEL[level] || level)}</span>`;

export function codeBlock(code, { label = 'Copy' } = {}) {
  return `<div class="code"><pre><code>${esc(code)}</code></pre><button class="copy-btn" type="button" data-copy="${esc(code)}" aria-label="Copy command">${label}</button></div>`;
}

function commandRow(cmd, query = '') {
  return `<li><a class="cmd-row" href="#/command/${esc(cmd.id)}">
    <span class="cmd-row__cmd mono">${highlight(esc(cmd.command), query)}</span>
    <span class="cmd-row__title">${highlight(esc(cmd.title), query)}</span>
    ${badge(cmd.danger)}
  </a></li>`;
}

export function commandList(cmds, query = '') {
  if (!cmds.length) return '';
  return `<ul class="cmd-list">${cmds.map(c => commandRow(c, query)).join('')}</ul>`;
}

const QUICK = ['undo last commit', 'merge conflict', 'push rejected', 'new branch', 'discard changes', 'rename branch'];

export function homeView({ categories, commands, scenarios, recent, answerCount }) {
  const count = id => commands.filter(c => c.category === id).length;
  return `
  <section class="hero">
    <p class="eyebrow">Git, without the panic</p>
    <h1>Find the right Git command in seconds.</h1>
    <p class="lead">Search by what you want to do, answer a few questions, or follow a step-by-step fix for common mistakes.</p>
    <div class="chips" aria-label="Popular searches">
      ${QUICK.map(q => `<a class="chip" href="#/search?q=${encodeURIComponent(q)}">${esc(q)}</a>`).join('')}
    </div>
  </section>

  <section class="cta-grid">
    <a class="cta cta--primary" href="#/helper">
      <span class="cta__icon" aria-hidden="true">?</span>
      <span><strong>Which command do I need?</strong><span class="muted">Answer 2–4 quick questions · ${answerCount} answers</span></span>
      <span class="cta__arrow" aria-hidden="true">→</span>
    </a>
    <a class="cta" href="#/scenarios">
      <span class="cta__icon cta__icon--warn" aria-hidden="true">!</span>
      <span><strong>Fix my mistake</strong><span class="muted">${scenarios.length} step-by-step recovery guides</span></span>
      <span class="cta__arrow" aria-hidden="true">→</span>
    </a>
  </section>

  ${recent.length ? `<section><h2 class="section-title">Recently viewed</h2>${commandList(recent)}</section>` : ''}

  <section>
    <h2 class="section-title">Browse by category</h2>
    <div class="cat-grid">
      ${categories.map(c => `<a class="cat-card" href="#/category/${esc(c.id)}">
        <span class="cat-card__icon" aria-hidden="true">${esc(c.icon)}</span>
        <span class="cat-card__name">${esc(c.name)}</span>
        <span class="cat-card__desc">${esc(c.description)}</span>
        <span class="cat-card__count">${count(c.id)} commands</span>
      </a>`).join('')}
    </div>
  </section>`;
}

export function searchView(query, results) {
  return `
  <nav class="crumbs"><a href="#/">Home</a><span>/</span>Search</nav>
  <h1 class="page-title">Results for “${esc(query)}”</h1>
  <p class="muted" role="status">${results.length} ${results.length === 1 ? 'command' : 'commands'} found</p>
  ${results.length ? commandList(results.map(r => r.command), query) : `
    <div class="empty">
      <p><strong>No commands match.</strong> Try different words, or let the helper guide you.</p>
      <a class="btn btn--primary" href="#/helper">Open the helper</a>
    </div>`}`;
}

export function categoryView(cat, cmds) {
  return `
  <nav class="crumbs"><a href="#/">Home</a><span>/</span>${esc(cat.name)}</nav>
  <h1 class="page-title"><span class="title-icon" aria-hidden="true">${esc(cat.icon)}</span>${esc(cat.name)}</h1>
  <p class="muted">${esc(cat.description)}</p>
  ${commandList(cmds)}`;
}

export function commandView(cmd, { category, related, scenarios, bookmarked }) {
  return `
  <nav class="crumbs"><a href="#/">Home</a><span>/</span><a href="#/category/${esc(category.id)}">${esc(category.name)}</a><span>/</span>${esc(cmd.command)}</nav>
  <article class="card command">
    <header class="command__head">
      <div>
        <h1 class="command__cmd mono">${esc(cmd.command)}</h1>
        <p class="command__title">${esc(cmd.title)}</p>
      </div>
      <div class="command__actions">
        ${badge(cmd.danger)}
        <button class="icon-btn ${bookmarked ? 'is-on' : ''}" type="button" data-bookmark="${esc(cmd.id)}" aria-pressed="${bookmarked}" aria-label="Bookmark">${bookmarked ? '★' : '☆'}</button>
      </div>
    </header>

    ${DANGER_HELP[cmd.danger] ? `<div class="alert alert--${esc(cmd.danger)}" role="note"><strong>${cmd.danger === 'destructive' ? 'Warning:' : 'Be careful:'}</strong> ${esc(DANGER_HELP[cmd.danger])}</div>` : ''}

    <p class="command__desc">${esc(cmd.description)}</p>

    <h2 class="sub">Syntax</h2>
    ${codeBlock(cmd.syntax)}

    <h2 class="sub">Examples</h2>
    <div class="examples">
      ${cmd.examples.map(e => `<div class="example">${codeBlock(e.code)}<p class="example__explain">${esc(e.explain)}</p></div>`).join('')}
    </div>

    ${cmd.flags?.length ? `
    <h2 class="sub">Useful options</h2>
    <table class="flags"><tbody>
      ${cmd.flags.map(f => `<tr><th scope="row" class="mono">${esc(f.flag)}</th><td>${esc(f.meaning)}</td></tr>`).join('')}
    </tbody></table>` : ''}

    ${related.length ? `
    <h2 class="sub">Related commands</h2>
    <div class="chips">${related.map(r => `<a class="chip chip--mono" href="#/command/${esc(r.id)}">${esc(r.command)}</a>`).join('')}</div>` : ''}

    ${scenarios.length ? `
    <h2 class="sub">Used in these fixes</h2>
    <ul class="link-list">${scenarios.map(s => `<li><a href="#/scenario/${esc(s.id)}">${esc(s.title)} →</a></li>`).join('')}</ul>` : ''}
  </article>`;
}

export function helperView({ node, path, byId, step }) {
  const trail = path.length ? `<ol class="trail" aria-label="Your answers">${path.map(p => `<li>${esc(p.answer)}</li>`).join('')}</ol>` : '';
  const controls = `<div class="helper__controls">
      ${path.length ? '<button class="btn btn--ghost" type="button" data-helper="back">← Back</button>' : '<span></span>'}
      ${path.length ? '<button class="btn btn--ghost" type="button" data-helper="restart">Start over</button>' : ''}
    </div>`;

  if (node.type === 'question') {
    return `
    <section class="helper">
      <p class="eyebrow">Which command do I need? · Step ${step}</p>
      ${trail}
      <h1 class="helper__q">${esc(node.question)}</h1>
      <div class="options">
        ${node.options.map((o, i) => `<button class="option" type="button" data-option="${i}">
          <span class="option__label">${esc(o.label)}</span>
          ${o.hint ? `<span class="option__hint">${esc(o.hint)}</span>` : ''}
          <span class="option__arrow" aria-hidden="true">→</span>
        </button>`).join('')}
      </div>
      ${controls}
    </section>`;
  }

  const cmds = node.commands.map(id => byId.get(id)).filter(Boolean);
  return `
  <section class="helper">
    <p class="eyebrow">Your answer</p>
    ${trail}
    <article class="card answer">
      <h1 class="answer__title">${esc(node.title)}</h1>
      <p>${esc(node.explain)}</p>
      ${codeBlock(node.steps.join('\n'), { label: 'Copy all' })}
      <h2 class="sub">Learn more</h2>
      <div class="answer__cmds">
        ${cmds.map(c => `<a class="mini-card" href="#/command/${esc(c.id)}"><span class="mono">${esc(c.command)}</span>${badge(c.danger)}</a>`).join('')}
      </div>
    </article>
    ${controls}
  </section>`;
}

export function scenariosView(scenarios) {
  return `
  <nav class="crumbs"><a href="#/">Home</a><span>/</span>Fix my mistake</nav>
  <h1 class="page-title">Fix my mistake</h1>
  <p class="muted">Real problems, explained step by step.</p>
  <div class="scn-grid">
    ${scenarios.map(s => `<a class="scn-card" href="#/scenario/${esc(s.id)}">
      ${badge(s.level)}
      <span class="scn-card__title">${esc(s.title)}</span>
      <span class="scn-card__symptom">${esc(s.symptom)}</span>
    </a>`).join('')}
  </div>`;
}

export function scenarioView(s, related) {
  return `
  <nav class="crumbs"><a href="#/">Home</a><span>/</span><a href="#/scenarios">Fix my mistake</a><span>/</span>${esc(s.title)}</nav>
  <article class="card scenario">
    <header class="command__head"><h1 class="answer__title">${esc(s.title)}</h1>${badge(s.level)}</header>
    <h2 class="sub">What you see</h2>
    <div class="symptom mono">${esc(s.symptom)}</div>
    ${s.cause && s.cause !== '—' ? `<h2 class="sub">Why it happens</h2><p>${esc(s.cause)}</p>` : ''}
    <h2 class="sub">How to fix it</h2>
    <ol class="steps">
      ${s.steps.map(st => `<li><p>${esc(st.text)}</p>${st.code ? codeBlock(st.code) : ''}</li>`).join('')}
    </ol>
    <div class="tip"><strong>Next time:</strong> ${esc(s.prevent)}</div>
    ${related.length ? `<h2 class="sub">Commands used</h2><div class="chips">${related.map(r => `<a class="chip chip--mono" href="#/command/${esc(r.id)}">${esc(r.command)}</a>`).join('')}</div>` : ''}
  </article>`;
}

export function bookmarksView(cmds) {
  return `
  <nav class="crumbs"><a href="#/">Home</a><span>/</span>Bookmarks</nav>
  <h1 class="page-title">Bookmarks</h1>
  ${cmds.length ? commandList(cmds) : `<div class="empty"><p><strong>No bookmarks yet.</strong> Tap ☆ on any command to save it here.</p><a class="btn btn--primary" href="#/">Browse commands</a></div>`}`;
}

export function notFoundView() {
  return `<div class="empty"><h1 class="page-title">Page not found</h1><p>That page doesn’t exist.</p><a class="btn btn--primary" href="#/">Go home</a></div>`;
}
