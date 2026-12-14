// Capitolo 01 — contenuto di studio in italiano.
// Fonte: Rust Book ufficiale (vedi data/book.js). Schema: data/chapters/SCHEMA.md
(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  "id": "ch01",
  "verifiedAgainst": {
    "rust": "1.98.0",
    "edition": "2024",
    "date": "2026-12-09"
  },
  "summary": "Il primo passo: installare Rust con `rustup`, scrivere e compilare a mano un «Hello, world!» con `rustc`, e poi passare a **Cargo**, il build system e package manager che userai in tutto il resto del libro (e della tua vita da Rustacean). Capire bene la differenza tra `rustc`, `cargo build`, `cargo run`, `cargo check` e `--release` ti evita parecchia confusione più avanti.",
  "sections": [
    {
      "id": "1.1",
      "title": "Installazione",
      "blocks": [
        {
          "type": "p",
          "text": "Rust si installa tramite **`rustup`**, uno strumento a riga di comando che gestisce le versioni di Rust e gli strumenti associati (il compilatore `rustc`, `cargo`, la documentazione locale…). Serve una connessione internet per il download. Esistono anche altri metodi di installazione, ma `rustup` è quello raccomandato dal libro."
        },
        {
          "type": "p",
          "text": "Il libro garantisce che gli esempi che compilano continueranno a compilare con le versioni stabili più recenti di Rust, grazie alle **garanzie di stabilità** del linguaggio. Quello che può cambiare leggermente da una versione all'altra è il testo dei messaggi d'errore e dei warning, che Rust migliora spesso: se vedi un messaggio un po' diverso da quello del libro, è normale."
        },
        {
          "type": "p",
          "text": "**Notazione della riga di comando.** Nel libro le righe che iniziano con `$` sono comandi da digitare nel terminale (il `$` è il prompt, non va scritto); le righe senza `$` sono di solito l'output del comando precedente. Gli esempi specifici di PowerShell usano `>` invece di `$`."
        },
        {
          "type": "p",
          "text": "**Linux e macOS.** Si installa con il comando seguente, che scarica uno script e installa `rustup` e l'ultima versione stabile di Rust. Se va tutto bene vedrai `Rust is installed now. Great!`."
        },
        {
          "type": "code",
          "code": "$ curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh",
          "caption": "Installazione di rustup su Linux/macOS"
        },
        {
          "type": "p",
          "text": "Ti serve anche un **linker**, cioè il programma che Rust usa per unire i pezzi compilati in un unico eseguibile. Probabilmente ce l'hai già; se ottieni errori di linker, installa un compilatore C (che di solito include un linker). Un compilatore C è utile anche perché alcuni pacchetti Rust comuni dipendono da codice C. Su macOS si ottiene con `xcode-select --install`; su Linux si installa GCC o Clang secondo la documentazione della distribuzione (su Ubuntu, ad esempio, il pacchetto `build-essential`)."
        },
        {
          "type": "p",
          "text": "**Windows.** Vai su https://www.rust-lang.org/tools/install e segui le istruzioni. A un certo punto ti verrà chiesto di installare Visual Studio, che fornisce il linker e le librerie native necessarie per compilare. Il resto del libro usa comandi che funzionano sia in `cmd.exe` sia in PowerShell."
        },
        {
          "type": "p",
          "text": "**Verifica dell'installazione.** Apri una shell e digita:"
        },
        {
          "type": "code",
          "code": "$ rustc --version\nrustc x.y.z (abcabcabc yyyy-mm-dd)",
          "caption": "Mostra versione, hash del commit e data del commit"
        },
        {
          "type": "p",
          "text": "Se non vedi queste informazioni, controlla che Rust sia nella variabile di sistema `PATH` (`echo %PATH%` in CMD, `echo $env:Path` in PowerShell, `echo $PATH` su Linux/macOS). Se ancora non funziona, la pagina della community elenca dove chiedere aiuto agli altri **Rustacean** (il simpatico soprannome che si danno i programmatori Rust)."
        },
        {
          "type": "table",
          "head": [
            "Comando",
            "A cosa serve"
          ],
          "rows": [
            [
              "`rustc --version`",
              "Verifica che il compilatore sia installato e quale versione"
            ],
            [
              "`rustup update`",
              "Aggiorna Rust all'ultima versione rilasciata"
            ],
            [
              "`rustup self uninstall`",
              "Disinstalla Rust e `rustup`"
            ],
            [
              "`rustup doc`",
              "Apre nel browser la documentazione installata in locale (funziona offline)"
            ]
          ]
        },
        {
          "type": "tip",
          "text": "Quando non sei sicuro di cosa faccia un tipo o una funzione della libreria standard, consulta la documentazione delle API (Application Programming Interface): con `rustup doc` ce l'hai anche offline."
        },
        {
          "type": "p",
          "text": "**Editor e IDE.** Il libro non presuppone alcun editor particolare: va bene quasi qualunque editor di testo. Molti editor e IDE hanno però supporto integrato per Rust; l'elenco aggiornato è nella pagina «tools» del sito di Rust."
        },
        {
          "type": "p",
          "text": "**Lavorare offline.** Alcuni esempi del libro usano pacchetti esterni alla libreria standard. Se vuoi lavorare senza rete, puoi scaricarli in anticipo; dopo averlo fatto puoi usare il flag `--offline` con tutti i comandi `cargo` del resto del libro, e la cartella `get-dependencies` non serve più."
        },
        {
          "type": "code",
          "code": "$ cargo new get-dependencies\n$ cd get-dependencies\n$ cargo add rand@0.10.1 trpl@0.2.0",
          "caption": "Pre-scaricare le dipendenze usate nel libro"
        }
      ]
    },
    {
      "id": "1.2",
      "title": "Hello, World!",
      "blocks": [
        {
          "type": "p",
          "text": "È tradizione, quando si impara un linguaggio, scrivere un programmino che stampa `Hello, world!`. Il libro presuppone una familiarità di base con la riga di comando, ma Rust non impone nulla su editor, strumenti o posizione del codice: se preferisci un IDE, va benissimo (il team di Rust investe molto su **rust-analyzer** per il supporto agli IDE)."
        },
        {
          "type": "p",
          "text": "Il libro suggerisce di creare una cartella `projects` nella tua home e, al suo interno, una cartella `hello_world`. Poi si crea il file sorgente `main.rs`."
        },
        {
          "type": "list",
          "items": [
            "I file sorgente Rust finiscono **sempre** con l'estensione `.rs`.",
            "Se il nome del file ha più parole, la convenzione è separarle con un underscore: `hello_world.rs`, non `helloworld.rs`."
          ]
        },
        {
          "type": "code",
          "code": "fn main() {\n    println!(\"Hello, world!\");\n}",
          "runnable": true,
          "caption": "Listing 1-1: il programma che stampa Hello, world!"
        },
        {
          "type": "p",
          "text": "Per compilarlo ed eseguirlo su Linux o macOS: `rustc main.rs` e poi `./main`. Su Windows si esegue con `.\\main`. In tutti i casi deve comparire `Hello, world!` nel terminale."
        },
        {
          "type": "p",
          "text": "**Anatomia del programma.** `fn main() { }` definisce una funzione chiamata `main`. La funzione `main` è speciale: è **sempre il primo codice eseguito** in ogni programma Rust eseguibile. Qui non ha parametri (andrebbero dentro le parentesi `()`) e non restituisce nulla. Il corpo è racchiuso tra parentesi graffe `{}`, obbligatorie attorno al corpo di ogni funzione; lo stile consigliato è mettere la graffa aperta sulla stessa riga della dichiarazione, separata da uno spazio."
        },
        {
          "type": "tip",
          "text": "Per mantenere uno stile uniforme tra progetti puoi usare **rustfmt**, il formattatore automatico. È incluso nella distribuzione standard di Rust (come `rustc`), quindi dovresti già averlo installato."
        },
        {
          "type": "p",
          "text": "Nella riga `println!(\"Hello, world!\");` ci sono tre dettagli importanti:"
        },
        {
          "type": "list",
          "items": [
            "`println!` chiama una **macro**, non una funzione: il `!` è il segnale. Una funzione si scriverebbe `println` senza punto esclamativo. Le macro sono un modo di scrivere codice che genera codice per estendere la sintassi di Rust (capitolo 20); per ora basta sapere che **non sempre seguono le stesse regole delle funzioni**.",
            "`\"Hello, world!\"` è una stringa passata come argomento alla macro, che la stampa a schermo.",
            "La riga termina con il punto e virgola `;`, che indica che questa espressione è finita e può iniziare la successiva. La maggior parte delle righe di codice Rust finisce con `;`."
          ]
        },
        {
          "type": "warn",
          "text": "Dimenticare il `!` è un errore classico dei principianti: `println(\"ciao\")` non compila, perché `println` non è una funzione esistente. Ricorda: `!` = macro."
        },
        {
          "type": "p",
          "text": "**Compilazione ed esecuzione sono due passi separati.** Prima si compila con `rustc main.rs` (simile a `gcc` o `clang` per chi viene da C/C++), che produce un **eseguibile binario**. Su Linux/macOS `ls` mostra `main` e `main.rs`; su Windows trovi `main.exe`, `main.rs` e `main.pdb` (un file con informazioni di debug). Poi si esegue il binario."
        },
        {
          "type": "p",
          "text": "Rust è un linguaggio **compilato ahead-of-time**: puoi compilare un programma e dare l'eseguibile a qualcun altro, che potrà eseguirlo **anche senza avere Rust installato**. Con un file `.rb`, `.py` o `.js`, invece, il destinatario deve avere Ruby, Python o JavaScript installati; in compenso in quei linguaggi basta un solo comando per compilare ed eseguire. Ogni scelta nel design di un linguaggio è un compromesso."
        },
        {
          "type": "tip",
          "text": "`rustc` va bene per programmi semplicissimi; quando il progetto cresce conviene Cargo, che gestisce opzioni, dipendenze e condivisione del codice. È l'argomento della sezione successiva."
        }
      ]
    },
    {
      "id": "1.3",
      "title": "Hello, Cargo!",
      "blocks": [
        {
          "type": "p",
          "text": "**Cargo** è il build system e package manager di Rust. Si occupa di compilare il tuo codice, scaricare le librerie da cui dipende e compilare anche quelle. Le librerie di cui il tuo codice ha bisogno si chiamano **dipendenze** (*dependencies*). Quasi tutti i progetti Rust usano Cargo, e il resto del libro dà per scontato che lo usi anche tu. Cargo è incluso se hai usato gli installer ufficiali: verificalo con `cargo --version`."
        },
        {
          "type": "p",
          "text": "**Creare un progetto.** Dalla cartella `projects`:"
        },
        {
          "type": "code",
          "code": "$ cargo new hello_cargo\n$ cd hello_cargo"
        },
        {
          "type": "p",
          "text": "Cargo crea una cartella `hello_cargo` contenente un file `Cargo.toml` e una cartella `src` con dentro `main.rs`. Inizializza anche un nuovo **repository Git** con un file `.gitignore` (a meno che tu non sia già dentro un repository Git; puoi forzare il comportamento con `cargo new --vcs=git`, e con il flag `--vcs` puoi scegliere un altro sistema di versionamento o nessuno: vedi `cargo new --help`)."
        },
        {
          "type": "code",
          "code": "[package]\nname = \"hello_cargo\"\nversion = \"0.1.0\"\nedition = \"2024\"\n\n[dependencies]",
          "caption": "Listing 1-2: Cargo.toml generato da cargo new"
        },
        {
          "type": "p",
          "text": "Il file è in formato **TOML** (*Tom's Obvious, Minimal Language*), il formato di configurazione di Cargo. `[package]` è l'intestazione di una sezione che configura il pacchetto; le tre righe successive indicano nome, versione e **edizione** di Rust da usare (l'edizione `2024` è spiegata nell'Appendice E). `[dependencies]` è l'inizio della sezione in cui elencherai le dipendenze. In Rust i pacchetti di codice si chiamano **crate**."
        },
        {
          "type": "p",
          "text": "Il file `src/main.rs` generato contiene già un «Hello, world!» identico al Listing 1-1. Le differenze rispetto al progetto fatto a mano sono due: il codice sta in `src/` e c'è un `Cargo.toml` nella cartella principale. Cargo si aspetta che i sorgenti stiano in `src`; la cartella principale è per README, licenze, file di configurazione e tutto ciò che non è codice. «Un posto per ogni cosa, e ogni cosa al suo posto»."
        },
        {
          "type": "tip",
          "text": "Hai un progetto nato senza Cargo? Sposta il codice in `src/` e crea un `Cargo.toml` adatto: il modo più semplice è lanciare `cargo init`, che lo genera automaticamente."
        },
        {
          "type": "p",
          "text": "**Compilare ed eseguire.** `cargo build` compila e crea l'eseguibile in `target/debug/hello_cargo` (o `target\\debug\\hello_cargo.exe` su Windows), **non** nella cartella corrente. La build predefinita è una build di **debug**, per questo finisce in `debug`. Alla prima esecuzione Cargo crea anche il file **`Cargo.lock`**, che tiene traccia delle versioni esatte delle dipendenze: non devi mai modificarlo a mano, lo gestisce Cargo."
        },
        {
          "type": "code",
          "code": "$ cargo build\n   Compiling hello_cargo v0.1.0 (file:///projects/hello_cargo)\n    Finished dev [unoptimized + debuginfo] target(s) in 2.85 secs\n$ ./target/debug/hello_cargo\nHello, world!"
        },
        {
          "type": "p",
          "text": "Più comodo ancora è **`cargo run`**, che compila (se serve) ed esegue in un solo comando. Se i sorgenti non sono cambiati, Cargo non ricompila e lancia direttamente il binario: per questo a volte non vedi la riga `Compiling`. Se invece hai modificato il codice, ricompila prima di eseguire."
        },
        {
          "type": "p",
          "text": "**`cargo check`** controlla velocemente che il codice compili **senza produrre un eseguibile**. È spesso molto più rapido di `cargo build` proprio perché salta la generazione del binario: molti Rustacean lo lanciano di continuo mentre scrivono, e usano `cargo build` solo quando serve davvero l'eseguibile."
        },
        {
          "type": "table",
          "head": [
            "Comando",
            "Cosa fa",
            "Dove finisce il risultato"
          ],
          "rows": [
            [
              "`cargo new nome`",
              "Crea un nuovo progetto (con Git)",
              "cartella `nome/`"
            ],
            [
              "`cargo build`",
              "Compila in modalità debug",
              "`target/debug/`"
            ],
            [
              "`cargo run`",
              "Compila se necessario ed esegue",
              "`target/debug/`"
            ],
            [
              "`cargo check`",
              "Verifica che compili, senza binario",
              "nessun eseguibile"
            ],
            [
              "`cargo build --release`",
              "Compila con ottimizzazioni",
              "`target/release/`"
            ]
          ]
        },
        {
          "type": "p",
          "text": "Un altro vantaggio: i comandi Cargo sono **identici su ogni sistema operativo**, quindi da qui in poi il libro non distingue più tra Linux/macOS e Windows."
        },
        {
          "type": "p",
          "text": "**Build di release.** Quando il progetto è pronto per essere distribuito, `cargo build --release` compila con le ottimizzazioni e mette l'eseguibile in `target/release`. Il codice gira più veloce, ma la compilazione richiede più tempo. Per questo esistono due **profili**: uno per lo sviluppo (ricompilare spesso e in fretta) e uno per il programma finale (che non verrà ricompilato di continuo e deve essere il più veloce possibile)."
        },
        {
          "type": "warn",
          "text": "Se misuri le prestazioni (benchmark) del tuo codice, fallo **sempre** con `cargo build --release` e l'eseguibile in `target/release`: misurare la build di debug dà numeri fuorvianti."
        },
        {
          "type": "p",
          "text": "**Le convenzioni di Cargo.** Su un progetto minuscolo Cargo aggiunge poco rispetto a `rustc`, ma dimostra il suo valore quando i file diventano tanti o servono dipendenze. Per lavorare su un progetto esistente in genere bastano tre comandi: `git clone example.org/someproject`, `cd someproject`, `cargo build`."
        }
      ]
    }
  ],
  "keyPoints": [
    "Rust si installa e aggiorna con `rustup` (`rustup update`); `rustup doc` apre la documentazione offline.",
    "Serve un linker (di solito fornito da un compilatore C o, su Windows, da Visual Studio).",
    "`fn main()` è il punto d'ingresso di ogni eseguibile Rust.",
    "`println!` è una macro: il `!` distingue le macro dalle funzioni.",
    "Rust è compilato ahead-of-time: l'eseguibile gira anche dove Rust non è installato.",
    "`cargo new` crea progetto, `Cargo.toml`, `src/main.rs` e un repository Git.",
    "`cargo build` → `target/debug`; `cargo build --release` → `target/release` (ottimizzato, compilazione più lenta).",
    "`cargo run` compila se necessario ed esegue; `cargo check` verifica senza produrre il binario ed è il più veloce.",
    "`Cargo.lock` registra le versioni esatte delle dipendenze ed è gestito da Cargo.",
    "In Rust i pacchetti si chiamano crate; `edition = \"2024\"` in `Cargo.toml` sceglie l'edizione del linguaggio."
  ],
  "exercises": [
    {
      "title": "Hello a mano e con Cargo",
      "text": "Scrivi `main.rs` con un «Hello, world!» personalizzato (stampa il tuo nome su due righe con due `println!`), compilalo con `rustc` ed eseguilo. Poi crea lo stesso programma con `cargo new saluti` e confronta i file prodotti nei due casi (`ls`, `ls target/debug`).",
      "hint": "Con `rustc` l'eseguibile finisce nella cartella corrente; con Cargo in `target/debug/`."
    },
    {
      "title": "check, build, run",
      "text": "Nel progetto Cargo introduci volutamente un errore (ad esempio togli il `!` da `println!`). Lancia `cargo check` e leggi il messaggio. Correggi, poi lancia due volte `cargo run` di fila: cosa cambia nell'output la seconda volta? Infine prova `cargo build --release` e trova l'eseguibile.",
      "hint": "La seconda volta Cargo non ricompila, perché i sorgenti non sono cambiati."
    },
    {
      "title": "Convertire un progetto",
      "text": "Prendi la cartella `hello_world` creata a mano, sposta `main.rs` in `src/` e lancia `cargo init`. Verifica con `cargo run` che ora sia un progetto Cargo a tutti gli effetti e apri il `Cargo.toml` generato.",
      "hint": "`cargo init` crea `Cargo.toml` nella cartella corrente invece di crearne una nuova."
    }
  ],
  "quiz": [
    {
      "q": "Qual è lo strumento raccomandato dal libro per installare e aggiornare Rust?",
      "options": [
        "`cargo`",
        "`rustup`",
        "`rustc`",
        "`rustfmt`"
      ],
      "answer": 1,
      "explain": "`rustup` gestisce le versioni di Rust e gli strumenti associati: installa la toolchain, la aggiorna (`rustup update`) e la rimuove (`rustup self uninstall`). `cargo` è il build system, `rustc` il compilatore, `rustfmt` il formattatore.",
      "section": "1.1"
    },
    {
      "q": "Ottieni errori di linker compilando su Linux. Cosa suggerisce il libro?",
      "options": [
        "Reinstallare rustup",
        "Installare un compilatore C, che di solito include un linker",
        "Usare `cargo check` invece di `cargo build`",
        "Passare all'edizione 2021"
      ],
      "answer": 1,
      "explain": "Rust usa un linker per unire gli output compilati in un unico file. Un compilatore C (GCC/Clang, `build-essential` su Ubuntu, `xcode-select --install` su macOS) porta con sé il linker ed è utile anche perché alcuni crate dipendono da codice C. `cargo check` non produce eseguibili, ma non risolve il problema per `cargo build`.",
      "section": "1.1"
    },
    {
      "q": "Quale comando apre la documentazione di Rust installata in locale, consultabile offline?",
      "options": [
        "`cargo doc --std`",
        "`rustc --help`",
        "`rustup doc`",
        "`rustup docs --online`"
      ],
      "answer": 2,
      "explain": "L'installazione include una copia locale della documentazione; `rustup doc` la apre nel browser. Utilissima per consultare le API della libreria standard senza connessione.",
      "section": "1.1"
    },
    {
      "q": "Nel libro, cosa indica una riga di terminale che inizia con `$`?",
      "options": [
        "Un comando da digitare (senza scrivere il `$`)",
        "Un output del compilatore",
        "Un comando che richiede privilegi di amministratore",
        "Una variabile d'ambiente"
      ],
      "answer": 0,
      "explain": "Il `$` rappresenta il prompt e non va digitato. Le righe senza `$` sono in genere l'output del comando precedente; gli esempi specifici di PowerShell usano `>`.",
      "section": "1.1"
    },
    {
      "q": "Perché `println!` ha il punto esclamativo?",
      "options": [
        "Perché stampa con priorità alta",
        "Perché è una macro e non una funzione",
        "Perché è una funzione `unsafe`",
        "Perché restituisce un errore se fallisce"
      ],
      "answer": 1,
      "explain": "Il `!` indica la chiamata di una macro. Le macro generano codice ed estendono la sintassi di Rust (capitolo 20) e non seguono sempre le stesse regole delle funzioni: ad esempio `println!` accetta un numero variabile di argomenti.",
      "section": "1.2"
    },
    {
      "q": "Questo programma compila?",
      "code": "fn main() {\n    println(\"Hello, world!\");\n}",
      "options": [
        "Sì, stampa Hello, world!",
        "No: `println` senza `!` non è una funzione esistente",
        "Sì, ma con un warning",
        "No: manca `use std::io;`"
      ],
      "answer": 1,
      "explain": "Senza `!` Rust cerca una *funzione* chiamata `println`, che non esiste: errore di compilazione. Per stampare serve la macro `println!`, che è disponibile ovunque senza `use`.",
      "section": "1.2"
    },
    {
      "q": "Quale affermazione su `fn main` è corretta?",
      "options": [
        "Deve sempre stare all'inizio del file",
        "È il primo codice eseguito in ogni programma Rust eseguibile",
        "Deve restituire un `i32`",
        "Può avere un nome qualsiasi purché sia unico"
      ],
      "answer": 1,
      "explain": "`main` è speciale: è il punto di ingresso di ogni eseguibile. Non deve stare in cima al file (Rust non si preoccupa dell'ordine delle funzioni) e nell'Hello World non ha parametri né valore di ritorno.",
      "section": "1.2"
    },
    {
      "q": "Compili `main.rs` con `rustc` su Linux e invii il binario `main` a un amico che non ha Rust. Cosa succede?",
      "options": [
        "Non può eseguirlo senza installare Rust",
        "Può eseguirlo: Rust è compilato ahead-of-time",
        "Deve prima lanciare `cargo run`",
        "Può eseguirlo solo se ha anche `main.rs`"
      ],
      "answer": 1,
      "explain": "Rust è un linguaggio compilato ahead-of-time: l'eseguibile prodotto è autonomo e non richiede Rust installato (a differenza di un `.py` o `.js` che richiedono l'interprete). Ovviamente deve essere lo stesso sistema operativo/architettura.",
      "section": "1.2"
    },
    {
      "q": "Quale convenzione di nome per un file sorgente con più parole è corretta?",
      "options": [
        "`HelloWorld.rs`",
        "`hello-world.rs`",
        "`hello_world.rs`",
        "`helloworld.rust`"
      ],
      "answer": 2,
      "explain": "I file Rust finiscono sempre con `.rs` e la convenzione è separare le parole con un underscore (snake case): `hello_world.rs` e non `helloworld.rs`.",
      "section": "1.2"
    },
    {
      "q": "Dove mette l'eseguibile il comando `cargo build` (senza flag)?",
      "options": [
        "Nella cartella del progetto, accanto a `Cargo.toml`",
        "In `src/`",
        "In `target/debug/`",
        "In `target/release/`"
      ],
      "answer": 2,
      "explain": "La build predefinita è di debug, quindi l'eseguibile va in `target/debug/`. Con `--release` finisce in `target/release/`. Solo `rustc` usato a mano mette il binario nella cartella corrente.",
      "section": "1.3"
    },
    {
      "q": "Stai scrivendo codice e vuoi solo sapere, il più velocemente possibile, se compila. Quale comando usi?",
      "options": [
        "`cargo run`",
        "`cargo build --release`",
        "`cargo check`",
        "`cargo new`"
      ],
      "answer": 2,
      "explain": "`cargo check` verifica che il codice compili senza produrre l'eseguibile, ed è quindi spesso molto più rapido di `cargo build`. `--release` sarebbe il più lento di tutti, perché applica le ottimizzazioni.",
      "section": "1.3"
    },
    {
      "q": "Cosa fa il file `Cargo.lock`?",
      "options": [
        "Impedisce ad altri di modificare il progetto",
        "Registra le versioni esatte delle dipendenze usate",
        "Contiene la configurazione del pacchetto (nome, versione, edizione)",
        "Blocca la compilazione finché non ci sono test"
      ],
      "answer": 1,
      "explain": "`Cargo.lock` viene creato alla prima build e tiene traccia delle versioni esatte delle dipendenze; lo gestisce Cargo e non va modificato a mano. Nome, versione ed edizione stanno invece in `Cargo.toml`.",
      "section": "1.3"
    },
    {
      "q": "Perché ha senso avere due profili, debug e release?",
      "options": [
        "Il profilo release disattiva il borrow checker",
        "Debug compila in fretta per iterare spesso; release ottimizza il codice ma compila più lentamente",
        "Debug funziona solo su Windows",
        "Release include i simboli di debug, debug no"
      ],
      "answer": 1,
      "explain": "Le ottimizzazioni rendono il programma più veloce ma allungano la compilazione. Durante lo sviluppo vuoi ricompilare spesso e in fretta (debug); per il programma da consegnare vuoi la massima velocità (release). Per i benchmark usa sempre release.",
      "section": "1.3"
    },
    {
      "q": "Lanci `cargo run` due volte di fila senza toccare il codice. Cosa noti la seconda volta?",
      "options": [
        "Cargo ricompila tutto da zero",
        "Manca la riga `Compiling`: Cargo vede che nulla è cambiato ed esegue direttamente",
        "Cargo chiede conferma prima di eseguire",
        "Viene creato un nuovo `Cargo.lock`"
      ],
      "answer": 1,
      "explain": "Cargo capisce che i file non sono cambiati e non ricompila: esegue subito il binario esistente. Se avessi modificato il sorgente, avresti visto di nuovo `Compiling …`.",
      "section": "1.3"
    },
    {
      "q": "Quali file/cartelle crea `cargo new hello_cargo` (fuori da un repository Git esistente)?",
      "options": [
        "Solo `main.rs`",
        "`Cargo.toml`, `src/main.rs`, un repository Git e `.gitignore`",
        "`Cargo.toml`, `Cargo.lock` e `target/`",
        "`main.rs` e `main.exe`"
      ],
      "answer": 1,
      "explain": "`cargo new` genera `Cargo.toml`, la cartella `src` con `main.rs`, e inizializza un repository Git con `.gitignore` (a meno che tu non sia già dentro un repository). `Cargo.lock` e `target/` compaiono solo dopo la prima build.",
      "section": "1.3"
    }
  ]
});
