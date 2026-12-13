# GitGuide

![CI](https://github.com/<your-org>/gitguide/actions/workflows/ci.yml/badge.svg)
![Deploy](https://github.com/<your-org>/gitguide/actions/workflows/deploy.yml/badge.svg)

**Find the right Git command in seconds.** GitGuide is a static web app with three parts:

- **Searchable cheat-sheet.** 45 Git commands with plain-English explanations, copy-ready examples and a safety label on each one (Safe, Careful or Destructive).
- **"Which command do I need?" helper.** Answer 2–4 questions and get the exact commands for your situation (32 possible answers).
- **Fix my mistake.** 10 step-by-step recovery guides, for example committing to the wrong branch, a rejected push, a merge conflict, or committing a secret.

There is **no backend and no database**. All content lives in version-controlled JSON files. Every change goes through a pull request, is checked by CI, and is deployed automatically.

> CDD (Collaborative Development & DevOps) mini project, built with **Git & GitHub · GitHub Actions · Docker · Figma**.

---

## Quick start

### Option 1: run locally (needs Node 18+)
```bash
npm install
npm start               # http://localhost:5173
```
> Opening `src/index.html` by double-clicking does **not** work, because browsers block `fetch()` on `file://` URLs. Always use a local server.

### Option 2: Docker
```bash
docker build -t gitguide .
docker run -p 8080:8080 gitguide      # http://localhost:8080
```

### Option 3: Docker Compose (app + link checker)
```bash
docker compose up --build                       # just the app
docker compose --profile check up --build       # app + broken-link checker
```

---

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Serves `src/` on port 5173 |
| `npm run lint` | Runs ESLint on JS and HTMLHint on `index.html` |
| `npm run validate-data` | Checks all content JSON against the schemas, and checks cross-references (related commands, helper paths, scenario commands) |
| `npm test` | Runs the Jest unit tests (search, helper engine, storage, content) |
| `npm test -- --coverage` | Runs the unit tests and adds a coverage report |
| `npm run test:e2e` | Runs the Playwright browser tests (first run `npx playwright install chromium`) |
| `npm run check` | Runs lint, data validation and unit tests in one go. Run it before every push. |

---

## Project structure

```
gitguide/
├── .github/
│   ├── workflows/ci.yml        lint → validate data → unit tests (Node 18 & 20) → e2e → docker build + smoke test
│   ├── workflows/deploy.yml    on merge to main → GitHub Pages
│   ├── workflows/release.yml   on tag v*.*.* → Docker Hub image + GitHub Release
│   ├── ISSUE_TEMPLATE/         bug, feature, new-command
│   ├── pull_request_template.md
│   └── CODEOWNERS
├── src/                        ← the whole website (served as-is)
│   ├── index.html
│   ├── css/tokens.css          design tokens copied from Figma
│   ├── css/app.css
│   ├── js/app.js               router + events
│   ├── js/views.js             HTML templates
│   ├── js/search.js            search engine (pure functions)
│   ├── js/helper.js            decision-tree engine + validator
│   ├── js/storage.js           bookmarks / recent / theme (localStorage)
│   ├── js/validate.js          content cross-reference checks
│   ├── js/data.js              loads JSON
│   └── data/                   ← CONTENT (no database)
│       ├── categories.json
│       ├── commands/*.json     one file per category
│       ├── helper-tree.json
│       └── scenarios.json
├── schema/                     JSON Schemas for content
├── scripts/validate-data.js    CI content validator
├── tests/                      Jest unit tests
├── e2e/                        Playwright browser tests
├── design/                     Figma link + exported screens
├── Dockerfile                  multi-stage: verify (Node) → serve (Nginx, non-root)
├── docker-compose.yml
└── nginx.conf
```

---

## How the pieces fit together

```
Figma design ──► tokens.css + components
      │
Feature branch ──► Pull request ──► CI (lint · validate · test · e2e · docker) ──► review ──► merge to main
                                                                                     │
                                         GitHub Pages ◄── deploy.yml ◄───────────────┤
                                         Docker Hub   ◄── release.yml ◄── tag v1.x.x ┘
```

---

## Adding content

### A new command
Add an object to the matching file in `src/data/commands/`:

```json
{
  "id": "revert",
  "command": "git revert",
  "title": "Undo a commit safely",
  "category": "undo",
  "syntax": "git revert <commit>",
  "description": "Creates a new commit that reverses ...",
  "danger": "safe",
  "tags": ["undo pushed commit", "reverse commit"],
  "flags": [{ "flag": "--no-edit", "meaning": "Use the default message" }],
  "examples": [{ "code": "git revert HEAD", "explain": "Reverse the latest commit" }],
  "related": ["reset-soft", "log"]
}
```

Then run `npm run validate-data`. If you mistype a `related` id or leave out a required field, the check fails, and CI will block the pull request.

### A helper question or answer
Edit `src/data/helper-tree.json`. A **question** node has `options[]`, and each option has a `next` that points to another node id. An **answer** node has `steps[]` (the commands to show) and `commands[]` (ids that link to command cards). The validator rejects missing nodes, unreachable nodes, loops and unknown command ids.

### A scenario
Add an object to `src/data/scenarios.json`, following `schema/scenario.schema.json`.

---

## Team workflow

### Branches
| Branch | Use |
|---|---|
| `main` | Always deployable and protected |
| `feature/<name>` | New features, e.g. `feature/helper-wizard` |
| `content/<category>` | Content additions, e.g. `content/undo-commands` |
| `fix/<issue>-<name>` | Bug fixes |
| `ci/<name>` | Changes to the pipeline or Docker setup |

### Commit messages ([Conventional Commits](https://www.conventionalcommits.org))
`feat: add fuzzy search` · `fix: helper back button` · `content: add stash commands` · `ci: add e2e job` · `docs: update README`

### One-time GitHub setup (repo owner)
1. **Settings → Branches → Add rule** for `main`:
   - Require a pull request before merging, with 1 approval
   - Require these status checks to pass: `Lint, validate content & unit tests (Node 20)`, `Docker build & smoke test`, `End-to-end tests (Playwright)`
   - Require branches to be up to date before merging
   - Block force pushes
2. **Settings → Pages**: set Source to **GitHub Actions**.
3. **Settings → Secrets and variables → Actions**: add `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` (create an access token on Docker Hub).
4. **Settings → Collaborators**: invite all team members.
5. In `.github/CODEOWNERS`, replace the placeholder usernames with your team's GitHub usernames.
6. **Projects → New project → Board** with the columns Backlog, To Do, In Progress, In Review, Done.

### Making a release
```bash
git switch main && git pull
git tag -a v1.0.0 -m "First release"
git push origin v1.0.0       # triggers release.yml → Docker Hub + GitHub Release
```

---

## Demo script: CI catching a mistake
1. `git switch -c content/demo-break`
2. In `src/data/commands/undo.json`, change `"related": ["reset-soft", ...]` to `"related": ["reset-sofft", ...]`.
3. Commit, push, and open a pull request. The **validate content** step fails with: `command "revert" has related "reset-sofft" that does not exist`.
4. Fix the typo, then commit and push. CI turns green. Merge, and the site redeploys automatically.

---

## Design
- Figma file: **https://www.figma.com/design/hQ2tLCKceOvlbO6p4NQRQ4** (details in `design/figma-link.md`)
- Pages: Cover · Research · Wireframes · Design System · Desktop Screens (clickable prototype) · Mobile Screens
- The colour, type and spacing styles in Figma match `src/css/tokens.css` one-to-one.

## Team
| Member | Role |
|---|---|
| M1 | Project lead & Git maintainer |
| M2 | UI/UX designer (Figma) |
| M3 | Frontend: search & command library |
| M4 | Frontend: helper & scenarios |
| M5 | DevOps & QA (Actions, Docker, tests) |

## Licence
MIT
