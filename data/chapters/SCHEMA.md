# Schema dei file capitolo (`data/chapters/<id>.js`)

Ogni capitolo del Rust Book ha un file JS classico (niente moduli ES, così l'app funziona anche aperta da `file://`).
Il file aggiunge un oggetto a `window.RUST_CHAPTERS`. L'`id` deve esistere in `data/book.js` (`ch01` … `ch21`, `appendix`).

```js
(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch04",
  // Versione del libro su cui il contenuto è stato scritto/verificato.
  // Quando tools/check-book-updates.mjs segnala modifiche, si rilegge la pagina, si corregge e si aggiorna qui.
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Due-tre frasi: di cosa parla il capitolo e perché conta.",
  sections: [
    {
      id: "4.1",                       // id della sezione in data/book.js ("2" per capitoli senza sottosezioni)
      title: "Cos'è l'ownership",       // titolo in italiano
      blocks: [
        { type: "p", text: "Paragrafo. Supporta `codice inline` e **grassetto**." },
        { type: "code", code: "fn main() {\n    let s = String::from(\"ciao\");\n}", caption: "Facoltativa", runnable: true },
        { type: "code", code: "...", compileError: true, caption: "Questo NON compila: error[E0382] ..." },
        { type: "list", items: ["punto", "punto"] },
        { type: "tip", text: "Suggerimento / approfondimento." },
        { type: "warn", text: "Errore tipico da evitare." },
        { type: "table", head: ["Tipo", "Dimensione"], rows: [["i32", "4 byte"]] }
      ]
    }
  ],
  keyPoints: ["Concetto chiave da ricordare", "..."],
  exercises: [
    { title: "Titolo breve", text: "Consegna dell'esercizio da fare con cargo.", hint: "Suggerimento facoltativo" }
  ],
  quiz: [
    {
      q: "Domanda (supporta `codice inline`)",
      code: "facoltativo: snippet Rust mostrato sotto la domanda",
      options: ["A", "B", "C", "D"],
      answer: 1,                 // indice (0-based) della risposta corretta; per scelta multipla: array di indici + multi: true
      explain: "Perché è giusta, e perché le altre no.",
      section: "4.2"             // sezione del libro da cui viene la domanda
    }
  ]
});
```

Regole sui contenuti:

- Tutto in italiano; i termini tecnici restano in inglese quando è l'uso comune (ownership, borrow checker, trait, lifetime, crate…), spiegati la prima volta.
- Basati **solo** sulla pagina ufficiale corrispondente di https://doc.rust-lang.org/book/ nella versione indicata in `data/book.js`. Gli esempi di codice possono essere quelli del libro (brevi) o varianti; devono compilare con Rust 1.98 / edition 2024, tranne quelli marcati `compileError: true`.
- `runnable: true` solo su programmi completi (con `fn main`) che girano sul Playground senza crate esterne.
- Ogni sezione del capitolo in `data/book.js` deve avere un blocco in `sections`.
- Quiz: almeno 10 domande per capitolo (15+ per i capitoli densi), che coprano tutte le sezioni; mescola teoria, "questo codice compila?", "cosa stampa?", messaggi d'errore. L'`explain` deve insegnare qualcosa.
- Validazione: `node tools/validate-content.mjs`.
