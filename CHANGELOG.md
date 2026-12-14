# Registro delle verifiche sui contenuti

Ogni volta che `node tools/check-book-updates.mjs` segnala cambiamenti nel Rust Book, annota qui cosa è stato corretto.
Formato: data · versione del libro · capitoli/sezioni · cosa è cambiato.

## 2026-12-14 · controllo versione

- Libro ancora per Rust 1.98.0 / edition 2024: nessuna delle 108 pagine modificata.
- Tutti gli esempi `runnable` ricompilati con `rustc 1.100.1 (20ddd0171 2026-11-25)`: nessun errore.

## 2026-12-09 · Rust 1.98.0 · edition 2024

- Prima stesura di tutti i capitoli (1–21 e appendici A–G) a partire dalle pagine ufficiali di https://doc.rust-lang.org/book/.
- Snapshot iniziale di 108 pagine in `tools/book-snapshot.json`.
- Toolchain locale usata per compilare gli esempi: `rustc 1.98.0 (88d9e12ae 2026-08-18)`.

### Differenze note tra il libro e Rust 1.98 (segnalate nei capitoli con un riquadro)

- §19.1 — il libro dice che `if let Ok(age) = age && age > 30` non si può scrivere: con edition 2024 le *let chains* compilano (stabili da Rust 1.88).
- §21.3 — il testo usa `Vec::drain(..)` per fermare i worker, il listato finale del libro usa `Option<JoinHandle>` + `take()`: entrambe le varianti sono descritte.
- §17.3 — la pagina ora tratta `yield_now` e un helper `timeout`; il materiale su `join_all`/`Pin` è in §17.5.
