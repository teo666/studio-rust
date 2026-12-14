(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch19",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "I pattern sono una sintassi speciale per confrontare valori con la «forma» dei tipi: letterali, destrutturazione di array/enum/struct/tuple, variabili, wildcard e segnaposto. Questo capitolo è un riferimento completo: dove si possono usare i pattern, la differenza tra pattern refutable e irrefutable, e tutta la sintassi disponibile (range, `|`, `..`, match guard, binding con `@`).",
  sections: [
    {
      id: "19.1",
      title: "Tutti i posti in cui si usano i pattern",
      blocks: [
        { type: "p", text: "Un **pattern** descrive la forma di un dato. Si compone di una combinazione di: letterali, array/enum/struct/tuple destrutturati, variabili, wildcard (`_`) e segnaposto. Esempi di pattern: `x`, `(a, 3)`, `Some(Color::Red)`. Quando un valore viene confrontato con un pattern e «ci sta dentro», possiamo usare le parti con nome nel codice; se non combacia, il codice associato non viene eseguito." },
        { type: "p", text: "Li hai già usati moltissimo senza accorgertene. Vediamo tutti i contesti in cui Rust accetta un pattern." },
        { type: "p", text: "**1. I bracci di `match`.** Formalmente un `match` è la keyword `match`, un valore e uno o più bracci `PATTERN => ESPRESSIONE`. Il requisito fondamentale è l'**esaustività**: tutte le possibilità del valore devono essere coperte. Un modo per garantirlo è mettere un pattern catch-all nell'ultimo braccio: un nome di variabile (che non può fallire) oppure `_`, che corrisponde a tutto ma **non lega** il valore a nessuna variabile." },
        { type: "code", code: `fn piu_uno(x: Option<i32>) -> Option<i32> {
    match x {
        None => None,
        Some(i) => Some(i + 1),
    }
}

fn main() {
    println!("{:?} {:?}", piu_uno(Some(5)), piu_uno(None));
}`, caption: "I pattern sono `None` e `Some(i)`, a sinistra delle frecce", runnable: true },
        { type: "p", text: "**2. Le istruzioni `let`.** Anche `let x = 5;` usa un pattern! La forma generale è `let PATTERN = ESPRESSIONE;`. Un nome di variabile è semplicemente il pattern più semplice: significa «lega tutto quello che c'è qui alla variabile `x`». Con un pattern più ricco possiamo destrutturare:" },
        { type: "code", code: `fn main() {
    let (x, y, z) = (1, 2, 3);
    println!("{x} {y} {z}");
}`, caption: "Destrutturare una tupla e creare tre variabili in un colpo", runnable: true },
        { type: "p", text: "Rust confronta `(1, 2, 3)` con `(x, y, z)`: il numero di elementi è lo stesso, quindi lega 1 a `x`, 2 a `y`, 3 a `z`. Se il numero di elementi non coincide, il tipo complessivo non combacia e si ottiene un errore di compilazione:" },
        { type: "code", code: `fn main() {
    let (x, y) = (1, 2, 3);
}`, compileError: true, caption: "error[E0308]: mismatched types — expected a tuple with 3 elements, found one with 2 elements" },
        { type: "tip", text: "Per correggere puoi ignorare uno o più valori con `_` o `..` (vedi sezione 19.3), oppure aggiungere/togliere variabili finché il numero coincide." },
        { type: "p", text: "**3. Espressioni condizionali `if let`.** Oltre a essere una scorciatoia per un `match` con un solo caso interessante, `if let` può essere combinato liberamente con `else if`, `else if let` ed `else`. Le condizioni della catena non devono nemmeno essere collegate tra loro: è più flessibile di un `match`, che confronta un solo valore." },
        { type: "code", code: `fn main() {
    let favorite_color: Option<&str> = None;
    let is_tuesday = false;
    let age: Result<u8, _> = "34".parse();

    if let Some(color) = favorite_color {
        println!("Uso il tuo colore preferito, {color}, come sfondo");
    } else if is_tuesday {
        println!("Il martedì è verde!");
    } else if let Ok(age) = age {
        if age > 30 {
            println!("Sfondo viola");
        } else {
            println!("Sfondo arancione");
        }
    } else {
        println!("Sfondo blu");
    }
}`, caption: "Mischiare if let, else if, else if let ed else (stampa «Sfondo viola»)", runnable: true },
        { type: "p", text: "Nota che `if let Ok(age) = age` introduce una **nuova** variabile `age` che fa shadowing di quella esterna, esattamente come succede nei bracci di `match`. La nuova `age` è valida solo dentro il blocco con le graffe: per questo il libro mette il controllo `if age > 30` all'interno del blocco." },
        { type: "tip", text: "Il libro dice che non si possono combinare le due condizioni in `if let Ok(age) = age && age > 30`. Con l'edition 2024 (da Rust 1.88) però le **let chains** sono stabili e quella forma compila; resta vero che la nuova `age` esiste solo a partire dal pattern e non fuori dall'`if`." },
        { type: "warn", text: "Il difetto di `if let` è che il compilatore **non controlla l'esaustività**, mentre con `match` sì. Se dimentichi l'ultimo `else` e salti dei casi, nessuno ti avvisa del possibile bug logico." },
        { type: "p", text: "**4. Cicli condizionali `while let`.** Il ciclo continua finché il pattern continua a combaciare. Esempio con un canale: `recv` restituisce `Ok(valore)` a ogni messaggio finché esiste il mittente, poi `Err` quando il lato mittente si disconnette, e il ciclo termina." },
        { type: "code", code: `fn main() {
    let (tx, rx) = std::sync::mpsc::channel();
    std::thread::spawn(move || {
        for val in [1, 2, 3] {
            tx.send(val).unwrap();
        }
    });

    while let Ok(value) = rx.recv() {
        println!("{value}");
    }
}`, caption: "Stampa 1, 2 e 3, poi esce quando il thread termina e tx viene droppato", runnable: true },
        { type: "p", text: "**5. Cicli `for`.** In `for x in y`, la `x` è un pattern. Possiamo quindi destrutturare direttamente ciò che l'iteratore produce, per esempio le tuple `(indice, valore)` di `enumerate`:" },
        { type: "code", code: `fn main() {
    let v = vec!['a', 'b', 'c'];

    for (index, value) in v.iter().enumerate() {
        println!("{value} è all'indice {index}");
    }
}`, caption: "Il primo elemento prodotto è (0, 'a'), che combacia con (index, value)", runnable: true },
        { type: "p", text: "**6. Parametri di funzione.** In `fn foo(x: i32)` la `x` è un pattern. Come con `let`, possiamo destrutturare una tupla direttamente nella firma. Lo stesso vale per i parametri delle **closure**, che funzionano come quelli delle funzioni." },
        { type: "code", code: `fn print_coordinates(&(x, y): &(i32, i32)) {
    println!("Posizione attuale: ({x}, {y})");
}

fn main() {
    let point = (3, 5);
    print_coordinates(&point);

    let somma = |(a, b): (i32, i32)| a + b;
    println!("{}", somma((2, 3)));
}`, caption: "Il valore &(3, 5) combacia con il pattern &(x, y)", runnable: true },
        { type: "p", text: "I pattern però non funzionano allo stesso modo ovunque: in alcuni posti devono essere **irrefutable**, in altri possono essere **refutable**. È l'argomento della prossima sezione." }
      ]
    },
    {
      id: "19.2",
      title: "Refutabilità: quando un pattern può fallire",
      blocks: [
        { type: "p", text: "I pattern sono di due tipi. Un pattern **irrefutable** combacia con qualunque valore possibile: per esempio `x` in `let x = 5;`. Un pattern **refutable** può fallire per qualche valore: per esempio `Some(x)` in `if let Some(x) = a_value`, che non combacia se `a_value` è `None`." },
        { type: "table", head: ["Costrutto", "Accetta"], rows: [
          ["Parametri di funzione e closure", "Solo pattern irrefutable"],
          ["`let`", "Solo pattern irrefutable"],
          ["`for`", "Solo pattern irrefutable"],
          ["`if let`, `while let`, `let...else`", "Refutable e irrefutable (ma con un irrefutable il compilatore dà un warning)"],
          ["Bracci di `match`", "Refutable; l'ultimo braccio di solito è irrefutable per coprire il resto"]
        ] },
        { type: "p", text: "Perché questa distinzione? `let`, i parametri e `for` non hanno nulla di sensato da fare se il valore non combacia. Al contrario, un condizionale esiste proprio per comportarsi diversamente in caso di successo o fallimento: usarlo con un pattern che non può mai fallire è inutile, e il compilatore te lo segnala." },
        { type: "p", text: "Di solito non devi pensarci, ma devi riconoscere il concetto quando compare in un messaggio d'errore: a quel punto cambierai il pattern oppure il costrutto, a seconda di cosa intendevi fare. Ecco un pattern refutable dove serve un irrefutable:" },
        { type: "code", code: `fn main() {
    let some_option_value: Option<i32> = None;
    let Some(x) = some_option_value;
}`, compileError: true, caption: "error[E0005]: refutable pattern in local binding — pattern `None` not covered" },
        { type: "p", text: "Il compilatore spiega che i binding `let` richiedono un pattern irrefutable (come una struct o un enum con una sola variante) e suggerisce `let...else`. Con `let...else`, se il pattern non combacia, viene eseguito il blocco `else`, che **deve divergere** (uscire con `return`, `break`, `continue`, `panic!`…):" },
        { type: "code", code: `fn leggi(valore: Option<i32>) -> i32 {
    let Some(x) = valore else {
        return -1;
    };
    // da qui in poi x è un i32 normale
    x * 2
}

fn main() {
    println!("{}", leggi(Some(21)));
    println!("{}", leggi(None));
}`, caption: "let...else: la via d'uscita per un pattern refutable", runnable: true },
        { type: "p", text: "Il caso opposto: un pattern irrefutable dove ci si aspetta un refutable. Il codice compila, ma con un warning, perché l'`else` non sarà mai raggiunto:" },
        { type: "code", code: `fn main() {
    let x = 5 else {
        return;
    };
}`, caption: "warning: unreachable `else` clause — `#[warn(irrefutable_let_patterns)]` on by default" },
        { type: "p", text: "Per lo stesso motivo, nei `match` tutti i bracci tranne l'ultimo devono usare pattern refutable, e l'ultimo dovrebbe coprire i valori rimanenti con un pattern irrefutable. Rust ammette anche un `match` con un solo braccio irrefutable, ma è poco utile: un semplice `let` fa lo stesso." },
        { type: "tip", text: "Regola pratica: se l'errore dice «refutable pattern in local binding», passa a `if let`, `let...else` o `match`. Se il warning dice «irrefutable `if let` pattern», sostituisci con un semplice `let`." }
      ]
    },
    {
      id: "19.3",
      title: "Sintassi dei pattern",
      blocks: [
        { type: "p", text: "Ecco tutta la sintassi valida nei pattern, e quando conviene usarla." },
        { type: "p", text: "**Letterali.** Puoi confrontare direttamente con valori concreti:" },
        { type: "code", code: `fn main() {
    let x = 1;

    match x {
        1 => println!("uno"),
        2 => println!("due"),
        3 => println!("tre"),
        _ => println!("altro"),
    }
}`, runnable: true },
        { type: "p", text: "**Variabili con nome e shadowing.** Le variabili sono pattern irrefutable che combaciano con tutto. Attenzione però: `match`, `if let` e `while let` aprono un nuovo scope, quindi una variabile nel pattern fa **shadowing** di quella esterna con lo stesso nome. Indovina cosa stampa questo codice:" },
        { type: "code", code: `fn main() {
    let x = Some(5);
    let y = 10;

    match x {
        Some(50) => println!("Trovato 50"),
        Some(y) => println!("Match, y = {y}"),
        _ => println!("Caso di default, x = {x:?}"),
    }

    println!("alla fine: x = {x:?}, y = {y}");
}`, caption: "Stampa «Match, y = 5» e poi «alla fine: x = Some(5), y = 10»", runnable: true },
        { type: "p", text: "Il secondo braccio **non** confronta con la `y` esterna (10): introduce una nuova `y` che combacia con qualsiasi valore dentro un `Some`, quindi si lega a 5. Finito il `match`, lo scope della `y` interna termina e la `y` esterna vale ancora 10. Se `x` fosse `None`, si arriverebbe a `_`, che non introduce variabili, quindi `x` nel braccio sarebbe quella esterna. Per confrontare davvero con la `y` esterna serve una **match guard** (vedi sotto)." },
        { type: "warn", text: "Errore classico: scrivere `Some(y)` pensando di controllare «è uguale a y?». Un nome in un pattern crea sempre un nuovo binding, non fa un confronto." },
        { type: "p", text: "**Pattern multipli con `|`.** L'operatore «or» dei pattern permette a un braccio di combaciare con più alternative:" },
        { type: "code", code: `fn main() {
    let x = 1;

    match x {
        1 | 2 => println!("uno o due"),
        3 => println!("tre"),
        _ => println!("altro"),
    }
}`, runnable: true },
        { type: "p", text: "**Range con `..=`.** Un range inclusivo combacia con tutti i valori compresi: `1..=5` equivale a `1 | 2 | 3 | 4 | 5`, ma è molto più comodo (pensa a «tra 1 e 1000»). Il compilatore verifica a compile time che il range non sia vuoto, e questo è possibile solo per i valori **numerici** e i **`char`**: sono gli unici tipi ammessi nei range dei pattern." },
        { type: "code", code: `fn main() {
    let x = 5;
    match x {
        1..=5 => println!("da uno a cinque"),
        _ => println!("altro"),
    }

    let c = 'c';
    match c {
        'a'..='j' => println!("lettera ASCII iniziale"),
        'k'..='z' => println!("lettera ASCII finale"),
        _ => println!("altro"),
    }
}`, runnable: true },
        { type: "p", text: "**Destrutturare le struct.** Un pattern struct estrae i campi in variabili. I nomi delle variabili non devono per forza coincidere con quelli dei campi (`x: a`), ma esiste la scorciatoia: basta scrivere il nome del campo e la variabile avrà lo stesso nome." },
        { type: "code", code: `struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 0, y: 7 };

    let Point { x: a, y: b } = p;   // nomi diversi
    assert_eq!(0, a);
    assert_eq!(7, b);

    let Point { x, y } = p;          // scorciatoia: crea x e y
    assert_eq!(0, x);
    assert_eq!(7, y);
}`, caption: "Point contiene solo i32 (Copy), quindi p si può destrutturare due volte", runnable: true },
        { type: "p", text: "Si possono anche mettere **letterali** in alcuni campi, per testare valori specifici mentre si estraggono gli altri:" },
        { type: "code", code: `struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 0, y: 7 };

    match p {
        Point { x, y: 0 } => println!("Sull'asse x in {x}"),
        Point { x: 0, y } => println!("Sull'asse y in {y}"),
        Point { x, y } => println!("Su nessun asse: ({x}, {y})"),
    }
}`, caption: "Stampa «Sull'asse y in 7»", runnable: true },
        { type: "tip", text: "Un `match` si ferma al **primo** braccio che combacia: il punto `Point { x: 0, y: 0 }` sta su entrambi gli assi, ma questo codice stamperebbe solo «Sull'asse x in 0»." },
        { type: "p", text: "**Destrutturare gli enum.** Il pattern rispecchia il modo in cui sono definiti i dati della variante: niente dati → solo il nome (`Message::Quit`); variante tipo struct → graffe con i campi; variante tipo tupla → parentesi con lo stesso numero di elementi." },
        { type: "code", code: `enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
    ChangeColor(i32, i32, i32),
}

fn main() {
    let msg = Message::ChangeColor(0, 160, 255);

    match msg {
        Message::Quit => println!("Quit non ha dati da destrutturare."),
        Message::Move { x, y } => println!("Muovi di x={x}, y={y}"),
        Message::Write(text) => println!("Messaggio: {text}"),
        Message::ChangeColor(r, g, b) => println!("Colore: r={r}, g={g}, b={b}"),
    }
}`, runnable: true },
        { type: "p", text: "**Struct ed enum annidati.** Il matching funziona a qualsiasi profondità. Possiamo esprimere condizioni su due enum in un unico `match`:" },
        { type: "code", code: `enum Color {
    Rgb(i32, i32, i32),
    Hsv(i32, i32, i32),
}

enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
    ChangeColor(Color),
}

fn main() {
    let msg = Message::ChangeColor(Color::Hsv(0, 160, 255));

    match msg {
        Message::ChangeColor(Color::Rgb(r, g, b)) => {
            println!("RGB: {r}, {g}, {b}");
        }
        Message::ChangeColor(Color::Hsv(h, s, v)) => {
            println!("HSV: tinta {h}, saturazione {s}, valore {v}");
        }
        _ => (),
    }
}`, runnable: true },
        { type: "p", text: "**Struct e tuple mescolate.** Si possono annidare destrutturazioni in modo arbitrario: `let ((feet, inches), Point { x, y }) = ((3, 10), Point { x: 3, y: -10 });` estrae tutti i valori primitivi in un'unica istruzione." },
        { type: "p", text: "**Ignorare valori.** Ci sono quattro modi: `_` per un intero valore, `_` annidato dentro un altro pattern, un nome che inizia con `_`, e `..` per il resto di un valore." },
        { type: "p", text: "`_` per un valore intero funziona ovunque, anche nei parametri di funzione. È utile soprattutto quando implementi un trait che impone una firma ma il tuo corpo non usa un parametro: eviti il warning sui parametri inutilizzati." },
        { type: "code", code: `fn foo(_: i32, y: i32) {
    println!("Questo codice usa solo il parametro y: {y}");
}

fn main() {
    foo(3, 4);
}`, runnable: true },
        { type: "p", text: "`_` annidato serve a testare solo una parte del valore. Qui la regola è: non si può sovrascrivere un'impostazione già personalizzata, ma se è vuota la si può impostare." },
        { type: "code", code: `fn main() {
    let mut setting_value = Some(5);
    let new_setting_value = Some(10);

    match (setting_value, new_setting_value) {
        (Some(_), Some(_)) => {
            println!("Non posso sovrascrivere un valore già personalizzato");
        }
        _ => {
            setting_value = new_setting_value;
        }
    }

    println!("l'impostazione è {setting_value:?}");

    let numbers = (2, 4, 8, 16, 32);
    match numbers {
        (first, _, third, _, fifth) => println!("Alcuni numeri: {first}, {third}, {fifth}"),
    }
}`, runnable: true },
        { type: "p", text: "Un **nome che inizia con `_`** (es. `_x`) disattiva il warning sulle variabili inutilizzate, comodo quando stai prototipando. Ma c'è una differenza sottile: `_x` **lega comunque** il valore, `_` invece non lega mai nulla. Con valori non-Copy questo conta per l'ownership:" },
        { type: "code", code: `fn main() {
    let s = Some(String::from("Ciao!"));

    if let Some(_s) = s {
        println!("trovata una stringa");
    }

    println!("{s:?}");
}`, compileError: true, caption: "Errore: la String viene spostata in _s, quindi s non è più utilizzabile (borrow of partially moved value)" },
        { type: "code", code: `fn main() {
    let s = Some(String::from("Ciao!"));

    if let Some(_) = s {
        println!("trovata una stringa");
    }

    println!("{s:?}");
}`, caption: "Con _ da solo nulla viene legato né spostato: compila", runnable: true },
        { type: "p", text: "**`..` per il resto.** Ignora tutte le parti non elencate esplicitamente, senza dover scrivere un `_` per ciascuna. Con le struct: `Point { x, .. }`. Con le tuple, `..` si espande a quanti valori servono: `(first, .., last)`." },
        { type: "code", code: `struct Point {
    x: i32,
    y: i32,
    z: i32,
}

fn main() {
    let origin = Point { x: 0, y: 0, z: 0 };
    match origin {
        Point { x, .. } => println!("x vale {x}"),
    }

    let numbers = (2, 4, 8, 16, 32);
    match numbers {
        (first, .., last) => println!("Alcuni numeri: {first}, {last}"),
    }
}`, runnable: true },
        { type: "warn", text: "`..` deve essere **non ambiguo**. `(.., second, ..)` non compila: «`..` can only be used once per tuple pattern». Rust non può sapere quanti valori saltare prima e dopo `second`; il nome `second` non ha alcun significato speciale." },
        { type: "p", text: "**Match guard.** È una condizione `if` aggiuntiva dopo il pattern di un braccio di `match`: il braccio viene scelto solo se combacia il pattern **e** la condizione è vera. Esprime logiche che un pattern da solo non può esprimere, e la condizione può usare le variabili create dal pattern." },
        { type: "code", code: `fn main() {
    let num = Some(4);

    match num {
        Some(x) if x % 2 == 0 => println!("Il numero {x} è pari"),
        Some(x) => println!("Il numero {x} è dispari"),
        None => (),
    }
}`, runnable: true },
        { type: "warn", text: "Quando ci sono match guard, il compilatore **non** prova a verificare l'esaustività tenendo conto delle condizioni: servirà comunque un braccio che copra i casi rimasti (qui `Some(x)` senza guard)." },
        { type: "p", text: "La match guard risolve il problema dello shadowing visto prima: invece di `Some(y)` scriviamo `Some(n) if n == y`. La guard non è un pattern, quindi non introduce nuove variabili: la `y` è quella esterna." },
        { type: "code", code: `fn main() {
    let x = Some(5);
    let y = 10;

    match x {
        Some(50) => println!("Trovato 50"),
        Some(n) if n == y => println!("Match, n = {n}"),
        _ => println!("Caso di default, x = {x:?}"),
    }

    println!("alla fine: x = {x:?}, y = {y}");
}`, caption: "Ora stampa «Caso di default, x = Some(5)»", runnable: true },
        { type: "p", text: "**Precedenza di `|` con la guard.** In `4 | 5 | 6 if y =>` la guard si applica a **tutto** il pattern, cioè `(4 | 5 | 6) if y`, non `4 | 5 | (6 if y)`. Con `x = 4` e `y = false` il programma seguente stampa quindi «no»." },
        { type: "code", code: `fn main() {
    let x = 4;
    let y = false;

    match x {
        4 | 5 | 6 if y => println!("sì"),
        _ => println!("no"),
    }
}`, runnable: true },
        { type: "p", text: "**Binding con `@`.** L'operatore «at» crea una variabile che contiene il valore **mentre** lo si testa contro un pattern. Senza `@`, un braccio con solo un range (`id: 10..=12`) sa che il valore è nel range ma non sa quale sia; un braccio con solo la variabile (`id`) ha il valore ma non lo testa." },
        { type: "code", code: `fn main() {
    enum Message {
        Hello { id: i32 },
    }

    let msg = Message::Hello { id: 5 };

    match msg {
        Message::Hello { id: id @ 3..=7 } => println!("id nel range: {id}"),
        Message::Hello { id: 10..=12 } => println!("id in un altro range"),
        Message::Hello { id } => println!("altro id: {id}"),
    }
}`, caption: "Stampa «id nel range: 5»", runnable: true },
        { type: "tip", text: "Riepilogo: nei `match` Rust garantisce che i pattern coprano ogni valore possibile; nei `let` e nei parametri i pattern permettono di scomporre i valori in parti più piccole. Puoi combinare letterali, range, `|`, destrutturazione, `_`, `..`, guard e `@` per esprimere in modo chiaro anche condizioni complesse." }
      ]
    }
  ],
  keyPoints: [
    "I pattern compaiono in: bracci di `match`, `let`, `if let`/`else if let`, `while let`, `for`, parametri di funzioni e closure (e `let...else`).",
    "`match` deve essere esaustivo; `if let` non viene controllato per l'esaustività.",
    "Irrefutable = combacia sempre (richiesto da `let`, `for`, parametri); refutable = può fallire (usato con `if let`, `while let`, `let...else`, `match`).",
    "`let...else` gestisce un pattern refutable: il blocco `else` deve divergere.",
    "Un nome in un pattern crea sempre un nuovo binding (shadowing), non confronta con una variabile esterna: per confrontare usa una match guard.",
    "`|` = alternative; `..=` = range inclusivo, solo per numeri e `char`.",
    "Struct, enum e tuple si destrutturano anche annidati; nelle struct c'è la scorciatoia `Point { x, y }`.",
    "`_` non lega mai; `_nome` lega (e quindi può spostare il valore); `..` ignora il resto ma deve essere non ambiguo.",
    "La match guard `if` si applica a tutto il pattern con `|`; il compilatore non ne tiene conto per l'esaustività.",
    "`nome @ pattern` testa un valore e lo salva in una variabile allo stesso tempo."
  ],
  exercises: [
    {
      title: "Classificatore di caratteri",
      text: "Scrivi una funzione `fn classifica(c: char) -> &'static str` che con un solo `match` restituisca «vocale» per a, e, i, o, u (minuscole e maiuscole, usa `|`), «cifra» per '0'..='9', «lettera» per le altre lettere ASCII ('a'..='z' e 'A'..='Z') e «altro» per il resto. Testala con cargo test.",
      hint: "L'ordine dei bracci conta: le vocali devono venire prima del range delle lettere."
    },
    {
      title: "Comandi con enum annidati",
      text: "Definisci `enum Direzione { Su, Giu, Sinistra, Destra }` e `enum Comando { Muovi { dir: Direzione, passi: u32 }, Salta(u32), Esci }`. Scrivi un `match` che: stampi «passo singolo» quando `passi` è 1 (qualunque direzione), usi `@` per catturare `passi` nel range 2..=10 come «passi medi», tratti `Salta(h)` con una guard `if h > 100` come «salto impossibile», e copra tutti gli altri casi.",
      hint: "Comando::Muovi { passi: n @ 2..=10, .. } cattura il valore e ignora dir."
    },
    {
      title: "Parser con let...else",
      text: "Scrivi `fn parse_coppia(s: &str) -> Option<(i32, i32)>` che divide una stringa tipo \"3,7\" con `split_once(',')` e fa il parse dei due numeri. Usa `let...else` per uscire con `None` a ogni passaggio che può fallire, e poi destruttura il risultato in `main` con `if let Some((x, y)) = ...`.",
      hint: "let Some((a, b)) = s.split_once(',') else { return None; };"
    }
  ],
  quiz: [
    {
      q: "Quale di questi costrutti accetta **solo** pattern irrefutable?",
      options: ["`if let`", "`while let`", "`for`", "`let...else`"],
      answer: 2,
      explain: "`for`, `let` e i parametri di funzione accettano solo pattern irrefutable: se il valore non combaciasse non ci sarebbe nulla di sensato da fare. `if let`, `while let` e `let...else` sono pensati proprio per gestire il fallimento del pattern.",
      section: "19.2"
    },
    {
      q: "Cosa stampa l'ultima riga?",
      code: "let x = Some(5);\nlet y = 10;\nmatch x {\n    Some(50) => println!(\"50\"),\n    Some(y) => println!(\"y = {y}\"),\n    _ => println!(\"default\"),\n}\nprintln!(\"fine: y = {y}\");",
      options: ["`fine: y = 5`", "`fine: y = 10`", "Non compila: `y` è già definita", "`fine: y = 50`"],
      answer: 1,
      explain: "`Some(y)` nel `match` crea una nuova `y` (shadowing) valida solo nello scope del braccio, legata a 5. Dopo il `match` la `y` esterna vale ancora 10. Il braccio stampa `y = 5`, ma l'ultima riga stampa `fine: y = 10`.",
      section: "19.3"
    },
    {
      q: "Che errore dà `let Some(x) = some_option_value;` con `some_option_value: Option<i32>`?",
      options: ["E0308 mismatched types", "E0005 refutable pattern in local binding", "E0382 use of moved value", "Nessuno, compila con un warning"],
      answer: 1,
      explain: "`Some(x)` è refutable (non copre `None`), ma `let` richiede un pattern irrefutable: errore E0005, «pattern `None` not covered». Il compilatore suggerisce `let...else`.",
      section: "19.2"
    },
    {
      q: "Cosa succede compilando `let x = 5 else { return; };`?",
      options: ["Errore: `else` non ammesso con `let`", "Compila con un warning: la clausola `else` è irraggiungibile", "Compila senza warning", "Errore E0005"],
      answer: 1,
      explain: "`let...else` accetta anche pattern irrefutable, ma `x` combacia sempre, quindi l'`else` non verrà mai eseguito: warning «unreachable `else` clause» (lint `irrefutable_let_patterns`).",
      section: "19.2"
    },
    {
      q: "Cosa stampa questo codice?",
      code: "let x = 4;\nlet y = false;\nmatch x {\n    4 | 5 | 6 if y => println!(\"yes\"),\n    _ => println!(\"no\"),\n}",
      options: ["`yes`", "`no`", "Non compila", "Niente"],
      answer: 1,
      explain: "La match guard si applica a tutto il pattern: `(4 | 5 | 6) if y`. `x` è 4, il pattern combacia, ma `y` è `false`, quindi si passa a `_` e stampa `no`. Se la guard valesse solo per 6, avrebbe stampato `yes`.",
      section: "19.3"
    },
    {
      q: "Perché questo codice non compila mentre la versione con `Some(_)` sì?",
      code: "let s = Some(String::from(\"Ciao!\"));\nif let Some(_s) = s {\n    println!(\"trovata\");\n}\nprintln!(\"{s:?}\");",
      options: ["`_s` non è un nome valido", "`_s` lega il valore e quindi sposta la String fuori da `s`", "`if let` non accetta variabili inutilizzate", "`println!` non può stampare `Option<String>`"],
      answer: 1,
      explain: "Un nome che inizia con `_` disattiva solo il warning di variabile inutilizzata: il binding avviene comunque, quindi la `String` viene spostata. `_` da solo invece non lega mai nulla e `s` resta intatta.",
      section: "19.3"
    },
    {
      q: "Per quali tipi sono ammessi i range `a..=b` nei pattern?",
      options: ["Qualsiasi tipo che implementa `PartialOrd`", "Solo valori numerici e `char`", "Solo interi", "Numeri, `char` e `&str`"],
      answer: 1,
      explain: "Il compilatore controlla a compile time che il range non sia vuoto, e può farlo solo per valori numerici e `char`: sono quindi gli unici tipi ammessi nei range dei pattern.",
      section: "19.3"
    },
    {
      q: "Quale pattern non compila sulla tupla `(2, 4, 8, 16, 32)`?",
      options: ["`(first, .., last)`", "`(first, _, third, _, fifth)`", "`(.., second, ..)`", "`(first, ..)`"],
      answer: 2,
      explain: "`..` può comparire una sola volta per pattern di tupla: con due `..` sarebbe ambiguo quanti valori saltare prima e dopo `second`. Errore: «`..` can only be used once per tuple pattern».",
      section: "19.3"
    },
    {
      q: "Cosa stampa questo `match`?",
      code: "enum Message { Hello { id: i32 } }\nlet msg = Message::Hello { id: 11 };\nmatch msg {\n    Message::Hello { id: id @ 3..=7 } => println!(\"A {id}\"),\n    Message::Hello { id: 10..=12 } => println!(\"B\"),\n    Message::Hello { id } => println!(\"C {id}\"),\n}",
      options: ["`A 11`", "`B`", "`C 11`", "Non compila"],
      answer: 1,
      explain: "11 non è in 3..=7, ma è in 10..=12: si sceglie il secondo braccio, che stampa `B`. In quel braccio non c'è alcuna variabile con il valore, perché il pattern è solo un range senza `@`.",
      section: "19.3"
    },
    {
      q: "Nell'espressione `if let Ok(age) = age { ... }`, cosa succede alla variabile `age`?",
      options: ["Viene modificata la `age` esterna", "Si crea una nuova `age` che fa shadowing di quella esterna, valida dentro il blocco", "Errore: non si può riusare lo stesso nome", "La `age` esterna viene droppata"],
      answer: 1,
      explain: "Come nei bracci di `match`, `if let` può introdurre variabili che fanno shadowing di quelle esistenti. La nuova `age` (il valore dentro `Ok`) vale solo dentro lo scope del blocco.",
      section: "19.1"
    },
    {
      q: "Qual è lo svantaggio di una catena `if let` / `else if` rispetto a `match`?",
      options: ["È più lenta a runtime", "Il compilatore non controlla l'esaustività", "Non può introdurre variabili", "Non può essere mischiata con `else if` normali"],
      answer: 1,
      explain: "Con `if let` il compilatore non verifica di aver coperto tutti i casi: se dimentichi un `else`, nessun errore ti avvisa del bug logico. Con `match` invece l'esaustività è obbligatoria.",
      section: "19.1"
    },
    {
      q: "Quando termina questo ciclo?",
      code: "while let Ok(value) = rx.recv() {\n    println!(\"{value}\");\n}",
      options: ["Mai, è un ciclo infinito", "Dopo il primo messaggio", "Quando `recv` restituisce `Err`, cioè quando il lato mittente si è disconnesso", "Quando il canale è vuoto anche solo per un istante"],
      answer: 2,
      explain: "`recv` blocca in attesa e restituisce `Ok` a ogni messaggio finché il mittente esiste; quando tutti i mittenti sono droppati restituisce `Err`, il pattern `Ok(value)` non combacia più e il `while let` termina.",
      section: "19.1"
    },
    {
      q: "Questa firma compila? `fn print_coordinates(&(x, y): &(i32, i32))`",
      options: ["No, i parametri non possono essere pattern", "Sì: il parametro è un pattern che destruttura il riferimento alla tupla", "No, serve `ref`", "Solo nelle closure"],
      answer: 1,
      explain: "I parametri di funzione sono pattern (irrefutable). `&(x, y)` combacia con un `&(i32, i32)` e lega `x` e `y` ai due elementi. Lo stesso vale per i parametri delle closure.",
      section: "19.1"
    },
    {
      q: "Con `p = Point { x: 0, y: 0 }`, cosa stampa?",
      code: "match p {\n    Point { x, y: 0 } => println!(\"asse x in {x}\"),\n    Point { x: 0, y } => println!(\"asse y in {y}\"),\n    Point { x, y } => println!(\"nessun asse\"),\n}",
      options: ["`asse x in 0`", "`asse y in 0`", "Entrambe le righe", "`nessun asse`"],
      answer: 0,
      explain: "Un `match` si ferma al primo braccio che combacia. Il punto (0, 0) sta su entrambi gli assi, ma il primo braccio (`y: 0`) combacia già, quindi stampa solo `asse x in 0`.",
      section: "19.3"
    },
    {
      q: "Quale affermazione sulle match guard è corretta?",
      options: ["Si possono usare anche in `if let` e `while let` come parte del pattern", "Il compilatore ne tiene conto per verificare l'esaustività", "Possono usare le variabili create dal pattern e anche variabili esterne", "Introducono nuove variabili come i pattern"],
      answer: 2,
      explain: "La guard è una normale condizione: può leggere le variabili del pattern (`Some(x) if x % 2 == 0`) e quelle esterne (`Some(n) if n == y`), senza crearne di nuove. Il libro precisa che sono disponibili nei `match`, non in `if let`/`while let`, e che il compilatore non le considera per l'esaustività.",
      section: "19.3"
    },
    {
      q: "Quali di questi sono componenti possibili di un pattern? (più risposte)",
      options: ["Letterali", "Variabili", "Wildcard `_`", "Chiamate di funzione come `f(x)`"],
      answer: [0, 1, 2],
      multi: true,
      explain: "Un pattern è una combinazione di letterali, array/enum/struct/tuple destrutturati, variabili, wildcard e segnaposto. Una chiamata di funzione non è un pattern: in un pattern `Nome(x)` può essere solo una variante di enum o una tuple struct.",
      section: "19.1"
    }
  ]
});
