// Piano di studio: 11 settimane, tutti i capitoli del Rust Book.
// Ritmo pensato per ~5-6 ore a settimana. I capitoli assegnati a ogni settimana sono in data/book.js (campo `week`).
window.STUDY_PLAN = [
  { week: 1, title: "Fondamenta e strumenti", goal: "Toolchain, Cargo, sintassi di base, tipi scalari e composti, controllo di flusso.",
    practice: "Scrivi il guessing game da zero senza guardare il libro, poi aggiungi un contatore di tentativi." },
  { week: 2, title: "Ownership e struct", goal: "Il cuore di Rust: move, borrow, slice, regole del borrow checker. Poi struct e metodi.",
    practice: "Riscrivi `first_word` restituendo `&str`; crea una struct `Rettangolo` con metodi `area` e `can_hold`." },
  { week: 3, title: "Enum, pattern e moduli", goal: "Option, match esaustivo, if let / let...else; organizzare il codice in moduli e crate.",
    practice: "Modella un distributore automatico con un enum di stati e dividilo in moduli su file separati." },
  { week: 4, title: "Collezioni ed errori", goal: "Vec, String (UTF-8!), HashMap; panic! vs Result e l'operatore `?`.",
    practice: "Conta le parole di un file di testo in una HashMap, propagando gli errori con `?`." },
  { week: 5, title: "Generics, trait e lifetime", goal: "Astrarre con generics e trait bound, capire le annotazioni di lifetime e le regole di elisione.",
    practice: "Implementa un trait `Riassunto` per due tipi e una funzione `longest` con lifetime esplicito." },
  { week: 6, title: "Test e un progetto reale", goal: "Test unitari e di integrazione; costruire minigrep con TDD.",
    practice: "Completa minigrep e aggiungi l'opzione `--ignore-case` da riga di comando oltre alla variabile d'ambiente." },
  { week: 7, title: "Stile funzionale e Cargo", goal: "Closure (Fn/FnMut/FnOnce), iteratori e adattatori; profili, workspace, pubblicazione.",
    practice: "Riscrivi i cicli di minigrep con iteratori; trasforma il progetto in un workspace con una crate libreria." },
  { week: 8, title: "Smart pointer e concorrenza", goal: "Box, Rc, RefCell, Weak, Drop/Deref; thread, canali, Mutex/Arc, Send/Sync.",
    practice: "Costruisci un albero con `Rc<RefCell<…>>` e riferimenti al padre `Weak`; poi un worker pool con canali." },
  { week: 9, title: "Async e OOP", goal: "Future, async/await, stream, Pin; trait object e pattern State.",
    practice: "Scrivi due task async che si scambiano messaggi; implementa il pattern State per un post di blog." },
  { week: 10, title: "Pattern e funzionalità avanzate", goal: "Sintassi completa dei pattern; unsafe, trait/tipi avanzati, puntatori a funzione, macro.",
    practice: "Scrivi una macro `macro_rules!` che costruisce un `HashMap` e una funzione che usa un trait con tipo associato." },
  { week: 11, title: "Progetto finale e ripasso", goal: "Web server multithread con graceful shutdown; appendici (edition, tool, trait derivabili).",
    practice: "Completa il web server, poi rifai i quiz con punteggio < 80% e la sezione \"Ripasso errori\"." }
];
