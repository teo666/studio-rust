// Capitolo 03 — contenuto di studio in italiano.
// Fonte: Rust Book ufficiale (vedi data/book.js). Schema: data/chapters/SCHEMA.md
(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  "id": "ch03",
  "verifiedAgainst": {
    "rust": "1.98.0",
    "edition": "2024",
    "date": "2026-12-09"
  },
  "summary": "I concetti presenti in quasi ogni linguaggio, visti con gli occhi di Rust: variabili (immutabili per default), costanti e shadowing; tipi scalari e composti; funzioni, con la distinzione fondamentale tra **istruzioni** ed **espressioni**; commenti; e il controllo di flusso con `if`, `loop`, `while` e `for`. Sono le fondamenta di ogni programma Rust: molti errori dei capitoli successivi nascono da dettagli visti qui (un punto e virgola di troppo, un tipo che non combacia, un overflow).",
  "sections": [
    {
      "id": "3.1",
      "title": "Variabili e mutabilità",
      "blocks": [
        {
          "type": "p",
          "text": "**Parole chiave.** Prima di iniziare: Rust ha un insieme di **keyword** riservate al linguaggio (come `let`, `fn`, `mut`, `if`, `loop`…), che non puoi usare come nomi di variabili o funzioni. Alcune non hanno ancora una funzione e sono riservate per usi futuri. L'elenco completo è nell'Appendice A."
        },
        {
          "type": "p",
          "text": "Per default le variabili in Rust sono **immutabili**: una volta legato un valore a un nome, quel valore non può cambiare. È una delle tante «spinte gentili» che Rust ti dà verso codice sicuro e facile da rendere concorrente. Ma puoi sempre scegliere la mutabilità quando ti serve."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let x = 5;\n    println!(\"The value of x is: {x}\");\n    x = 6;\n    println!(\"The value of x is: {x}\");\n}",
          "compileError": true,
          "caption": "Non compila: error[E0384]: cannot assign twice to immutable variable `x`"
        },
        {
          "type": "p",
          "text": "Il compilatore indica la prima assegnazione, quella illegale, e suggerisce `let mut x = 5;`. Ricevere errori di compilazione non significa essere cattivi programmatori: significa che il programma non sta ancora facendo *in modo sicuro* ciò che vuoi. Anche i Rustacean esperti li ricevono di continuo."
        },
        {
          "type": "p",
          "text": "Perché è importante che sia un errore **a tempo di compilazione**? Se una parte del codice presume che un valore non cambi mai e un'altra parte lo modifica (magari solo a volte), il bug che ne nasce è difficilissimo da rintracciare. Il compilatore garantisce che ciò che dichiari immutabile **resti davvero immutabile**, quindi non devi tenerne traccia tu."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut x = 5;\n    println!(\"The value of x is: {x}\");\n    x = 6;\n    println!(\"The value of x is: {x}\");\n}",
          "runnable": true,
          "caption": "Con mut funziona: stampa 5 e poi 6"
        },
        {
          "type": "p",
          "text": "Aggiungere `mut` comunica anche un'**intenzione** a chi legge: «altre parti del codice modificheranno questo valore». Usare o meno la mutabilità è una scelta tua, in base a cosa è più chiaro nella situazione."
        },
        {
          "type": "p",
          "text": "**Costanti.** Come le variabili immutabili, le costanti sono valori legati a un nome che non possono cambiare, ma con alcune differenze importanti:"
        },
        {
          "type": "list",
          "items": [
            "Si dichiarano con `const` invece di `let`, e **non** si può usare `mut`: sono *sempre* immutabili, non solo per default.",
            "Il **tipo va sempre annotato** esplicitamente.",
            "Si possono dichiarare in **qualunque scope, incluso quello globale**: utili per valori che molte parti del codice devono conoscere.",
            "Possono essere impostate solo a un'**espressione costante**, non al risultato di qualcosa calcolabile solo a runtime. Il compilatore sa valutare a compile time un insieme limitato di operazioni (vedi la sezione *constant evaluation* della Rust Reference).",
            "La convenzione di nome è **tutto maiuscolo con underscore**: `THREE_HOURS_IN_SECONDS`.",
            "Sono valide per **tutta la durata del programma**, all'interno dello scope in cui sono dichiarate."
          ]
        },
        {
          "type": "code",
          "code": "const THREE_HOURS_IN_SECONDS: u32 = 60 * 60 * 3;\n\nfn main() {\n    println!(\"Tre ore sono {THREE_HOURS_IN_SECONDS} secondi\");\n}",
          "runnable": true,
          "caption": "60 * 60 * 3 è più leggibile e verificabile di 10800"
        },
        {
          "type": "tip",
          "text": "Dare un nome come costante ai valori «cablati» usati nel programma (punteggio massimo di un gioco, velocità della luce…) ne comunica il significato a chi manterrà il codice e lascia un solo punto da modificare se il valore cambia."
        },
        {
          "type": "p",
          "text": "**Shadowing.** Puoi dichiarare una nuova variabile con lo stesso nome di una precedente: si dice che la prima è **oscurata** (*shadowed*) dalla seconda. Da quel punto, usando il nome il compilatore vede la seconda, finché anch'essa non viene oscurata o finisce lo scope."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let x = 5;\n\n    let x = x + 1;\n\n    {\n        let x = x * 2;\n        println!(\"The value of x in the inner scope is: {x}\");\n    }\n\n    println!(\"The value of x is: {x}\");\n}",
          "runnable": true,
          "caption": "Stampa 12 nello scope interno, poi 6"
        },
        {
          "type": "p",
          "text": "`x` vale 5; poi `let x = x + 1` crea una nuova `x` che vale 6; nello scope interno un'altra `x` vale 12. Quando lo scope interno finisce, lo shadowing interno termina e `x` torna a essere 6."
        },
        {
          "type": "p",
          "text": "Shadowing e `mut` sono diversi in due modi:"
        },
        {
          "type": "list",
          "items": [
            "Se provi a riassegnare senza `let` ottieni un errore: con lo shadowing puoi fare qualche trasformazione e avere comunque una variabile **immutabile** alla fine.",
            "Con `let` crei di fatto una **nuova variabile**, quindi puoi **cambiare il tipo** riusando lo stesso nome."
          ]
        },
        {
          "type": "code",
          "code": "fn main() {\n    let spaces = \"   \";\n    let spaces = spaces.len();\n    println!(\"{spaces}\");\n}",
          "runnable": true,
          "caption": "Da &str a usize: lecito con lo shadowing"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut spaces = \"   \";\n    spaces = spaces.len();\n}",
          "compileError": true,
          "caption": "Non compila: error[E0308]: mismatched types — expected `&str`, found `usize`"
        },
        {
          "type": "warn",
          "text": "`mut` permette di cambiare il **valore**, mai il **tipo** di una variabile. Se ti serve un tipo diverso con lo stesso nome (es. input testuale convertito in numero), usa lo shadowing."
        }
      ]
    },
    {
      "id": "3.2",
      "title": "Tipi di dato",
      "blocks": [
        {
          "type": "p",
          "text": "Ogni valore in Rust ha un **tipo**. Rust è un linguaggio a **tipizzazione statica**: deve conoscere il tipo di ogni variabile a compile time. Di solito lo inferisce dal valore e dall'uso, ma quando i tipi possibili sono più d'uno (come con `parse`) serve un'**annotazione di tipo**."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let guess: u32 = \"42\".parse().expect(\"Not a number!\");\n    println!(\"{guess}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "Senza `: u32` il compilatore dà `error[E0284]: type annotations needed`: non può sapere in che tipo vuoi convertire la stringa. Vediamo due famiglie di tipi: **scalari** e **composti**."
        },
        {
          "type": "p",
          "text": "**Tipi scalari.** Rappresentano un singolo valore. Sono quattro: interi, numeri in virgola mobile, booleani e caratteri."
        },
        {
          "type": "p",
          "text": "**Interi.** Un intero è un numero senza parte frazionaria. I tipi con segno iniziano con `i`, quelli senza segno con `u`, seguiti dal numero di bit."
        },
        {
          "type": "table",
          "head": [
            "Lunghezza",
            "Con segno",
            "Senza segno"
          ],
          "rows": [
            [
              "8 bit",
              "`i8`",
              "`u8`"
            ],
            [
              "16 bit",
              "`i16`",
              "`u16`"
            ],
            [
              "32 bit",
              "`i32`",
              "`u32`"
            ],
            [
              "64 bit",
              "`i64`",
              "`u64`"
            ],
            [
              "128 bit",
              "`i128`",
              "`u128`"
            ],
            [
              "Dipende dall'architettura",
              "`isize`",
              "`usize`"
            ]
          ]
        },
        {
          "type": "p",
          "text": "I numeri con segno sono memorizzati in **complemento a due**. Un tipo con segno a n bit va da −(2^(n−1)) a 2^(n−1) − 1: un `i8` va da −128 a 127. Uno senza segno va da 0 a 2^n − 1: un `u8` va da 0 a 255. `isize` e `usize` sono a 64 bit su architetture a 64 bit e a 32 bit su quelle a 32 bit."
        },
        {
          "type": "table",
          "head": [
            "Letterale",
            "Esempio"
          ],
          "rows": [
            [
              "Decimale",
              "`98_222`"
            ],
            [
              "Esadecimale",
              "`0xff`"
            ],
            [
              "Ottale",
              "`0o77`"
            ],
            [
              "Binario",
              "`0b1111_0000`"
            ],
            [
              "Byte (solo `u8`)",
              "`b'A'`"
            ]
          ]
        },
        {
          "type": "p",
          "text": "I letterali numerici ammettono un **suffisso di tipo** (`57u8`) e l'underscore come separatore visivo (`1_000` vale `1000`). Se non sai quale intero usare, il default di Rust, **`i32`**, è un buon punto di partenza. `isize`/`usize` si usano soprattutto per **indicizzare collezioni**."
        },
        {
          "type": "p",
          "text": "**Overflow degli interi.** Se una variabile `u8` dovesse assumere il valore 256, si ha un *integer overflow*, con due comportamenti possibili:"
        },
        {
          "type": "list",
          "items": [
            "In **debug** Rust inserisce controlli che fanno andare il programma in **panic** a runtime (il programma termina con un errore).",
            "In **release** (`--release`) questi controlli non ci sono: avviene il **wrapping in complemento a due** (256 diventa 0, 257 diventa 1…). Niente panic, ma un valore probabilmente sbagliato. **Affidarsi al wrapping è considerato un errore.**"
          ]
        },
        {
          "type": "p",
          "text": "Per gestire esplicitamente l'overflow, i tipi numerici primitivi offrono quattro famiglie di metodi:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let x: u8 = 250;\n    println!(\"{}\", x.wrapping_add(10));      // 4: wrapping in ogni modalità\n    println!(\"{:?}\", x.checked_add(10));     // None: c'è stato overflow\n    println!(\"{:?}\", x.overflowing_add(10)); // (4, true): valore + flag di overflow\n    println!(\"{}\", x.saturating_add(10));    // 255: si ferma al massimo\n}",
          "runnable": true,
          "caption": "wrapping_*, checked_*, overflowing_*, saturating_*"
        },
        {
          "type": "tip",
          "text": "Se i valori sono noti già a compile time (es. `let x: u8 = 255; let y = x + 1;`), il compilatore se ne accorge e **rifiuta di compilare** con `error: this arithmetic operation will overflow`. Il panic a runtime in debug riguarda i valori che conosce solo durante l'esecuzione."
        },
        {
          "type": "p",
          "text": "**Virgola mobile.** Due tipi: `f32` e `f64`, a 32 e 64 bit. Il default è **`f64`**: sulle CPU moderne è veloce quasi quanto `f32` ma più preciso. Sono tutti con segno e seguono lo standard **IEEE-754**."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let x = 2.0; // f64\n    let y: f32 = 3.0; // f32\n}"
        },
        {
          "type": "p",
          "text": "**Operazioni numeriche.** Somma, sottrazione, moltiplicazione, divisione e resto funzionano per tutti i tipi numerici. La **divisione intera tronca verso zero**: `-5 / 3` vale `-1`. L'elenco di tutti gli operatori è nell'Appendice B."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let sum = 5 + 10;\n    let difference = 95.5 - 4.3;\n    let product = 4 * 30;\n    let quotient = 56.7 / 32.2;\n    let truncated = -5 / 3; // -1\n    let remainder = 43 % 5; // 3\n    println!(\"{sum} {difference} {product} {quotient} {truncated} {remainder}\");\n}",
          "runnable": true
        },
        {
          "type": "warn",
          "text": "Non si mescolano tipi numerici diversi in un'operazione: `5 + 2.0` o un `i32` più un `u8` non compilano. Rust non fa conversioni implicite tra tipi numerici."
        },
        {
          "type": "p",
          "text": "**Booleani.** Il tipo `bool` ha due valori, `true` e `false`, e occupa **un byte**. Si usa soprattutto nelle condizioni, come quelle di `if`."
        },
        {
          "type": "p",
          "text": "**Caratteri.** `char` è il tipo alfabetico più primitivo. I letterali `char` usano gli **apici singoli** (`'z'`), le stringhe le virgolette doppie. Un `char` occupa **4 byte** e rappresenta un **Unicode scalar value**: lettere accentate, caratteri cinesi/giapponesi/coreani, emoji e spazi a larghezza zero sono tutti `char` validi. Gli Unicode scalar value vanno da U+0000 a U+D7FF e da U+E000 a U+10FFFF inclusi. Attenzione: il «carattere» come lo intendi intuitivamente non coincide sempre con un `char` (se ne parla nel capitolo 8)."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let c = 'z';\n    let z: char = 'ℤ';\n    let heart_eyed_cat = '😻';\n    println!(\"{c} {z} {heart_eyed_cat}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "**Tipi composti.** Raggruppano più valori in un unico tipo. Rust ne ha due primitivi: **tuple** e **array**."
        },
        {
          "type": "p",
          "text": "**Tuple.** Raggruppano valori di **tipi diversi**. Hanno **lunghezza fissa**: una volta dichiarate non crescono né si accorciano. Per estrarre i valori si può **destrutturare** con un pattern, oppure accedere per indice con il punto (`.0`, `.1`…; il primo indice è 0)."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let tup: (i32, f64, u8) = (500, 6.4, 1);\n\n    let (x, y, z) = tup; // destrutturazione\n    println!(\"The value of y is: {y}\");\n\n    let five_hundred = tup.0;\n    let one = tup.2;\n    println!(\"{five_hundred} {one} {x} {z}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "La tupla senza valori ha un nome speciale: **unit**. Sia il valore sia il tipo si scrivono `()` e rappresentano un valore vuoto o un tipo di ritorno vuoto. Le espressioni restituiscono implicitamente `()` se non restituiscono altro."
        },
        {
          "type": "p",
          "text": "**Array.** Tutti gli elementi devono avere lo **stesso tipo** e la lunghezza è **fissa**. Sono utili quando vuoi i dati sullo **stack** invece che sullo heap (capitolo 4) o quando il numero di elementi non cambia mai (ad esempio i 12 mesi). Se ti serve una collezione che cresce o si riduce usa un **vettore** (`Vec`, capitolo 8), che vive sullo heap: nel dubbio, probabilmente ti serve un vettore."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let a: [i32; 5] = [1, 2, 3, 4, 5]; // tipo: [tipo_elemento; lunghezza]\n    let b = [3; 5];                   // [3, 3, 3, 3, 3]\n    let months = [\"January\", \"February\", \"March\", \"April\", \"May\", \"June\", \"July\",\n                  \"August\", \"September\", \"October\", \"November\", \"December\"];\n\n    let first = a[0];\n    let second = a[1];\n    println!(\"{first} {second} {} {}\", b[4], months[11]);\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "**Accesso fuori dai limiti.** Un array è un unico blocco di memoria di dimensione nota. Se l'indice è **maggiore o uguale alla lunghezza**, Rust va in **panic** a runtime: `index out of bounds: the len is 5 but the index is 10`. Il controllo deve avvenire durante l'esecuzione perché il compilatore non può sapere, ad esempio, cosa inserirà l'utente."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let a = [1, 2, 3, 4, 5];\n    // indice noto solo a runtime (numero di argomenti + 9 => almeno 10)\n    let index = std::env::args().count() + 9;\n    let element = a[index]; // panic: index out of bounds\n    println!(\"The value of the element at index {index} is: {element}\");\n}",
          "runnable": true,
          "caption": "Compila, ma va in panic durante l'esecuzione"
        },
        {
          "type": "p",
          "text": "È il principio di **memory safety** di Rust in azione: in molti linguaggi di basso livello questo controllo non c'è e un indice sbagliato fa leggere memoria non valida. Rust invece termina subito invece di permettere l'accesso."
        },
        {
          "type": "tip",
          "text": "Se l'indice fuori dai limiti è una costante nota al compilatore (`a[10]` su un array di 5), Rust se ne accorge già in compilazione: `error: this operation will panic at runtime`."
        }
      ]
    },
    {
      "id": "3.3",
      "title": "Funzioni",
      "blocks": [
        {
          "type": "p",
          "text": "Le funzioni si dichiarano con `fn`, seguito dal nome, dalle parentesi e dal corpo tra graffe. Per nomi di funzioni e variabili la convenzione è lo **snake case**: tutto minuscolo, parole separate da underscore. Rust **non si preoccupa dell'ordine**: puoi definire una funzione prima o dopo `main`, purché sia in uno scope visibile dal chiamante."
        },
        {
          "type": "code",
          "code": "fn main() {\n    println!(\"Hello, world!\");\n\n    another_function();\n}\n\nfn another_function() {\n    println!(\"Another function.\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "**Parametri.** Sono variabili speciali che fanno parte della **firma** della funzione. Tecnicamente i valori concreti passati alla chiamata si chiamano **argomenti**, ma nel parlato i due termini si usano in modo intercambiabile. **Nella firma il tipo di ogni parametro è obbligatorio**: è una scelta deliberata, così il compilatore quasi non ha mai bisogno di annotazioni altrove e può dare messaggi d'errore migliori. Più parametri si separano con virgole."
        },
        {
          "type": "code",
          "code": "fn main() {\n    print_labeled_measurement(5, 'h');\n}\n\nfn print_labeled_measurement(value: i32, unit_label: char) {\n    println!(\"The measurement is: {value}{unit_label}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "**Istruzioni ed espressioni.** Il corpo di una funzione è una serie di **istruzioni** (*statements*) che può terminare con un'**espressione** (*expression*). Rust è un linguaggio **basato sulle espressioni**, e questa distinzione è fondamentale:"
        },
        {
          "type": "list",
          "items": [
            "Le **istruzioni** eseguono un'azione e **non restituiscono un valore**. `let y = 6;` è un'istruzione; anche la definizione di una funzione lo è.",
            "Le **espressioni** vengono **valutate e producono un valore**. `5 + 6` vale 11; il `6` in `let y = 6;` è un'espressione; chiamare una funzione o una macro è un'espressione; un blocco `{ }` è un'espressione."
          ]
        },
        {
          "type": "code",
          "code": "fn main() {\n    let x = (let y = 6);\n}",
          "compileError": true,
          "caption": "Non compila: error: expected expression, found `let` statement"
        },
        {
          "type": "p",
          "text": "`let y = 6` non restituisce nulla, quindi non c'è niente da legare a `x`. In C o Ruby l'assegnazione restituisce il valore assegnato e si può scrivere `x = y = 6`; **in Rust no**."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let y = {\n        let x = 3;\n        x + 1\n    };\n\n    println!(\"The value of y is: {y}\");\n}",
          "runnable": true,
          "caption": "Un blocco è un'espressione: qui vale 4"
        },
        {
          "type": "p",
          "text": "Nota che `x + 1` **non ha il punto e virgola**. Le espressioni non includono il `;` finale: **se aggiungi un punto e virgola a un'espressione la trasformi in un'istruzione**, che non restituisce un valore."
        },
        {
          "type": "p",
          "text": "**Valori di ritorno.** I valori restituiti non hanno nome, ma il loro tipo va dichiarato dopo una freccia `->`. Il valore di ritorno è il **valore dell'ultima espressione** del corpo. Si può uscire prima con `return valore;`, ma la maggior parte delle funzioni restituisce implicitamente l'ultima espressione."
        },
        {
          "type": "code",
          "code": "fn five() -> i32 {\n    5\n}\n\nfn plus_one(x: i32) -> i32 {\n    x + 1\n}\n\nfn main() {\n    let x = five();\n    let y = plus_one(x);\n    println!(\"x = {x}, y = {y}\");\n}",
          "runnable": true
        },
        {
          "type": "code",
          "code": "fn main() {\n    let x = plus_one(5);\n    println!(\"The value of x is: {x}\");\n}\n\nfn plus_one(x: i32) -> i32 {\n    x + 1;\n}",
          "compileError": true,
          "caption": "Non compila: error[E0308]: mismatched types — expected `i32`, found `()`"
        },
        {
          "type": "p",
          "text": "Con il punto e virgola, `x + 1;` diventa un'istruzione: il corpo non ha un'espressione finale, quindi restituisce implicitamente `()` (unit), in contraddizione con `-> i32`. Il compilatore lo dice chiaramente: `implicitly returns () as its body has no tail or return expression` e suggerisce `help: remove this semicolon to return this value`."
        },
        {
          "type": "warn",
          "text": "Il punto e virgola di troppo alla fine di una funzione è uno degli errori più comuni all'inizio. Se vedi `expected X, found ()`, guarda l'ultima riga del corpo."
        }
      ]
    },
    {
      "id": "3.4",
      "title": "Commenti",
      "blocks": [
        {
          "type": "p",
          "text": "I commenti sono testo che il compilatore ignora ma che aiuta chi legge il codice. In Rust lo stile idiomatico è iniziare il commento con **due slash** `//`: il commento dura fino alla fine della riga. Per commenti su più righe si mette `//` su ogni riga."
        },
        {
          "type": "code",
          "code": "fn main() {\n    // So we're doing something complicated here, long enough that we need\n    // multiple lines of comments to do it! Whew! Hopefully, this comment will\n    // explain what's going on.\n\n    let lucky_number = 7; // I'm feeling lucky today\n\n    // I'm feeling lucky today\n    let another_lucky_number = 7;\n    println!(\"{lucky_number} {another_lucky_number}\");\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "Un commento può stare alla fine di una riga di codice, ma più spesso lo troverai **su una riga separata, sopra il codice che descrive**."
        },
        {
          "type": "tip",
          "text": "Esiste anche un altro tipo di commento, i **commenti di documentazione** (*documentation comments*), trattati nella sezione «Publishing a Crate to Crates.io» del capitolo 14."
        }
      ]
    },
    {
      "id": "3.5",
      "title": "Controllo di flusso",
      "blocks": [
        {
          "type": "p",
          "text": "I costrutti più comuni per controllare il flusso di esecuzione in Rust sono le espressioni **`if`** e i **cicli**."
        },
        {
          "type": "p",
          "text": "**Espressioni `if`.** Un `if` esegue un blocco se una condizione è vera. I blocchi associati alle condizioni si chiamano talvolta **rami** (*arms*), come i rami di `match`. L'`else` è facoltativo: senza `else`, se la condizione è falsa il blocco viene semplicemente saltato."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let number = 3;\n\n    if number < 5 {\n        println!(\"condition was true\");\n    } else {\n        println!(\"condition was false\");\n    }\n}",
          "runnable": true
        },
        {
          "type": "p",
          "text": "La condizione **deve essere un `bool`**. A differenza di Ruby o JavaScript, Rust non converte automaticamente altri tipi in booleano:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let number = 3;\n\n    if number {\n        println!(\"number was three\");\n    }\n}",
          "compileError": true,
          "caption": "Non compila: error[E0308]: mismatched types — expected `bool`, found integer"
        },
        {
          "type": "p",
          "text": "Bisogna essere espliciti: `if number != 0 { ... }`."
        },
        {
          "type": "p",
          "text": "**`else if`.** Si possono concatenare più condizioni. Rust le valuta **in ordine** ed esegue **solo il primo ramo vero**; trovato quello, non controlla nemmeno le altre."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let number = 6;\n\n    if number % 4 == 0 {\n        println!(\"number is divisible by 4\");\n    } else if number % 3 == 0 {\n        println!(\"number is divisible by 3\");\n    } else if number % 2 == 0 {\n        println!(\"number is divisible by 2\");\n    } else {\n        println!(\"number is not divisible by 4, 3, or 2\");\n    }\n}",
          "runnable": true,
          "caption": "Stampa solo «divisible by 3», anche se 6 è divisibile anche per 2"
        },
        {
          "type": "tip",
          "text": "Troppi `else if` rendono il codice confuso: il capitolo 6 introduce `match`, un costrutto più potente per questi casi."
        },
        {
          "type": "p",
          "text": "**`if` in un `let`.** Poiché `if` è un'espressione, può stare a destra di un `let`. Il valore dell'intero `if` dipende dal ramo eseguito, quindi **tutti i rami devono produrre lo stesso tipo**: il tipo di una variabile deve essere noto a compile time."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let condition = true;\n    let number = if condition { 5 } else { 6 };\n\n    println!(\"The value of number is: {number}\");\n}",
          "runnable": true,
          "caption": "Listing 3-2"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let condition = true;\n\n    let number = if condition { 5 } else { \"six\" };\n\n    println!(\"The value of number is: {number}\");\n}",
          "compileError": true,
          "caption": "Non compila: error[E0308]: `if` and `else` have incompatible types"
        },
        {
          "type": "p",
          "text": "**Cicli.** Rust ha tre tipi di ciclo: `loop`, `while` e `for`."
        },
        {
          "type": "p",
          "text": "**`loop`** ripete un blocco all'infinito, finché non gli dici esplicitamente di fermarsi con **`break`** (o finché non interrompi con ctrl-C). **`continue`** salta il resto dell'iterazione corrente e passa alla successiva."
        },
        {
          "type": "p",
          "text": "**Restituire valori da un `loop`.** Un uso tipico di `loop` è ritentare un'operazione che può fallire. Per passare il risultato fuori dal ciclo, si mette il valore **dopo `break`**:"
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut counter = 0;\n\n    let result = loop {\n        counter += 1;\n\n        if counter == 10 {\n            break counter * 2;\n        }\n    };\n\n    println!(\"The result is {result}\");\n}",
          "runnable": true,
          "caption": "Stampa: The result is 20"
        },
        {
          "type": "p",
          "text": "Si può anche usare `return` dentro un ciclo: **`break` esce solo dal ciclo corrente, `return` esce sempre dalla funzione corrente**."
        },
        {
          "type": "p",
          "text": "**Etichette dei cicli.** Con cicli annidati, `break` e `continue` si applicano al ciclo **più interno**. Puoi dare un'**etichetta** a un ciclo (deve iniziare con un apice singolo, es. `'counting_up`) e usarla con `break` o `continue` per riferirti a quel ciclo."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut count = 0;\n    'counting_up: loop {\n        println!(\"count = {count}\");\n        let mut remaining = 10;\n\n        loop {\n            println!(\"remaining = {remaining}\");\n            if remaining == 9 {\n                break;\n            }\n            if count == 2 {\n                break 'counting_up;\n            }\n            remaining -= 1;\n        }\n\n        count += 1;\n    }\n    println!(\"End count = {count}\");\n}",
          "runnable": true,
          "caption": "Il break senza etichetta esce dal ciclo interno; break 'counting_up esce da quello esterno"
        },
        {
          "type": "p",
          "text": "**`while`.** Valutare una condizione a ogni giro è così comune che Rust ha un costrutto apposito: il ciclo `while` gira **finché la condizione è vera**. Evita l'annidamento che servirebbe combinando `loop`, `if`, `else` e `break`."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let mut number = 3;\n\n    while number != 0 {\n        println!(\"{number}!\");\n\n        number -= 1;\n    }\n\n    println!(\"LIFTOFF!!!\");\n}",
          "runnable": true,
          "caption": "Listing 3-3"
        },
        {
          "type": "p",
          "text": "**`for`.** Si potrebbe scorrere un array con `while` e un indice, ma è **soggetto a errori** (se cambi la lunghezza dell'array e dimentichi la condizione, panic) e **più lento**, perché a ogni iterazione c'è il controllo dei limiti. Il ciclo `for` esegue del codice **per ogni elemento** di una collezione: è più sicuro, più conciso e può generare codice macchina più efficiente."
        },
        {
          "type": "code",
          "code": "fn main() {\n    let a = [10, 20, 30, 40, 50];\n\n    for element in a {\n        println!(\"the value is: {element}\");\n    }\n}",
          "runnable": true,
          "caption": "Listing 3-5"
        },
        {
          "type": "p",
          "text": "Per la sua sicurezza e concisione, `for` è il ciclo **più usato** in Rust, anche per ripetere qualcosa un certo numero di volte: si usa un **`Range`** della libreria standard, che genera i numeri in sequenza da un valore iniziale fino a uno finale **escluso**. Il metodo `rev` inverte l'intervallo."
        },
        {
          "type": "code",
          "code": "fn main() {\n    for number in (1..4).rev() {\n        println!(\"{number}!\");\n    }\n    println!(\"LIFTOFF!!!\");\n}",
          "runnable": true,
          "caption": "1..4 produce 1, 2, 3; rev() li inverte"
        },
        {
          "type": "table",
          "head": [
            "Ciclo",
            "Quando usarlo"
          ],
          "rows": [
            [
              "`loop`",
              "Ripetere finché non decidi tu di uscire con `break` (anche restituendo un valore)"
            ],
            [
              "`while cond`",
              "Ripetere finché una condizione resta vera"
            ],
            [
              "`for x in collezione`",
              "Scorrere gli elementi di una collezione o di un range: la scelta di default"
            ]
          ]
        }
      ]
    }
  ],
  "keyPoints": [
    "Le variabili sono immutabili per default; riassegnarne una senza `mut` dà E0384.",
    "Le costanti (`const`) sono sempre immutabili, richiedono il tipo, accettano solo espressioni costanti e possono stare nello scope globale.",
    "Lo shadowing (`let x = ...` ripetuto) crea una nuova variabile e può cambiarne il tipo; `mut` cambia solo il valore.",
    "Interi: `i8`…`i128`, `u8`…`u128`, `isize`/`usize`; default `i32`; `usize` per gli indici.",
    "Overflow: panic in debug, wrapping in release; usa `wrapping_*`, `checked_*`, `overflowing_*`, `saturating_*` per gestirlo esplicitamente.",
    "Float: `f32`/`f64`, default `f64`; la divisione intera tronca verso zero.",
    "`bool` occupa 1 byte; `char` 4 byte ed è un Unicode scalar value (apici singoli).",
    "Tuple: tipi misti, lunghezza fissa, destrutturazione o `.0`; `()` è il tipo/valore unit.",
    "Array: stesso tipo, lunghezza fissa, `[T; N]`; un indice fuori dai limiti causa panic a runtime.",
    "Le istruzioni non restituiscono valori, le espressioni sì; un `;` trasforma un'espressione in istruzione.",
    "Una funzione restituisce il valore della sua ultima espressione; i tipi dei parametri sono obbligatori.",
    "La condizione di `if` deve essere `bool`; i rami di un `if` usato come valore devono avere lo stesso tipo.",
    "`break valore` restituisce un valore da `loop`; le etichette `'nome` permettono di uscire da cicli esterni.",
    "`for` è il ciclo idiomatico; `(a..b)` esclude `b`, `.rev()` inverte."
  ],
  "exercises": [
    {
      "title": "Convertitore di temperature",
      "text": "Scrivi un programma con due funzioni `fahrenheit_to_celsius(f: f64) -> f64` e `celsius_to_fahrenheit(c: f64) -> f64` e stampa una tabella di conversione da -20 °C a 40 °C a passi di 10 usando un ciclo `for`.",
      "hint": "C = (F − 32) × 5 / 9. Per i passi puoi scorrere un array `[-20, -10, 0, 10, 20, 30, 40]` oppure un range e moltiplicare per 10. Ricorda: niente `;` sull'ultima espressione delle funzioni."
    },
    {
      "title": "Fibonacci",
      "text": "Scrivi `fn fibonacci(n: u32) -> u64` che restituisce l'n-esimo numero di Fibonacci in modo iterativo. Poi trova il primo `n` per cui il risultato non sta più in un `u64` usando `checked_add` invece di andare in overflow.",
      "hint": "`checked_add` restituisce `None` in caso di overflow: puoi usare un `loop` con `break` che restituisce il valore di `n`."
    },
    {
      "title": "I dodici giorni di Natale",
      "text": "Stampa il testo della canzone «The Twelve Days of Christmas» sfruttando la ripetizione: un array con i dodici regali e un array con gli ordinali, un ciclo esterno sui giorni e uno interno, in ordine inverso, sui regali.",
      "hint": "Per il ciclo interno: `for i in (0..=giorno).rev()`. Attenzione al caso speciale «and a partridge» dal secondo giorno in poi."
    },
    {
      "title": "Esploratore di tipi",
      "text": "Scrivi un programma che stampi i valori minimo e massimo di `i8`, `u8`, `i32` e `u64` (usa `i8::MIN`, `i8::MAX`, ecc.), verifica che `-7 / 2` e `7 / -2` troncano verso zero e prova a provocare un overflow in debug e poi in release con un valore letto da `std::env::args().count()`.",
      "hint": "Con valori costanti il compilatore rifiuta l'overflow; con un valore noto solo a runtime vedrai il panic in debug e il wrapping con `cargo run --release`."
    }
  ],
  "quiz": [
    {
      "q": "Questo codice compila?",
      "code": "fn main() {\n    let x = 5;\n    x = 6;\n    println!(\"{x}\");\n}",
      "options": [
        "Sì, stampa 6",
        "No: error[E0384] cannot assign twice to immutable variable",
        "Sì, ma con un warning",
        "No: error[E0308] mismatched types"
      ],
      "answer": 1,
      "explain": "Le variabili sono immutabili per default. Per riassegnare serve `let mut x = 5;` — il compilatore stesso lo suggerisce. In alternativa si può usare lo shadowing: `let x = 6;`.",
      "section": "3.1"
    },
    {
      "q": "Quali affermazioni sulle costanti (`const`) sono vere? (più risposte)",
      "options": [
        "Il tipo deve sempre essere annotato",
        "Si può usare `const mut`",
        "Possono essere dichiarate nello scope globale",
        "Possono essere il risultato di una funzione che legge l'input dell'utente",
        "Per convenzione si scrivono in MAIUSCOLO_CON_UNDERSCORE"
      ],
      "answer": [
        0,
        2,
        4
      ],
      "multi": true,
      "explain": "Le costanti richiedono sempre il tipo, possono stare in qualunque scope (anche globale) e si scrivono in maiuscolo. Non ammettono `mut` (sono sempre immutabili) e il valore deve essere un'espressione costante, calcolabile a compile time: niente input utente.",
      "section": "3.1"
    },
    {
      "q": "Cosa stampa questo programma?",
      "code": "fn main() {\n    let x = 5;\n    let x = x + 1;\n    {\n        let x = x * 2;\n        println!(\"{x}\");\n    }\n    println!(\"{x}\");\n}",
      "options": [
        "12 e 12",
        "12 e 6",
        "10 e 5",
        "Non compila: x è immutabile"
      ],
      "answer": 1,
      "explain": "Ogni `let x` crea una nuova variabile che oscura la precedente. Nello scope interno `x` vale 6 × 2 = 12; alla fine dello scope lo shadowing interno termina e `x` torna a 6. Non c'è nessuna mutazione, quindi `mut` non serve.",
      "section": "3.1"
    },
    {
      "q": "Perché questo codice non compila?",
      "code": "fn main() {\n    let mut spaces = \"   \";\n    spaces = spaces.len();\n}",
      "options": [
        "Perché `spaces` non è mutabile",
        "Perché `mut` permette di cambiare il valore ma non il tipo: `&str` contro `usize` (E0308)",
        "Perché `len()` non esiste su `&str`",
        "Perché manca il punto e virgola"
      ],
      "answer": 1,
      "explain": "Una variabile ha un solo tipo per tutta la sua vita. Per riusare il nome con un tipo diverso si usa lo shadowing: `let spaces = spaces.len();`, che crea una nuova variabile.",
      "section": "3.1"
    },
    {
      "q": "Qual è l'intervallo di valori di un `i8`?",
      "options": [
        "0 .. 255",
        "−127 .. 127",
        "−128 .. 127",
        "−256 .. 255"
      ],
      "answer": 2,
      "explain": "Un intero con segno a n bit in complemento a due va da −(2^(n−1)) a 2^(n−1) − 1: per 8 bit, da −128 a 127. Un `u8` va invece da 0 a 255.",
      "section": "3.2"
    },
    {
      "q": "In un programma compilato con `--release`, una variabile `u8` con valore 255 (calcolato a runtime) viene incrementata di 1. Cosa succede?",
      "options": [
        "Panic",
        "Il valore diventa 0 (wrapping in complemento a due)",
        "Il valore resta 255",
        "Il valore diventa 256 perché Rust promuove a `u16`"
      ],
      "answer": 1,
      "explain": "In release i controlli di overflow non ci sono e avviene il wrapping: 256 diventa 0. In debug invece il programma va in panic. Affidarsi al wrapping è considerato un errore: se lo vuoi davvero, usa `wrapping_add`; altrimenti `checked_add` o `saturating_add`.",
      "section": "3.2"
    },
    {
      "q": "Cosa restituisce `250u8.checked_add(10)`?",
      "options": [
        "`4`",
        "`255`",
        "`None`",
        "`(4, true)`"
      ],
      "answer": 2,
      "explain": "I metodi `checked_*` restituiscono `None` in caso di overflow (e `Some(valore)` altrimenti). `wrapping_add` darebbe 4, `saturating_add` 255, `overflowing_add` la coppia `(4, true)`.",
      "section": "3.2"
    },
    {
      "q": "Quanto vale `-5 / 3` con interi in Rust?",
      "options": [
        "-2",
        "-1",
        "-1.666…",
        "Non compila"
      ],
      "answer": 1,
      "explain": "La divisione tra interi tronca verso zero: −1,666… diventa −1 (non −2 come farebbe un arrotondamento verso il basso).",
      "section": "3.2"
    },
    {
      "q": "Quale affermazione sul tipo `char` è corretta?",
      "options": [
        "Occupa 1 byte e contiene solo ASCII",
        "Occupa 4 byte e rappresenta un Unicode scalar value",
        "Si scrive tra virgolette doppie",
        "È un alias di `u8`"
      ],
      "answer": 1,
      "explain": "`char` occupa 4 byte e può contenere lettere accentate, ideogrammi, emoji… I letterali `char` usano apici singoli (`'z'`); le virgolette doppie sono per le stringhe. È `u8` che contiene un singolo byte (letterale `b'A'`).",
      "section": "3.2"
    },
    {
      "q": "Data `let tup = (500, 6.4, 1);`, come ottieni il valore `6.4`?",
      "options": [
        "`tup[1]`",
        "`tup.1`",
        "`tup.get(1)`",
        "`tup(1)`"
      ],
      "answer": 1,
      "explain": "Agli elementi di una tupla si accede con il punto seguito dall'indice (partendo da 0): `tup.1`. In alternativa si destruttura: `let (x, y, z) = tup;`. Le parentesi quadre sono per array e slice.",
      "section": "3.2"
    },
    {
      "q": "Cosa rappresenta `()` in Rust?",
      "options": [
        "Un array vuoto",
        "Il tipo e il valore *unit*: una tupla senza elementi",
        "Un puntatore nullo",
        "Una funzione anonima"
      ],
      "answer": 1,
      "explain": "`()` è la tupla vuota, detta unit: rappresenta un valore vuoto o un tipo di ritorno vuoto. Le espressioni che non restituiscono altro restituiscono implicitamente `()` — è il motivo dell'errore «expected `i32`, found `()`».",
      "section": "3.2"
    },
    {
      "q": "Quale dichiarazione crea un array di cinque elementi tutti uguali a 3?",
      "options": [
        "`let a = [5; 3];`",
        "`let a = [3; 5];`",
        "`let a: [3; 5];`",
        "`let a = [3, 5];`"
      ],
      "answer": 1,
      "explain": "La sintassi è `[valore_iniziale; lunghezza]`: `[3; 5]` equivale a `[3, 3, 3, 3, 3]`. `[5; 3]` sarebbe `[5, 5, 5]`. Nel tipo invece si scrive `[tipo; lunghezza]`, ad esempio `[i32; 5]`.",
      "section": "3.2"
    },
    {
      "q": "Un programma legge un indice dall'utente e accede a `a[index]` su un array di 5 elementi. L'utente inserisce 10. Cosa succede?",
      "options": [
        "Rust legge memoria casuale",
        "Errore di compilazione",
        "Il programma va in panic con «index out of bounds»",
        "Restituisce l'ultimo elemento"
      ],
      "answer": 2,
      "explain": "Rust controlla a runtime che l'indice sia minore della lunghezza; se non lo è va in panic invece di permettere un accesso a memoria non valida. Il compilatore non può saperlo prima, perché il valore arriva dall'utente.",
      "section": "3.2"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn main() {\n    let x = (let y = 6);\n}",
      "options": [
        "Sì, x e y valgono 6",
        "Sì, x vale ()",
        "No: `let` è un'istruzione e non restituisce un valore",
        "No: mancano le annotazioni di tipo"
      ],
      "answer": 2,
      "explain": "In Rust `let y = 6` è un'istruzione (statement) e non produce un valore, quindi non c'è nulla da assegnare a `x`. A differenza di C o Ruby, non si può scrivere `x = y = 6`.",
      "section": "3.3"
    },
    {
      "q": "Cosa stampa questo programma?",
      "code": "fn main() {\n    let y = {\n        let x = 3;\n        x + 1\n    };\n    println!(\"{y}\");\n}",
      "options": [
        "3",
        "4",
        "()",
        "Non compila: manca il punto e virgola dopo `x + 1`"
      ],
      "answer": 1,
      "explain": "Un blocco è un'espressione: il suo valore è quello dell'ultima espressione, `x + 1` = 4. Proprio l'assenza del `;` rende `x + 1` il valore del blocco; con il `;` il blocco varrebbe `()`.",
      "section": "3.3"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn plus_one(x: i32) -> i32 {\n    x + 1;\n}\n\nfn main() {\n    println!(\"{}\", plus_one(5));\n}",
      "options": [
        "Sì, stampa 6",
        "No: E0308, la funzione restituisce `()` invece di `i32` per via del `;`",
        "No: manca `return`",
        "Sì, ma stampa `()`"
      ],
      "answer": 1,
      "explain": "Il `;` trasforma `x + 1` in un'istruzione, quindi il corpo non ha un'espressione finale e restituisce implicitamente `()`. Il compilatore suggerisce di rimuovere il punto e virgola. `return` non è necessario.",
      "section": "3.3"
    },
    {
      "q": "Quale firma di funzione è valida in Rust?",
      "options": [
        "`fn area(w, h) -> u32`",
        "`fn area(w: u32, h: u32) -> u32`",
        "`fn area(u32 w, u32 h): u32`",
        "`fn Area(w: u32, h: u32) => u32`"
      ],
      "answer": 1,
      "explain": "Nella firma il tipo di ogni parametro è obbligatorio (`nome: Tipo`) e il tipo di ritorno segue `->`. Per convenzione i nomi delle funzioni sono in snake case.",
      "section": "3.3"
    },
    {
      "q": "Qual è il modo idiomatico di scrivere un commento in Rust?",
      "options": [
        "`# commento`",
        "`// commento`, ripetuto su ogni riga se serve più di una riga",
        "`-- commento`",
        "`<!-- commento -->`"
      ],
      "answer": 1,
      "explain": "Lo stile idiomatico è `//` fino a fine riga, ripetuto su ogni riga per i commenti lunghi; di solito il commento sta su una riga a sé, sopra il codice che descrive. I commenti di documentazione sono trattati nel capitolo 14.",
      "section": "3.4"
    },
    {
      "q": "Questo codice compila?",
      "code": "fn main() {\n    let number = 3;\n    if number {\n        println!(\"three\");\n    }\n}",
      "options": [
        "Sì: 3 è «truthy»",
        "No: E0308, la condizione di `if` deve essere `bool`",
        "Sì, ma con un warning",
        "No: manca `else`"
      ],
      "answer": 1,
      "explain": "Rust non converte implicitamente interi in booleani come Ruby o JavaScript. Bisogna scrivere una condizione esplicita, ad esempio `if number != 0`. L'`else` è facoltativo.",
      "section": "3.5"
    },
    {
      "q": "Cosa stampa questo codice con `number = 6`?",
      "code": "if number % 4 == 0 {\n    println!(\"4\");\n} else if number % 3 == 0 {\n    println!(\"3\");\n} else if number % 2 == 0 {\n    println!(\"2\");\n}",
      "options": [
        "3 e 2",
        "Solo 3",
        "Solo 2",
        "Niente"
      ],
      "answer": 1,
      "explain": "Rust valuta le condizioni in ordine ed esegue solo il primo ramo vero, poi non controlla le altre. 6 non è divisibile per 4 ma per 3: stampa solo «3», anche se 6 è divisibile anche per 2.",
      "section": "3.5"
    },
    {
      "q": "Perché `let number = if condition { 5 } else { \"six\" };` non compila?",
      "options": [
        "Perché `if` non può stare a destra di un `let`",
        "Perché i rami producono tipi diversi (intero e `&str`) e la variabile deve avere un solo tipo noto a compile time",
        "Perché manca il punto e virgola dopo 5",
        "Perché `condition` non è dichiarata `mut`"
      ],
      "answer": 1,
      "explain": "`if` è un'espressione e può stare in un `let`, ma tutti i rami devono avere lo stesso tipo: il compilatore deve conoscere il tipo di `number` a compile time. Errore: E0308 «`if` and `else` have incompatible types».",
      "section": "3.5"
    },
    {
      "q": "Cosa stampa questo programma?",
      "code": "fn main() {\n    let mut counter = 0;\n    let result = loop {\n        counter += 1;\n        if counter == 10 {\n            break counter * 2;\n        }\n    };\n    println!(\"{result}\");\n}",
      "options": [
        "10",
        "20",
        "()",
        "Non compila: `loop` non restituisce valori"
      ],
      "answer": 1,
      "explain": "Il valore scritto dopo `break` diventa il valore dell'espressione `loop`. Quando `counter` arriva a 10, `break counter * 2` esce restituendo 20.",
      "section": "3.5"
    },
    {
      "q": "In due cicli annidati, come esci direttamente dal ciclo esterno dall'interno di quello interno?",
      "options": [
        "`break break;`",
        "`return;` (sempre equivalente)",
        "Dando un'etichetta al ciclo esterno (es. `'outer: loop`) e usando `break 'outer;`",
        "Non è possibile in Rust"
      ],
      "answer": 2,
      "explain": "`break` e `continue` agiscono sul ciclo più interno; con un'etichetta che inizia con un apice singolo puoi indicare un ciclo esterno. `return` invece esce dall'intera funzione, che è un'altra cosa.",
      "section": "3.5"
    },
    {
      "q": "Cosa stampa `for n in (1..4).rev() { print!(\"{n} \"); }`?",
      "options": [
        "`4 3 2 1 `",
        "`3 2 1 `",
        "`1 2 3 `",
        "`3 2 1 0 `"
      ],
      "answer": 1,
      "explain": "Il range `1..4` include l'inizio ed esclude la fine: 1, 2, 3. `rev()` lo inverte: 3, 2, 1. Per includere il 4 servirebbe `1..=4`.",
      "section": "3.5"
    },
    {
      "q": "Perché per scorrere un array è preferibile `for elemento in a` rispetto a un `while` con indice?",
      "options": [
        "Perché `while` non può accedere agli array",
        "Perché `for` elimina il rischio di sbagliare i limiti (panic) e non richiede il controllo dell'indice a ogni iterazione",
        "Perché `for` è l'unico ciclo che può usare `break`",
        "Non c'è differenza"
      ],
      "answer": 1,
      "explain": "Con `while index < 5` basta cambiare la lunghezza dell'array e dimenticare la condizione per andare in panic, e ogni accesso indicizzato comporta un controllo dei limiti. `for` è più sicuro, più conciso e può generare codice più efficiente: per questo è il ciclo più usato.",
      "section": "3.5"
    }
  ]
});
