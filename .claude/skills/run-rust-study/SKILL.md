---
name: run-rust-study
description: Run, start, serve, screenshot, smoke-test or drive the "Studio Rust" study app (static HTML/JS Rust Book course with quizzes, in Italian). Also use to validate chapter content/quizzes, compile the Rust examples, or check whether the official Rust Book changed and which chapters need correcting.
---

Static single-page app (no build, no npm deps): `index.html` + `js/` + `data/`. Drive it headless with
`.claude/skills/run-rust-study/driver.mjs` — it serves the files itself, launches Chrome headless and talks
Chrome DevTools Protocol over Node's built-in `WebSocket`. All paths are relative to the repository root.

## Prerequisites

- Node ≥ 22 (global `WebSocket`; verified with v24.14.0).
- Google Chrome (default path `/Applications/Google Chrome.app/...`; elsewhere set `CHROME=/path/to/chrome`).
- `rustc` only for `--compile` validation (verified with 1.98.0, same version the book targets).

## Run (agent path)

```bash
node .claude/skills/run-rust-study/driver.mjs smoke
```

Renders home, every chapter that has a content file, plays a chapter quiz with correct answers (expects 100% and the
score in `localStorage`), then with wrong answers (expects entries in "Ripasso errori"), visits plan/quiz/versions,
and fails on any JS exception. Prints `SMOKE OK`, exit 0. Screenshots → `/tmp/rust-study-shots/` (override `SHOTS=`).

| command | what it does |
|---|---|
| `driver.mjs smoke` | full check above + 5 screenshots |
| `driver.mjs shot '#/capitolo/ch04' name` | screenshot of one route → `/tmp/rust-study-shots/name.png` |
| `driver.mjs eval '#/capitolo/ch05' 'document.querySelector(".rustlings").innerText'` | run a JS expression on a route, print JSON |
| `driver.mjs quiz ch05` / `quiz ch05 --wrong` | play a chapter quiz right/wrong, print result + stored progress, screenshot |
| `driver.mjs serve 8765` | static server only (foreground, Ctrl-C) |

Routes: `#/`, `#/piano`, `#/capitolo/<id>[/<section>]`, `#/quiz`, `#/quiz/<id>`, `#/quiz/misto`, `#/quiz/errori`, `#/versioni`.
Chapter ids: `ch01`…`ch21`, `appendix`. `HEIGHT=700` / `WIDTH=` change the viewport.

In the Claude desktop app, the browser pane can also run it: `.claude/launch.json` defines `rust-study`
(`python3 -m http.server 8765`), start it with `preview_start name=rust-study`.

## Content checks

```bash
node tools/validate-content.mjs              # schema, section coverage, quiz answers in range, ≥10 questions
node tools/validate-content.mjs --compile ch04   # also compiles every `runnable` example with rustc --edition 2024
node tools/check-book-updates.mjs            # diff live Rust Book vs tools/book-snapshot.json; exit 1 if changed
node tools/check-book-updates.mjs --only ch17
node tools/check-book-updates.mjs --update   # rewrite snapshot + version in data/book.js (after fixing content)
```

Format of `data/chapters/<id>.js`: `data/chapters/SCHEMA.md`. After a book change: fix the chapter, bump its
`verifiedAgainst`, run `--update`, add a line to `CHANGELOG.md`. A chapter whose `verifiedAgainst.rust` differs
from `BOOK_META.rustVersion` shows a warning in the app and "da riverificare" in `#/versioni`.

## Run (human path)

Open `index.html` directly (works from `file://`: classic `<script>` tags, no ES modules), or
`python3 -m http.server 8765` and browse http://localhost:8765.

## Gotchas

- **The book's TOC is not in the HTML.** mdBook loads it from a hashed `toc-<hash>.js`; `data/book.js` was generated
  from that. `check-book-updates.mjs` iterates the registry in `data/book.js`, so a brand-new *section* in the book
  shows up only via the changed chapter page hash — re-extract the TOC if the chapter page changes structurally.
- **Page hashes use only the text inside `<main>`**, so mdBook theme/asset changes don't trigger false positives.
- **Quiz state survives same-hash re-renders on purpose** (answer clicks call `route()` without changing the hash). A new
  session starts only when the hash changes; the driver forces one with `#/quiz/<id>?x` then `#/quiz/<id>`.
- **`driver.mjs eval` wraps the expression as `(async () => (expr))()`** — pass an expression, not statements.
  `el.scrollIntoView(...)` returns an object in current Chrome, so `a || b` tricks don't work; return the value directly.
- **Missing chapter files are 404s, not crashes**: the smoke test reports them as resource-load errors and lists the
  missing ids; the app normalizes partial chapter objects (no `quiz`/`sections`) instead of throwing.
- **Weblings has no per-exercise deep links** (URL stays `#rustlings`), so `data/rustlings.js` maps chapters to Rustlings
  *groups* and links the list page.

## Troubleshooting

- **`TypeError: Cannot read properties of undefined (reading 'map')` in quiz play**: a chapter file was half-written
  (no `quiz` array). Fixed by normalization in `js/app.js`; run `node tools/validate-content.mjs` to find the file.
- **`Chrome non trovato`**: set `CHROME=` to the Chrome/Chromium binary.
