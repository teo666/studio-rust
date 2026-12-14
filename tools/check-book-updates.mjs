#!/usr/bin/env node
// Controlla se il Rust Book ufficiale è cambiato rispetto all'ultima verifica.
//
//   node tools/check-book-updates.mjs            -> confronta e stampa un report (exit 1 se ci sono differenze)
//   node tools/check-book-updates.mjs --update   -> riscrive tools/book-snapshot.json e la versione in data/book.js
//   node tools/check-book-updates.mjs --only ch04 -> limita il confronto a un capitolo
//
// Per ogni pagina scarica il testo dentro <main>, lo normalizza e ne calcola lo SHA-256.
// Le pagine il cui hash cambia vanno rilette e i contenuti in data/chapters/<id>.js corretti
// (poi aggiorna `verifiedAgainst` del capitolo e aggiungi una riga a CHANGELOG.md).

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SNAPSHOT = join(ROOT, 'tools', 'book-snapshot.json');
const BOOK_JS = join(ROOT, 'data', 'book.js');
const args = process.argv.slice(2);
const UPDATE = args.includes('--update');
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;

function loadBook() {
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(BOOK_JS, 'utf8'), ctx);
  return { meta: ctx.window.BOOK_META, toc: ctx.window.BOOK_TOC };
}

function mainText(html) {
  const m = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const body = m ? m[1] : html;
  return body
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchText(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'rust-study-app-update-check' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      if (i === 2) throw new Error(`${url}: ${e.message}`);
      await new Promise((res) => setTimeout(res, 1000 * (i + 1)));
    }
  }
}

const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);

async function main() {
  const { meta, toc } = loadBook();
  const old = existsSync(SNAPSHOT) ? JSON.parse(readFileSync(SNAPSHOT, 'utf8')) : { pages: {} };

  // 1. Versione di Rust dichiarata nella title page
  const title = mainText(await fetchText(meta.bookUrl + 'title-page.html'));
  const vm_ = title.match(/using Rust (\d+\.\d+\.\d+) \(released (\d{4}-\d{2}-\d{2})\)/);
  const ed = title.match(/edition\s*=\s*"?(\d{4})/);
  const live = { rustVersion: vm_?.[1], rustReleaseDate: vm_?.[2], edition: ed?.[1] };
  let local = '';
  try { local = execSync('rustc --version', { encoding: 'utf8' }).trim(); } catch { local = '(rustc non trovato)'; }

  console.log(`Libro (registrato): Rust ${meta.rustVersion}, edition ${meta.edition}, verificato il ${meta.checkedAt}`);
  console.log(`Libro (online)    : Rust ${live.rustVersion ?? '?'} del ${live.rustReleaseDate ?? '?'}, edition ${live.edition ?? '?'}`);
  console.log(`Toolchain locale  : ${local}`);
  const versionChanged = live.rustVersion && live.rustVersion !== meta.rustVersion;
  if (versionChanged) console.log(`\n!! Il libro ora fa riferimento a Rust ${live.rustVersion} (prima ${meta.rustVersion}).`);

  // 2. Hash di ogni pagina
  const pages = [];
  for (const ch of toc) {
    if (ONLY && ch.id !== ONLY) continue;
    pages.push({ chapter: ch.id, id: String(ch.number), url: ch.url });
    for (const s of ch.sections) pages.push({ chapter: ch.id, id: s.id, url: s.url });
  }
  const now = {};
  const changed = [], added = [];
  let done = 0;
  const queue = [...pages];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const p = queue.shift();
      const text = mainText(await fetchText(p.url));
      now[p.url] = { chapter: p.chapter, section: p.id, hash: sha(text), chars: text.length };
      const prev = old.pages[p.url];
      if (!prev) added.push(p);
      else if (prev.hash !== now[p.url].hash) changed.push({ ...p, delta: text.length - prev.chars });
      ++done; if (process.stderr.isTTY) process.stderr.write(`\r${done}/${pages.length} pagine`);
    }
  }));
  if (process.stderr.isTTY) process.stderr.write('\n');

  const removed = Object.keys(old.pages).filter((u) => !now[u] && (!ONLY || old.pages[u].chapter === ONLY));

  if (Object.keys(old.pages).length === 0) {
    console.log(`\nNessuno snapshot precedente: ${pages.length} pagine registrate.`);
  } else {
    console.log(`\nPagine controllate: ${pages.length}`);
    for (const c of changed) console.log(`  MODIFICATA  ${c.chapter} §${c.id}  (${c.delta >= 0 ? '+' : ''}${c.delta} caratteri)  ${c.url}`);
    for (const a of added) console.log(`  NUOVA       ${a.chapter} §${a.id}  ${a.url}`);
    for (const r of removed) console.log(`  RIMOSSA     ${old.pages[r].chapter} §${old.pages[r].section}  ${r}`);
    if (!changed.length && !added.length && !removed.length) console.log('  Nessuna differenza: i contenuti sono allineati al libro.');
  }

  if (UPDATE) {
    const snap = { checkedAt: new Date().toISOString().slice(0, 10), ...live, pages: ONLY ? { ...old.pages, ...now } : now };
    writeFileSync(SNAPSHOT, JSON.stringify(snap, null, 2) + '\n');
    let src = readFileSync(BOOK_JS, 'utf8');
    if (live.rustVersion) src = src.replace(/"rustVersion": "[^"]*"/, `"rustVersion": "${live.rustVersion}"`);
    if (live.rustReleaseDate) src = src.replace(/"rustReleaseDate": "[^"]*"/, `"rustReleaseDate": "${live.rustReleaseDate}"`);
    if (live.edition) src = src.replace(/"edition": "[^"]*"/, `"edition": "${live.edition}"`);
    src = src.replace(/"checkedAt": "[^"]*"/, `"checkedAt": "${snap.checkedAt}"`);
    writeFileSync(BOOK_JS, src);
    console.log(`\nSnapshot aggiornato (${Object.keys(snap.pages).length} pagine) e data/book.js aggiornato.`);
    if (Object.keys(old.pages).length && (changed.length || added.length)) console.log('Ricorda: correggi i capitoli segnalati, aggiorna il loro `verifiedAgainst` e scrivi in CHANGELOG.md.');
  }

  const dirty = versionChanged || changed.length || added.length || removed.length;
  process.exit(dirty && !UPDATE && Object.keys(old.pages).length ? 1 : 0);
}

main().catch((e) => { console.error(e.message); process.exit(2); });
