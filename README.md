# Studio Rust 🦀

App web (HTML + JS, nessuna dipendenza) per studiare Rust capitolo per capitolo seguendo il libro ufficiale
[The Rust Programming Language](https://doc.rust-lang.org/book/), con spiegazioni in italiano e quiz.

**Online:** https://teo666.github.io/studio-rust/

- 22 capitoli (1–21 + appendici A–G) con spiegazioni, esempi, punti chiave ed esercizi
- 444 domande di quiz: per capitolo, misto e ripasso degli errori
- piano di studio di 11 settimane ([STUDY_PLAN.md](STUDY_PLAN.md))
- esempi eseguibili nel [Rust Playground](https://play.rust-lang.org/) e collegamenti agli esercizi Rustlings su [Weblings](https://weblings.forest-anderson.ca/#rustlings)
- progressi salvati nel browser (localStorage), esportabili in JSON

## Versioni

I contenuti sono verificati sul libro per **Rust 1.98.0, edition 2024**. Ogni capitolo dichiara la versione su cui è stato
verificato (`verifiedAgainst`) e la pagina *Versioni* dell'app segnala quelli da riverificare.

```bash
node tools/check-book-updates.mjs           # confronta il libro online con tools/book-snapshot.json
node tools/validate-content.mjs --compile   # valida i contenuti e compila gli esempi con rustc
```

Le correzioni fatte dopo un aggiornamento del libro sono registrate in [CHANGELOG.md](CHANGELOG.md).

## Uso in locale

Apri `index.html` nel browser, oppure:

```bash
python3 -m http.server 8765
```

Test headless (Node ≥ 22 + Chrome): `node .claude/skills/run-rust-study/driver.mjs smoke`.

## Struttura

| Percorso | Contenuto |
|---|---|
| `data/book.js` | indice del libro e versione di riferimento |
| `data/chapters/*.js` | contenuti e quiz, formato in `data/chapters/SCHEMA.md` |
| `data/plan.js`, `data/rustlings.js` | piano di studio, collegamenti a Rustlings |
| `js/`, `css/` | l'app |
| `tools/` | controllo aggiornamenti del libro e validazione |

Contenuti originali in italiano basati sul Rust Book (© i suoi autori, licenza MIT/Apache-2.0); non è una traduzione ufficiale.
