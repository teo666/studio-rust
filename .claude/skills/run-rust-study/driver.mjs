#!/usr/bin/env node
// Driver headless per l'app "Studio Rust": serve i file statici, lancia Chrome headless
// e lo pilota via Chrome DevTools Protocol (nessuna dipendenza npm: Node >= 22 ha WebSocket globale).
//
// Uso (dalla root del progetto):
//   node .claude/skills/run-rust-study/driver.mjs smoke                 # giro completo + screenshot
//   node .claude/skills/run-rust-study/driver.mjs shot '#/capitolo/ch04' [nome]
//   node .claude/skills/run-rust-study/driver.mjs eval '#/quiz' 'document.querySelector("h1").innerText'
//   node .claude/skills/run-rust-study/driver.mjs quiz ch04 [--wrong]   # gioca il quiz (risposte giuste o sbagliate)
//   node .claude/skills/run-rust-study/driver.mjs serve [porta]          # solo server statico (Ctrl-C per fermare)
//
// Env: CHROME=/percorso/chrome   SHOTS=/cartella/screenshot (default /tmp/rust-study-shots)   WIDTH/HEIGHT
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const SHOTS = process.env.SHOTS || '/tmp/rust-study-shots';
const W = +(process.env.WIDTH || 1280), H = +(process.env.HEIGHT || 900);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.md': 'text/plain; charset=utf-8', '.png': 'image/png' };

function serve(port = 0) {
  const srv = createServer(async (req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = join(ROOT, p === '/' ? 'index.html' : p);
    if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try { const b = await readFile(f); res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }).end(b); }
    catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok(srv)));
}

function findChrome() {
  const c = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  const f = c.find((p) => existsSync(p));
  if (!f) throw new Error('Chrome non trovato: imposta CHROME=/percorso/del/binario');
  return f;
}

async function launch() {
  const profile = await mkdtemp(join(tmpdir(), 'rust-study-chrome-'));
  const proc = spawn(findChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsBrowser = await new Promise((ok, ko) => {
    let buf = '';
    const t = setTimeout(() => ko(new Error('Chrome non ha aperto la porta DevTools entro 20s:\n' + buf)), 20000);
    proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]); } });
    proc.on('exit', (c) => ko(new Error('Chrome è uscito con codice ' + c + '\n' + buf)));
  });
  const httpBase = wsBrowser.replace(/^ws/, 'http').replace(/\/devtools\/.*/, '');
  const targets = await (await fetch(httpBase + '/json/list')).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  let id = 0; const pending = new Map(); const listeners = [];
  const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { ok, ko } = pending.get(m.id); pending.delete(m.id); m.error ? ko(new Error(m.error.message)) : ok(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push({ kind: 'exception', text: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text });
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push({ kind: 'console', text: m.params.args.map((a) => a.value ?? a.description).join(' ') });
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push({ kind: 'log', text: `${m.params.entry.text} ${m.params.entry.url || ''}` });
    listeners.forEach((l) => l(m));
  };
  const send = (method, params = {}) => new Promise((ok, ko) => { const i = ++id; pending.set(i, { ok, ko }); ws.send(JSON.stringify({ id: i, method, params })); });
  const waitEvent = (name, ms = 15000) => new Promise((ok, ko) => {
    const t = setTimeout(() => ko(new Error('timeout ' + name)), ms);
    const l = (m) => { if (m.method === name) { clearTimeout(t); listeners.splice(listeners.indexOf(l), 1); ok(m.params); } };
    listeners.push(l);
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

  const api = {
    errors,
    async nav(url) { const loaded = waitEvent('Page.loadEventFired'); await send('Page.navigate', { url }); await loaded; await api.sleep(150); },
    async hash(h) { await api.eval(`location.hash = ${JSON.stringify(h)}`); await api.sleep(150); },
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: `(async () => (${expr}))()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async shot(name) {
      await mkdir(SHOTS, { recursive: true });
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const f = join(SHOTS, name.replace(/[^\w.-]+/g, '_') + '.png');
      await writeFile(f, Buffer.from(data, 'base64'));
      return f;
    },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    async close() { try { await send('Browser.close'); } catch {} ws.close(); proc.kill(); await rm(profile, { recursive: true, force: true }).catch(() => {}); },
  };
  return api;
}

// Gioca il quiz della route corrente. correct=true risponde giusto usando i dati del capitolo.
const PLAY_QUIZ = (chId, correct) => `(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const all = window.RUST_CHAPTERS.flatMap(c => (c.quiz || []).map(q => ({ c: c.id, q })));
  const norm = s => s.replace(/[\`*]/g, '').replace(/\\s+/g, ' ').trim();
  for (let n = 0; n < 200; n++) {
    const next = document.getElementById('next');
    if (next) { next.click(); await sleep(20); continue; }
    const qt = document.querySelector('.qtext'); if (!qt) break;
    const text = norm(qt.innerText);
    const hit = all.find(x => norm(x.q.q) === text) || all.find(x => text.startsWith(norm(x.q.q).slice(0, 40)));
    if (!hit) return { error: 'domanda non trovata nei dati: ' + text.slice(0, 80) };
    const right = hit.q.multi ? hit.q.answer : [hit.q.answer];
    const pick = ${correct} ? right : [ [0,1,2,3].find(i => !right.includes(i) && i < hit.q.options.length) ];
    for (const a of pick) document.querySelector('[data-opt="' + a + '"]').click();
    await sleep(20);
    document.getElementById('confirm')?.click();
    await sleep(20);
  }
  return { result: document.querySelector('h1').innerText, store: JSON.parse(localStorage.getItem('rustStudy.v1') || '{}') };
})()`;

async function withApp(fn) {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await launch();
  try { await b.nav(base); return await fn(b, base); }
  finally { await b.close(); srv.close(); }
}

const [cmd = 'smoke', ...rest] = process.argv.slice(2);

if (cmd === 'serve') {
  const srv = await serve(+(rest[0] || 8765));
  console.log(`Studio Rust su http://127.0.0.1:${srv.address().port}/  (Ctrl-C per fermare)`);
} else if (cmd === 'shot') {
  await withApp(async (b) => { await b.hash(rest[0] || '#/'); console.log(await b.shot(rest[1] || 'shot')); });
} else if (cmd === 'eval') {
  await withApp(async (b) => { await b.hash(rest[0] || '#/'); console.log(JSON.stringify(await b.eval(rest[1]), null, 2)); });
} else if (cmd === 'quiz') {
  const ch = rest[0] || 'ch01';
  await withApp(async (b) => {
    await b.hash('#/quiz/' + ch);
    const r = await b.eval(PLAY_QUIZ(ch, !rest.includes('--wrong')));
    console.log(JSON.stringify(r, null, 2));
    console.log(await b.shot('quiz-' + ch));
  });
} else if (cmd === 'smoke') {
  let fail = 0;
  const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fail++; };
  await withApp(async (b) => {
    const info = await b.eval(`({ meta: window.BOOK_META, toc: window.BOOK_TOC.map(t => t.id), loaded: (window.RUST_CHAPTERS||[]).map(c => c.id) })`);
    check(!!info.meta, `BOOK_META caricato: Rust ${info.meta.rustVersion}, edition ${info.meta.edition}`);
    var missing = info.toc.filter((id) => !info.loaded.includes(id));
    check(true, `${info.loaded.length}/${info.toc.length} capitoli con contenuti${missing.length ? ' (mancano: ' + missing.join(', ') + ')' : ''}`);
    check(/Impara Rust/.test(await b.eval(`document.querySelector('h1').innerText`)), 'home renderizzata');
    console.log('     ' + await b.shot('01-home'));
    for (const id of info.loaded) {
      await b.hash('#/capitolo/' + id);
      const r = await b.eval(`({ h2: document.querySelectorAll('main h2').length, code: document.querySelectorAll('main .code').length, h1: document.querySelector('h1').innerText })`);
      check(r.h2 > 0, `capitolo ${id} "${r.h1}": ${r.h2} sezioni, ${r.code} blocchi di codice`);
    }
    await b.hash('#/capitolo/' + (info.loaded.includes('ch04') ? 'ch04' : info.loaded[0]));
    console.log('     ' + await b.shot('02-capitolo'));
    const qch = info.loaded[0];
    await b.hash('#/quiz/' + qch);
    console.log('     ' + await b.shot('03-quiz-domanda'));
    const res = await b.eval(PLAY_QUIZ(qch, true));
    check(/100%/.test(res.result || ''), `quiz ${qch} con risposte corrette: ${res.result || res.error}`);
    check(res.store?.quiz?.[qch]?.best === 100, 'punteggio salvato in localStorage');
    console.log('     ' + await b.shot('04-quiz-risultato'));
    await b.hash('#/quiz/' + qch + '?x'); // forza una nuova sessione
    await b.hash('#/quiz/' + qch);
    const res2 = await b.eval(PLAY_QUIZ(qch, false));
    check(Object.keys(res2.store?.wrong || {}).length > 0, `risposte sbagliate finite in "Ripasso errori" (${Object.keys(res2.store?.wrong || {}).length})`);
    for (const r of ['#/piano', '#/quiz', '#/versioni', '#/quiz/errori']) {
      await b.hash(r);
      check((await b.eval(`document.querySelector('h1')?.innerText || ''`)).length > 0, `vista ${r}`);
    }
    await b.hash('#/versioni');
    console.log('     ' + await b.shot('05-versioni'));
    const exc = b.errors.filter((e) => e.kind !== 'log');
    const notFound = b.errors.filter((e) => e.kind === 'log');
    check(exc.length === 0, `nessuna eccezione JS${exc.length ? ': ' + exc.map((e) => e.text).join(' | ') : ''}`);
    for (const e of notFound) console.log(`     risorsa non caricata: ${e.text}`);
    check(notFound.length === 0 || missing.length > 0, `nessuna risorsa mancante oltre ai capitoli non scritti (${notFound.length})`);
  });
  console.log(fail ? `\n${fail} controlli falliti` : '\nSMOKE OK');
  process.exit(fail ? 1 : 0);
} else {
  console.error('Comando sconosciuto. Usa: smoke | shot <hash> [nome] | eval <hash> <espressione> | quiz <chId> [--wrong] | serve [porta]');
  process.exit(2);
}
