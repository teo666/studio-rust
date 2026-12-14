// Studio Rust — single page app senza dipendenze. Router su hash, progressi in localStorage.
(function () {
  'use strict';
  const META = window.BOOK_META;
  const TOC = window.BOOK_TOC;
  const PLAN = window.STUDY_PLAN || [];
  const RL = window.RUSTLINGS || { byChapter: {} };
  const rustlingsBox = (id) => { const g = RL.byChapter[id]; if (!g) return '';
    return `<div class="rustlings"><strong>🧪 Pratica nel browser — Rustlings su Weblings</strong>
      <p class="small">Esercizi correlati: ${g.map((x) => `<code>${esc(x)}</code>`).join(' ')}. Il codice viene compilato direttamente nel browser (toolchain Rust in WASM, il primo caricamento scarica il toolchain). Apri la lista e scegli il gruppo indicato.</p>
      <a class="btn" href="${esc(RL.url)}" target="_blank" rel="noopener">Apri Weblings →</a></div>`; };
  // Normalizza i capitoli: un file incompleto non deve rompere l'app.
  const CH = Object.fromEntries((window.RUST_CHAPTERS || []).filter((c) => c && c.id).map((c) => {
    c.sections = (c.sections || []).filter((s) => s && Array.isArray(s.blocks));
    c.quiz = (c.quiz || []).filter((q) => q && q.q && Array.isArray(q.options));
    c.verifiedAgainst = c.verifiedAgainst || { rust: '?', edition: '?', date: '?' };
    return [c.id, c];
  }));
  const STORE_KEY = 'rustStudy.v1';
  const $view = document.getElementById('view');
  const $side = document.getElementById('sidebar');

  // ---------- stato ----------
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } };
  let S = Object.assign({ done: {}, read: {}, quiz: {}, wrong: {} }, load());
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));

  // ---------- util ----------
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // Markdown minimo: `codice`, **grassetto**, *corsivo* (fuori dai blocchi di codice inline).
  const md = (s) => esc(s).split(/(`[^`]+`)/g).map((part) => part.startsWith('`') && part.endsWith('`') && part.length > 1
    ? `<code>${part.slice(1, -1)}</code>`
    : part.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?![\w*])/g, '$1<em>$2</em>')).join('');
  const tocOf = (id) => TOC.find((t) => t.id === id);
  const secIds = (t) => (t.sections.length ? t.sections.map((s) => s.id) : [String(t.number)]);
  const secUrl = (t, id) => (t.sections.find((s) => s.id === id) || t).url;
  const secTitleEn = (t, id) => (t.sections.find((s) => s.id === id) || {}).titleEn || t.titleEn;
  const playUrl = (code) => 'https://play.rust-lang.org/?version=stable&mode=debug&edition=' + META.edition + '&code=' + encodeURIComponent(code);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const isStale = (c) => c && c.verifiedAgainst && c.verifiedAgainst.rust !== META.rustVersion;
  const currentWeek = () => { for (const w of PLAN) { if (TOC.some((t) => t.week === w.week && !S.done[t.id])) return w.week; } return PLAN.length ? PLAN[PLAN.length - 1].week : 1; };

  // ---------- sidebar ----------
  function renderSidebar(activeId) {
    let html = '', wk = 0;
    for (const t of TOC) {
      if (t.week !== wk) { wk = t.week; const p = PLAN.find((x) => x.week === wk); html += `<h4>Settimana ${wk}${p ? ' · ' + esc(p.title) : ''}</h4>`; }
      const c = CH[t.id];
      const q = S.quiz[t.id];
      let state = '';
      if (S.done[t.id]) state = '✅';
      else if (q) state = `<span class="tag">${q.best}%</span>`;
      html += `<a href="#/capitolo/${t.id}" class="${t.id === activeId ? 'active' : ''} ${c ? '' : 'missing'}" data-ch="${t.id}">
        <span class="num">${t.number === 22 ? 'A' : t.number}</span><span>${esc(t.title)}</span><span class="state">${state}</span></a>`;
    }
    $side.innerHTML = html;
  }

  // ---------- blocchi di contenuto ----------
  function codeBlock(b) {
    const cls = b.compileError ? 'code err' : 'code';
    const cap = b.caption || (b.compileError ? 'Questo codice non compila' : '');
    const run = b.runnable && !b.compileError ? `<a href="${esc(playUrl(b.code))}" target="_blank" rel="noopener">▶ Playground</a>` : '';
    return `<div class="${cls}">${cap ? `<div class="caption">${md(cap)}</div>` : ''}
      <div class="tools">${run}<button data-copy>Copia</button></div>
      <pre><code class="rust">${window.highlightRust(b.code)}</code></pre></div>`;
  }
  function renderBlock(b) {
    switch (b.type) {
      case 'p': return `<p>${md(b.text)}</p>`;
      case 'code': return codeBlock(b);
      case 'list': return `<ul>${b.items.map((i) => `<li>${md(i)}</li>`).join('')}</ul>`;
      case 'tip': return `<div class="block-tip">${md(b.text)}</div>`;
      case 'warn': return `<div class="block-warn">${md(b.text)}</div>`;
      case 'table': return `<table><thead><tr>${b.head.map((h) => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((x) => `<td>${md(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      default: return '';
    }
  }

  // ---------- viste ----------
  function viewHome() {
    const avail = TOC.filter((t) => CH[t.id]);
    const done = TOC.filter((t) => S.done[t.id]).length;
    const totalQ = avail.reduce((n, t) => n + (CH[t.id].quiz || []).length, 0);
    const quizDone = Object.keys(S.quiz).length;
    const avg = quizDone ? Math.round(Object.values(S.quiz).reduce((a, q) => a + q.best, 0) / quizDone) : 0;
    const wrong = Object.keys(S.wrong).length;
    const wk = currentWeek();
    const w = PLAN.find((x) => x.week === wk);
    const next = TOC.find((t) => !S.done[t.id]);
    return `<h1>Impara Rust con il Rust Book</h1>
      <p class="muted">Contenuti basati sul libro ufficiale <a href="${META.bookUrl}" target="_blank" rel="noopener">The Rust Programming Language</a>,
      versione per <strong>Rust ${esc(META.rustVersion)}</strong> (rilasciato il ${esc(META.rustReleaseDate)}), edition ${esc(META.edition)}. Ultimo controllo del libro: ${esc(META.checkedAt)}.</p>
      <div class="cards">
        <div class="card"><div class="muted small">Capitoli completati</div><div class="big">${done}/${TOC.length}</div><div class="bar"><span style="width:${pct(done, TOC.length)}%"></span></div></div>
        <div class="card"><div class="muted small">Quiz svolti</div><div class="big">${quizDone}</div><div class="muted small">media miglior punteggio ${avg}%</div></div>
        <div class="card"><div class="muted small">Domande disponibili</div><div class="big">${totalQ}</div><div class="muted small">${avail.length} capitoli con contenuti</div></div>
        <div class="card"><div class="muted small">Domande da ripassare</div><div class="big">${wrong}</div>${wrong ? '<a href="#/quiz/errori">Ripassa gli errori →</a>' : '<span class="muted small">nessuna</span>'}</div>
      </div>
      ${w ? `<h2>Settimana ${wk}: ${esc(w.title)}</h2><p>${md(w.goal)}</p>
        <ul>${TOC.filter((t) => t.week === wk).map((t) => `<li><a href="#/capitolo/${t.id}">Cap. ${t.number === 22 ? 'Appendici' : t.number} — ${esc(t.title)}</a> ${S.done[t.id] ? '✅' : ''}</li>`).join('')}</ul>
        <p class="muted"><strong>Pratica:</strong> ${md(w.practice)}</p>` : ''}
      ${next ? `<div class="row"><a class="btn primary" href="#/capitolo/${next.id}">Continua: ${esc(next.title)} →</a><a class="btn" href="#/piano">Vedi il piano completo</a></div>` : '<p>🎉 Hai completato tutti i capitoli!</p>'}
      <h2>Come usare l'app</h2>
      <ul>
        <li>Leggi il capitolo qui, poi apri la <strong>sezione originale</strong> del libro (link accanto a ogni titolo) e prova gli esempi con <code>cargo</code> o nel Playground.</li>
        <li>Fai il quiz del capitolo: le risposte sbagliate finiscono in <em>Ripasso errori</em> finché non le indovini.</li>
        <li>Per scrivere codice senza installare nulla usa gli esercizi <strong>Rustlings</strong> su <a href="${esc(RL.url)}" target="_blank" rel="noopener">Weblings</a> (compila Rust nel browser): ogni capitolo indica i gruppi di esercizi corrispondenti. Gli esempi di codice si aprono anche nel Playground ufficiale.</li>
        <li>Segna il capitolo come completato quando il quiz supera l'80%.</li>
        <li>La pagina <a href="#/versioni">Versioni</a> mostra su quale versione del libro è stato verificato ogni capitolo.</li>
      </ul>`;
  }

  function viewPlan() {
    const wk = currentWeek();
    return `<h1>Piano di studio</h1>
      <p class="muted">${PLAN.length} settimane, tutti i ${TOC.length - 1} capitoli più le appendici. Ritmo indicativo: 5-6 ore a settimana tra lettura, esercizi e quiz.</p>
      ${PLAN.map((w) => {
        const chs = TOC.filter((t) => t.week === w.week);
        const d = chs.filter((t) => S.done[t.id]).length;
        return `<div class="week ${w.week === wk ? 'current' : ''}">
          <h3>Settimana ${w.week} — ${esc(w.title)} <span class="tag ${d === chs.length ? 'ok' : ''}">${d}/${chs.length}</span></h3>
          <div>${md(w.goal)}</div>
          <ul>${chs.map((t) => `<li><label><input type="checkbox" data-done="${t.id}" ${S.done[t.id] ? 'checked' : ''}> <a href="#/capitolo/${t.id}">${t.number === 22 ? 'Appendici' : 'Cap. ' + t.number} — ${esc(t.title)}</a></label>
            ${S.quiz[t.id] ? `<span class="tag">quiz ${S.quiz[t.id].best}%</span>` : ''}
            ${RL.byChapter[t.id] ? `<span class="tag" title="Esercizi Rustlings">🧪 ${RL.byChapter[t.id].join(', ')}</span>` : ''}</li>`).join('')}</ul>
          <div class="muted small"><strong>Pratica:</strong> ${md(w.practice)}</div></div>`;
      }).join('')}`;
  }

  function viewChapter(id) {
    const t = tocOf(id);
    if (!t) return viewNotFound();
    const c = CH[id];
    const idx = TOC.indexOf(t);
    const prev = TOC[idx - 1], next = TOC[idx + 1];
    const nav = `<div class="row">${prev ? `<a class="btn" href="#/capitolo/${prev.id}">← ${esc(prev.title)}</a>` : ''}${next ? `<a class="btn" href="#/capitolo/${next.id}">${esc(next.title)} →</a>` : ''}</div>`;
    const head = `<div class="muted small">${t.number === 22 ? 'Appendici' : 'Capitolo ' + t.number} · settimana ${t.week}</div>
      <h1>${esc(t.title)}</h1>
      <div class="source">Originale: <a href="${t.url}" target="_blank" rel="noopener">${esc(t.titleEn)}</a></div>`;
    if (!c) return `${head}<p class="block-warn">Contenuti di questo capitolo non ancora disponibili. Studialo direttamente dal libro ufficiale.</p>${nav}`;
    const stale = isStale(c) ? `<div class="block-warn">Questo capitolo è stato verificato su Rust ${esc(c.verifiedAgainst.rust)}, ma il libro ora è per Rust ${esc(META.rustVersion)}. Controlla le differenze con <code>node tools/check-book-updates.mjs --only ${id}</code>.</div>` : '';
    const q = S.quiz[id];
    return `${head}
      <div class="row">
        <span class="tag ${isStale(c) ? 'warn' : 'ok'}">verificato su Rust ${esc(c.verifiedAgainst.rust)} · ${esc(c.verifiedAgainst.date)}</span>
        <a class="btn primary" href="#/quiz/${id}">Quiz (${c.quiz.length} domande)</a>
        <label class="btn"><input type="checkbox" data-done="${id}" ${S.done[id] ? 'checked' : ''}> Completato</label>
        ${q ? `<span class="tag">miglior punteggio ${q.best}% · ${q.attempts} tentativ${q.attempts === 1 ? 'o' : 'i'}</span>` : ''}
      </div>
      ${stale}
      <p>${md(c.summary)}</p>
      ${c.sections.length > 1 ? `<div class="small"><strong>Sezioni:</strong> ${c.sections.map((s) => `<a href="#/capitolo/${id}/${s.id}">${esc(s.id)} ${esc(s.title)}</a>`).join(' · ')}</div>` : ''}
      ${c.sections.map((s) => `<section id="sec-${s.id.replace('.', '-')}">
        <h2>${t.sections.length ? esc(s.id) + ' ' : ''}${esc(s.title)}</h2>
        <div class="source">Fonte: <a href="${secUrl(t, s.id)}" target="_blank" rel="noopener">${esc(secTitleEn(t, s.id))}</a></div>
        ${s.blocks.map(renderBlock).join('')}</section>`).join('')}
      ${c.keyPoints?.length ? `<h2>Punti chiave</h2><ul class="keypoints">${c.keyPoints.map((k) => `<li>${md(k)}</li>`).join('')}</ul>` : ''}
      ${c.exercises?.length ? `<h2>Esercizi</h2>${c.exercises.map((e, i) => `<div class="exercise"><strong>${i + 1}. ${md(e.title)}</strong><p>${md(e.text)}</p>${e.hint ? `<details><summary>Suggerimento</summary><p>${md(e.hint)}</p></details>` : ''}</div>`).join('')}` : ''}
      ${rustlingsBox(id)}
      <div class="row"><a class="btn primary" href="#/quiz/${id}">Mettiti alla prova: quiz del capitolo →</a></div>
      ${nav}`;
  }

  function viewQuizHome() {
    const avail = TOC.filter((t) => CH[t.id]);
    const wrong = Object.keys(S.wrong).length;
    return `<h1>Quiz</h1>
      <div class="cards">
        <div class="card"><h3>Quiz misto</h3><p class="muted small">Domande casuali dai capitoli scelti.</p>
          <div class="row"><select id="mixScope"><option value="done">Capitoli completati</option><option value="all">Tutti i capitoli</option><option value="week">Fino alla settimana corrente</option></select>
          <input type="number" id="mixN" value="15" min="5" max="100" style="width:4.5rem"></div>
          <button class="btn primary" id="startMix">Inizia</button></div>
        <div class="card"><h3>Ripasso errori</h3><p class="muted small">${wrong} domande sbagliate di recente. Spariscono quando rispondi giusto.</p>
          ${wrong ? '<a class="btn primary" href="#/quiz/errori">Ripassa</a>' : '<span class="muted small">Niente da ripassare.</span>'}</div>
      </div>
      <h2>Per capitolo</h2>
      <table><thead><tr><th>Capitolo</th><th>Domande</th><th>Miglior punteggio</th><th>Ultimo</th><th></th></tr></thead><tbody>
      ${avail.map((t) => { const q = S.quiz[t.id]; return `<tr><td>${t.number === 22 ? 'App.' : t.number}. ${esc(t.title)}</td><td>${CH[t.id].quiz.length}</td>
        <td>${q ? `<span class="tag ${q.best >= 80 ? 'ok' : q.best < 50 ? 'bad' : 'warn'}">${q.best}%</span>` : '—'}</td><td>${q ? q.last + '%' : '—'}</td>
        <td><a href="#/quiz/${t.id}">Fai il quiz</a></td></tr>`; }).join('')}
      </tbody></table>`;
  }

  // ---------- motore quiz ----------
  let Q = null; // sessione corrente
  const qKey = (chId, i) => `${chId}#${i}`;
  function buildSession(kind) {
    let items = [];
    const all = (pred) => TOC.filter((t) => CH[t.id] && pred(t)).flatMap((t) => CH[t.id].quiz.map((x, i) => ({ ch: t.id, i, x })));
    if (kind === 'errori') items = Object.keys(S.wrong).map((k) => { const [ch, i] = k.split('#'); return CH[ch] && CH[ch].quiz[+i] ? { ch, i: +i, x: CH[ch].quiz[+i] } : null; }).filter(Boolean);
    else if (kind === 'misto') {
      const scope = sessionStorage.getItem('mixScope') || 'done';
      const n = +(sessionStorage.getItem('mixN') || 15);
      const wk = currentWeek();
      items = all((t) => scope === 'all' || (scope === 'done' ? S.done[t.id] : t.week <= wk));
      items = shuffle(items).slice(0, n);
    } else if (CH[kind]) items = all((t) => t.id === kind);
    return { kind, items: kind === 'misto' ? items : shuffle(items), pos: 0, score: 0, answered: false, picked: new Set(), log: [] };
  }
  function viewQuiz(kind) {
    if (!Q || Q.kind !== kind) Q = buildSession(kind);
    if (!Q.items.length) {
      const msg = kind === 'misto' ? 'Nessuna domanda per l\'ambito scelto (hai già segnato dei capitoli come completati?).' : kind === 'errori' ? 'Nessun errore da ripassare. 👏' : 'Questo capitolo non ha ancora domande.';
      return `<h1>Quiz</h1><p>${msg}</p><a class="btn" href="#/quiz">← Torna ai quiz</a>`;
    }
    if (Q.pos >= Q.items.length) return quizSummary();
    const it = Q.items[Q.pos], x = it.x, t = tocOf(it.ch);
    const multi = !!x.multi;
    const correct = new Set(multi ? x.answer : [x.answer]);
    const title = kind === 'misto' ? 'Quiz misto' : kind === 'errori' ? 'Ripasso errori' : `Quiz: ${t.title}`;
    const opts = x.options.map((o, i) => {
      let cls = 'option';
      if (Q.answered) { if (correct.has(i)) cls += ' correct'; else if (Q.picked.has(i)) cls += ' wrong'; }
      else if (Q.picked.has(i)) cls += ' selected';
      return `<button class="${cls}" data-opt="${i}" ${Q.answered ? 'disabled' : ''}><span class="letter">${multi ? (Q.picked.has(i) ? '☑' : '☐') : String.fromCharCode(65 + i)}</span><span>${md(o)}</span></button>`;
    }).join('');
    const ok = Q.answered && Q.log[Q.log.length - 1].ok;
    return `<h1>${esc(title)}</h1>
      <div class="progress-line"><span>Domanda ${Q.pos + 1} di ${Q.items.length}</span><span>Punteggio: ${Q.score}</span></div>
      <div class="bar"><span style="width:${pct(Q.pos, Q.items.length)}%"></span></div><br>
      <div class="quiz-q" data-quiz-key="${qKey(it.ch, it.i)}">
        <div class="muted small">Cap. ${t.number === 22 ? 'App.' : t.number} · §${esc(x.section)}${multi ? ' · <strong>più risposte corrette</strong>' : ''}</div>
        <div class="qtext">${md(x.q)}</div>
        ${x.code ? codeBlock({ code: x.code }) : ''}
        <div class="options">${opts}</div>
        ${multi && !Q.answered ? '<button class="btn primary" id="confirm">Conferma</button>' : ''}
        ${Q.answered ? `<div class="feedback ${ok ? 'ok' : 'ko'}"><strong>${ok ? 'Corretto!' : 'Sbagliato.'}</strong> ${md(x.explain)}
          <div class="source">Approfondisci: <a href="${secUrl(t, x.section)}" target="_blank" rel="noopener">§${esc(x.section)} ${esc(secTitleEn(t, x.section))}</a> · <a href="#/capitolo/${t.id}/${x.section}">nell'app</a></div></div>
          <div class="row"><button class="btn primary" id="next">${Q.pos + 1 < Q.items.length ? 'Prossima →' : 'Vedi risultato'}</button></div>` : ''}
      </div>`;
  }
  function answer() {
    const it = Q.items[Q.pos], x = it.x;
    const correct = new Set(x.multi ? x.answer : [x.answer]);
    const ok = correct.size === Q.picked.size && [...correct].every((i) => Q.picked.has(i));
    Q.answered = true;
    if (ok) Q.score++;
    Q.log.push({ ch: it.ch, i: it.i, ok });
    const k = qKey(it.ch, it.i);
    if (ok) delete S.wrong[k]; else S.wrong[k] = (S.wrong[k] || 0) + 1;
    save();
  }
  function quizSummary() {
    Q.finished = true;
    const p = pct(Q.score, Q.items.length);
    if (CH[Q.kind] && !Q.recorded) {
      const prev = S.quiz[Q.kind];
      S.quiz[Q.kind] = { best: Math.max(p, prev ? prev.best : 0), last: p, attempts: (prev ? prev.attempts : 0) + 1, at: new Date().toISOString().slice(0, 10) };
      save();
    }
    Q.recorded = true;
    const wrong = Q.log.filter((l) => !l.ok);
    return `<h1>Risultato: ${Q.score}/${Q.items.length} (${p}%)</h1>
      <p>${p >= 80 ? 'Ottimo! ' + (CH[Q.kind] && !S.done[Q.kind] ? 'Puoi segnare il capitolo come completato.' : '') : 'Rileggi le sezioni indicate qui sotto e riprova.'}</p>
      ${CH[Q.kind] && p >= 80 && !S.done[Q.kind] ? `<button class="btn primary" data-mark="${Q.kind}">Segna il capitolo come completato</button>` : ''}
      ${wrong.length ? `<h2>Da rivedere</h2><ul>${wrong.map((l) => { const x = CH[l.ch].quiz[l.i], t = tocOf(l.ch); return `<li>${md(x.q)} — <a href="${secUrl(t, x.section)}" target="_blank" rel="noopener">§${esc(x.section)}</a></li>`; }).join('')}</ul>` : ''}
      <div class="row"><button class="btn" id="retry">Riprova</button><a class="btn" href="#/quiz">Altri quiz</a>${CH[Q.kind] ? `<a class="btn" href="#/capitolo/${Q.kind}">Torna al capitolo</a>` : ''}</div>`;
  }

  function viewVersions() {
    const rows = TOC.map((t) => {
      const c = CH[t.id];
      const st = !c ? '<span class="tag">da scrivere</span>' : isStale(c) ? '<span class="tag warn">da riverificare</span>' : '<span class="tag ok">allineato</span>';
      return `<tr><td>${t.number === 22 ? 'App.' : t.number}. <a href="#/capitolo/${t.id}">${esc(t.title)}</a></td><td>${c ? esc(c.verifiedAgainst.rust) : '—'}</td><td>${c ? esc(c.verifiedAgainst.edition) : '—'}</td><td>${c ? esc(c.verifiedAgainst.date) : '—'}</td><td>${st}</td><td>${t.sections.length || 1}</td></tr>`;
    }).join('');
    return `<h1>Versioni e aggiornamenti</h1>
      <p>Riferimento attuale: <strong>${esc(META.bookUrl)}</strong> per <strong>Rust ${esc(META.rustVersion)}</strong> (${esc(META.rustReleaseDate)}), edition <strong>${esc(META.edition)}</strong>. Ultimo controllo: ${esc(META.checkedAt)}.</p>
      <div class="block-tip">Per sapere se il libro è cambiato esegui dalla cartella del progetto <code>node tools/check-book-updates.mjs</code>:
      confronta l'hash di ognuna delle pagine del libro con <code>tools/book-snapshot.json</code> e indica sezione per sezione cosa è stato modificato.
      Dopo aver corretto i contenuti: <code>node tools/check-book-updates.mjs --update</code>, aggiorna <code>verifiedAgainst</code> nel capitolo e annota la modifica in <code>CHANGELOG.md</code>.</div>
      <table><thead><tr><th>Capitolo</th><th>Rust</th><th>Edition</th><th>Verificato il</th><th>Stato</th><th>Sezioni</th></tr></thead><tbody>${rows}</tbody></table>
      <h2>Progressi</h2>
      <p class="muted small">I progressi sono salvati nel browser (localStorage). Puoi esportarli e reimportarli.</p>
      <div class="row"><button class="btn" id="export">Esporta progressi</button><label class="btn">Importa<input type="file" id="import" accept="application/json" hidden></label><button class="btn" id="reset">Azzera tutto</button></div>`;
  }

  const viewNotFound = () => '<h1>Pagina non trovata</h1><a href="#/">Torna alla panoramica</a>';

  // ---------- router ----------
  let lastHash = null;
  function route() {
    const changed = location.hash !== lastHash;
    lastHash = location.hash;
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    const [p, a, b] = parts;
    let html, active = null, nav = 'home';
    if (!p) html = viewHome();
    else if (p === 'piano') { html = viewPlan(); nav = 'piano'; }
    else if (p === 'capitolo') { html = viewChapter(a); active = a; nav = ''; }
    else if (p === 'quiz' && !a) { html = viewQuizHome(); nav = 'quiz'; }
    else if (p === 'quiz') { if (changed) Q = null; html = viewQuiz(a); nav = 'quiz'; active = CH[a] ? a : null; }
    else if (p === 'versioni') { html = viewVersions(); nav = 'versioni'; }
    else html = viewNotFound();
    $view.innerHTML = html;
    renderSidebar(active);
    document.querySelectorAll('[data-nav]').forEach((el) => el.classList.toggle('active', el.dataset.nav === nav));
    if (p === 'capitolo' && b) {
      if (!S.read[b]) { S.read[b] = true; save(); }
      const el = document.getElementById('sec-' + b.replace('.', '-'));
      if (el) { el.scrollIntoView(); return; }
    }
    if (p !== 'quiz' || !a) window.scrollTo(0, 0);
  }

  // ---------- eventi ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-copy]');
    if (!t) return;
    if (t.hasAttribute('data-copy')) {
      const code = t.closest('.code').querySelector('pre').innerText;
      navigator.clipboard?.writeText(code).then(() => { t.textContent = 'Copiato'; setTimeout(() => (t.textContent = 'Copia'), 1200); });
      return;
    }
    if (t.dataset.opt !== undefined && Q && !Q.answered) {
      const i = +t.dataset.opt;
      if (Q.items[Q.pos].x.multi) { Q.picked.has(i) ? Q.picked.delete(i) : Q.picked.add(i); }
      else { Q.picked = new Set([i]); answer(); }
      return route();
    }
    if (t.id === 'confirm' && Q) { if (Q.picked.size) { answer(); route(); } return; }
    if (t.id === 'next' && Q) { Q.pos++; Q.answered = false; Q.picked = new Set(); return route(); }
    if (t.id === 'retry' && Q) { Q = buildSession(Q.kind); return route(); }
    if (t.id === 'startMix') {
      sessionStorage.setItem('mixScope', document.getElementById('mixScope').value);
      sessionStorage.setItem('mixN', document.getElementById('mixN').value);
      Q = null; if (location.hash === '#/quiz/misto') { lastHash = null; route(); } else location.hash = '#/quiz/misto';
      return;
    }
    if (t.dataset.mark) { S.done[t.dataset.mark] = true; save(); return route(); }
    if (t.id === 'export') {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'progressi-rust.json'; a.click();
      return;
    }
    if (t.id === 'reset' && confirm('Azzerare tutti i progressi?')) { S = { done: {}, read: {}, quiz: {}, wrong: {} }; save(); return route(); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.done) { if (t.checked) S.done[t.dataset.done] = true; else delete S.done[t.dataset.done]; save(); route(); }
    if (t.id === 'import' && t.files[0]) {
      t.files[0].text().then((txt) => { S = Object.assign({ done: {}, read: {}, quiz: {}, wrong: {} }, JSON.parse(txt)); save(); route(); }).catch(() => alert('File non valido'));
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!Q || !location.hash.startsWith('#/quiz/') || e.target.matches('input, select')) return;
    if (!Q.answered && /^[1-9a-d]$/i.test(e.key)) {
      const i = /\d/.test(e.key) ? +e.key - 1 : e.key.toLowerCase().charCodeAt(0) - 97;
      document.querySelector(`[data-opt="${i}"]`)?.click();
    } else if (e.key === 'Enter') document.getElementById(Q.answered ? 'next' : 'confirm')?.click();
  });

  document.getElementById('bookVersion').textContent = `Rust Book · Rust ${META.rustVersion} · edition ${META.edition}`;
  window.addEventListener('hashchange', route);
  route();
})();
