# Piano di studio Rust

Basato su **The Rust Programming Language** (https://doc.rust-lang.org/book/), versione per **Rust 1.98.0** (rilasciato il 2026-08-20), **edition 2024**. Verificato il 2026-12-09 (vedi [Versioni e aggiornamenti](#versioni-e-aggiornamenti)).

Hai già un'idea di ownership e del controllo di flusso, ma il piano copre **tutti** i capitoli: nelle prime settimane andrai più veloce, usa il tempo risparmiato per gli esercizi e per i quiz "questo codice compila?".

Ritmo: **11 settimane, ~5-6 ore a settimana**. Ogni settimana:

1. leggi il capitolo nell'app (`index.html`) e la pagina originale del libro (link accanto a ogni sezione);
2. scrivi gli esempi a mano in un progetto `cargo new` (non copiarli: gli errori del compilatore sono parte dello studio);
3. fai gli esercizi del capitolo e l'attività di pratica della settimana; per esercitarti senza installare nulla usa i gruppi **Rustlings** indicati in ogni capitolo su [Weblings](https://weblings.forest-anderson.ca/#rustlings) (sito non ufficiale che compila Rust nel browser via WASM);
4. fai il quiz: sotto l'80% rileggi le sezioni indicate e riprova; le domande sbagliate restano in *Ripasso errori*;
5. segna il capitolo come completato.

| Sett. | Tema | Capitoli | Pratica | Rustlings (Weblings) |
|---|---|---|---|---|
| 1 | Fondamenta e strumenti | 1 Per iniziare · 2 Gioco dell'indovinello · 3 Concetti comuni | Riscrivi il guessing game da zero e aggiungi un contatore di tentativi | 00_intro, 01_variables, 02_functions, 03_if, 04_primitive_types, quiz1 |
| 2 | Ownership e struct | 4 Ownership · 5 Struct | `first_word` con `&str`; struct `Rettangolo` con `area` e `can_hold` | 06_move_semantics, 07_structs |
| 3 | Enum, pattern e moduli | 6 Enum e match · 7 Package, crate, moduli | Distributore automatico come enum di stati, diviso in moduli su file | 08_enums, 12_options, 10_modules |
| 4 | Collezioni ed errori | 8 Vec/String/HashMap · 9 Gestione errori | Conta parole di un file in una `HashMap`, errori propagati con `?` | 05_vecs, 09_strings, 11_hashmaps, quiz2, 13_error_handling |
| 5 | Generics, trait, lifetime | 10 | Trait `Riassunto` per due tipi; `longest` con lifetime esplicito | 14_generics, 15_traits, 16_lifetimes, quiz3 |
| 6 | Test e progetto reale | 11 Test · 12 minigrep | minigrep + opzione `--ignore-case` da riga di comando | 17_tests |
| 7 | Stile funzionale e Cargo | 13 Closure e iteratori · 14 Cargo e crates.io | minigrep con iteratori; trasformalo in workspace con crate libreria | 18_iterators |
| 8 | Smart pointer e concorrenza | 15 Smart pointer · 16 Concorrenza | Albero `Rc<RefCell<…>>` con padre `Weak`; worker pool con canali | 19_smart_pointers, 20_threads |
| 9 | Async e OOP | 17 Async/await · 18 OOP e trait object | Due task async che si scambiano messaggi; pattern State | — |
| 10 | Pattern e funzionalità avanzate | 19 Pattern · 20 Unsafe, trait/tipi avanzati, macro | `macro_rules!` che costruisce un `HashMap`; trait con tipo associato | 21_macros, 23_conversions |
| 11 | Progetto finale e ripasso | 21 Web server multithread · Appendici A–G | Web server con graceful shutdown; rifai i quiz < 80% | 22_clippy |

## Dove insistere (anche se "lo sai già")

- **Cap. 4** — le regole di borrowing *con* NLL (non lessicali), perché `let s2 = s1` invalida `s1`, slice come riferimenti. I quiz "compila?" sono la verifica migliore.
- **Cap. 8.2** — `String` è UTF-8: niente indicizzazione `s[0]`, differenza tra byte, `char` e cluster di grafemi.
- **Cap. 10.3** — le tre regole di elisione dei lifetime: capirle spiega perché quasi mai devi scriverli.
- **Cap. 13.1** — come il compilatore sceglie `Fn` / `FnMut` / `FnOnce` in base a cosa fa la closure.
- **Cap. 15–16** — `Rc` vs `Arc`, `RefCell` vs `Mutex`: stessa idea, single-thread vs multi-thread.
- **Cap. 17** — capitolo recente: `Future` è pigro, `Pin`/`Unpin`, la differenza tra future, task e thread.

## Versioni e aggiornamenti

- La versione di riferimento è in `data/book.js` (`BOOK_META`) e ogni capitolo dichiara `verifiedAgainst` (versione di Rust, edition, data).
- `node tools/check-book-updates.mjs` scarica tutte le pagine del libro, confronta un hash del testo con `tools/book-snapshot.json` e segnala le sezioni **modificate / nuove / rimosse** e un eventuale cambio di versione di Rust (exit code 1 se c'è qualcosa da correggere).
- Correzione: rileggi la pagina segnalata, aggiorna `data/chapters/<id>.js`, imposta `verifiedAgainst` alla nuova versione, poi `node tools/check-book-updates.mjs --update` e una riga in `CHANGELOG.md`.
- La pagina **Versioni** dell'app mostra quali capitoli sono allineati e quali vanno riverificati.
- Toolchain: `rustup update` per allinearti alla versione del libro (`rustc --version`).
