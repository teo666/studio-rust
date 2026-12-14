#!/usr/bin/env node
// Valida i file in data/chapters/*.js contro data/book.js e lo schema di data/chapters/SCHEMA.md.
//   node tools/validate-content.mjs          -> tutti i capitoli
//   node tools/validate-content.mjs ch04     -> solo quelli indicati
//   node tools/validate-content.mjs --compile -> compila con rustc anche gli esempi `runnable`
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const COMPILE = args.includes('--compile');
const only = args.filter((a) => !a.startsWith('--'));

const ctx = { window: {} };
vm.runInNewContext(readFileSync(join(ROOT, 'data/book.js'), 'utf8'), ctx);
const files = readdirSync(join(ROOT, 'data/chapters')).filter((f) => f.endsWith('.js')).sort();
for (const f of files) {
  try { vm.runInNewContext(readFileSync(join(ROOT, 'data/chapters', f), 'utf8'), ctx, { filename: f }); }
  catch (e) { console.log(`ERRORE di sintassi in ${f}: ${e.message}`); process.exitCode = 1; }
}
const { BOOK_META: meta, BOOK_TOC: toc, RUST_CHAPTERS: chapters = [] } = ctx.window;
const BLOCKS = new Set(['p', 'code', 'list', 'tip', 'warn', 'table']);
let errors = 0, warnings = 0, nq = 0;
const err = (id, m) => { errors++; console.log(`  ✗ ${id}: ${m}`); };
const warn = (id, m) => { warnings++; console.log(`  ! ${id}: ${m}`); };
const tmp = COMPILE ? mkdtempSync(join(tmpdir(), 'rustcheck-')) : null;

for (const t of toc) {
  if (only.length && !only.includes(t.id)) continue;
  const ch = chapters.find((c) => c.id === t.id);
  if (!ch) { warn(t.id, 'file capitolo mancante'); continue; }
  console.log(`${t.id} — ${t.title}`);
  const secIds = t.sections.length ? t.sections.map((s) => s.id) : [String(t.number)];
  if (!ch.verifiedAgainst?.rust) err(t.id, 'manca verifiedAgainst.rust');
  else if (ch.verifiedAgainst.rust !== meta.rustVersion) warn(t.id, `verificato su Rust ${ch.verifiedAgainst.rust}, il libro ora è ${meta.rustVersion}`);
  if (!ch.summary) err(t.id, 'manca summary');
  const have = new Set((ch.sections || []).map((s) => s.id));
  for (const id of secIds) if (!have.has(id)) err(t.id, `sezione ${id} non trattata`);
  for (const s of ch.sections || []) {
    if (!secIds.includes(s.id)) err(t.id, `sezione ${s.id} non esiste nel libro`);
    if (!s.title) err(t.id, `sezione ${s.id} senza titolo`);
    if (!Array.isArray(s.blocks) || !s.blocks.length) err(t.id, `sezione ${s.id} senza blocchi`);
    for (const [i, b] of (s.blocks || []).entries()) {
      if (!BLOCKS.has(b.type)) err(t.id, `§${s.id} blocco ${i}: tipo "${b.type}" sconosciuto`);
      if ((b.type === 'p' || b.type === 'tip' || b.type === 'warn') && !b.text) err(t.id, `§${s.id} blocco ${i}: text vuoto`);
      if (b.type === 'code' && !b.code) err(t.id, `§${s.id} blocco ${i}: code vuoto`);
      if (b.type === 'list' && !b.items?.length) err(t.id, `§${s.id} blocco ${i}: lista vuota`);
      if (b.type === 'code' && COMPILE && b.runnable && !b.compileError) {
        const src = join(tmp, 'main.rs');
        writeFileSync(src, b.code);
        try { execFileSync('rustc', ['--edition', '2024', '-A', 'warnings', '-o', join(tmp, 'out'), src], { stdio: 'pipe' }); }
        catch (e) { err(t.id, `§${s.id} blocco ${i}: non compila\n${String(e.stderr).split('\n').slice(0, 6).join('\n')}`); }
      }
    }
  }
  if (!ch.keyPoints?.length) warn(t.id, 'nessun keyPoint');
  if (!ch.exercises?.length) warn(t.id, 'nessun esercizio');
  const q = ch.quiz || [];
  nq += q.length;
  if (q.length < 10) err(t.id, `solo ${q.length} domande (minimo 10)`);
  const covered = new Set(q.map((x) => x.section));
  for (const id of secIds) if (!covered.has(id)) warn(t.id, `nessuna domanda sulla sezione ${id}`);
  for (const [i, x] of q.entries()) {
    const tag = `quiz #${i + 1}`;
    if (!x.q || !Array.isArray(x.options) || x.options.length < 2) { err(t.id, `${tag}: domanda/opzioni mancanti`); continue; }
    const ans = Array.isArray(x.answer) ? x.answer : [x.answer];
    if (Array.isArray(x.answer) !== !!x.multi) err(t.id, `${tag}: answer array richiede multi: true (e viceversa)`);
    for (const a of ans) if (!Number.isInteger(a) || a < 0 || a >= x.options.length) err(t.id, `${tag}: answer ${a} fuori range`);
    if (!x.explain) err(t.id, `${tag}: manca explain`);
    if (!secIds.includes(x.section)) err(t.id, `${tag}: section "${x.section}" non valida`);
    if (new Set(x.options).size !== x.options.length) err(t.id, `${tag}: opzioni duplicate`);
  }
}
console.log(`\n${chapters.length} capitoli caricati, ${nq} domande, ${errors} errori, ${warnings} avvisi.`);
if (errors) process.exitCode = 1;
