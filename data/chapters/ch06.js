(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch06",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Gli **enum** (enumerazioni) definiscono un tipo elencando le sue possibili **varianti**, ognuna delle quali può contenere dati. Il capitolo presenta `Option<T>`, l'enum con cui Rust sostituisce il `null`, poi l'espressione `match`, che confronta un valore con dei pattern ed è **esaustiva**, e infine le forme concise `if let` e `let...else`. Insieme alle struct, gli enum permettono di modellare il dominio del programma lasciando al compilatore il compito di verificare che tutti i casi siano gestiti.",
  sections: [
    {
      id: "6.1",
      title: "Definire un enum",
      blocks: [
        { type: "p", text: "Le struct raggruppano campi collegati (un `Rectangle` ha `width` **e** `height`). Gli enum invece dicono che un valore è **uno tra** un insieme di valori possibili: un `Rectangle` **oppure** un `Circle` **oppure** un `Triangle`. Il libro usa come esempio gli indirizzi IP: un indirizzo è versione 4 *oppure* versione 6, mai entrambe, ma in entrambi i casi è un indirizzo IP e va trattato come lo stesso tipo." },
        { type: "code", code: `enum IpAddrKind {
    V4,
    V6,
}

fn main() {
    let four = IpAddrKind::V4;
    let six = IpAddrKind::V6;

    route(four);
    route(six);
    route(IpAddrKind::V4);
}

// Accetta QUALSIASI variante, perché sono tutte dello stesso tipo
fn route(ip_kind: IpAddrKind) {}`, caption: "Un enum con due varianti", runnable: true },
        { type: "p", text: "Le varianti stanno nel **namespace** dell'enum e si separano dal suo nome con `::` (`IpAddrKind::V4`). Sia `IpAddrKind::V4` sia `IpAddrKind::V6` hanno tipo `IpAddrKind`, quindi una funzione può accettare entrambe." },
        { type: "p", text: "**Dati dentro le varianti.** Per memorizzare anche l'indirizzo vero e proprio verrebbe da usare una struct con un campo `kind: IpAddrKind` e un campo `address: String`. Ma è più conciso mettere i dati **direttamente nelle varianti**:" },
        { type: "code", code: `enum IpAddr {
    V4(u8, u8, u8, u8),
    V6(String),
}

fn main() {
    let home = IpAddr::V4(127, 0, 0, 1);
    let loopback = IpAddr::V6(String::from("::1"));
}`, caption: "Ogni variante può avere tipi e quantità di dati diversi", runnable: true },
        { type: "p", text: "Due dettagli importanti: (1) il nome di ogni variante diventa anche una **funzione costruttore**: `IpAddr::V4(...)` è una chiamata che riceve i dati e restituisce un'istanza di `IpAddr`, generata automaticamente; (2) ogni variante può avere **tipi e numero di dati diversi** (quattro `u8` per V4, una `String` per V6), cosa impossibile con una singola struct." },
        { type: "tip", text: "Dentro una variante puoi mettere qualunque tipo: stringhe, numeri, struct, persino altri enum. La libreria standard definisce davvero `std::net::IpAddr` con varianti `V4(Ipv4Addr)` e `V6(Ipv6Addr)`, che contengono due struct. Puoi comunque definire il tuo `IpAddr` senza conflitti, perché quello della standard library non è nello scope finché non lo importi (capitolo 7)." },
        { type: "code", code: `enum Message {
    Quit,                       // nessun dato
    Move { x: i32, y: i32 },    // campi con nome, come una struct
    Write(String),              // una String
    ChangeColor(i32, i32, i32), // tre i32
}

impl Message {
    fn call(&self) {
        // qui self è il valore su cui si chiama il metodo
    }
}

fn main() {
    let m = Message::Write(String::from("hello"));
    m.call();
    let _mv = Message::Move { x: 1, y: 2 };
    let _q = Message::Quit;
    let _c = Message::ChangeColor(0, 160, 255);
}`, caption: "Varianti di forme diverse e un metodo su un enum", runnable: true },
        { type: "p", text: "Lo stesso dato si potrebbe rappresentare con quattro struct diverse (una unit struct, una struct classica, due tuple struct), ma ognuna sarebbe un tipo diverso e non potresti scrivere facilmente una funzione che accetta «un messaggio qualunque». Con l'enum `Message` hai **un solo tipo**. E come per le struct, puoi definire **metodi sugli enum** con `impl`." },
        { type: "p", text: "**L'enum Option e l'assenza di null.** Rust **non ha `null`**. Il suo inventore, Tony Hoare, lo ha definito il suo «errore da un miliardo di dollari»: se usi un valore null come se non lo fosse, ottieni un errore, ed è facilissimo farlo perché ogni variabile può essere null. Il *concetto* però è utile (un valore attualmente assente o non valido), quindi Rust lo esprime con un enum della libreria standard:" },
        { type: "code", code: `enum Option<T> {
    None,
    Some(T),
}`, caption: "Definizione di Option<T> nella libreria standard (non va riscritta)" },
        { type: "p", text: "`Option<T>` è nel **prelude**: non serve importarlo, e anche le varianti `Some` e `None` si usano direttamente senza `Option::`. `<T>` è un **parametro di tipo generico** (capitolo 10): `Some` può contenere un dato di qualunque tipo, e ogni tipo concreto produce un tipo diverso (`Option<i32>` ≠ `Option<char>`)." },
        { type: "code", code: `fn main() {
    let some_number = Some(5);          // Option<i32>, dedotto
    let some_char = Some('e');          // Option<char>, dedotto
    let absent_number: Option<i32> = None; // annotazione obbligatoria

    println!("{some_number:?} {some_char:?} {absent_number:?}");
}`, caption: "Con None il compilatore non può dedurre T: serve l'annotazione", runnable: true },
        { type: "p", text: "Perché `Option<T>` è meglio di null? Perché `Option<T>` e `T` sono **tipi diversi**: il compilatore non ti lascia usare un `Option<i8>` come se fosse sicuramente un `i8` valido." },
        { type: "code", code: `fn main() {
    let x: i8 = 5;
    let y: Option<i8> = Some(5);

    let sum = x + y;
}`, compileError: true, caption: "NON compila: error[E0277]: cannot add `Option<i8>` to `i8`" },
        { type: "p", text: "Ovunque un valore ha un tipo che **non** è `Option<T>`, puoi assumere con sicurezza che non sia «null». Per avere un valore possibilmente assente devi **sceglierlo esplicitamente** usando `Option<T>`, e poi sei obbligato a gestire il caso `None` prima di usarlo: devi convertire l'`Option<T>` in `T`. `Option<T>` ha moltissimi metodi utili (vale la pena studiarne la documentazione), ma lo strumento fondamentale per gestire ogni variante è `match`." },
        { type: "warn", text: "Errore tipico: pensare che `Some(5)` «sia» 5. Non lo è: è un `Option<i32>` che contiene 5. Per usare il 5 devi estrarlo (con `match`, `if let`, `let...else` o un metodo di `Option`)." }
      ]
    },
    {
      id: "6.2",
      title: "Il costrutto di controllo match",
      blocks: [
        { type: "p", text: "`match` confronta un valore con una serie di **pattern** ed esegue il codice del primo che corrisponde. I pattern possono essere valori letterali, nomi di variabili, wildcard e molto altro (capitolo 19). La sua forza sta nell'espressività dei pattern e nel fatto che il **compilatore verifica che tutti i casi siano gestiti**. Il libro lo paragona a una macchina smista-monete: ogni moneta cade nel primo foro in cui entra." },
        { type: "code", code: `enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter,
}

fn value_in_cents(coin: Coin) -> u8 {
    match coin {
        Coin::Penny => {
            println!("Lucky penny!");
            1
        }
        Coin::Nickel => 5,
        Coin::Dime => 10,
        Coin::Quarter => 25,
    }
}

fn main() {
    println!("{}", value_in_cents(Coin::Penny));
    println!("{}", value_in_cents(Coin::Quarter));
}`, caption: "match su un enum: ogni braccio è pattern => espressione", runnable: true },
        { type: "list", items: [
          "Dopo `match` c'è un'espressione di **qualunque tipo** (con `if` la condizione deve essere un `bool`).",
          "Ogni **braccio** (arm) ha un pattern, l'operatore `=>` e il codice da eseguire; i bracci sono separati da virgole.",
          "I pattern vengono provati **in ordine**; il primo che corrisponde vince e gli altri non vengono valutati.",
          "Il codice di ogni braccio è un'espressione: il suo valore diventa il valore dell'intero `match`.",
          "Per più righe in un braccio servono le graffe; in quel caso la virgola dopo il braccio è facoltativa."
        ] },
        { type: "p", text: "**Pattern che legano valori.** I bracci possono **legare** (bind) parti del valore a variabili: è così che si estraggono i dati dalle varianti. Facciamo contenere alla variante `Quarter` lo stato americano raffigurato sulla moneta:" },
        { type: "code", code: `#[derive(Debug)]
enum UsState {
    Alabama,
    Alaska,
}

enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter(UsState),
}

fn value_in_cents(coin: Coin) -> u8 {
    match coin {
        Coin::Penny => 1,
        Coin::Nickel => 5,
        Coin::Dime => 10,
        Coin::Quarter(state) => {
            println!("State quarter from {state:?}!");
            25
        }
    }
}

fn main() {
    value_in_cents(Coin::Quarter(UsState::Alaska)); // State quarter from Alaska!
}`, caption: "Coin::Quarter(state) lega la variabile state al dato interno", runnable: true },
        { type: "p", text: "**match con Option<T>.** Lo stesso meccanismo serve per estrarre il `T` da un `Some`. La funzione `plus_one` aggiunge 1 se c'è un valore, altrimenti restituisce `None` senza fare nulla:" },
        { type: "code", code: `fn plus_one(x: Option<i32>) -> Option<i32> {
    match x {
        None => None,
        Some(i) => Some(i + 1),
    }
}

fn main() {
    let five = Some(5);
    let six = plus_one(five);   // Some(5) non corrisponde a None; corrisponde a Some(i) con i = 5
    let none = plus_one(None);  // corrisponde subito al primo braccio
    println!("{six:?} {none:?}"); // Some(6) None
}`, caption: "Il pattern tipico: match su un enum, bind dei dati, codice che li usa", runnable: true },
        { type: "p", text: "**I match sono esaustivi.** I pattern dei bracci devono coprire **tutte** le possibilità. Se dimentichi `None`, il codice non compila:" },
        { type: "code", code: `fn plus_one(x: Option<i32>) -> Option<i32> {
    match x {
        Some(i) => Some(i + 1),
    }
}

fn main() {
    let none = plus_one(None);
}`, compileError: true, caption: "NON compila: error[E0004]: non-exhaustive patterns: `None` not covered" },
        { type: "tip", text: "Rust sa esattamente quale pattern manca e suggerisce persino di aggiungere `None => todo!()`. Nel caso di `Option<T>` l'esaustività ti impedisce di dimenticare il caso «nessun valore»: è proprio ciò che rende impossibile l'errore da un miliardo di dollari." },
        { type: "p", text: "**Pattern catch-all e il segnaposto _.** Spesso vuoi trattare in modo speciale alcuni valori e fare un'azione di default per tutti gli altri. Un pattern che è un **nome di variabile** corrisponde a qualsiasi valore e lo lega a quel nome:" },
        { type: "code", code: `fn main() {
    let dice_roll = 9;
    match dice_roll {
        3 => add_fancy_hat(),
        7 => remove_fancy_hat(),
        other => move_player(other), // catch-all che usa il valore
    }

    match dice_roll {
        3 => add_fancy_hat(),
        7 => remove_fancy_hat(),
        _ => reroll(),               // catch-all che ignora il valore
    }

    match dice_roll {
        3 => add_fancy_hat(),
        7 => remove_fancy_hat(),
        _ => (),                     // non fare nulla
    }
}

fn add_fancy_hat() { println!("cappello!"); }
fn remove_fancy_hat() { println!("niente cappello"); }
fn move_player(num_spaces: u8) { println!("avanti di {num_spaces}"); }
fn reroll() { println!("ritira"); }`, caption: "Tre varianti del catch-all: variabile, _ con azione, _ => ()", runnable: true },
        { type: "p", text: "Il codice compila anche senza elencare tutti i valori di `u8`, perché l'ultimo pattern li copre tutti. `_` è un pattern speciale che corrisponde a **qualunque valore senza legarlo**: Rust non avvisa di una variabile inutilizzata. `_ => ()` usa il valore unit per dire esplicitamente «in tutti gli altri casi non fare niente»." },
        { type: "warn", text: "Il braccio catch-all va messo **per ultimo**: i pattern sono valutati in ordine, quindi un catch-all all'inizio renderebbe irraggiungibili i bracci successivi, e Rust avvisa se aggiungi bracci dopo un catch-all." }
      ]
    },
    {
      id: "6.3",
      title: "Controllo di flusso conciso con if let e let...else",
      blocks: [
        { type: "p", text: "Quando ti interessa **un solo pattern** e vuoi ignorare tutti gli altri, `match` è prolisso: devi aggiungere `_ => ()` solo per soddisfare l'esaustività. `if let` combina `if` e `let` in una forma più breve." },
        { type: "code", code: `fn main() {
    let config_max = Some(3u8);

    // Con match:
    match config_max {
        Some(max) => println!("The maximum is configured to be {max}"),
        _ => (),
    }

    // Equivalente con if let:
    if let Some(max) = config_max {
        println!("The maximum is configured to be {max}");
    }
}`, caption: "if let: pattern = espressione", runnable: true },
        { type: "p", text: "`if let` prende un **pattern** e un'**espressione** separati da `=`. Funziona come un `match` in cui l'espressione è quella data e il pattern è il primo braccio. Il blocco viene eseguito solo se il valore corrisponde, e le variabili legate (qui `max`) sono usabili nel blocco. Puoi pensarlo come **zucchero sintattico** per un `match` che esegue codice per un pattern e ignora tutto il resto." },
        { type: "warn", text: "Con `if let` scrivi meno e indenti meno, ma **perdi il controllo di esaustività** del `match`. La scelta tra i due dipende dalla situazione: vale la pena rinunciare alla verifica in cambio della concisione?" },
        { type: "p", text: "Si può aggiungere un `else` a un `if let`: il suo blocco corrisponde al braccio `_` del `match` equivalente." },
        { type: "code", code: `#[derive(Debug)]
enum UsState {
    Alabama,
    Alaska,
}

enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter(UsState),
}

fn main() {
    let coins = [Coin::Penny, Coin::Quarter(UsState::Alabama), Coin::Dime];
    let mut count = 0;
    for coin in coins {
        if let Coin::Quarter(state) = coin {
            println!("State quarter from {state:?}!");
        } else {
            count += 1;
        }
    }
    println!("Monete non-quarter: {count}");
}`, caption: "if let ... else", runnable: true },
        { type: "p", text: "**Restare sul «happy path» con let...else.** Uno schema comune: se il valore è presente fai un calcolo, altrimenti restituisci un default. Con `if let` il lavoro finisce annidato dentro il blocco, oppure (Listing 6-8) si usa `if let` come espressione in cui un ramo produce il valore e l'altro fa `return`, che è scomodo da leggere. Per questo esiste `let...else`:" },
        { type: "code", code: `#[derive(Debug)]
enum UsState {
    Alabama,
    Alaska,
}

impl UsState {
    fn existed_in(&self, year: u16) -> bool {
        match self {
            UsState::Alabama => year >= 1819,
            UsState::Alaska => year >= 1959,
        }
    }
}

enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter(UsState),
}

fn describe_state_quarter(coin: Coin) -> Option<String> {
    let Coin::Quarter(state) = coin else {
        return None;
    };

    // Da qui in poi state è disponibile nello scope esterno
    if state.existed_in(1900) {
        Some(format!("{state:?} is pretty old, for America!"))
    } else {
        Some(format!("{state:?} is relatively new."))
    }
}

fn main() {
    if let Some(desc) = describe_state_quarter(Coin::Quarter(UsState::Alaska)) {
        println!("{desc}"); // Alaska is relatively new.
    }
    if let Some(desc) = describe_state_quarter(Coin::Quarter(UsState::Alabama)) {
        println!("{desc}"); // Alabama is pretty old, for America!
    }
    println!("{:?}", describe_state_quarter(Coin::Penny)); // None
}`, caption: "let...else: il pattern lega nello scope esterno, l'else esce dalla funzione", runnable: true },
        { type: "list", items: [
          "A sinistra c'è un **pattern**, a destra un'**espressione**, come in `if let`.",
          "Non c'è un ramo `if`, **solo un ramo `else`**.",
          "Se il pattern corrisponde, le variabili vengono legate nello **scope esterno** (non in un blocco annidato).",
          "Se non corrisponde, si entra nell'`else`, che **deve uscire** dalla funzione (nel libro con `return`): non può «proseguire» senza il valore."
        ] },
        { type: "code", code: `fn main() {
    let maybe: Option<i32> = None;
    let Some(n) = maybe else {
        println!("nessun valore");
    };
    println!("{n}");
}`, compileError: true, caption: "NON compila: error[E0308]: `else` clause of `let...else` does not diverge — l'else deve uscire (es. return), altrimenti n non avrebbe un valore" },
        { type: "tip", text: "Regola pratica: usa `match` quando devi gestire più casi e vuoi la garanzia di esaustività; `if let` quando ti interessa un solo pattern; `let...else` quando vuoi estrarre un valore e uscire subito se non c'è, mantenendo il resto della funzione «piatto» sul percorso principale." }
      ]
    }
  ],
  keyPoints: [
    "Un enum dice che un valore è UNO tra un insieme di varianti; le varianti si nominano con `Enum::Variante`.",
    "Ogni variante può contenere dati di tipo e quantità diversi (nessuno, tupla, campi con nome) e il suo nome è anche una funzione costruttore.",
    "Si possono definire metodi sugli enum con `impl`, come per le struct.",
    "Rust non ha null: usa `Option<T>` con le varianti `Some(T)` e `None`, presenti nel prelude.",
    "`Option<T>` e `T` sono tipi diversi: bisogna estrarre il valore gestendo `None` prima di usarlo.",
    "Con `None` da solo il compilatore non deduce `T`: serve un'annotazione come `Option<i32>`.",
    "`match` prova i pattern in ordine, ogni braccio è un'espressione, e il `match` restituisce il valore del braccio scelto.",
    "I pattern possono legare i dati interni delle varianti (`Some(i)`, `Coin::Quarter(state)`).",
    "I `match` sono esaustivi (errore E0004 se manca un caso); `variabile` o `_` fanno da catch-all e vanno messi per ultimi.",
    "`if let` è zucchero per un match con un solo pattern interessante (con `else` facoltativo), ma perde l'esaustività.",
    "`let PATTERN = expr else { return ...; };` lega le variabili nello scope esterno; l'else deve uscire dalla funzione."
  ],
  exercises: [
    {
      title: "Messaggi e match",
      text: "Copia l'enum `Message` (Quit, Move { x, y }, Write(String), ChangeColor(i32, i32, i32)) e implementa `fn call(&self)` con un `match` che stampa un testo diverso per ogni variante, usando i dati interni. In `main` crea un array con un messaggio per variante e chiamali tutti. Poi commenta un braccio e leggi l'errore E0004.",
      hint: "Per la variante con campi il pattern è `Message::Move { x, y } => ...`; per la tupla `Message::ChangeColor(r, g, b) => ...`."
    },
    {
      title: "Monete e stati",
      text: "Estendi `UsState` con almeno 4 stati e `Coin` con `Quarter(UsState)`. Scrivi `value_in_cents`, poi una funzione che, dato un `Vec<Coin>` (o un array), conta il totale in centesimi e stampa lo stato di ogni quarter usando `if let`.",
      hint: "Ricorda `#[derive(Debug)]` su `UsState` per poterlo stampare con `{state:?}`."
    },
    {
      title: "Option senza null",
      text: "Scrivi `fn divide(a: i32, b: i32) -> Option<i32>` che restituisce `None` se `b` è 0. Poi scrivi `fn half_of_division(a: i32, b: i32) -> Option<i32>` che usa `let...else` per estrarre il risultato di `divide` e restituisce metà del valore. Prova anche a sommare direttamente `divide(10, 2) + 1` e osserva l'errore.",
      hint: "`let Some(q) = divide(a, b) else { return None; };`"
    },
    {
      title: "Dadi con catch-all",
      text: "Scrivi un `match` su un `u8` (il lancio di un dado) che gestisce 1 e 6 in modo speciale e usa un catch-all per gli altri valori. Prova tre versioni: con una variabile `other`, con `_ => reroll()`, con `_ => ()`. Poi sposta il catch-all al primo posto e leggi l'avviso del compilatore.",
      hint: "Gli avvisi di «unreachable pattern» compaiono con `cargo build`; il programma compila comunque."
    }
  ],
  quiz: [
    {
      q: "Quando conviene un enum invece di una struct?",
      options: [
        "Quando un valore ha più campi da leggere tutti insieme",
        "Quando un valore è UNO tra un insieme finito di possibilità (es. IP v4 oppure v6)",
        "Quando i dati sono tutti dello stesso tipo",
        "Quando si vuole definire dei metodi"
      ],
      answer: 1,
      explain: "La struct esprime un «e» (larghezza E altezza), l'enum un «oppure» (V4 OPPURE V6). Anche le struct possono avere metodi, quindi questo non è un criterio di scelta.",
      section: "6.1"
    },
    {
      q: "Che tipo hanno `IpAddrKind::V4` e `IpAddrKind::V6`?",
      options: [
        "Due tipi diversi, `V4` e `V6`",
        "Entrambi `IpAddrKind`",
        "`u8`, perché le varianti sono numerate",
        "`&str`"
      ],
      answer: 1,
      explain: "Le varianti sono nel namespace dell'enum ma hanno tutte il tipo dell'enum. Per questo `fn route(ip_kind: IpAddrKind)` accetta entrambe.",
      section: "6.1"
    },
    {
      q: "Cosa è vero riguardo a `enum IpAddr { V4(u8, u8, u8, u8), V6(String) }`? (più risposte)",
      options: [
        "`IpAddr::V4` è anche una funzione costruttore che riceve quattro `u8` e restituisce un `IpAddr`",
        "Le varianti possono contenere tipi e quantità di dati diversi",
        "Tutte le varianti devono contenere gli stessi tipi",
        "Non si può definire perché `IpAddr` esiste già nella standard library"
      ],
      answer: [0, 1],
      multi: true,
      explain: "Il nome di ogni variante diventa una funzione che costruisce un'istanza dell'enum, e ogni variante ha i propri dati. Il nostro `IpAddr` non va in conflitto con `std::net::IpAddr` perché quest'ultimo non è nello scope finché non lo importiamo.",
      section: "6.1"
    },
    {
      q: "Nell'enum `Message`, quale variante ha campi con nome come una struct?",
      code: "enum Message {\n    Quit,\n    Move { x: i32, y: i32 },\n    Write(String),\n    ChangeColor(i32, i32, i32),\n}",
      options: ["Quit", "Move", "Write", "ChangeColor"],
      answer: 1,
      explain: "`Quit` non ha dati (come una unit struct), `Move` ha campi con nome, `Write` e `ChangeColor` hanno dati posizionali (come tuple struct). Il vantaggio rispetto a quattro struct separate è che `Message` è un unico tipo.",
      section: "6.1"
    },
    {
      q: "Perché `let absent: Option<i32> = None;` richiede l'annotazione di tipo, mentre `let n = Some(5);` no?",
      options: [
        "Perché `None` è una parola riservata",
        "Perché dal solo `None` il compilatore non può dedurre quale tipo `T` conterrebbe la variante `Some`",
        "Perché `None` non è nel prelude",
        "Non è vero: l'annotazione non serve mai"
      ],
      answer: 1,
      explain: "Con `Some(5)` il tipo interno si deduce dal valore (`Option<i32>`). `None` non contiene nulla, quindi senza altre informazioni `T` è ignoto. Sia `Some` sia `None` sono nel prelude.",
      section: "6.1"
    },
    {
      q: "Questo codice compila?",
      code: "let x: i8 = 5;\nlet y: Option<i8> = Some(5);\nlet sum = x + y;",
      options: [
        "Sì, `sum` vale 10",
        "Sì, `sum` vale `Some(10)`",
        "No: error[E0277] cannot add `Option<i8>` to `i8`",
        "No: `Some(5)` richiede un tipo `i32`"
      ],
      answer: 2,
      explain: "`Option<i8>` e `i8` sono tipi diversi. È proprio questo il vantaggio rispetto al null: devi prima convertire l'`Option<T>` in `T`, gestendo il caso `None`.",
      section: "6.1"
    },
    {
      q: "Qual è una differenza tra la condizione di `if` e l'espressione dopo `match`?",
      options: [
        "Nessuna differenza",
        "`if` richiede un `bool`, mentre `match` accetta un'espressione di qualunque tipo",
        "`match` richiede un `bool`, `if` qualunque tipo",
        "`match` funziona solo sugli enum"
      ],
      answer: 1,
      explain: "La condizione di un `if` deve valutare a `bool`. In `match` l'espressione può essere di qualsiasi tipo (enum, interi, Option…) e viene confrontata con i pattern.",
      section: "6.2"
    },
    {
      q: "Cosa stampa questo programma?",
      code: "fn plus_one(x: Option<i32>) -> Option<i32> {\n    match x {\n        None => None,\n        Some(i) => Some(i + 1),\n    }\n}\n\nfn main() {\n    println!(\"{:?} {:?}\", plus_one(Some(5)), plus_one(None));\n}",
      options: ["`6 None`", "`Some(6) None`", "`Some(5) None`", "Non compila"],
      answer: 1,
      explain: "`Some(5)` non corrisponde a `None` ma corrisponde a `Some(i)` con `i = 5`, quindi il risultato è `Some(6)`. `None` corrisponde subito al primo braccio e restituisce `None`.",
      section: "6.2"
    },
    {
      q: "Cosa fa il pattern `Coin::Quarter(state)` in un braccio di `match`?",
      options: [
        "Confronta la moneta con una variabile `state` già esistente",
        "Corrisponde alla variante `Quarter` e lega il dato interno alla nuova variabile `state`, usabile nel braccio",
        "Crea una nuova moneta `Quarter`",
        "È un errore: i pattern non possono contenere variabili"
      ],
      answer: 1,
      explain: "I pattern possono legare parti del valore. Se `coin` è `Coin::Quarter(UsState::Alaska)`, nel braccio `state` vale `UsState::Alaska`. È il modo principale per estrarre dati dalle varianti.",
      section: "6.2"
    },
    {
      q: "Che errore produce un `match` su `Option<i32>` con il solo braccio `Some(i) => Some(i + 1)`?",
      options: [
        "Nessuno: i casi mancanti restituiscono un default",
        "error[E0004]: non-exhaustive patterns: `None` not covered",
        "Un panic a runtime quando arriva `None`",
        "error[E0308]: mismatched types"
      ],
      answer: 1,
      explain: "I `match` in Rust sono esaustivi: il codice non compila se un caso non è coperto. Il compilatore indica il pattern mancante e suggerisce di aggiungerlo (ad es. `None => todo!()`).",
      section: "6.2"
    },
    {
      q: "Qual è la differenza tra un braccio `other => move_player(other)` e `_ => reroll()`?",
      options: [
        "Nessuna: sono identici",
        "`other` corrisponde a qualunque valore e lo lega alla variabile; `_` corrisponde a qualunque valore senza legarlo",
        "`_` corrisponde solo ai valori negativi",
        "`other` è una parola chiave speciale di Rust"
      ],
      answer: 1,
      explain: "Entrambi sono catch-all e soddisfano l'esaustività. `other` è semplicemente un nome di variabile scelto da noi; `_` è il pattern speciale che ignora il valore, così Rust non avvisa di una variabile inutilizzata.",
      section: "6.2"
    },
    {
      q: "Cosa succede mettendo il braccio catch-all come PRIMO braccio di un `match`?",
      options: [
        "Errore di compilazione",
        "I bracci successivi non verranno mai eseguiti, e Rust emette un avviso",
        "Rust riordina automaticamente i bracci",
        "Il catch-all viene ignorato"
      ],
      answer: 1,
      explain: "I pattern sono valutati in ordine: un catch-all all'inizio cattura tutto, rendendo irraggiungibili gli altri bracci. Rust avvisa se ci sono bracci dopo un catch-all, perciò va messo per ultimo.",
      section: "6.2"
    },
    {
      q: "Cosa significa `_ => ()` in un `match`?",
      options: [
        "Restituisce una tupla vuota da usare dopo",
        "Per tutti gli altri valori non eseguire alcun codice (valore unit)",
        "Causa un panic",
        "Ripete il match"
      ],
      answer: 1,
      explain: "`()` è il valore unit. `_ => ()` dice esplicitamente che non useremo gli altri valori e non vogliamo fare nulla, soddisfacendo comunque l'esaustività.",
      section: "6.2"
    },
    {
      q: "A cosa equivale questo `if let`?",
      code: "if let Some(max) = config_max {\n    println!(\"max = {max}\");\n}",
      options: [
        "`match config_max { Some(max) => println!(\"max = {max}\"), _ => () }`",
        "`if config_max == Some { ... }`",
        "`let max = config_max; println!(...)`",
        "`while let Some(max) = config_max { ... }`"
      ],
      answer: 0,
      explain: "`if let` è zucchero sintattico per un `match` con un solo braccio significativo e un `_ => ()` implicito. Il blocco gira solo se il valore corrisponde al pattern.",
      section: "6.3"
    },
    {
      q: "Qual è il principale svantaggio di `if let` rispetto a `match`?",
      options: [
        "È più lento a runtime",
        "Non può legare variabili",
        "Si perde il controllo di esaustività",
        "Non può avere un ramo `else`"
      ],
      answer: 2,
      explain: "`if let` riduce boilerplate e indentazione, ma il compilatore non controlla più che tutti i casi siano gestiti. Può legare variabili e può avere un `else`, che corrisponde al braccio `_` del match equivalente.",
      section: "6.3"
    },
    {
      q: "In un `if let ... else`, a cosa corrisponde il blocco `else`?",
      options: [
        "Al primo braccio del `match` equivalente",
        "Al braccio `_` del `match` equivalente",
        "A un `panic!`",
        "A nulla: `if let` non ammette `else`"
      ],
      answer: 1,
      explain: "Il ramo `else` viene eseguito quando il valore non corrisponde al pattern, esattamente come il braccio `_` di un `match`. Esempio: contare le monete che non sono quarter.",
      section: "6.3"
    },
    {
      q: "Dopo questa riga, dove è utilizzabile la variabile `state`?",
      code: "let Coin::Quarter(state) = coin else {\n    return None;\n};",
      options: [
        "Solo dentro il blocco `else`",
        "Nello scope esterno, nel resto della funzione",
        "Da nessuna parte: va riassegnata",
        "Solo in un blocco `if` successivo"
      ],
      answer: 1,
      explain: "Con `let...else`, se il pattern corrisponde le variabili sono legate nello scope esterno: il resto della funzione resta sul «happy path» senza annidamenti. Nel ramo `else` invece `state` non esiste.",
      section: "6.3"
    },
    {
      q: "Questo codice compila?",
      code: "fn main() {\n    let maybe: Option<i32> = None;\n    let Some(n) = maybe else {\n        println!(\"nessun valore\");\n    };\n    println!(\"{n}\");\n}",
      options: [
        "Sì, stampa «nessun valore» e poi 0",
        "No: il blocco `else` di `let...else` deve uscire (ad es. con `return`), altrimenti `n` non avrebbe un valore",
        "Sì, ma `n` vale `None`",
        "No: `let...else` funziona solo con enum definiti dall'utente"
      ],
      answer: 1,
      explain: "Se il pattern non corrisponde, il flusso entra nell'`else`, che deve abbandonare la funzione: non si può proseguire perché `n` non sarebbe legata. `let...else` funziona con qualsiasi pattern, incluso `Some(n)`.",
      section: "6.3"
    }
  ]
});
