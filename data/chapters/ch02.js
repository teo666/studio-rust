// Capitolo 02 — contenuto di studio in italiano.
// Fonte: Rust Book ufficiale (vedi data/book.js). Schema: data/chapters/SCHEMA.md
(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  "id": "ch02",
  "verifiedAgainst": {
    "rust": "1.98.0",
    "edition": "2024",
    "date": "2026-12-09"
  },
  "summary": "Un progetto pratico: il gioco dell'indovinello. Il programma genera un numero casuale tra 1 e 100 e l'utente prova a indovinarlo. Lungo la strada incontri, in versione «assaggio», quasi tutto ciò che i capitoli successivi approfondiranno: `let` e `mut`, `String`, funzioni associate, riferimenti `&mut`, `Result` ed `expect`, crate esterni e `Cargo.lock`, `match`, shadowing, `loop`/`break`/`continue`.",
  "sections": [
    {
      "id": "2",
      "title": "Programmare il gioco dell'indovinello",
      "blocks": [
        {
          "type": "p",
          "text": "Il gioco funziona così: il programma genera un intero casuale tra 1 e 100, chiede al giocatore un tentativo, dice se il tentativo è troppo basso o troppo alto e, se è giusto, stampa un messaggio di congratulazioni ed esce. Si parte con `cargo new guessing_game` e `cd guessing_game`; il `Cargo.toml` generato ha `edition = \"2024\"` e una sezione `[dependencies]` vuota, e `cargo run` stampa il solito `Hello, world!`. `cargo run` è perfetto per iterare velocemente: si prova ogni passo prima di passare al successivo."
        },
        {
          "type": "p",
          "text": "**1. Leggere l'input dell'utente.** Il primo pezzo del gioco chiede un tentativo e lo ristampa:"
        },
        {
          "type": "code",
          "code": "use std::io;\n\nfn main() {\n    println!(\"Guess the number!\");\n\n    println!(\"Please input your guess.\");\n\n    let mut guess = String::new();\n\n    io::stdin()\n        .read_line(&mut guess)\n        .expect(\"Failed to read line\");\n\n    println!(\"You guessed: {guess}\");\n}",
          "runnable": true,
          "caption": "Listing 2-1: leggere un tentativo dall'utente e stamparlo"
        },
        {
          "type": "p",
          "text": "`use std::io;` porta nello scope la libreria di input/output `io`, che fa parte della **libreria standard** (`std`). Rust porta automaticamente in ogni programma un piccolo insieme di elementi della libreria standard, chiamato **prelude**; tutto ciò che non sta nel prelude va importato esplicitamente con `use`. Senza `use std::io;` avremmo comunque potuto scrivere il percorso completo `std::io::stdin()`."
        },
        {
          "type": "p",
          "text": "**2. Variabili e mutabilità.** `let` crea una variabile. In Rust le variabili sono **immutabili per default**: una volta assegnato un valore, non cambia. Per renderle modificabili si aggiunge `mut` (il commento `//` dura fino a fine riga)."
        },
        {
          "type": "code",
          "code": "let apples = 5; // immutabile\nlet mut bananas = 5; // mutabile"
        },
        {
          "type": "p",
          "text": "`let mut guess = String::new();` crea quindi una variabile mutabile legata a una nuova `String` vuota. `String` è il tipo stringa della libreria standard: testo **ridimensionabile e codificato in UTF-8**. La sintassi `::` in `String::new` indica che `new` è una **funzione associata** al tipo `String`, cioè una funzione implementata sul tipo stesso (non su un'istanza). `new` è un nome comunissimo per le funzioni che creano un nuovo valore di qualche tipo."
        },
        {
          "type": "p",
          "text": "**3. Ricevere l'input.** `io::stdin()` restituisce un'istanza di `std::io::Stdin`, un handle all'input standard del terminale. Su di esso chiamiamo il **metodo** `read_line(&mut guess)`: prende quello che l'utente digita e lo **aggiunge in coda** alla stringa (senza sovrascriverne il contenuto). Per questo la stringa deve essere mutabile."
        },
        {
          "type": "p",
          "text": "Il `&` indica un **riferimento** (*reference*): permette a più parti del codice di accedere allo stesso dato senza copiarlo in memoria più volte. Come le variabili, anche i riferimenti sono immutabili per default: per questo si scrive `&mut guess` e non `&guess`. Il capitolo 4 spiega i riferimenti in dettaglio."
        },
        {
          "type": "tip",
          "text": "La catena `io::stdin().read_line(&mut guess).expect(...)` è una sola riga logica. Spezzarla su più righe quando chiami metodi con la sintassi `.metodo()` la rende molto più leggibile."
        },
        {
          "type": "p",
          "text": "**4. Gestire il possibile fallimento con `Result`.** `read_line` restituisce anche un valore di tipo **`Result`**. `Result` è un **enum** (enumerazione): un tipo che può trovarsi in uno di più stati possibili, chiamati **varianti**. Le varianti di `Result` sono `Ok` (operazione riuscita, contiene il valore prodotto) ed `Err` (operazione fallita, contiene informazioni sul perché)."
        },
        {
          "type": "p",
          "text": "I valori di `Result` hanno metodi, tra cui **`expect`**: se il `Result` è `Err`, `expect` fa **terminare il programma** (crash) mostrando il messaggio passato; se è `Ok`, estrae e restituisce il valore contenuto (qui, il numero di byte letti). Se non chiami `expect`, il programma compila ma ottieni un warning:"
        },
        {
          "type": "code",
          "code": "warning: unused `Result` that must be used\n  --> src/main.rs:10:5\n   |\n10 |     io::stdin().read_line(&mut guess);\n   |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n   |\n   = note: this `Result` may be an `Err` variant, which should be handled",
          "caption": "Il warning se ignori il Result di read_line"
        },
        {
          "type": "p",
          "text": "Rust ti avvisa che non hai gestito un possibile errore. Il modo giusto per eliminare il warning è scrivere codice di gestione degli errori (capitolo 9); qui vogliamo semplicemente che il programma si fermi in caso di problemi, quindi `expect` va bene."
        },
        {
          "type": "p",
          "text": "**5. Segnaposto in `println!`.** Le graffe `{}` sono segnaposto («piccole chele di granchio che tengono fermo un valore»). Il nome di una variabile può stare dentro le graffe; per stampare il risultato di un'espressione si lasciano le graffe vuote e si elencano le espressioni dopo la stringa di formato, separate da virgole, nello stesso ordine."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let x = 5;\n    let y = 10;\n\n    println!(\"x = {x} and y + 2 = {}\", y + 2);\n}",
          "runnable": true,
          "caption": "Stampa: x = 5 and y + 2 = 12"
        },
        {
          "type": "p",
          "text": "**6. Generare un numero segreto con un crate.** La libreria standard non include (ancora) la generazione di numeri casuali, ma il team di Rust fornisce il crate **`rand`**. Un **crate** è una collezione di file sorgente Rust. Il nostro progetto è un **crate binario** (un eseguibile); `rand` è un **crate libreria**, cioè codice pensato per essere usato da altri programmi e che non può essere eseguito da solo."
        },
        {
          "type": "code",
          "code": "[dependencies]\nrand = \"0.10.1\"",
          "caption": "Cargo.toml: aggiungere rand come dipendenza"
        },
        {
          "type": "p",
          "text": "Cargo capisce il **Semantic Versioning** (SemVer). Lo specificatore `0.10.1` è un'abbreviazione di `^0.10.1`: **qualunque versione almeno 0.10.1 ma inferiore a 0.11.0**. Cargo considera queste versioni compatibili con l'API della 0.10.1; dalla 0.11.0 in su non c'è garanzia che l'API sia la stessa."
        },
        {
          "type": "p",
          "text": "Al successivo `cargo build` Cargo aggiorna il **registry** (una copia dei dati di **crates.io**, dove la comunità Rust pubblica i propri progetti open source), scarica `rand` e anche i crate da cui `rand` dipende, li compila e poi compila il progetto. Se rilanci subito `cargo build` senza cambiare nulla, vedi solo la riga `Finished`; se modifichi solo `src/main.rs`, Cargo ricompila solo il tuo crate e riusa le dipendenze già compilate."
        },
        {
          "type": "p",
          "text": "**Build riproducibili con `Cargo.lock`.** La prima volta che compili, Cargo calcola le versioni delle dipendenze compatibili con i criteri e le scrive in `Cargo.lock`. Nelle build successive usa quelle versioni invece di ricalcolarle: se domani esce `rand 0.10.2` con una regressione, il tuo progetto resta su 0.10.1 finché non decidi tu di aggiornare. Per questo `Cargo.lock` di solito si mette sotto controllo di versione insieme al codice."
        },
        {
          "type": "p",
          "text": "**Aggiornare un crate.** `cargo update` ignora `Cargo.lock`, trova le versioni più recenti che rispettano `Cargo.toml` e le scrive nel lock. Con `0.10.1` nel `Cargo.toml` cercherà solo versioni ≥ 0.10.1 e < 0.11.0: se esistessero 0.10.2 e 0.999.0, passerebbe a 0.10.2 e ignorerebbe 0.999.0. Per usare la serie 0.999 dovresti modificare `Cargo.toml` (`rand = \"0.999.0\"`)."
        },
        {
          "type": "code",
          "code": "use std::io;\n\nuse rand::prelude::*;\n\nfn main() {\n    println!(\"Guess the number!\");\n\n    let secret_number = rand::rng().random_range(1..=100);\n\n    println!(\"The secret number is: {secret_number}\");\n\n    println!(\"Please input your guess.\");\n\n    let mut guess = String::new();\n\n    io::stdin()\n        .read_line(&mut guess)\n        .expect(\"Failed to read line\");\n\n    println!(\"You guessed: {guess}\");\n}",
          "caption": "Listing 2-3: generare il numero segreto (richiede il crate rand 0.10, non gira sul Playground senza dipendenze)"
        },
        {
          "type": "p",
          "text": "`use rand::prelude::*;` porta nello scope il modulo `prelude` di `rand`, che contiene le parti più usate del crate. `rand::rng()` restituisce il generatore di numeri casuali che useremo: **locale al thread corrente e inizializzato (seeded) dal sistema operativo**. Su di esso chiamiamo `random_range`, un metodo definito dal trait `RngExt` incluso in `rand::prelude`. `random_range` accetta un'espressione di intervallo: la forma `inizio..=fine` è **inclusiva su entrambi gli estremi**, quindi `1..=100` produce numeri da 1 a 100."
        },
        {
          "type": "tip",
          "text": "Non puoi sapere a memoria cosa importare e quali metodi usare di un crate: ogni crate ha la sua documentazione. `cargo doc --open` compila in locale la documentazione di tutte le tue dipendenze e la apre nel browser."
        },
        {
          "type": "warn",
          "text": "Il libro raccomanda di usare esattamente `rand = \"0.10.1\"`: versioni future di `rand` (dalla 0.11 in poi) potrebbero avere un'API diversa e gli esempi del capitolo potrebbero non compilare. Qualunque versione della serie 0.10 va bene."
        },
        {
          "type": "p",
          "text": "**7. Confrontare il tentativo con il numero segreto.** Si importa `std::cmp::Ordering`, un altro enum con le varianti `Less`, `Greater` ed `Equal`: i tre esiti possibili di un confronto. Il metodo `cmp` confronta due valori (qualunque cosa sia confrontabile), prende un **riferimento** all'altro valore e restituisce una variante di `Ordering`. Un'espressione **`match`** decide cosa fare in base alla variante."
        },
        {
          "type": "code",
          "code": "match guess.cmp(&secret_number) {\n    Ordering::Less => println!(\"Too small!\"),\n    Ordering::Greater => println!(\"Too big!\"),\n    Ordering::Equal => println!(\"You win!\"),\n}"
        },
        {
          "type": "p",
          "text": "Un `match` è fatto di **rami** (*arms*): ogni ramo ha un **pattern** e il codice da eseguire se il valore corrisponde. Rust prova i pattern **in ordine** e si ferma al primo che corrisponde. Se l'utente ha scritto 50 e il segreto è 38, `cmp` restituisce `Ordering::Greater`: il primo ramo non corrisponde, il secondo sì, viene stampato `Too big!` e il terzo non viene nemmeno guardato. Pattern e `match` sono trattati nei capitoli 6 e 19."
        },
        {
          "type": "p",
          "text": "Però a questo punto il codice **non compila**:"
        },
        {
          "type": "code",
          "code": "error[E0308]: mismatched types\n  --> src/main.rs:23:21\n   |\n23 |     match guess.cmp(&secret_number) {\n   |                 --- ^^^^^^^^^^^^^^ expected `&String`, found `&{integer}`",
          "caption": "Non si può confrontare una String con un numero"
        },
        {
          "type": "p",
          "text": "Rust ha un sistema di tipi **forte e statico**, ma anche l'**inferenza di tipo**: da `String::new()` ha dedotto che `guess` è una `String` senza che lo scrivessimo. `secret_number` invece è un numero; salvo indicazioni diverse, Rust usa per default `i32`. Non si può confrontare una stringa con un numero: bisogna convertire l'input."
        },
        {
          "type": "code",
          "code": "let guess: u32 = guess.trim().parse().expect(\"Please type a number!\");"
        },
        {
          "type": "p",
          "text": "Questa riga introduce molte idee:"
        },
        {
          "type": "list",
          "items": [
            "**Shadowing**: dichiariamo una *nuova* variabile `guess` che oscura (*shadows*) la precedente. Così possiamo riusare il nome invece di inventare `guess_str` e `guess`; è tipico quando si converte un valore da un tipo a un altro (dettagli nel capitolo 3).",
            "`trim()` elimina gli spazi bianchi all'inizio e alla fine. È indispensabile: premendo Invio, `read_line` aggiunge un a capo, quindi se l'utente scrive `5` la stringa è `5\\n` (su Windows `5\\r\\n`). `trim` lo rimuove.",
            "`parse()` converte una stringa in un altro tipo. Con l'annotazione `: u32` diciamo a Rust il tipo esatto desiderato: `u32` è un intero senza segno a 32 bit, una buona scelta per un piccolo numero positivo.",
            "Grazie all'annotazione `u32` e al confronto, Rust **inferisce** che anche `secret_number` è `u32`: ora il confronto è tra due valori dello stesso tipo.",
            "`parse` può fallire (pensa a `A👍%`), quindi restituisce un `Result`: lo gestiamo di nuovo con `expect`, che fa crashare il programma se la conversione non riesce."
          ]
        },
        {
          "type": "p",
          "text": "**8. Più tentativi con `loop`.** La parola chiave `loop` crea un **ciclo infinito**. Spostando nel ciclo tutto, dalla richiesta del tentativo in poi, il giocatore può riprovare all'infinito. Problema: non si può più uscire (se non con ctrl-C, oppure scrivendo qualcosa che non è un numero, che fa andare in panic `expect`). Si aggiunge allora un **`break`** nel ramo vincente:"
        },
        {
          "type": "code",
          "code": "Ordering::Equal => {\n    println!(\"You win!\");\n    break;\n}"
        },
        {
          "type": "p",
          "text": "Uscire dal ciclo qui significa anche uscire dal programma, perché il `loop` è l'ultima parte di `main`."
        },
        {
          "type": "p",
          "text": "**9. Gestire l'input non valido.** Invece di far crashare il gioco quando l'utente scrive qualcosa che non è un numero, sostituiamo `expect` con un `match` sul `Result` restituito da `parse`:"
        },
        {
          "type": "code",
          "code": "let guess: u32 = match guess.trim().parse() {\n    Ok(num) => num,\n    Err(_) => continue,\n};",
          "caption": "Listing 2-5: ignorare un input non numerico e chiedere un nuovo tentativo"
        },
        {
          "type": "p",
          "text": "Se `parse` riesce, restituisce `Ok` con il numero dentro: il primo ramo corrisponde e il `match` produce `num`, che finisce nella nuova variabile `guess`. Se fallisce, restituisce `Err`: non corrisponde a `Ok(num)` ma corrisponde a `Err(_)`. L'underscore `_` è un valore **catch-all**: qui significa «qualunque `Err`, indipendentemente dall'informazione che contiene». Il ramo esegue `continue`, che passa alla **prossima iterazione** del ciclo. Si passa così dal *crashare* in caso di errore al *gestire* l'errore."
        },
        {
          "type": "p",
          "text": "Ecco il gioco completo (Listing 2-6, che usa `rand`). Sotto trovi anche una variante che puoi eseguire sul Playground senza dipendenze, con il numero segreto fisso e i tentativi simulati da un array."
        },
        {
          "type": "code",
          "code": "use std::cmp::Ordering;\nuse std::io;\n\nuse rand::prelude::*;\n\nfn main() {\n    println!(\"Guess the number!\");\n\n    let secret_number = rand::rng().random_range(1..=100);\n\n    loop {\n        println!(\"Please input your guess.\");\n\n        let mut guess = String::new();\n\n        io::stdin()\n            .read_line(&mut guess)\n            .expect(\"Failed to read line\");\n\n        let guess: u32 = match guess.trim().parse() {\n            Ok(num) => num,\n            Err(_) => continue,\n        };\n\n        println!(\"You guessed: {guess}\");\n\n        match guess.cmp(&secret_number) {\n            Ordering::Less => println!(\"Too small!\"),\n            Ordering::Greater => println!(\"Too big!\"),\n            Ordering::Equal => {\n                println!(\"You win!\");\n                break;\n            }\n        }\n    }\n}",
          "caption": "Listing 2-6: il gioco completo (richiede rand 0.10)"
        },
        {
          "type": "code",
          "code": "use std::cmp::Ordering;\n\nfn main() {\n    let secret_number: u32 = 42;\n    // Tentativi simulati, come se l'utente li avesse digitati (con l'a capo finale)\n    let inputs = [\"50\\n\", \"  10 \\n\", \"ciao\\n\", \"42\\n\"];\n\n    for input in inputs {\n        let guess: u32 = match input.trim().parse() {\n            Ok(num) => num,\n            Err(_) => {\n                println!(\"Non è un numero, riprova\");\n                continue;\n            }\n        };\n\n        println!(\"You guessed: {guess}\");\n\n        match guess.cmp(&secret_number) {\n            Ordering::Less => println!(\"Too small!\"),\n            Ordering::Greater => println!(\"Too big!\"),\n            Ordering::Equal => {\n                println!(\"You win!\");\n                break;\n            }\n        }\n    }\n}",
          "runnable": true,
          "caption": "Variante eseguibile senza crate esterni"
        },
        {
          "type": "table",
          "head": [
            "Concetto incontrato",
            "Dove viene approfondito"
          ],
          "rows": [
            [
              "`let`, `mut`, shadowing, tipi interi",
              "Capitolo 3"
            ],
            [
              "Riferimenti `&` e `&mut`",
              "Capitolo 4"
            ],
            [
              "Metodi e funzioni associate",
              "Capitolo 5"
            ],
            [
              "Enum (`Result`, `Ordering`) e `match`",
              "Capitolo 6"
            ],
            [
              "Gestione degli errori (`Result`, `expect`, panic)",
              "Capitolo 9"
            ],
            [
              "Cargo e crates.io",
              "Capitolo 14"
            ]
          ]
        }
      ]
    }
  ],
  "keyPoints": [
    "Il prelude porta automaticamente alcuni elementi della libreria standard; il resto si importa con `use`.",
    "Le variabili sono immutabili per default; `mut` le rende modificabili.",
    "`Tipo::funzione` chiama una funzione associata (es. `String::new`).",
    "`read_line(&mut s)` aggiunge l'input in coda alla stringa: serve un riferimento mutabile.",
    "`Result` è un enum con varianti `Ok` ed `Err`; `expect` estrae il valore di `Ok` o fa crashare con un messaggio su `Err`.",
    "Ignorare un `Result` produce un warning (`unused Result that must be used`).",
    "In `Cargo.toml`, `rand = \"0.10.1\"` significa `^0.10.1`: ≥ 0.10.1 e < 0.11.0.",
    "`Cargo.lock` garantisce build riproducibili; `cargo update` aggiorna entro i limiti di `Cargo.toml`.",
    "`match` prova i rami in ordine e si ferma al primo pattern che corrisponde.",
    "Il default per gli interi è `i32`; `parse` richiede di indicare il tipo di destinazione.",
    "`trim()` prima di `parse()` per eliminare l'a capo letto da `read_line`.",
    "`loop` è un ciclo infinito; `break` esce, `continue` passa all'iterazione successiva; `_` è un pattern catch-all."
  ],
  "exercises": [
    {
      "title": "Contatore di tentativi",
      "text": "Modifica il gioco completo in modo che conti i tentativi validi e, alla vittoria, stampi `Hai vinto in N tentativi!`. Gli input non numerici non devono essere contati.",
      "hint": "Una variabile `let mut tentativi = 0;` prima del `loop`, incrementata dopo il `match` su `parse`."
    },
    {
      "title": "Fuori intervallo",
      "text": "Se l'utente inserisce un numero fuori da 1..=100, stampa un avviso e chiedi un altro tentativo senza confrontarlo con il segreto.",
      "hint": "Dopo aver ottenuto `guess`, un `if guess < 1 || guess > 100 { ...; continue; }`."
    },
    {
      "title": "Uscita esplicita",
      "text": "Fai in modo che scrivendo `esci` il programma termini con un messaggio di saluto, mentre qualunque altro input non numerico venga semplicemente ignorato.",
      "hint": "Controlla `guess.trim() == \"esci\"` prima del `parse` e usa `break`."
    },
    {
      "title": "Esplora la documentazione",
      "text": "Nel progetto con `rand` lancia `cargo doc --open` e trova nella documentazione di `rand` il metodo `random_range`. Prova a generare un numero tra 1 e 10 usando un intervallo esclusivo (`1..11`) e verifica che il comportamento sia equivalente a `1..=10`.",
      "hint": "`a..b` esclude `b`, `a..=b` lo include."
    }
  ],
  "quiz": [
    {
      "q": "Cosa si intende per *prelude* nella libreria standard?",
      "options": [
        "Il primo file eseguito da Cargo",
        "L'insieme di elementi della libreria standard portati automaticamente nello scope di ogni programma",
        "Un crate da aggiungere in `Cargo.toml`",
        "La documentazione introduttiva di Rust"
      ],
      "answer": 1,
      "explain": "Il prelude è un insieme di elementi che Rust porta nello scope di ogni programma. Se un tipo non è nel prelude (come `std::io` o `std::cmp::Ordering`), va importato con `use` oppure usato con il percorso completo.",
      "section": "2"
    },
    {
      "q": "Perché `read_line` riceve `&mut guess` e non `&guess`?",
      "options": [
        "Perché `&guess` copierebbe la stringa",
        "Perché `read_line` deve modificare la stringa e i riferimenti sono immutabili per default",
        "Perché `guess` è dichiarata con `let` e non `const`",
        "Non c'è differenza, è solo stile"
      ],
      "answer": 1,
      "explain": "`read_line` aggiunge in coda alla stringa ciò che l'utente digita, quindi deve modificarla. Come le variabili, i riferimenti sono immutabili per default: serve `&mut`. Inoltre la variabile stessa deve essere `let mut`.",
      "section": "2"
    },
    {
      "q": "Cosa indica la sintassi `String::new()`?",
      "options": [
        "Un metodo chiamato su un'istanza di `String`",
        "Una funzione associata `new` del tipo `String`",
        "Una macro che crea stringhe",
        "Un costruttore che va importato con `use`"
      ],
      "answer": 1,
      "explain": "`::` indica che `new` è una funzione associata al tipo `String`, cioè implementata sul tipo e non chiamata su un'istanza. I metodi si chiamano invece con il punto: `guess.trim()`.",
      "section": "2"
    },
    {
      "q": "Cosa fa `expect` su un valore `Result`?",
      "options": [
        "Se è `Ok` restituisce il valore contenuto; se è `Err` fa crashare il programma con il messaggio dato",
        "Riprova l'operazione finché non riesce",
        "Converte l'errore in un warning",
        "Ignora l'errore e restituisce un valore di default"
      ],
      "answer": 0,
      "explain": "`expect` è il modo più sbrigativo di gestire un `Result`: estrae il valore di `Ok` oppure termina il programma mostrando il messaggio. La gestione vera degli errori (recuperare invece di crashare) arriva nel capitolo 9.",
      "section": "2"
    },
    {
      "q": "Cosa succede se chiami `io::stdin().read_line(&mut guess);` senza `.expect(...)`?",
      "options": [
        "Errore di compilazione",
        "Il programma compila ma Rust emette il warning «unused `Result` that must be used»",
        "Il programma va in panic a runtime",
        "Niente: è il modo consigliato"
      ],
      "answer": 1,
      "explain": "Ignorare un `Result` non è un errore ma genera un warning, perché stai trascurando un possibile fallimento. Il modo giusto per eliminarlo è gestire l'errore (qui, con `expect`).",
      "section": "2"
    },
    {
      "q": "Cosa stampa questo codice?",
      "code": "let x = 5;\nlet y = 10;\nprintln!(\"x = {x} and y + 2 = {}\", y + 2);",
      "options": [
        "`x = {x} and y + 2 = 12`",
        "`x = 5 and y + 2 = 12`",
        "`x = 5 and y + 2 = 10 + 2`",
        "Non compila: non si possono mischiare i due stili"
      ],
      "answer": 1,
      "explain": "Dentro le graffe si può mettere il nome di una variabile (`{x}`), oppure lasciarle vuote e passare le espressioni dopo la stringa di formato, nell'ordine. I due stili si possono combinare nella stessa chiamata.",
      "section": "2"
    },
    {
      "q": "In `Cargo.toml` scrivi `rand = \"0.10.1\"`. Quali versioni può scegliere Cargo?",
      "options": [
        "Solo esattamente 0.10.1",
        "Qualunque versione ≥ 0.10.1",
        "Qualunque versione ≥ 0.10.1 e < 0.11.0",
        "Qualunque versione 0.x"
      ],
      "answer": 2,
      "explain": "`0.10.1` è un'abbreviazione di `^0.10.1`: almeno 0.10.1 ma sotto 0.11.0, versioni considerate compatibili con l'API della 0.10.1. Una 0.11.0 o successiva potrebbe avere un'API diversa.",
      "section": "2"
    },
    {
      "q": "Esce `rand 0.10.2` con una regressione. Il tuo progetto ha già un `Cargo.lock` con 0.10.1. Cosa succede al prossimo `cargo build`?",
      "options": [
        "Cargo passa automaticamente a 0.10.2",
        "Cargo continua a usare 0.10.1 finché non aggiorni esplicitamente (es. `cargo update`)",
        "La build fallisce finché non scegli una versione",
        "Cargo scarica entrambe le versioni"
      ],
      "answer": 1,
      "explain": "`Cargo.lock` rende la build riproducibile: Cargo usa le versioni registrate lì invece di ricalcolarle. Solo `cargo update` (o una modifica a `Cargo.toml`) le cambia. Per questo il lock file si mette di solito sotto controllo di versione.",
      "section": "2"
    },
    {
      "q": "Con `rand = \"0.10.1\"` in `Cargo.toml` esistono le versioni 0.10.2 e 0.999.0. Cosa fa `cargo update`?",
      "options": [
        "Passa a 0.999.0",
        "Passa a 0.10.2 e ignora 0.999.0",
        "Non fa nulla perché esiste già `Cargo.lock`",
        "Chiede quale versione scegliere"
      ],
      "answer": 1,
      "explain": "`cargo update` ignora il lock file ma rispetta i vincoli di `Cargo.toml` (≥ 0.10.1, < 0.11.0): sceglie 0.10.2. Per passare alla serie 0.999 bisogna cambiare `Cargo.toml`.",
      "section": "2"
    },
    {
      "q": "Qual è la differenza tra un crate binario e un crate libreria?",
      "options": [
        "Il binario è compilato, la libreria è interpretata",
        "Il binario produce un eseguibile; la libreria contiene codice da usare in altri programmi e non si esegue da sola",
        "La libreria va sempre scaricata da crates.io",
        "Non c'è differenza, sono sinonimi"
      ],
      "answer": 1,
      "explain": "Un crate è una collezione di file sorgente. Il progetto `guessing_game` è un crate binario (eseguibile); `rand` è un crate libreria, pensato per essere usato da altri programmi.",
      "section": "2"
    },
    {
      "q": "Quali numeri può produrre `rand::rng().random_range(1..=100)`?",
      "options": [
        "Da 0 a 99",
        "Da 1 a 99",
        "Da 1 a 100 inclusi",
        "Da 0 a 100 inclusi"
      ],
      "answer": 2,
      "explain": "La forma `inizio..=fine` è inclusiva su entrambi gli estremi. `1..100` invece escluderebbe il 100.",
      "section": "2"
    },
    {
      "q": "Questo codice compila?",
      "code": "use std::cmp::Ordering;\n\nfn main() {\n    let guess = String::from(\"42\");\n    let secret_number = 42;\n    match guess.cmp(&secret_number) {\n        Ordering::Less => println!(\"Too small!\"),\n        Ordering::Greater => println!(\"Too big!\"),\n        Ordering::Equal => println!(\"You win!\"),\n    }\n}",
      "options": [
        "Sì, stampa You win!",
        "No: errore E0308 mismatched types, si confronta una `String` con un intero",
        "No: manca il ramo `_`",
        "Sì, ma `cmp` confronta le lunghezze"
      ],
      "answer": 1,
      "explain": "`cmp` vuole un riferimento allo stesso tipo: `&String`, ma riceve `&{integer}`. Rust ha tipi statici e forti e non converte automaticamente: bisogna fare `parse` dell'input in un numero.",
      "section": "2"
    },
    {
      "q": "Perché si chiama `trim()` prima di `parse()` sull'input letto?",
      "options": [
        "Per convertire in minuscolo",
        "Per togliere l'a capo (`\\n` o `\\r\\n`) e gli spazi ai bordi, che farebbero fallire il parse",
        "Per limitare la stringa a 100 caratteri",
        "Per trasformare la `String` in `u32`"
      ],
      "answer": 1,
      "explain": "Premendo Invio, `read_line` include l'a capo nella stringa: `5` diventa `5\\n`. `\"5\\n\".parse::<u32>()` fallirebbe; `trim` rimuove gli spazi bianchi all'inizio e alla fine.",
      "section": "2"
    },
    {
      "q": "Nella riga `let guess: u32 = guess.trim().parse().expect(\"...\");` come si chiama il fatto di dichiarare di nuovo `guess`?",
      "options": [
        "Mutazione",
        "Shadowing",
        "Overloading",
        "Borrowing"
      ],
      "answer": 1,
      "explain": "Con lo shadowing una nuova variabile con lo stesso nome oscura la precedente; può persino avere un tipo diverso (qui da `String` a `u32`). Non serve `mut`, perché è una variabile nuova.",
      "section": "2"
    },
    {
      "q": "Nel ramo `Err(_) => continue,` cosa significano `_` e `continue`?",
      "options": [
        "`_` ignora il valore dell'errore; `continue` passa all'iterazione successiva del ciclo",
        "`_` è un errore generico; `continue` riprova la stessa istruzione",
        "`_` esce dal ciclo; `continue` stampa l'errore",
        "`_` è un placeholder di formato; `continue` termina il programma"
      ],
      "answer": 0,
      "explain": "`_` è un pattern catch-all: corrisponde a qualunque `Err`, qualunque cosa contenga. `continue` salta il resto dell'iterazione e torna all'inizio del `loop`, chiedendo un nuovo tentativo.",
      "section": "2"
    },
    {
      "q": "Cosa stampa questo programma?",
      "code": "fn main() {\n    let mut n = 0;\n    loop {\n        n += 1;\n        if n == 2 {\n            continue;\n        }\n        if n > 3 {\n            break;\n        }\n        println!(\"{n}\");\n    }\n}",
      "options": [
        "1 2 3",
        "1 3",
        "1 3 4",
        "Cicla all'infinito"
      ],
      "answer": 1,
      "explain": "Con n = 1 stampa 1; con n = 2 `continue` salta la stampa; con n = 3 stampa 3; con n = 4 `break` esce prima di stampare. Output: 1 e 3, su righe separate.",
      "section": "2"
    }
  ]
});
