// Capitolo 04 — contenuto di studio in italiano.
// Fonte: Rust Book ufficiale (vedi data/book.js). Schema: data/chapters/SCHEMA.md
(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  "id": "ch04",
  "verifiedAgainst": {
    "rust": "1.98.0",
    "edition": "2024",
    "date": "2026-12-09"
  },
  "summary": "L'**ownership** è la caratteristica più distintiva di Rust: un insieme di regole, verificate dal compilatore, che governano come il programma gestisce la memoria. Permette a Rust di garantire la sicurezza della memoria **senza garbage collector** e senza alcun costo a runtime. Il capitolo copre stack e heap, le tre regole dell'ownership, move/clone/copy e `drop`, i riferimenti e le regole del borrowing (che eliminano data race e riferimenti pendenti a compile time) e infine le slice. Tutto il resto del linguaggio poggia su questi concetti: vale la pena studiarli a fondo.",
  "sections": [
    {
      "id": "4.1",
      "title": "Cos'è l'ownership",
      "blocks": [
        {
          "type": "p",
          "text": "Ogni programma deve gestire l'uso della memoria mentre gira. Esistono storicamente due approcci: un **garbage collector (GC)** che cerca periodicamente la memoria non più usata, oppure il programmatore che **alloca e libera esplicitamente** la memoria. Rust sceglie una terza via: la memoria è gestita tramite un **sistema di ownership** con un insieme di regole che il **compilatore verifica**. Se una regola è violata, il programma **non compila**. E nessuna di queste funzionalità rallenta il programma durante l'esecuzione."
        },
        {
          "type": "p",
          "text": "L'ownership è un concetto nuovo per molti programmatori e richiede un po' di tempo per abituarsi; più esperienza accumuli, più ti verrà naturale scrivere codice sicuro ed efficiente. Il libro la introduce con una struttura dati molto comune: le **stringhe**."
        },
        {
          "type": "p",
          "text": "**Lo stack e lo heap.** In un linguaggio di sistema come Rust, il fatto che un valore stia sullo stack o sullo heap influenza il comportamento del linguaggio e le decisioni che devi prendere. Entrambi sono parti della memoria disponibile a runtime, ma sono organizzati in modo diverso."
        },
        {
          "type": "list",
          "items": [
            "Lo **stack** memorizza i valori nell'ordine in cui arrivano e li rimuove in ordine inverso: **LIFO** (*last in, first out*), come una pila di piatti. Aggiungere dati si dice *push*, toglierli *pop*. **Tutti i dati sullo stack devono avere una dimensione nota e fissa** a compile time.",
            "I dati di dimensione **sconosciuta a compile time** o che **può cambiare** vanno sullo **heap**. Quando metti dati sullo heap chiedi una certa quantità di spazio: l'**allocatore** trova un posto libero abbastanza grande, lo marca come in uso e restituisce un **puntatore** (l'indirizzo di quella posizione). Questo si chiama **allocare** (fare push sullo stack *non* è considerato allocare).",
            "Il puntatore ha dimensione nota e fissa, quindi può stare sullo stack; ma per arrivare ai dati veri bisogna **seguire il puntatore**. (Analogia del ristorante: dici quante persone siete, ti assegnano un tavolo libero adatto; chi arriva in ritardo chiede dove siete seduti.)"
          ]
        },
        {
          "type": "table",
          "head": [
            "",
            "Stack",
            "Heap"
          ],
          "rows": [
            [
              "Organizzazione",
              "LIFO, ordinata",
              "Meno organizzata: l'allocatore cerca uno spazio libero"
            ],
            [
              "Dimensione dei dati",
              "Nota e fissa a compile time",
              "Anche sconosciuta o variabile"
            ],
            [
              "Inserimento",
              "Veloce: il posto è sempre in cima",
              "Più lento: cercare spazio + contabilità per le allocazioni future"
            ],
            [
              "Accesso",
              "Veloce: i dati sono vicini tra loro",
              "Più lento: bisogna seguire un puntatore e «saltare» in memoria"
            ]
          ]
        },
        {
          "type": "p",
          "text": "Quando chiami una funzione, i valori passati (inclusi, eventualmente, puntatori a dati sullo heap) e le variabili locali vengono messi sullo stack; quando la funzione termina vengono tolti. Tenere traccia di quali parti del codice usano quali dati sullo heap, **minimizzare i duplicati** sullo heap e **ripulire** i dati inutilizzati per non esaurire lo spazio: sono tutti problemi che l'ownership risolve. **Lo scopo principale dell'ownership è gestire i dati sullo heap**, e questo spiega molte delle sue scelte."
        },
        {
          "type": "p",
          "text": "**Le regole dell'ownership.** Tienile a mente in tutti gli esempi che seguono:"
        },
        {
          "type": "list",
          "items": [
            "**Ogni valore in Rust ha un owner** (proprietario).",
            "**Può esserci un solo owner alla volta.**",
            "**Quando l'owner esce dallo scope, il valore viene eliminato (*dropped*).**"
          ]
        },
        {
          "type": "p",
          "text": "**Scope delle variabili.** Lo **scope** è l'intervallo di programma in cui un elemento è valido. Da qui in poi gli esempi del libro spesso omettono `fn main() {`: ricordati di metterli dentro un `main` se li provi."
        },
        {
          "type": "code",
          "code": "fn main() {\n    {                      // s non è valida qui, non è ancora dichiarata\n        let s = \"hello\";   // s è valida da qui in poi\n\n        // si lavora con s\n    }                      // lo scope è finito, s non è più valida\n}",
          "caption": "Listing 4-1: una variabile e lo scope in cui è valida"
        },
        {
          "type": "p",
          "text": "Due momenti chiave: quando `s` **entra** nello scope diventa valida; resta valida finché **non esce** dallo scope. Fin qui è come negli altri linguaggi."
        },
        {
          "type": "p",
          "text": "**Il tipo `String`.** I tipi visti nel capitolo 3 hanno dimensione nota, stanno sullo stack e si copiano in modo banale. Per illustrare l'ownership serve un tipo i cui dati stanno sullo **heap**: `String`. I letterali stringa (`\"hello\"`) sono comodi, ma sono **immutabili** e il loro contenuto dev'essere noto quando scrivi il codice (non vanno bene, ad esempio, per l'input dell'utente). `String` invece gestisce dati sullo heap e può contenere una quantità di testo **sconosciuta a compile time**."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut s = String::from(\"hello\");\n\n    s.push_str(\", world!\"); // push_str() aggiunge un letterale a una String\n\n    println!(\"{s}\"); // stampa hello, world!\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "L'operatore `::` mette la funzione `from` nel *namespace* del tipo `String` (capitoli 5 e 7). Perché una `String` si può modificare e un letterale no? Per come i due tipi gestiscono la memoria."
        },
        {
          "type": "p",
          "text": "**Memoria e allocazione.** Il contenuto di un letterale è noto a compile time ed è scritto **direttamente nell'eseguibile**: per questo i letterali sono veloci ed efficienti, ma solo grazie alla loro immutabilità. Per un testo mutabile e che può crescere serve invece memoria sullo heap, di dimensione ignota a compile time. Questo implica che:"
        },
        {
          "type": "list",
          "items": [
            "la memoria va **richiesta all'allocatore a runtime** — lo fa `String::from`, come in quasi tutti i linguaggi;",
            "serve un modo per **restituirla all'allocatore** quando abbiamo finito con la `String` — ed è qui che i linguaggi differiscono."
          ]
        },
        {
          "type": "p",
          "text": "Con un GC non ci pensi. Senza GC tocca al programmatore liberare la memoria al momento giusto, e farlo bene è storicamente difficilissimo: se te ne dimentichi **sprechi memoria**; se lo fai troppo presto hai una **variabile non valida**; se lo fai due volte è un **bug** anche quello. Serve esattamente **una free per ogni allocazione**."
        },
        {
          "type": "p",
          "text": "Rust segue una strada diversa: **la memoria viene restituita automaticamente quando la variabile che la possiede esce dallo scope**. Alla graffa di chiusura Rust chiama per noi una funzione speciale, **`drop`**, dove l'autore di `String` ha messo il codice per liberare la memoria."
        },
        {
          "type": "tip",
          "text": "In C++ questo schema (rilasciare le risorse alla fine della vita di un oggetto) si chiama **RAII** (*Resource Acquisition Is Initialization*). Se lo conosci, `drop` ti sarà familiare."
        },
        {
          "type": "p",
          "text": "**Interazione tra variabili e dati: il move.** Con gli interi `let x = 5; let y = x;` fa quello che ti aspetti: copia il valore 5, e i due 5 stanno sullo stack. Con una `String` sembra uguale, ma non lo è."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s1 = String::from(\"hello\");\n    let s2 = s1;\n}"
        },
        {
          "type": "p",
          "text": "Una `String` è composta da tre parti, memorizzate **sullo stack**: un **puntatore** alla memoria sullo heap che contiene i caratteri, una **lunghezza** (quanti byte usa attualmente il contenuto) e una **capacità** (quanti byte ha ricevuto in totale dall'allocatore). I caratteri veri e propri stanno **sullo heap**."
        },
        {
          "type": "code",
          "code": "STACK (s1)                 HEAP\n+----------+-------+       +-------+-------+\n| ptr      |  ───────────► | index | value |\n| len      |   5   |       |   0   |  'h'  |\n| capacity |   5   |       |   1   |  'e'  |\n+----------+-------+       |   2   |  'l'  |\n                           |   3   |  'l'  |\n                           |   4   |  'o'  |\n                           +-------+-------+",
          "caption": "Figura 4-1 (schema): una String con valore \"hello\" legata a s1"
        },
        {
          "type": "p",
          "text": "Con `let s2 = s1;` vengono copiati **puntatore, lunghezza e capacità** (i dati sullo stack), **non** i dati sullo heap: s1 e s2 puntano alla stessa memoria. Copiare anche lo heap sarebbe potenzialmente molto costoso se i dati fossero grandi."
        },
        {
          "type": "p",
          "text": "Ma c'è un problema: quando s1 e s2 escono dallo scope, **entrambe** proverebbero a liberare la stessa memoria. È il **double free**, uno dei bug di sicurezza della memoria: liberare due volte può corrompere la memoria e aprire vulnerabilità. Per evitarlo, **dopo `let s2 = s1;` Rust considera s1 non più valida**: quando s1 esce dallo scope non c'è niente da liberare."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s1 = String::from(\"hello\");\n    let s2 = s1;\n\n    println!(\"{s1}, world!\");\n}",
          "compileError": true,
          "caption": "Non compila: error[E0382]: borrow of moved value: `s1`"
        },
        {
          "type": "code",
          "code": "error[E0382]: borrow of moved value: `s1`\n --> src/main.rs:5:16\n  |\n2 |     let s1 = String::from(\"hello\");\n  |         -- move occurs because `s1` has type `String`, which does not implement the `Copy` trait\n3 |     let s2 = s1;\n  |              -- value moved here\n4 |\n5 |     println!(\"{s1}, world!\");\n  |                ^^ value borrowed here after move\n  |\nhelp: consider cloning the value if the performance cost is acceptable\n  |\n3 |     let s2 = s1.clone();\n  |                ++++++++",
          "caption": "Leggi l'errore dall'alto: dove nasce il valore, dove viene spostato, dove lo usi dopo"
        },
        {
          "type": "p",
          "text": "Se conosci i termini *shallow copy* e *deep copy*: copiare puntatore, lunghezza e capacità senza i dati somiglia a una copia superficiale; ma siccome Rust **invalida anche la prima variabile**, si parla di **move**: s1 è stata *spostata* in s2. Ora solo s2 è valida, e solo lei libererà la memoria."
        },
        {
          "type": "tip",
          "text": "Una scelta di design implicita: **Rust non crea mai automaticamente copie «profonde» dei tuoi dati.** Quindi qualunque copia automatica si può considerare economica in termini di prestazioni."
        },
        {
          "type": "p",
          "text": "**Scope e assegnazione.** Vale anche il rovescio: se **assegni un valore completamente nuovo a una variabile esistente**, Rust chiama `drop` sul valore originale e ne **libera subito la memoria**."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut s = String::from(\"hello\");\n    s = String::from(\"ahoy\"); // \"hello\" non ha più owner: drop immediato\n\n    println!(\"{s}, world!\");\n}",
          "runnable": true,
          "caption": "Stampa: ahoy, world!"
        },
        {
          "type": "p",
          "text": "Dopo la riassegnazione nulla si riferisce più alla `String` originale sullo heap: esce subito dallo scope, viene eseguito `drop` e la memoria viene liberata."
        },
        {
          "type": "p",
          "text": "**Interazione tra variabili e dati: `clone`.** Se vuoi davvero copiare **anche i dati sullo heap**, usa il metodo `clone`:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s1 = String::from(\"hello\");\n    let s2 = s1.clone();\n\n    println!(\"s1 = {s1}, s2 = {s2}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "Quando vedi una chiamata a `clone` sai che viene eseguito del codice arbitrario, **potenzialmente costoso**: è un segnale visivo che sta succedendo qualcosa di diverso."
        },
        {
          "type": "p",
          "text": "**Dati solo sullo stack: `Copy`.** Ma allora perché questo funziona, senza `clone`?"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let x = 5;\n    let y = x;\n\n    println!(\"x = {x}, y = {y}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "Tipi come gli interi hanno dimensione nota a compile time e stanno **interamente sullo stack**: copiarli è velocissimo e non c'è differenza tra copia superficiale e profonda, quindi non c'è motivo di invalidare `x`. Rust ha un'annotazione speciale, il **trait `Copy`** (i trait sono nel capitolo 10): se un tipo implementa `Copy`, le variabili di quel tipo **non vengono spostate ma copiate banalmente**, e restano valide dopo l'assegnazione."
        },
        {
          "type": "p",
          "text": "Rust **non permette** di annotare con `Copy` un tipo che (o una cui parte) implementa il trait **`Drop`**: se un tipo ha bisogno di qualcosa di speciale quando esce dallo scope, aggiungere `Copy` dà un errore di compilazione. (Come aggiungere `Copy` ai tuoi tipi: «Derivable Traits», Appendice C.)"
        },
        {
          "type": "p",
          "text": "Regola generale: qualunque gruppo di semplici valori scalari può essere `Copy`; nulla che richieda un'allocazione o sia una qualche forma di risorsa può esserlo. Implementano `Copy`:"
        },
        {
          "type": "list",
          "items": [
            "tutti gli interi, come `u32`;",
            "il booleano `bool`;",
            "tutti i tipi in virgola mobile, come `f64`;",
            "il tipo carattere `char`;",
            "le tuple, **se contengono solo tipi `Copy`**: `(i32, i32)` è `Copy`, `(i32, String)` no."
          ]
        },
        {
          "type": "table",
          "head": [
            "Operazione",
            "Tipo non-Copy (es. `String`)",
            "Tipo Copy (es. `i32`)"
          ],
          "rows": [
            [
              "`let b = a;`",
              "move: `a` non è più utilizzabile",
              "copia: `a` resta valida"
            ],
            [
              "`f(a)`",
              "move nel parametro",
              "copia nel parametro"
            ],
            [
              "`a.clone()`",
              "copia profonda esplicita (heap incluso)",
              "come la copia normale"
            ],
            [
              "Fine dello scope",
              "`drop` libera la memoria (se non è stato spostato)",
              "niente di speciale"
            ]
          ]
        },
        {
          "type": "p",
          "text": "**Ownership e funzioni.** Passare un valore a una funzione funziona **come un'assegnazione**: sposta o copia."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s = String::from(\"hello\");  // s entra nello scope\n\n    takes_ownership(s);             // il valore di s si sposta nella funzione...\n                                    // ...e qui s non è più valida\n\n    let x = 5;                      // x entra nello scope\n\n    makes_copy(x);                  // i32 è Copy: x NON si sposta,\n                                    // quindi si può usare anche dopo\n    println!(\"{x}\");\n} // Qui esce dallo scope x, poi s. Ma il valore di s era stato spostato: nulla di speciale.\n\nfn takes_ownership(some_string: String) { // some_string entra nello scope\n    println!(\"{some_string}\");\n} // some_string esce dallo scope e viene chiamato drop: memoria liberata.\n\nfn makes_copy(some_integer: i32) { // some_integer entra nello scope\n    println!(\"{some_integer}\");\n} // some_integer esce dallo scope. Nulla di speciale.",
          "runnable": true,
          "caption": "Listing 4-3 (con commenti in italiano)"
        },
        {
          "type": "p",
          "text": "Usare `s` dopo `takes_ownership(s)` darebbe un errore di compilazione. Questi controlli statici ti proteggono dagli errori."
        },
        {
          "type": "p",
          "text": "**Valori di ritorno e scope.** Anche restituire un valore **trasferisce l'ownership**:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s1 = gives_ownership();        // gives_ownership sposta il suo\n                                       // valore di ritorno in s1\n\n    let s2 = String::from(\"hello\");    // s2 entra nello scope\n\n    let s3 = takes_and_gives_back(s2); // s2 si sposta nella funzione, che\n                                       // sposta il suo valore di ritorno in s3\n    println!(\"{s1} {s3}\");\n} // s3 esce dallo scope e viene droppata. s2 era stata spostata: nulla.\n  // s1 esce dallo scope e viene droppata.\n\nfn gives_ownership() -> String {\n    let some_string = String::from(\"yours\"); // entra nello scope\n    some_string                              // viene restituita e si sposta al chiamante\n}\n\nfn takes_and_gives_back(a_string: String) -> String {\n    a_string // restituita: si sposta al chiamante\n}",
          "runnable": true,
          "caption": "Listing 4-4"
        },
        {
          "type": "p",
          "text": "Lo schema è sempre lo stesso: **assegnare un valore a un'altra variabile lo sposta**; quando una variabile che possiede dati sullo heap esce dallo scope, il valore viene ripulito da `drop`, **a meno che l'ownership non sia stata spostata altrove**."
        },
        {
          "type": "p",
          "text": "Prendere e restituire l'ownership a ogni chiamata è però noioso. Si potrebbe restituire più valori con una tupla:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s1 = String::from(\"hello\");\n\n    let (s2, len) = calculate_length(s1);\n\n    println!(\"The length of '{s2}' is {len}.\");\n}\n\nfn calculate_length(s: String) -> (String, usize) {\n    let length = s.len(); // len() restituisce la lunghezza di una String\n\n    (s, length)\n}",
          "runnable": true,
          "caption": "Listing 4-5: restituire l'ownership dei parametri"
        },
        {
          "type": "p",
          "text": "Funziona, ma è troppa cerimonia per una cosa così comune. Per usare un valore **senza trasferirne l'ownership** Rust ha i **riferimenti**."
        },
        {
          "type": "warn",
          "text": "Errore tipico: passare una `String` a una funzione e poi riusarla. Se la funzione deve solo *leggere* il valore, non deve prenderne l'ownership: fai prendere un riferimento (`&String` o, meglio, `&str`), come nella prossima sezione. `clone()` «per far tacere il compilatore» funziona, ma copia i dati sullo heap: usalo solo quando una copia indipendente ti serve davvero."
        }
      ]
    },
    {
      "id": "4.2",
      "title": "Riferimenti e borrowing",
      "blocks": [
        {
          "type": "p",
          "text": "Un **riferimento** (*reference*) è come un puntatore: un indirizzo da seguire per accedere a dati **posseduti da un'altra variabile**. A differenza di un puntatore, però, un riferimento è **garantito puntare a un valore valido** di un certo tipo per tutta la vita del riferimento."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s1 = String::from(\"hello\");\n\n    let len = calculate_length(&s1);\n\n    println!(\"The length of '{s1}' is {len}.\");\n}\n\nfn calculate_length(s: &String) -> usize { // s è un riferimento a una String\n    s.len()\n} // s esce dallo scope, ma non possiede ciò a cui si riferisce: la String non viene droppata",
          "runnable": true,
          "caption": "s1 resta utilizzabile dopo la chiamata"
        },
        {
          "type": "p",
          "text": "Sparita tutta la gestione con le tuple. Passiamo `&s1` e la funzione prende `&String` invece di `String`. Le **e commerciali** (`&`) indicano i riferimenti: permettono di riferirsi a un valore **senza prenderne l'ownership**. Siccome il riferimento non possiede il valore, **il valore non viene droppato quando il riferimento smette di essere usato**. E non serve restituire nulla per «ridare» l'ownership, perché non l'abbiamo mai avuta."
        },
        {
          "type": "code",
          "code": "s (stack)          s1 (stack)                 HEAP\n+-----+----+       +----------+-------+       +---+-----+\n| ptr | ───────►   | ptr      |  ───────────► | 0 | 'h' |\n+-----+----+       | len      |   5   |       | … |  …  |\n                   | capacity |   5   |       | 4 | 'o' |\n                   +----------+-------+       +---+-----+",
          "caption": "Figura 4-6 (schema): &String s che punta alla String s1"
        },
        {
          "type": "tip",
          "text": "L'opposto del riferimento (`&`) è la **dereferenziazione**, con l'operatore `*`. La vedrai nel capitolo 8 e in dettaglio nel capitolo 15."
        },
        {
          "type": "p",
          "text": "L'azione di creare un riferimento si chiama **borrowing** (prendere in prestito): come nella vita reale, se qualcuno possiede qualcosa puoi fartela prestare, ma quando hai finito devi restituirla. Non è tua."
        },
        {
          "type": "p",
          "text": "E se provassimo a **modificare** qualcosa che abbiamo in prestito?"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s = String::from(\"hello\");\n\n    change(&s);\n}\n\nfn change(some_string: &String) {\n    some_string.push_str(\", world\");\n}",
          "compileError": true,
          "caption": "Non compila: error[E0596]: cannot borrow `*some_string` as mutable, as it is behind a `&` reference"
        },
        {
          "type": "p",
          "text": "Come le variabili, **anche i riferimenti sono immutabili per default**: non puoi modificare qualcosa tramite un riferimento normale."
        },
        {
          "type": "p",
          "text": "**Riferimenti mutabili.** Servono tre piccole modifiche: la variabile dev'essere `mut`, alla chiamata si crea un riferimento mutabile con `&mut s`, e la firma accetta `&mut String`. Così è chiarissimo che `change` modificherà il valore che prende in prestito."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut s = String::from(\"hello\");\n\n    change(&mut s);\n\n    println!(\"{s}\");\n}\n\nfn change(some_string: &mut String) {\n    some_string.push_str(\", world\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "I riferimenti mutabili hanno **una grande restrizione**: se hai un riferimento mutabile a un valore, **non puoi avere nessun altro riferimento** a quel valore."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut s = String::from(\"hello\");\n\n    let r1 = &mut s;\n    let r2 = &mut s;\n\n    println!(\"{r1}, {r2}\");\n}",
          "compileError": true,
          "caption": "Non compila: error[E0499]: cannot borrow `s` as mutable more than once at a time"
        },
        {
          "type": "p",
          "text": "Il primo prestito mutabile è in `r1` e deve durare fino al suo uso nel `println!`; ma nel frattempo proviamo a crearne un altro in `r2` sugli stessi dati. È proprio questa restrizione che permette di mutare i dati in modo controllato, e che i nuovi Rustacean trovano più ostica, visto che quasi tutti i linguaggi ti lasciano mutare quando vuoi."
        },
        {
          "type": "p",
          "text": "Il vantaggio: Rust **previene le data race a compile time**. Una **data race** è simile a una race condition e si verifica quando avvengono insieme tre cose:"
        },
        {
          "type": "list",
          "items": [
            "due o più puntatori accedono agli stessi dati nello stesso momento;",
            "almeno uno di essi viene usato per scrivere;",
            "non c'è alcun meccanismo di sincronizzazione degli accessi."
          ]
        },
        {
          "type": "p",
          "text": "Le data race causano **comportamento indefinito** e sono difficili da diagnosticare a runtime; Rust semplicemente **rifiuta di compilare** codice che ne contiene."
        },
        {
          "type": "p",
          "text": "Come sempre, con le graffe puoi creare un nuovo scope: più riferimenti mutabili sono ammessi, purché **non simultanei**."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut s = String::from(\"hello\");\n\n    {\n        let r1 = &mut s;\n        r1.push_str(\" uno\");\n    } // r1 esce dallo scope: si può creare un nuovo riferimento senza problemi\n\n    let r2 = &mut s;\n    r2.push_str(\" due\");\n    println!(\"{s}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "Una regola simile vale per **mescolare riferimenti mutabili e immutabili**:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut s = String::from(\"hello\");\n\n    let r1 = &s; // nessun problema\n    let r2 = &s; // nessun problema\n    let r3 = &mut s; // GROSSO PROBLEMA\n\n    println!(\"{r1}, {r2}, and {r3}\");\n}",
          "compileError": true,
          "caption": "Non compila: error[E0502]: cannot borrow `s` as mutable because it is also borrowed as immutable"
        },
        {
          "type": "p",
          "text": "Non si può avere un riferimento mutabile mentre ne esiste uno immutabile allo stesso valore: chi usa un riferimento immutabile **non si aspetta che il valore cambi all'improvviso**. Invece **più riferimenti immutabili sono ammessi**, perché chi si limita a leggere non può influenzare le letture degli altri."
        },
        {
          "type": "p",
          "text": "**Lo scope di un riferimento finisce all'ultimo uso.** Questo è un punto cruciale: lo scope di un riferimento **inizia dove viene introdotto e continua fino all'ultima volta che viene usato**, non fino alla graffa di chiusura. Per questo il codice seguente compila:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut s = String::from(\"hello\");\n\n    let r1 = &s; // nessun problema\n    let r2 = &s; // nessun problema\n    println!(\"{r1} and {r2}\");\n    // r1 e r2 non vengono più usati dopo questo punto\n\n    let r3 = &mut s; // nessun problema\n    println!(\"{r3}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "Gli scope di `r1` e `r2` finiscono dopo il `println!` in cui sono usati per l'ultima volta, prima che venga creato `r3`: gli scope **non si sovrappongono**, quindi il codice è valido. Il compilatore capisce che un riferimento non è più usato in un punto precedente alla fine dello scope lessicale."
        },
        {
          "type": "tip",
          "text": "Questa capacità del borrow checker (la parte del compilatore che verifica i prestiti) è nota nella comunità come **NLL, Non-Lexical Lifetimes**: la «vita» di un prestito non coincide con il blocco `{}` in cui è dichiarato, ma termina all'ultimo uso. Il libro non usa questo nome, ma descrive esattamente questo comportamento. Conseguenza pratica: spesso basta **spostare l'ultimo uso di un riferimento prima** dell'operazione che lo mette in conflitto."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut s = String::from(\"hello\");\n\n    let r1 = &s;\n    let r3 = &mut s;\n    r3.push_str(\"!\");\n\n    println!(\"{r1}\"); // r1 è ancora «vivo» qui: il suo scope si sovrappone a r3\n}",
          "compileError": true,
          "caption": "Non compila: E0502 — basta che r1 venga usato DOPO la creazione di r3"
        },
        {
          "type": "p",
          "text": "I borrow error possono essere frustranti, ma ricorda: è il compilatore che ti segnala un **potenziale bug in anticipo** (a compile time invece che a runtime) e ti mostra esattamente dove sta il problema. Non dovrai scoprire più tardi perché i tuoi dati non sono quelli che pensavi."
        },
        {
          "type": "p",
          "text": "**Riferimenti pendenti (dangling).** Nei linguaggi con i puntatori è facile creare per sbaglio un **dangling pointer**: un puntatore a una zona di memoria che potrebbe essere stata data a qualcun altro, perché la memoria è stata liberata mentre il puntatore è rimasto. In Rust **il compilatore garantisce che i riferimenti non saranno mai pendenti**: se hai un riferimento a dei dati, i dati non usciranno dallo scope prima del riferimento."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let reference_to_nothing = dangle();\n}\n\nfn dangle() -> &String { // dangle restituisce un riferimento a una String\n    let s = String::from(\"hello\"); // s è una nuova String\n\n    &s // restituiamo un riferimento alla String s\n} // s esce dallo scope e viene droppata: la sua memoria sparisce. Pericolo!",
          "compileError": true,
          "caption": "Non compila: error[E0106]: missing lifetime specifier"
        },
        {
          "type": "p",
          "text": "Il messaggio parla di **lifetime**, un argomento del capitolo 10. Ma, ignorando quella parte, contiene la chiave del problema: *this function's return type contains a borrowed value, but there is no value for it to be borrowed from*. `s` viene creata dentro `dangle` e deallocata quando `dangle` finisce: il riferimento punterebbe a una `String` non valida. La soluzione è **restituire direttamente la `String`**: l'ownership si sposta fuori e nulla viene deallocato."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let string = no_dangle();\n    println!(\"{string}\");\n}\n\nfn no_dangle() -> String {\n    let s = String::from(\"hello\");\n\n    s\n}",
          "runnable": true
        },
        {
          "type": "warn",
          "text": "Il compilatore, per E0106, suggerisce anche `&'static String`: non è la soluzione qui. `'static` ha senso solo se restituisci un riferimento a qualcosa che vive per tutto il programma (una `const` o una `static`). Se crei il valore dentro la funzione, restituisci il valore posseduto."
        },
        {
          "type": "p",
          "text": "**Le regole dei riferimenti** — riassunto:"
        },
        {
          "type": "list",
          "items": [
            "**In ogni momento puoi avere *o* un solo riferimento mutabile *o* un numero qualsiasi di riferimenti immutabili.**",
            "**I riferimenti devono essere sempre validi.**"
          ]
        },
        {
          "type": "table",
          "head": [
            "Errore",
            "Messaggio",
            "Causa tipica",
            "Rimedio tipico"
          ],
          "rows": [
            [
              "E0382",
              "borrow/use of moved value",
              "Usi una variabile dopo averne spostato il valore (assegnazione o passaggio a funzione)",
              "Passa un riferimento `&`, oppure `clone()` se ti serve una copia"
            ],
            [
              "E0499",
              "cannot borrow as mutable more than once at a time",
              "Due `&mut` vivi contemporaneamente",
              "Termina l'uso del primo prima di creare il secondo (o usa uno scope `{}`)"
            ],
            [
              "E0502",
              "cannot borrow as mutable because it is also borrowed as immutable",
              "Un `&mut` (anche implicito, es. `s.clear()`) mentre un `&` è ancora usato dopo",
              "Sposta l'ultimo uso del `&` prima della modifica"
            ],
            [
              "E0596",
              "cannot borrow as mutable",
              "Modifichi tramite `&T` o una variabile non `mut`",
              "Usa `let mut` e `&mut`"
            ],
            [
              "E0106",
              "missing lifetime specifier",
              "Restituisci un riferimento a qualcosa creato nella funzione",
              "Restituisci il valore posseduto (`String`)"
            ]
          ]
        }
      ]
    },
    {
      "id": "4.3",
      "title": "Il tipo slice",
      "blocks": [
        {
          "type": "p",
          "text": "Le **slice** permettono di riferirsi a una **sequenza contigua di elementi** di una collezione. Una slice è un tipo di riferimento, quindi **non ha ownership**. (In questa sezione si assume testo solo ASCII; la gestione completa di UTF-8 è nel capitolo 8.)"
        },
        {
          "type": "p",
          "text": "**Il problema.** Scrivere una funzione che prende una stringa di parole separate da spazi e restituisce la prima parola (o l'intera stringa se non ci sono spazi). Il parametro può essere `&String`: non serve l'ownership (in Rust idiomatico le funzioni **non prendono l'ownership degli argomenti se non ne hanno bisogno**). Ma cosa restituire? Senza slice non abbiamo modo di parlare di «una parte» di stringa; possiamo restituire l'indice di fine della prima parola:"
        },
        {
          "type": "code",
          "code": "fn first_word(s: &String) -> usize {\n    let bytes = s.as_bytes();\n\n    for (i, &item) in bytes.iter().enumerate() {\n        if item == b' ' {\n            return i;\n        }\n    }\n\n    s.len()\n}\n\nfn main() {\n    let s = String::from(\"hello world\");\n    println!(\"{}\", first_word(&s));\n}",
          "runnable": true,
          "caption": "Listing 4-7: first_word restituisce un indice in byte"
        },
        {
          "type": "list",
          "items": [
            "`as_bytes` converte la `String` in un array di byte, per controllarli uno a uno;",
            "`iter` crea un iteratore che restituisce ogni elemento (iteratori: capitolo 13);",
            "`enumerate` avvolge `iter` e restituisce ogni elemento in una **tupla** `(indice, riferimento all'elemento)`;",
            "nel `for` il pattern `(i, &item)` destruttura la tupla; `&item` perché riceviamo un riferimento al byte;",
            "`b' '` è il letterale byte dello spazio: se lo troviamo restituiamo la posizione, altrimenti `s.len()`."
          ]
        },
        {
          "type": "p",
          "text": "Il problema è che l'`usize` restituito ha senso **solo nel contesto di quella `&String`**: è un valore separato, e nulla garantisce che resti valido in futuro."
        },
        {
          "type": "code",
          "code": "fn first_word(s: &String) -> usize {\n    let bytes = s.as_bytes();\n    for (i, &item) in bytes.iter().enumerate() {\n        if item == b' ' {\n            return i;\n        }\n    }\n    s.len()\n}\n\nfn main() {\n    let mut s = String::from(\"hello world\");\n\n    let word = first_word(&s); // word vale 5\n\n    s.clear(); // svuota la String, che ora è \"\"\n\n    // word vale ancora 5, ma s non ha più alcun contenuto con cui\n    // usarlo sensatamente: word è ormai del tutto invalido!\n    println!(\"word = {word}, s = '{s}'\");\n}",
          "runnable": true,
          "caption": "Listing 4-8: compila senza errori, ma è un bug logico"
        },
        {
          "type": "p",
          "text": "Tenere sincronizzato l'indice con i dati è noioso e fragile; con una `second_word` (che dovrebbe restituire `(usize, usize)`) sarebbe ancora peggio: valori calcolati da dati in un certo stato, ma **per niente legati a quello stato**. La soluzione di Rust sono le **string slice**."
        },
        {
          "type": "p",
          "text": "**String slice.** Una string slice è un **riferimento a una sequenza contigua di elementi di una `String`**:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s = String::from(\"hello world\");\n\n    let hello = &s[0..5];\n    let world = &s[6..11];\n    println!(\"{hello}|{world}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "Si crea con un intervallo tra parentesi quadre `[inizio..fine]`: `inizio` è la **prima posizione** inclusa, `fine` è **una oltre l'ultima**. Internamente la slice memorizza **la posizione di partenza e la lunghezza** (`fine - inizio`). `world` è quindi una slice con un puntatore al byte di indice 6 di `s` e lunghezza 5."
        },
        {
          "type": "code",
          "code": "world                s                         HEAP\n+-----+----+         +----------+----+         +----+-----+\n| ptr | ──────┐      | ptr      | ─────────────► |  0 | 'h' |\n| len |  5 |  │      | len      | 11 |         | …  |  …  |\n+-----+----+  │      | capacity | 11 |         |  5 | ' ' |\n              │      +----------+----+         |  6 | 'w' | ◄─┐\n              │                                | …  |  …  |   │\n              │                                | 10 | 'd' |   │\n              │                                +----+-----+   │\n              └───────────────────────────────────────────────┘",
          "caption": "Figura 4-7 (schema): una string slice che si riferisce a parte di una String"
        },
        {
          "type": "p",
          "text": "Con la sintassi `..` puoi omettere gli estremi:"
        },
        {
          "type": "table",
          "head": [
            "Forma lunga",
            "Forma breve",
            "Significato"
          ],
          "rows": [
            [
              "`&s[0..2]`",
              "`&s[..2]`",
              "dall'inizio (escluso il 2)"
            ],
            [
              "`&s[3..len]`",
              "`&s[3..]`",
              "fino alla fine"
            ],
            [
              "`&s[0..len]`",
              "`&s[..]`",
              "l'intera stringa"
            ]
          ]
        },
        {
          "type": "warn",
          "text": "Gli indici di una string slice devono cadere su **confini di carattere UTF-8 validi**. Se crei una slice a metà di un carattere multibyte (es. una lettera accentata, che in UTF-8 occupa 2 byte), il programma **termina con un errore** a runtime."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let s = String::from(\"caffè\");\n    // \"caff\" occupa i byte 0..4, \"è\" i byte 4..6\n    let ok = &s[0..4];\n    println!(\"{ok}\");\n    let ko = &s[0..5]; // panic: il byte 5 è a metà di 'è'\n    println!(\"{ko}\");\n}",
          "runnable": true,
          "caption": "Compila, ma va in panic: byte index 5 is not a char boundary"
        },
        {
          "type": "p",
          "text": "Riscriviamo `first_word` restituendo una slice. Il tipo «string slice» si scrive **`&str`**:"
        },
        {
          "type": "code",
          "code": "fn first_word(s: &String) -> &str {\n    let bytes = s.as_bytes();\n\n    for (i, &item) in bytes.iter().enumerate() {\n        if item == b' ' {\n            return &s[0..i];\n        }\n    }\n\n    &s[..]\n}\n\nfn main() {\n    let s = String::from(\"hello world\");\n    println!(\"{}\", first_word(&s));\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "Ora otteniamo **un unico valore legato ai dati sottostanti**: un riferimento al punto di partenza e il numero di elementi. Lo stesso funzionerebbe per `second_word(s: &String) -> &str`. E soprattutto il compilatore **garantisce che i riferimenti nella `String` restino validi**. Il bug del Listing 4-8 ora diventa un errore di compilazione:"
        },
        {
          "type": "code",
          "code": "fn first_word(s: &String) -> &str {\n    let bytes = s.as_bytes();\n    for (i, &item) in bytes.iter().enumerate() {\n        if item == b' ' {\n            return &s[0..i];\n        }\n    }\n    &s[..]\n}\n\nfn main() {\n    let mut s = String::from(\"hello world\");\n\n    let word = first_word(&s);\n\n    s.clear(); // errore!\n\n    println!(\"the first word is: {word}\");\n}",
          "compileError": true,
          "caption": "Non compila: error[E0502]: cannot borrow `s` as mutable because it is also borrowed as immutable"
        },
        {
          "type": "p",
          "text": "Per le regole del borrowing, se esiste un riferimento immutabile non si può prenderne uno mutabile. `clear` deve troncare la `String`, quindi ha bisogno di un **riferimento mutabile**; il `println!` successivo usa `word`, quindi il riferimento immutabile è **ancora attivo**. I due non possono coesistere e la compilazione fallisce. Rust ha reso l'API più facile da usare **e** ha eliminato un'intera classe di errori a compile time."
        },
        {
          "type": "p",
          "text": "**I letterali stringa sono slice.** Ora possiamo capire davvero i letterali: in `let s = \"Hello, world!\";` il tipo di `s` è **`&str`**, una slice che punta a quel punto preciso dell'eseguibile. Ecco perché i letterali sono immutabili: `&str` è un **riferimento immutabile**."
        },
        {
          "type": "p",
          "text": "**String slice come parametri.** Un Rustacean esperto scriverebbe la firma `fn first_word(s: &str) -> &str` invece di `fn first_word(s: &String) -> &str`, perché così la stessa funzione accetta **sia `&String` sia `&str`**:"
        },
        {
          "type": "code",
          "code": "fn first_word(s: &str) -> &str {\n    let bytes = s.as_bytes();\n\n    for (i, &item) in bytes.iter().enumerate() {\n        if item == b' ' {\n            return &s[0..i];\n        }\n    }\n\n    &s[..]\n}\n\nfn main() {\n    let my_string = String::from(\"hello world\");\n\n    // first_word funziona su slice di String, parziali o intere\n    let word = first_word(&my_string[0..6]);\n    let word = first_word(&my_string[..]);\n    // ...e su riferimenti a String, equivalenti a slice intere\n    let word = first_word(&my_string);\n\n    let my_string_literal = \"hello world\";\n\n    // first_word funziona su slice di letterali, parziali o intere\n    let word = first_word(&my_string_literal[0..6]);\n    let word = first_word(&my_string_literal[..]);\n\n    // i letterali SONO già string slice: funziona anche senza sintassi di slice\n    let word = first_word(my_string_literal);\n    println!(\"{word}\");\n}",
          "runnable": true,
          "caption": "Listing 4-9: usare &str come tipo del parametro"
        },
        {
          "type": "p",
          "text": "Se hai una string slice la passi direttamente; se hai una `String` puoi passare una sua slice o un riferimento alla `String`. Questa flessibilità sfrutta le **deref coercion** (capitolo 15). Prendere `&str` invece di `&String` rende l'API **più generale senza perdere funzionalità**."
        },
        {
          "type": "tip",
          "text": "Regola pratica: per un parametro stringa di sola lettura usa `&str`. Usa `String` solo se la funzione deve **possedere** la stringa (ad esempio per conservarla), e `&mut String` se deve modificarla."
        },
        {
          "type": "p",
          "text": "**Altre slice.** Le string slice sono specifiche per le stringhe, ma esiste un tipo slice più generale. Così come ci si riferisce a parte di una stringa, ci si può riferire a parte di un array:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let a = [1, 2, 3, 4, 5];\n\n    let slice = &a[1..3];\n\n    assert_eq!(slice, &[2, 3]);\n    println!(\"{slice:?}, len = {}\", slice.len());\n}",
          "runnable": true,
          "caption": "Una slice di tipo &[i32]"
        },
        {
          "type": "p",
          "text": "Questa slice ha tipo **`&[i32]`** e funziona come le string slice: memorizza un riferimento al primo elemento e una lunghezza. La userai con molte altre collezioni, come i vettori del capitolo 8."
        },
        {
          "type": "table",
          "head": [
            "Tipo",
            "Cos'è",
            "Possiede i dati?"
          ],
          "rows": [
            [
              "`String`",
              "Testo UTF-8 sullo heap, ridimensionabile (ptr + len + capacity)",
              "Sì"
            ],
            [
              "`&String`",
              "Riferimento a una `String`",
              "No"
            ],
            [
              "`&str`",
              "String slice: ptr + len su una parte di testo (di una `String` o dell'eseguibile)",
              "No"
            ],
            [
              "`[i32; 5]`",
              "Array di lunghezza fissa",
              "Sì"
            ],
            [
              "`&[i32]`",
              "Slice: ptr + len su una parte di un array (o altra collezione)",
              "No"
            ]
          ]
        },
        {
          "type": "p",
          "text": "**Riepilogo del capitolo.** Ownership, borrowing e slice garantiscono la sicurezza della memoria **a compile time**. Rust ti dà il controllo sull'uso della memoria come gli altri linguaggi di sistema, ma poiché l'owner ripulisce automaticamente i dati quando esce dallo scope, non devi scrivere e fare il debug di codice extra per ottenere quel controllo. L'ownership influenza moltissime altre parti di Rust: la ritroverai in tutto il resto del libro."
        }
      ]
    }
  ],
  "keyPoints": [
    "Tre regole: ogni valore ha un owner; un solo owner alla volta; quando l'owner esce dallo scope il valore viene droppato.",
    "Lo stack contiene dati di dimensione fissa e nota (LIFO, veloce); lo heap dati di dimensione ignota o variabile (allocazione tramite puntatore).",
    "Lo scopo principale dell'ownership è gestire i dati sullo heap.",
    "Una `String` è ptr + len + capacity sullo stack, con i caratteri sullo heap.",
    "`let s2 = s1;` con un tipo non-Copy è un **move**: s1 diventa invalida (E0382 se la usi), così si evita il double free.",
    "Rust non fa mai copie profonde automatiche: le copie implicite sono sempre economiche; `clone()` è la copia profonda esplicita.",
    "Riassegnare una variabile fa il drop immediato del valore precedente.",
    "I tipi `Copy` (interi, float, `bool`, `char`, tuple di soli Copy) vengono copiati invece che spostati; un tipo con `Drop` non può essere `Copy`.",
    "Passare a una funzione o restituire da una funzione sposta o copia, esattamente come un'assegnazione.",
    "`&T` prende in prestito senza ownership; i riferimenti sono immutabili per default; `&mut T` permette di modificare.",
    "In ogni momento: un solo `&mut` **oppure** quanti `&` vuoi (E0499, E0502). Questo previene le data race a compile time.",
    "Lo scope di un riferimento va dalla sua creazione al suo **ultimo uso** (NLL), non alla fine del blocco.",
    "I riferimenti devono essere sempre validi: niente dangling references (E0106 se restituisci un riferimento a una variabile locale).",
    "Una slice (`&str`, `&[T]`) è un riferimento a una sequenza contigua: puntatore + lunghezza, senza ownership.",
    "`&s[a..b]` include `a`, esclude `b`; gli indici devono cadere su confini di carattere UTF-8.",
    "I letterali stringa sono `&str`; per i parametri di sola lettura preferisci `&str` a `&String`."
  ],
  "exercises": [
    {
      "title": "Caccia al move",
      "text": "Scrivi un programma con una funzione `fn consuma(s: String)` e una `fn leggi(s: &String)`. In `main` crea una `String`, chiama `leggi` due volte e poi `consuma`. Prova ad aggiungere un `println!` della stringa dopo `consuma` e leggi attentamente l'errore E0382: individua le tre righe che il compilatore indica. Poi correggi in due modi diversi (riordinando le chiamate, oppure con `clone()`) e spiega in un commento quale preferisci e perché.",
      "hint": "L'errore indica dove il valore nasce, dove viene spostato («value moved here») e dove viene usato dopo il move."
    },
    {
      "title": "Borrow checker allo specchio",
      "text": "Partendo da `let mut s = String::from(\"ciao\");` scrivi quattro piccoli programmi: (a) due `&s` e una stampa — compila; (b) due `&mut s` usati entrambi — E0499; (c) un `&s` usato dopo un `&mut s` — E0502; (d) lo stesso codice di (c) riordinato in modo che compili. Annota per ognuno dove inizia e dove finisce lo scope di ogni riferimento.",
      "hint": "Lo scope di un riferimento termina all'ultimo uso: nel caso (d) sposta l'ultimo uso del riferimento immutabile prima della creazione di quello mutabile."
    },
    {
      "title": "second_word con le slice",
      "text": "Implementa `fn second_word(s: &str) -> &str` che restituisce la seconda parola (stringa vuota se non c'è). Testala con una `String`, con un letterale e con una slice parziale. Poi verifica che chiamare `s.clear()` mentre il risultato è ancora in uso dia un errore di compilazione.",
      "hint": "Scorri i byte con `as_bytes().iter().enumerate()` ricordando la posizione del primo spazio; restituisci `&s[inizio..fine]`."
    },
    {
      "title": "Somma di una slice",
      "text": "Scrivi `fn somma(valori: &[i32]) -> i32` che somma gli elementi con un ciclo `for`. Chiamala con un intero array `&a`, con `&a[1..4]` e con `&a[..0]` (slice vuota). Cosa restituisce nell'ultimo caso? Perché la funzione non ha bisogno dell'ownership dell'array?",
      "hint": "Scorrendo una slice con `for v in valori` ottieni riferimenti `&i32`: puoi sommarli con `totale += v` oppure dereferenziare con `*v`."
    }
  ],
  "quiz": [
    {
      "q": "Quali sono le tre regole dell'ownership?",
      "options": [
        "Ogni valore ha un owner; può esserci un solo owner alla volta; quando l'owner esce dallo scope il valore viene droppato",
        "Ogni variabile è immutabile; ogni riferimento è mutabile; ogni valore è copiato",
        "Ogni valore sta sullo heap; il GC lo libera; i riferimenti contano gli owner",
        "Ogni valore ha al massimo due owner; uno mutabile e uno immutabile; il drop è manuale"
      ],
      "answer": 0,
      "explain": "Sono le regole su cui si basa tutto il capitolo. Non c'è garbage collector e non c'è free manuale: il drop avviene automaticamente quando l'(unico) owner esce dallo scope.",
      "section": "4.1"
    },
    {
      "q": "Quali dati DEVONO stare sullo heap invece che sullo stack?",
      "options": [
        "Tutti gli interi",
        "I dati la cui dimensione è sconosciuta a compile time o può cambiare",
        "Le variabili locali delle funzioni",
        "Tutti i dati immutabili"
      ],
      "answer": 1,
      "explain": "Tutto ciò che sta sullo stack deve avere dimensione nota e fissa. Il testo di una `String`, che può crescere, va sullo heap; sullo stack resta solo la parte fissa (puntatore, lunghezza, capacità).",
      "section": "4.1"
    },
    {
      "q": "Perché fare push sullo stack è più veloce che allocare sullo heap?",
      "options": [
        "Perché lo stack è in una memoria fisica diversa e più veloce",
        "Perché sullo stack il posto per i nuovi dati è sempre in cima, mentre sullo heap l'allocatore deve cercare uno spazio libero e fare contabilità",
        "Perché lo heap è gestito dal sistema operativo a ogni accesso",
        "Perché lo stack non ha limiti di dimensione"
      ],
      "answer": 1,
      "explain": "L'allocatore dello heap deve trovare uno spazio abbastanza grande e preparare le allocazioni successive. Anche l'accesso è più lento sullo heap, perché bisogna seguire un puntatore e il processore lavora meglio su dati vicini tra loro.",
      "section": "4.1"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn main() {\n    let s1 = String::from(\"hello\");\n    let s2 = s1;\n    println!(\"{s1}, world!\");\n}",
      "options": [
        "Sì, stampa hello, world!",
        "No: E0382 borrow of moved value: `s1`",
        "No: E0499",
        "Sì, perché s2 è una copia di s1"
      ],
      "answer": 1,
      "explain": "`String` non implementa `Copy`: `let s2 = s1;` sposta il valore e s1 diventa invalida. Così, a fine scope, solo s2 libererà la memoria (niente double free). Se ti servono entrambe usa `let s2 = s1.clone();`.",
      "section": "4.1"
    },
    {
      "q": "Cosa viene copiato concretamente con `let s2 = s1;` se s1 è una `String`?",
      "options": [
        "Tutti i caratteri sullo heap",
        "Solo puntatore, lunghezza e capacità (sullo stack), e s1 viene invalidata",
        "Nulla: s2 diventa un alias di s1 ed entrambe restano valide",
        "Solo il puntatore"
      ],
      "answer": 1,
      "explain": "Si copiano le tre parti sullo stack ma non i dati sullo heap; poiché s1 viene invalidata non è una shallow copy ma un **move**. Rust non fa mai automaticamente copie profonde.",
      "section": "4.1"
    },
    {
      "q": "Cosa sarebbe il «double free» che il move previene?",
      "options": [
        "Allocare due volte la stessa memoria",
        "Liberare due volte la stessa memoria quando due variabili che puntano agli stessi dati escono dallo scope",
        "Copiare due volte i dati sullo heap",
        "Avere due riferimenti mutabili"
      ],
      "answer": 1,
      "explain": "Se s1 e s2 fossero entrambe valide e puntassero allo stesso buffer, a fine scope entrambe chiamerebbero `drop` sulla stessa memoria: corruzione della memoria e possibili vulnerabilità. Invalidando s1, Rust garantisce un solo owner e una sola free.",
      "section": "4.1"
    },
    {
      "q": "Questo codice compila? Se sì, cosa stampa?",
      "code": "fn main() {\n    let x = 5;\n    let y = x;\n    println!(\"x = {x}, y = {y}\");\n}",
      "options": [
        "Non compila: E0382, x è stata spostata",
        "Compila e stampa x = 5, y = 5",
        "Compila ma x vale 0",
        "Non compila: serve x.clone()"
      ],
      "answer": 1,
      "explain": "`i32` implementa `Copy`: sta interamente sullo stack e copiarlo costa pochissimo, quindi l'assegnazione copia invece di spostare e x resta valida.",
      "section": "4.1"
    },
    {
      "q": "Quali di questi tipi implementano `Copy`? (più risposte)",
      "options": [
        "`u32`",
        "`String`",
        "`(i32, char)`",
        "`(i32, String)`",
        "`bool`",
        "`f64`"
      ],
      "answer": [
        0,
        2,
        4,
        5
      ],
      "multi": true,
      "explain": "Interi, `bool`, float e `char` sono `Copy`, e una tupla è `Copy` solo se lo sono tutti i suoi elementi: `(i32, char)` sì, `(i32, String)` no. `String` richiede un'allocazione sullo heap, quindi non può essere `Copy`.",
      "section": "4.1"
    },
    {
      "q": "Perché un tipo che implementa `Drop` non può essere anche `Copy`?",
      "options": [
        "Perché `Drop` e `Copy` hanno metodi con lo stesso nome",
        "Perché se un tipo richiede un'azione speciale quando esce dallo scope, copiarlo bit a bit duplicherebbe quella responsabilità (es. liberare due volte una risorsa)",
        "Perché `Copy` funziona solo sullo heap",
        "In realtà può, basta annotarlo"
      ],
      "answer": 1,
      "explain": "Il libro lo dice esplicitamente: se un tipo (o una sua parte) implementa `Drop`, annotarlo con `Copy` dà un errore di compilazione. `Copy` è per semplici valori scalari; nulla che allochi o rappresenti una risorsa può esserlo.",
      "section": "4.1"
    },
    {
      "q": "Cosa succede alla `String` \"hello\" in questo codice?",
      "code": "let mut s = String::from(\"hello\");\ns = String::from(\"ahoy\");\nprintln!(\"{s}, world!\");",
      "options": [
        "Resta in memoria fino alla fine di `main`",
        "Viene droppata subito al momento della riassegnazione, perché non ha più un owner",
        "Viene concatenata con \"ahoy\"",
        "Errore: non si può riassegnare una String"
      ],
      "answer": 1,
      "explain": "Assegnando un valore completamente nuovo a una variabile esistente, Rust chiama `drop` sul valore originale e libera subito la sua memoria. Il programma stampa «ahoy, world!».",
      "section": "4.1"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn takes(s: String) {\n    println!(\"{s}\");\n}\n\nfn main() {\n    let s = String::from(\"hi\");\n    takes(s);\n    takes(s);\n}",
      "options": [
        "Sì, stampa hi due volte",
        "No: E0382 use of moved value, la prima chiamata ha spostato s nella funzione",
        "No: E0499",
        "Sì, perché `takes` restituisce l'ownership alla fine"
      ],
      "answer": 1,
      "explain": "Passare un valore a una funzione funziona come un'assegnazione: la `String` si sposta nel parametro e viene droppata alla fine di `takes`. La seconda chiamata usa un valore già spostato. Soluzione: far prendere a `takes` un `&String`/`&str`, oppure passare `s.clone()` la prima volta.",
      "section": "4.1"
    },
    {
      "q": "Cosa indica a colpo d'occhio una chiamata a `.clone()`?",
      "options": [
        "Che il valore verrà spostato",
        "Che viene eseguito codice arbitrario, potenzialmente costoso (es. copia dei dati sullo heap)",
        "Che si crea un riferimento",
        "Che il compilatore ottimizzerà la copia a costo zero"
      ],
      "answer": 1,
      "explain": "`clone` è un segnale visivo: qui succede qualcosa di diverso da una copia implicita economica. Per una `String` copia l'intero contenuto sullo heap.",
      "section": "4.1"
    },
    {
      "q": "Questo codice compila? Se sì, cosa stampa?",
      "code": "fn main() {\n    let s1 = String::from(\"hello\");\n    let len = calculate_length(&s1);\n    println!(\"{s1}: {len}\");\n}\n\nfn calculate_length(s: &String) -> usize {\n    s.len()\n}",
      "options": [
        "No: E0382, s1 è stata spostata nella funzione",
        "Sì, stampa hello: 5",
        "No: serve `&mut s1`",
        "Sì, ma s1 viene droppata alla fine di `calculate_length`"
      ],
      "answer": 1,
      "explain": "`&s1` crea un riferimento senza trasferire l'ownership (borrowing). Alla fine della funzione esce dallo scope il riferimento, non la `String`, che non viene droppata. Per leggere basta un `&`, non un `&mut`.",
      "section": "4.2"
    },
    {
      "q": "Quale errore dà questo codice?",
      "code": "fn main() {\n    let s = String::from(\"hello\");\n    change(&s);\n}\n\nfn change(some_string: &String) {\n    some_string.push_str(\", world\");\n}",
      "options": [
        "E0382",
        "E0499",
        "E0596: non si può prendere in prestito come mutabile qualcosa dietro un riferimento `&`",
        "Nessuno, compila"
      ],
      "answer": 2,
      "explain": "I riferimenti sono immutabili per default, come le variabili. Per modificare servono `let mut s`, `change(&mut s)` e il parametro `&mut String`.",
      "section": "4.2"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn main() {\n    let mut s = String::from(\"hello\");\n    let r1 = &mut s;\n    let r2 = &mut s;\n    println!(\"{r1}, {r2}\");\n}",
      "options": [
        "Sì",
        "No: E0499 cannot borrow `s` as mutable more than once at a time",
        "No: E0502",
        "No: E0596"
      ],
      "answer": 1,
      "explain": "r1 deve restare valido fino al `println!`, e nel frattempo si crea r2 sugli stessi dati: due riferimenti mutabili simultanei. È la regola che permette a Rust di prevenire le data race a compile time.",
      "section": "4.2"
    },
    {
      "q": "Questo codice compila? Se sì, cosa stampa?",
      "code": "fn main() {\n    let mut s = String::from(\"hello\");\n    let r1 = &mut s;\n    r1.push_str(\" world\");\n    let r2 = &mut s;\n    r2.push_str(\"!\");\n    println!(\"{s}\");\n}",
      "options": [
        "No: E0499, due riferimenti mutabili",
        "Sì, stampa hello world!",
        "No: E0502",
        "Sì, stampa hello!"
      ],
      "answer": 1,
      "explain": "Lo scope di un riferimento termina al suo ultimo uso. r1 viene usato l'ultima volta prima che r2 venga creato, quindi i due prestiti mutabili non si sovrappongono. Anche il `println!` finale usa `s` dopo l'ultimo uso di r2.",
      "section": "4.2"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn main() {\n    let mut s = String::from(\"hello\");\n    let r1 = &s;\n    let r2 = &s;\n    println!(\"{r1} and {r2}\");\n    let r3 = &mut s;\n    println!(\"{r3}\");\n}",
      "options": [
        "No: E0502, c'è un `&mut` mentre esistono dei `&`",
        "Sì: gli scope di r1 e r2 finiscono al loro ultimo uso, prima di r3",
        "No: E0499",
        "Sì, ma solo perché r1 e r2 escono dallo scope alla graffa"
      ],
      "answer": 1,
      "explain": "Lo scope di un riferimento va da dove è introdotto fino al suo ultimo uso (comportamento noto come NLL, Non-Lexical Lifetimes). r1 e r2 non sono più usati dopo il primo `println!`, quindi non si sovrappongono con r3.",
      "section": "4.2"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn main() {\n    let mut s = String::from(\"hello\");\n    let r1 = &s;\n    s.push_str(\" world\");\n    println!(\"{r1}\");\n}",
      "options": [
        "Sì, stampa hello world",
        "Sì, stampa hello",
        "No: E0502, `push_str` richiede un prestito mutabile mentre r1 è ancora usato dopo",
        "No: E0596"
      ],
      "answer": 2,
      "explain": "Chiamare `push_str` prende implicitamente `&mut s`. Ma r1 viene usato nel `println!` successivo, quindi il prestito immutabile è ancora attivo: conflitto. Chi tiene un `&` non si aspetta che il valore cambi sotto i suoi piedi. Spostando il `println!` prima di `push_str` compila.",
      "section": "4.2"
    },
    {
      "q": "Quali sono le tre condizioni che insieme definiscono una data race?",
      "options": [
        "Due thread, un mutex, un deadlock",
        "Due o più puntatori accedono agli stessi dati nello stesso momento; almeno uno scrive; non c'è sincronizzazione",
        "Un riferimento pendente, un double free, un overflow",
        "Due riferimenti immutabili, un ciclo infinito, una variabile globale"
      ],
      "answer": 1,
      "explain": "Le data race causano comportamento indefinito e sono difficili da diagnosticare a runtime. La regola «un solo `&mut` oppure tanti `&`» le rende impossibili: Rust rifiuta di compilare codice che ne contiene.",
      "section": "4.2"
    },
    {
      "q": "Quale errore dà questo codice, e qual è la correzione più sensata?",
      "code": "fn dangle() -> &String {\n    let s = String::from(\"hello\");\n    &s\n}\n\nfn main() {\n    let r = dangle();\n}",
      "options": [
        "E0382; usare `s.clone()`",
        "E0106 missing lifetime specifier; restituire direttamente `String` invece di `&String`",
        "E0499; usare `&mut s`",
        "Nessun errore; Rust estende la vita di s automaticamente"
      ],
      "answer": 1,
      "explain": "`s` viene droppata alla fine di `dangle`, quindi il riferimento punterebbe a memoria non valida (dangling). Il compilatore lo impedisce. Restituire la `String` sposta l'ownership al chiamante e nulla viene deallocato. Il suggerimento `&'static` non ha senso qui.",
      "section": "4.2"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn main() {\n    let r;\n    {\n        let s = String::from(\"hello\");\n        r = &s;\n    }\n    println!(\"{r}\");\n}",
      "options": [
        "Sì, stampa hello",
        "No: s esce dallo scope (e viene droppata) mentre r la riferisce ancora — il riferimento sarebbe pendente",
        "No: `let r;` senza valore non è permesso",
        "Sì, perché r prende l'ownership di s"
      ],
      "answer": 1,
      "explain": "È la seconda regola dei riferimenti: devono essere sempre validi. `s` viene droppata alla graffa di chiusura interna, ma `r` è usato dopo. L'errore è E0597 «`s` does not live long enough» (i lifetime sono approfonditi nel capitolo 10). Un riferimento non prende mai l'ownership.",
      "section": "4.2"
    },
    {
      "q": "Quale riassume correttamente le regole dei riferimenti?",
      "options": [
        "Puoi avere quanti `&mut` vuoi purché non ci siano `&`",
        "In ogni momento: o un solo riferimento mutabile o un numero qualsiasi di riferimenti immutabili; e i riferimenti devono essere sempre validi",
        "Un `&` e un `&mut` possono coesistere se sono in funzioni diverse",
        "I riferimenti sono validi fino alla fine del blocco in cui sono dichiarati, sempre"
      ],
      "answer": 1,
      "explain": "Sono le due regole del libro. L'ultima opzione è sbagliata: lo scope di un riferimento finisce al suo ultimo uso, non necessariamente alla fine del blocco.",
      "section": "4.2"
    },
    {
      "q": "Data `let s = String::from(\"hello world\");`, quanto vale `&s[6..]`?",
      "options": [
        "`\" world\"`",
        "`\"world\"`",
        "`\"hello \"`",
        "`\"w\"`"
      ],
      "answer": 1,
      "explain": "L'indice iniziale è incluso e, omettendo quello finale, si arriva alla fine della stringa: dal byte 6 (`w`) alla fine, cioè `world`. `&s[..5]` darebbe `hello`.",
      "section": "4.3"
    },
    {
      "q": "Come è rappresentata internamente una slice come `&s[6..11]`?",
      "options": [
        "Una copia dei byte da 6 a 10",
        "Un puntatore al byte di indice 6 e una lunghezza (5)",
        "Un puntatore all'inizio della String e due indici",
        "Un nuovo buffer sullo heap"
      ],
      "answer": 1,
      "explain": "La slice memorizza la posizione di partenza e la lunghezza (`fine - inizio`). Non copia nulla e non possiede i dati: è un tipo di riferimento.",
      "section": "4.3"
    },
    {
      "q": "Perché questo codice non compila?",
      "code": "fn first_word(s: &String) -> &str {\n    let bytes = s.as_bytes();\n    for (i, &item) in bytes.iter().enumerate() {\n        if item == b' ' {\n            return &s[0..i];\n        }\n    }\n    &s[..]\n}\n\nfn main() {\n    let mut s = String::from(\"hello world\");\n    let word = first_word(&s);\n    s.clear();\n    println!(\"the first word is: {word}\");\n}",
      "options": [
        "Perché `first_word` dovrebbe prendere `String`",
        "E0502: `clear` richiede un prestito mutabile mentre la slice `word` (prestito immutabile) è ancora usata nel `println!`",
        "E0382: `s` è stata spostata in `first_word`",
        "Perché non si può restituire `&str` da una funzione"
      ],
      "answer": 1,
      "explain": "La slice restituita è legata a `s`. `clear` deve troncare la String e quindi le serve `&mut s`, ma `word` è usata dopo: i due prestiti si sovrappongono. Con un indice `usize` (Listing 4-8) lo stesso bug compilava silenziosamente; con le slice diventa un errore di compilazione.",
      "section": "4.3"
    },
    {
      "q": "Qual è il tipo di `s` in `let s = \"Hello, world!\";`?",
      "options": [
        "`String`",
        "`&String`",
        "`&str`",
        "`[char; 13]`"
      ],
      "answer": 2,
      "explain": "Un letterale stringa è una string slice che punta a una zona dell'eseguibile. Essendo `&str` un riferimento immutabile, i letterali sono immutabili.",
      "section": "4.3"
    },
    {
      "q": "Perché è preferibile la firma `fn first_word(s: &str) -> &str` rispetto a `fn first_word(s: &String) -> &str`?",
      "options": [
        "Perché `&str` è più veloce da copiare",
        "Perché accetta sia `&str` (letterali e slice) sia `&String` (tramite deref coercion), senza perdere funzionalità",
        "Perché `&String` non può essere passato a funzioni",
        "Perché con `&str` la funzione prende l'ownership"
      ],
      "answer": 1,
      "explain": "Con `&str` puoi passare un letterale direttamente, una slice parziale o intera, oppure `&my_string`: la conversione da `&String` a `&str` avviene grazie alle deref coercion (capitolo 15). L'API diventa più generale.",
      "section": "4.3"
    },
    {
      "q": "Cosa succede eseguendo questo programma?",
      "code": "fn main() {\n    let s = String::from(\"caffè\");\n    let slice = &s[0..5];\n    println!(\"{slice}\");\n}",
      "options": [
        "Stampa `caffè`",
        "Stampa `caff`",
        "Compila ma va in panic: l'indice 5 cade a metà del carattere multibyte `è`",
        "Errore di compilazione E0502"
      ],
      "answer": 2,
      "explain": "`è` occupa 2 byte in UTF-8 (byte 4 e 5). Gli indici di una string slice devono cadere su confini di carattere: tagliare a metà fa terminare il programma con un errore a runtime (`byte index 5 is not a char boundary`). `&s[0..4]` darebbe `caff`, `&s[0..6]` darebbe `caffè`.",
      "section": "4.3"
    },
    {
      "q": "Qual è il tipo di `slice` in `let a = [1, 2, 3, 4, 5]; let slice = &a[1..3];` e che elementi contiene?",
      "options": [
        "`[i32; 2]` con 2 e 3",
        "`&[i32]` con 2 e 3",
        "`&[i32]` con 2, 3 e 4",
        "`&str` con \"23\""
      ],
      "answer": 1,
      "explain": "È una slice generica `&[i32]`: riferimento al primo elemento più una lunghezza. L'intervallo `1..3` include l'indice 1 ed esclude il 3, quindi contiene 2 e 3 (`assert_eq!(slice, &[2, 3])`).",
      "section": "4.3"
    },
    {
      "q": "Nel Listing 4-8 `first_word` restituisce un `usize` e poi si chiama `s.clear()`. Perché compila, e perché è comunque un problema?",
      "options": [
        "Compila perché `usize` è `Copy` e non è legato a `s`; ma l'indice resta 5 anche se la stringa ora è vuota, quindi è un bug logico",
        "Non compila: E0502",
        "Compila e non c'è alcun problema",
        "Compila perché `clear` non modifica la stringa"
      ],
      "answer": 0,
      "explain": "L'indice è un valore indipendente, quindi il compilatore non può sapere che si riferisce allo stato di `s`. Resta 5 anche dopo `clear`: usarlo per estrarre la parola sarebbe un bug. Le slice risolvono il problema legando il risultato ai dati, così il borrow checker può intervenire.",
      "section": "4.3"
    }
  ]
});
