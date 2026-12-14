(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "appendix",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Le appendici sono materiale di riferimento da consultare durante il percorso: le keyword riservate e i raw identifier (A), il glossario di operatori e simboli (B), i trait derivabili con `derive` (C), gli strumenti di sviluppo `rustfmt`, `cargo fix`, Clippy e rust-analyzer (D), le edition (E), le traduzioni del libro (F) e il modo in cui Rust viene sviluppato e rilasciato, con i canali stable/beta/nightly e il processo RFC (G).",
  sections: [
    {
      id: "22.1",
      title: "A — Keyword",
      blocks: [
        { type: "p", text: "Le **keyword** sono parole riservate dal linguaggio, per uso attuale o futuro: non si possono usare come **identificatori** (nomi di funzioni, variabili, parametri, campi, moduli, crate, costanti, macro, static, attributi, tipi, trait o lifetime), salvo con i *raw identifier* (vedi sotto)." },
        { type: "table", head: ["Keyword", "Uso attuale"], rows: [
          ["`as`", "Cast tra primitivi, disambiguare il trait che contiene un elemento, rinominare elementi negli `use`"],
          ["`async`", "Restituire un `Future` invece di bloccare il thread corrente"],
          ["`await`", "Sospendere l'esecuzione finché il risultato di un `Future` è pronto"],
          ["`break`", "Uscire subito da un ciclo"],
          ["`const`", "Definire costanti o raw pointer costanti"],
          ["`continue`", "Passare alla prossima iterazione del ciclo"],
          ["`crate`", "In un path di modulo, la radice del crate"],
          ["`dyn`", "Dispatch dinamico verso un trait object"],
          ["`else`", "Ramo alternativo di `if` e `if let`"],
          ["`enum`", "Definire un'enumerazione"],
          ["`extern`", "Collegare una funzione o variabile esterna"],
          ["`false`", "Letterale booleano falso"],
          ["`fn`", "Definire una funzione o il tipo function pointer"],
          ["`for`", "Ciclare sugli elementi di un iteratore, implementare un trait, o specificare una lifetime higher-ranked"],
          ["`if`", "Ramificare in base a un'espressione condizionale"],
          ["`impl`", "Implementare funzionalità proprie (inherent) o di un trait"],
          ["`in`", "Parte della sintassi del ciclo `for`"],
          ["`let`", "Legare una variabile"],
          ["`loop`", "Ciclo incondizionato"],
          ["`match`", "Confrontare un valore con dei pattern"],
          ["`mod`", "Definire un modulo"],
          ["`move`", "Far prendere a una closure l'ownership di tutto ciò che cattura"],
          ["`mut`", "Indicare mutabilità in riferimenti, raw pointer o binding nei pattern"],
          ["`pub`", "Visibilità pubblica di campi, blocchi `impl` o moduli"],
          ["`ref`", "Binding per riferimento"],
          ["`return`", "Uscire da una funzione restituendo un valore"],
          ["`Self`", "Alias del tipo che stiamo definendo o implementando"],
          ["`self`", "Soggetto del metodo, oppure il modulo corrente"],
          ["`static`", "Variabile globale, o lifetime che dura per tutta l'esecuzione"],
          ["`struct`", "Definire una struttura"],
          ["`super`", "Modulo genitore di quello corrente"],
          ["`trait`", "Definire un trait"],
          ["`true`", "Letterale booleano vero"],
          ["`type`", "Definire un type alias o un associated type"],
          ["`union`", "Definire una union; è keyword solo in una dichiarazione di union"],
          ["`unsafe`", "Indicare codice, funzioni, trait o implementazioni unsafe"],
          ["`use`", "Portare simboli nello scope"],
          ["`where`", "Clausole che vincolano un tipo"],
          ["`while`", "Ciclo condizionato dal risultato di un'espressione"]
        ] },
        { type: "p", text: "**Riservate per il futuro** (oggi senza funzionalità): `abstract`, `become`, `box`, `do`, `final`, `gen`, `macro`, `override`, `priv`, `try`, `typeof`, `unsized`, `virtual`, `yield`." },
        { type: "p", text: "**Raw identifier.** Permettono di usare una keyword dove normalmente non sarebbe ammessa, aggiungendo il prefisso `r#`. Ad esempio `fn match(...)` dà `error: expected identifier, found keyword match`; con `r#match` compila. Il prefisso va usato sia nella definizione sia nelle chiamate." },
        { type: "code", code: `fn r#match(needle: &str, haystack: &str) -> bool {
    haystack.contains(needle)
}

fn main() {
    assert!(r#match("foo", "foobar"));
    println!("ok");
}`, runnable: true },
        { type: "tip", text: "I raw identifier servono anche a integrarsi con programmi scritti in linguaggi dove quelle parole non sono keyword, e a usare librerie scritte in un'altra **edition**: `try` non è keyword nell'edition 2015, ma lo è nelle 2018, 2021 e 2024. Per chiamare la funzione `try` di una libreria 2015 da codice più recente scrivi `r#try`." }
      ]
    },
    {
      id: "22.2",
      title: "B — Operatori e simboli",
      blocks: [
        { type: "p", text: "Un glossario della sintassi di Rust: operatori e altri simboli che compaiono da soli o nel contesto di path, generici, trait bound, macro, attributi, commenti, tuple e parentesi. Per ogni operatore sovraccaricabile è indicato il trait da implementare (vedi l'operator overloading nel capitolo 20)." },
        { type: "table", head: ["Operatore", "Esempio", "Significato", "Sovraccaricabile?"], rows: [
          ["`!`", "`ident!(...)`, `ident!{...}`, `ident![...]`", "Espansione di macro", ""],
          ["`!`", "`!expr`", "Complemento bit a bit o logico", "`Not`"],
          ["`!=`", "`expr != expr`", "Disuguaglianza", "`PartialEq`"],
          ["`%`", "`expr % expr`", "Resto aritmetico", "`Rem`"],
          ["`%=`", "`var %= expr`", "Resto e assegnazione", "`RemAssign`"],
          ["`&`", "`&expr`, `&mut expr`", "Borrow (prestito)", ""],
          ["`&`", "`&type`, `&mut type`, `&'a type`, `&'a mut type`", "Tipo puntatore preso in prestito", ""],
          ["`&`", "`expr & expr`", "AND bit a bit", "`BitAnd`"],
          ["`&=`", "`var &= expr`", "AND bit a bit e assegnazione", "`BitAndAssign`"],
          ["`&&`", "`expr && expr`", "AND logico con corto circuito", ""],
          ["`*`", "`expr * expr`", "Moltiplicazione", "`Mul`"],
          ["`*=`", "`var *= expr`", "Moltiplicazione e assegnazione", "`MulAssign`"],
          ["`*`", "`*expr`", "Dereferenziazione", "`Deref`"],
          ["`*`", "`*const type`, `*mut type`", "Raw pointer", ""],
          ["`+`", "`trait + trait`, `'a + trait`", "Vincolo di tipo composto", ""],
          ["`+`", "`expr + expr`", "Addizione", "`Add`"],
          ["`+=`", "`var += expr`", "Addizione e assegnazione", "`AddAssign`"],
          ["`,`", "`expr, expr`", "Separatore di argomenti ed elementi", ""],
          ["`-`", "`- expr`", "Negazione aritmetica", "`Neg`"],
          ["`-`", "`expr - expr`", "Sottrazione", "`Sub`"],
          ["`-=`", "`var -= expr`", "Sottrazione e assegnazione", "`SubAssign`"],
          ["`->`", "`fn(...) -> type`, `|…| -> type`", "Tipo di ritorno di funzioni e closure", ""],
          ["`.`", "`expr.ident`", "Accesso a un campo", ""],
          ["`.`", "`expr.ident(expr, ...)`", "Chiamata di metodo", ""],
          ["`.`", "`expr.0`, `expr.1`, …", "Indicizzazione di tuple", ""],
          ["`..`", "`..`, `expr..`, `..expr`, `expr..expr`", "Range con estremo destro escluso", "`PartialOrd`"],
          ["`..=`", "`..=expr`, `expr..=expr`", "Range con estremo destro incluso", "`PartialOrd`"],
          ["`..`", "`..expr`", "Struct update syntax", ""],
          ["`..`", "`variant(x, ..)`, `struct_type { x, .. }`", "Pattern «e il resto»", ""],
          ["`...`", "`expr...expr`", "(Deprecato, usa `..=`) Range inclusivo in un pattern", ""],
          ["`/`", "`expr / expr`", "Divisione", "`Div`"],
          ["`/=`", "`var /= expr`", "Divisione e assegnazione", "`DivAssign`"],
          ["`:`", "`pat: type`, `ident: type`", "Vincoli (annotazioni di tipo)", ""],
          ["`:`", "`ident: expr`", "Inizializzazione di un campo di struct", ""],
          ["`:`", "`'a: loop {...}`", "Etichetta di ciclo", ""],
          ["`;`", "`expr;`", "Terminatore di istruzioni ed elementi", ""],
          ["`;`", "`[...; len]`", "Parte della sintassi degli array a dimensione fissa", ""],
          ["`<<`", "`expr << expr`", "Shift a sinistra", "`Shl`"],
          ["`<<=`", "`var <<= expr`", "Shift a sinistra e assegnazione", "`ShlAssign`"],
          ["`<`", "`expr < expr`", "Minore di", "`PartialOrd`"],
          ["`<=`", "`expr <= expr`", "Minore o uguale", "`PartialOrd`"],
          ["`=`", "`var = expr`, `ident = type`", "Assegnazione / equivalenza", ""],
          ["`==`", "`expr == expr`", "Uguaglianza", "`PartialEq`"],
          ["`=>`", "`pat => expr`", "Parte della sintassi dei bracci di `match`", ""],
          ["`>`", "`expr > expr`", "Maggiore di", "`PartialOrd`"],
          ["`>=`", "`expr >= expr`", "Maggiore o uguale", "`PartialOrd`"],
          ["`>>`", "`expr >> expr`", "Shift a destra", "`Shr`"],
          ["`>>=`", "`var >>= expr`", "Shift a destra e assegnazione", "`ShrAssign`"],
          ["`@`", "`ident @ pat`", "Binding in un pattern", ""],
          ["`^`", "`expr ^ expr`", "OR esclusivo bit a bit", "`BitXor`"],
          ["`^=`", "`var ^= expr`", "XOR bit a bit e assegnazione", "`BitXorAssign`"],
          ["`|`", "`pat | pat`", "Alternative nei pattern", ""],
          ["`|`", "`expr | expr`", "OR bit a bit", "`BitOr`"],
          ["`|=`", "`var |= expr`", "OR bit a bit e assegnazione", "`BitOrAssign`"],
          ["`||`", "`expr || expr`", "OR logico con corto circuito", ""],
          ["`?`", "`expr?`", "Propagazione degli errori", ""]
        ] },
        { type: "warn", text: "`&&`, `||`, `=`, `.`, `?` e il borrow `&expr` **non** sono sovraccaricabili. Nota anche che `!` ha due significati molto diversi: invocazione di macro (`println!`) e negazione (`!expr`)." },
        { type: "p", text: "**Simboli che non sono operatori** (non si comportano come chiamate di funzione o metodo). Sintassi autonoma:" },
        { type: "table", head: ["Simbolo", "Significato"], rows: [
          ["`'ident`", "Lifetime con nome o etichetta di ciclo"],
          ["Cifre seguite da `u8`, `i32`, `f64`, `usize`…", "Letterale numerico di un tipo specifico"],
          ["`\"...\"`", "Letterale stringa"],
          ["`r\"...\"`, `r#\"...\"#`, `r##\"...\"##`…", "Raw string: i caratteri di escape non vengono elaborati"],
          ["`b\"...\"`", "Byte string: costruisce un array di byte invece di una stringa"],
          ["`br\"...\"`, `br#\"...\"#`…", "Raw byte string: combinazione delle due"],
          ["`'...'`", "Letterale carattere"],
          ["`b'...'`", "Letterale byte ASCII"],
          ["`|…| expr`", "Closure"],
          ["`!`", "Bottom type sempre vuoto per le funzioni divergenti (never type)"],
          ["`_`", "Pattern «ignorato»; usato anche per rendere leggibili i letterali interi (`1_000_000`)"]
        ] },
        { type: "p", text: "Sintassi legata ai **path**:" },
        { type: "table", head: ["Simbolo", "Significato"], rows: [
          ["`ident::ident`", "Path di namespace"],
          ["`::path`", "Path relativo alla radice del crate (esplicitamente assoluto)"],
          ["`self::path`", "Path relativo al modulo corrente (esplicitamente relativo)"],
          ["`super::path`", "Path relativo al genitore del modulo corrente"],
          ["`type::ident`, `<type as trait>::ident`", "Costanti, funzioni e tipi associati"],
          ["`<type>::...`", "Elemento associato di un tipo non nominabile direttamente (es. `<&T>::...`, `<[T]>::...`)"],
          ["`trait::method(...)`", "Disambiguare una chiamata nominando il trait che definisce il metodo"],
          ["`type::method(...)`", "Disambiguare nominando il tipo per cui il metodo è definito"],
          ["`<type as trait>::method(...)`", "Disambiguare nominando trait e tipo"]
        ] },
        { type: "p", text: "**Generici** e **trait bound**:" },
        { type: "table", head: ["Simbolo", "Significato"], rows: [
          ["`path<...>`", "Parametri di un tipo generico in un tipo (es. `Vec<u8>`)"],
          ["`path::<...>`, `method::<...>`", "Parametri generici in un'espressione: il **turbofish** (es. `\"42\".parse::<i32>()`)"],
          ["`fn ident<...>`, `struct ident<...>`, `enum ident<...>`, `impl<...>`", "Definire funzioni, struct, enum, implementazioni generiche"],
          ["`for<...> type`", "Bound di lifetime higher-ranked"],
          ["`type<ident=type>`", "Tipo generico con associated type assegnati (es. `Iterator<Item=T>`)"],
          ["`T: U`", "T vincolato ai tipi che implementano U"],
          ["`T: 'a`", "T deve sopravvivere a `'a` (non può contenere riferimenti con lifetime più brevi)"],
          ["`T: 'static`", "T non contiene riferimenti presi in prestito tranne quelli `'static`"],
          ["`'b: 'a`", "La lifetime `'b` deve sopravvivere a `'a`"],
          ["`T: ?Sized`", "Permette che T sia un tipo a dimensione dinamica"],
          ["`'a + trait`, `trait + trait`", "Vincolo composto"]
        ] },
        { type: "p", text: "**Macro, attributi e commenti:**" },
        { type: "table", head: ["Simbolo", "Significato"], rows: [
          ["`#[meta]`", "Attributo esterno"],
          ["`#![meta]`", "Attributo interno"],
          ["`$ident`", "Sostituzione in una macro"],
          ["`$ident:kind`", "Metavariabile di macro"],
          ["`$(...)...`", "Ripetizione in una macro"],
          ["`ident!(...)`, `ident!{...}`, `ident![...]`", "Invocazione di macro"],
          ["`//`", "Commento di riga"],
          ["`//!`", "Doc comment di riga interno"],
          ["`///`", "Doc comment di riga esterno"],
          ["`/*...*/`", "Commento a blocco"],
          ["`/*!...*/`", "Doc comment a blocco interno"],
          ["`/**...*/`", "Doc comment a blocco esterno"]
        ] },
        { type: "p", text: "**Parentesi tonde, graffe e quadre:**" },
        { type: "table", head: ["Simbolo", "Significato"], rows: [
          ["`()`", "Tupla vuota (unit), sia letterale sia tipo"],
          ["`(expr)`", "Espressione tra parentesi"],
          ["`(expr,)` / `(type,)`", "Espressione / tipo tupla con un solo elemento (la virgola è obbligatoria)"],
          ["`(expr, ...)` / `(type, ...)`", "Espressione / tipo tupla"],
          ["`expr(expr, ...)`", "Chiamata di funzione; inizializza anche tuple struct e varianti tupla"],
          ["`{...}`", "Espressione blocco"],
          ["`Type {...}`", "Letterale di struct"],
          ["`[...]`", "Letterale array"],
          ["`[expr; len]`", "Array con `len` copie di `expr`"],
          ["`[type; len]`", "Tipo array con `len` istanze di `type`"],
          ["`expr[expr]`", "Indicizzazione di collezioni; sovraccaricabile (`Index`, `IndexMut`)"],
          ["`expr[..]`, `expr[a..]`, `expr[..b]`, `expr[a..b]`", "Indicizzazione che «fa da» slicing, usando `RangeFull`, `RangeFrom`, `RangeTo` o `Range` come indice"]
        ] },
        { type: "code", code: `fn main() {
    let raw = r#"Dice "ciao" senza escape"#;
    let bytes = b"ABC";
    let n: i32 = "42".parse::<i32>().unwrap(); // turbofish
    let uno = (5,);                              // tupla di un elemento
    let grande = 1_000_000u64;
    let arr = [0u8; 3];
    println!("{raw} {bytes:?} {n} {} {grande} {arr:?}", uno.0);
}`, caption: "Alcuni simboli in azione", runnable: true }
      ]
    },
    {
      id: "22.3",
      title: "C — Trait derivabili",
      blocks: [
        { type: "p", text: "L'attributo `derive` su una struct o un enum genera automaticamente l'implementazione di un trait con un comportamento di default. Quelli di questa appendice sono **gli unici trait della libreria standard** derivabili: gli altri non hanno un comportamento di default sensato. Esempio di trait **non** derivabile: `Display`, perché come mostrare un tipo a un utente finale (quali parti, in che formato) è una scelta che il compilatore non può fare per te." },
        { type: "tip", text: "La lista non è chiusa: le librerie possono offrire `derive` per i propri trait tramite macro procedurali (vedi «macro derive personalizzate» nel capitolo 20). Se vuoi un comportamento diverso da quello derivato, implementa il trait a mano seguendo la documentazione della standard library." },
        { type: "table", head: ["Trait", "Cosa abilita", "Comportamento derivato", "Esempio di uso che lo richiede"], rows: [
          ["`Debug`", "Formattazione `{:?}`", "Stampa l'istanza per il debug", "`assert_eq!` stampa i valori se l'asserzione fallisce"],
          ["`PartialEq`", "`==` e `!=` (metodo `eq`)", "Struct: uguali se **tutti** i campi sono uguali. Enum: ogni variante è uguale solo a se stessa", "`assert_eq!`"],
          ["`Eq`", "Nessun metodo: segnala che ogni valore è uguale a se stesso", "Richiede `PartialEq`", "Chiavi di `HashMap<K, V>`"],
          ["`PartialOrd`", "`<`, `>`, `<=`, `>=` (metodo `partial_cmp` → `Option<Ordering>`)", "Struct: confronta i campi nell'ordine di definizione. Enum: le varianti dichiarate prima sono minori", "`gen_range` del crate `rand`"],
          ["`Ord`", "Metodo `cmp` → `Ordering` (sempre un ordine valido)", "Come `partial_cmp`; richiede `PartialOrd` ed `Eq`", "Valori in un `BTreeSet<T>`"],
          ["`Clone`", "Copia profonda esplicita (metodo `clone`)", "Chiama `clone` su ogni parte: tutti i campi devono essere `Clone`", "`to_vec` su una slice"],
          ["`Copy`", "Duplicazione copiando solo i bit sullo stack", "Nessun metodo; richiede `Clone` e che tutte le parti siano `Copy`", "Raramente richiesto: evita le chiamate a `clone`"],
          ["`Hash`", "Mappare un valore di dimensione arbitraria in uno di dimensione fissa (metodo `hash`)", "Combina l'`hash` di ogni parte", "Chiavi di `HashMap<K, V>`"],
          ["`Default`", "Valore di default (funzione `default`)", "Chiama `default` su ogni parte", "`unwrap_or_default` su `Option<T>`; `..Default::default()` nella struct update syntax"]
        ] },
        { type: "p", text: "**`PartialEq` vs `Eq`.** Non tutti i tipi `PartialEq` possono essere `Eq`: i numeri in virgola mobile no, perché due valori NaN (not-a-number) non sono uguali tra loro. Analogamente, `partial_cmp` tra un float qualsiasi e NaN restituisce `None`: ecco perché esiste `PartialOrd` accanto a `Ord`." },
        { type: "p", text: "**`Clone` vs `Copy`.** `Clone` può eseguire codice arbitrario e copiare dati sull'heap. `Copy` copia solo bit sullo stack e **non definisce metodi**, proprio per impedire di sovraccaricarli: così tutti possono contare sul fatto che copiare un valore `Copy` sia velocissimo. Un tipo `Copy` deve implementare anche `Clone` (con un'implementazione banale che fa la stessa cosa). Tutto ciò che si fa con `Copy` si può fare con `Clone`, magari con codice più lento o con qualche `clone` in più." },
        { type: "code", code: `use std::collections::{BTreeSet, HashMap};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Default)]
enum Priorita {
    #[default]
    Bassa,
    Media,
    Alta,
}

#[derive(Debug, Clone, PartialEq, Default)]
struct Config {
    nome: String,
    livello: u8,
    priorita: Priorita,
}

fn main() {
    // PartialOrd su enum: le varianti dichiarate prima sono minori
    assert!(Priorita::Bassa < Priorita::Alta);

    // Ord -> BTreeSet ordinato; Eq + Hash -> chiavi di HashMap
    let set: BTreeSet<_> = [Priorita::Alta, Priorita::Bassa, Priorita::Media].into_iter().collect();
    let mut conteggi = HashMap::new();
    *conteggi.entry(Priorita::Media).or_insert(0) += 1;

    // Default + struct update syntax
    let c = Config { nome: String::from("test"), ..Default::default() };
    let c2 = c.clone();
    assert_eq!(c, c2); // richiede PartialEq e Debug

    println!("{set:?} {conteggi:?} {c:?}");
}`, caption: "Tutti i trait derivabili all'opera (#[default] indica la variante di default di un enum)", runnable: true },
        { type: "warn", text: "Per derivare `Clone`, `Hash`, `Default` (e `Copy`) **tutti** i campi devono implementare quel trait. Una struct con un campo `String` non può essere `Copy`; una con un campo `f64` non può essere `Eq`, `Ord` né `Hash`." }
      ]
    },
    {
      id: "22.4",
      title: "D — Strumenti di sviluppo utili",
      blocks: [
        { type: "p", text: "Il progetto Rust fornisce strumenti per formattazione automatica, correzione rapida dei warning, linting e integrazione con gli IDE." },
        { type: "p", text: "**`rustfmt` — formattazione automatica.** Riformatta il codice secondo lo stile della community; molti progetti lo usano per evitare discussioni sullo stile. È incluso nell'installazione di Rust, con i comandi `rustfmt` e `cargo-fmt` (analoghi a `rustc` e `cargo`: il primo dà controllo più fine, il secondo conosce le convenzioni dei progetti Cargo). `cargo fmt` riformatta tutto il codice del crate corrente: cambia solo lo stile, non la semantica." },
        { type: "p", text: "**`rustfix` / `cargo fix` — correggere i warning.** Incluso nell'installazione, applica automaticamente le correzioni dei warning che hanno una soluzione chiara e probabilmente desiderata. Esempio: una variabile dichiarata `mut` ma mai modificata genera `warning: variable does not need to be mutable` (lint `unused_mut`) con il suggerimento di rimuovere `mut`; `cargo fix` lo applica da solo." },
        { type: "code", code: `fn main() {
    let mut x = 42; // warning: variable does not need to be mutable
    println!("{x}");
}`, caption: "Prima di cargo fix: dopo, la riga diventa let x = 42;", runnable: true },
        { type: "tip", text: "`cargo fix` serve anche a migrare il codice da una **edition** all'altra (appendice E)." },
        { type: "p", text: "**Clippy — più lint.** Una raccolta di lint che individuano errori comuni e migliorano il codice; è inclusa nell'installazione standard. Si lancia con `cargo clippy`. Per esempio, scrivere `let x = 3.1415;` per pi greco produce un **errore** `approximate value of f{32, 64}::consts::PI found` (lint `clippy::approx_constant`, deny per default): Rust ha già una costante più precisa." },
        { type: "code", code: `fn main() {
    let x = std::f64::consts::PI; // invece di 3.1415
    let r = 8.0;
    println!("l'area del cerchio è {}", x * r * r);
}`, caption: "Nessun errore né warning da Clippy", runnable: true },
        { type: "p", text: "**rust-analyzer — integrazione con gli IDE.** È l'insieme di strumenti consigliato dalla community; parla il **Language Server Protocol** (LSP), la specifica con cui IDE e linguaggi comunicano. Lo usano vari client, come il plugin «Rust analyzer» per Visual Studio Code. Una volta installato, l'IDE offre autocompletamento, salto alla definizione ed errori inline." },
        { type: "table", head: ["Comando", "A cosa serve"], rows: [
          ["`cargo fmt`", "Formatta il codice secondo lo stile della community"],
          ["`cargo fix`", "Applica automaticamente le correzioni suggerite dai warning; migra tra edition"],
          ["`cargo clippy`", "Lint aggiuntivi per errori comuni e codice non idiomatico"],
          ["rust-analyzer", "Language server per l'IDE: completamento, go-to-definition, errori inline"]
        ] }
      ]
    },
    {
      id: "22.5",
      title: "E — Edition",
      blocks: [
        { type: "p", text: "Rust ha un ciclo di rilascio di **sei settimane**: tanti piccoli aggiornamenti frequenti invece di grandi cambiamenti rari. Ogni **tre anni circa** il team produce una nuova **edition**, che raccoglie le novità arrivate nel frattempo in un pacchetto chiaro, con documentazione e strumenti aggiornati. Le nuove edition escono nel normale ciclo di sei settimane." },
        { type: "list", items: [
          "Per chi usa Rust: un pacchetto facile da capire che riassume i cambiamenti incrementali.",
          "Per chi non lo usa: un segnale che sono arrivati progressi importanti, e forse vale la pena di riguardarlo.",
          "Per chi sviluppa Rust: un punto di raccolta per tutto il progetto."
        ] },
        { type: "p", text: "Esistono quattro edition: **2015, 2018, 2021 e 2024**; il libro usa gli idiomi della 2024. La chiave `edition` in `Cargo.toml` dice al compilatore quale usare; se manca, per retrocompatibilità si usa **2015**." },
        { type: "code", code: `[package]
name = "mio_progetto"
version = "0.1.0"
edition = "2024"`, caption: "Cargo.toml: cargo new imposta già l'edition più recente" },
        { type: "p", text: "Le edition possono contenere **cambiamenti incompatibili** (per esempio una nuova keyword che va in conflitto con identificatori esistenti), ma solo se scegli di adottarle: aggiornando il compilatore, il tuo codice continua a compilare. Ogni versione del compilatore supporta tutte le edition esistenti prima del suo rilascio e può **collegare tra loro crate di edition diverse**: le edition cambiano solo il modo in cui il compilatore fa il parsing iniziale del codice. Un progetto 2015 può dipendere da un crate 2018 e viceversa." },
        { type: "tip", text: "La maggior parte delle funzionalità è disponibile in tutte le edition: chiunque continua a ricevere miglioramenti con le nuove release stable. Solo alcune novità, soprattutto legate a nuove keyword, richiedono un'edition più recente. Per i dettagli e per migrare automaticamente con `cargo fix` c'è **The Rust Edition Guide**." }
      ]
    },
    {
      id: "22.6",
      title: "F — Traduzioni del libro",
      blocks: [
        { type: "p", text: "Esistono traduzioni del libro in molte lingue, la maggior parte ancora in corso. L'elenco ufficiale comprende: portoghese (BR e PT), cinese semplificato e tradizionale, ucraino, spagnolo (in più versioni), russo, coreano, giapponese, francese, polacco, cebuano, tagalog, esperanto, greco, svedese, farsi, tedesco, hindi, thailandese, danese, uzbeko, vietnamita, **italiano** e bengalese." },
        { type: "tip", text: "Per contribuire a una traduzione o segnalarne una nuova, il libro rimanda all'etichetta «Translations» del suo repository. Ricorda comunque che le traduzioni possono essere indietro rispetto alla versione inglese, che resta il riferimento per questa app." }
      ]
    },
    {
      id: "22.7",
      title: "G — Come nasce Rust e la «nightly»",
      blocks: [
        { type: "p", text: "**Stabilità senza stagnazione.** Rust tiene molto alla stabilità del tuo codice, ma deve anche poter sperimentare per scoprire i difetti delle nuove funzionalità prima che diventino definitive. Il principio guida: **non dovresti mai avere paura di aggiornare a una nuova versione stable**. Ogni aggiornamento deve essere indolore e portare nuove funzionalità, meno bug e compilazioni più veloci." },
        { type: "p", text: "**Il modello «a treni».** Tutto lo sviluppo avviene sul branch principale del repository; i rilasci seguono il *release train model* (usato anche da Cisco IOS). Ci sono tre **canali di rilascio**: **nightly**, **beta** e **stable**. La maggior parte degli sviluppatori usa stable; chi vuole provare funzionalità sperimentali usa nightly o beta." },
        { type: "list", items: [
          "Ogni notte viene prodotta automaticamente una nuova **nightly** dal branch principale.",
          "Ogni sei settimane il branch **beta** si stacca dal principale. Molti non usano beta attivamente ma la testano nella CI per aiutare a scoprire regressioni.",
          "Se si trova una regressione, la correzione va sul branch principale (sistemando la nightly) e viene **backportata** su beta, che riceve una nuova release.",
          "Sei settimane dopo la prima beta, dalla beta nasce la release **stable**; contemporaneamente dalla nightly si stacca la beta della versione successiva."
        ] },
        { type: "code", code: `nightly: * - - * - - * - - * - - * - - * - * - *
                     |                         |
beta:                * - - - - - - - - *       *
                                       |
stable:                                *`, caption: "Ogni sei settimane un treno «lascia la stazione» e passa per beta prima di arrivare a stable" },
        { type: "p", text: "Le release arrivano ogni sei settimane come un orologio: se una funzionalità perde un treno, il successivo arriva presto, e questo riduce la pressione a inserire all'ultimo funzionalità non rifinite. Puoi sempre provare la build successiva e segnalare problemi prima che arrivino in stable." },
        { type: "warn", text: "**Manutenzione:** il progetto supporta solo la stable più recente. Quando ne esce una nuova, la precedente raggiunge l'end of life (EOL): ogni versione è supportata per sei settimane." },
        { type: "p", text: "**Funzionalità instabili.** Rust usa i **feature flag**: una funzionalità in sviluppo arriva sul branch principale, e quindi in nightly, ma dietro un flag. Per provarla devi usare una **nightly** e annotare il sorgente con il flag appropriato. Su beta e stable i feature flag **non si possono usare**: così chi vuole stare all'avanguardia può farlo, e chi vuole stabilità resta su stable sapendo che il codice non si romperà. Il libro tratta solo funzionalità stabili." },
        { type: "p", text: "**Rustup e nightly.** Rustup permette di cambiare canale globalmente o per progetto. Di default è installata la stable." },
        { type: "code", code: `$ rustup toolchain install nightly
$ rustup toolchain list
stable-x86_64-pc-windows-msvc (default)
beta-x86_64-pc-windows-msvc
nightly-x86_64-pc-windows-msvc
$ cd ~/projects/needs-nightly
$ rustup override set nightly`, caption: "Installare la nightly e usarla solo in una cartella di progetto" },
        { type: "p", text: "Con `rustup override set nightly`, ogni volta che invochi `rustc` o `cargo` dentro quella cartella rustup userà la nightly invece della stable di default. (Lo stesso meccanismo `+nightly` lo abbiamo visto con `cargo +nightly miri run` nel capitolo 20.)" },
        { type: "p", text: "**Il processo RFC e i team.** Lo sviluppo segue un processo di **Request For Comments**: chiunque può scrivere una proposta (RFC) per migliorare Rust. La proposta viene discussa dal team Rust, composto da molti sottoteam (design del linguaggio, implementazione del compilatore, infrastruttura, documentazione…), finché si arriva al consenso per accettarla o rifiutarla. Se accettata, si apre una issue e qualcuno (non necessariamente l'autore della proposta) la implementa; il codice arriva sul branch principale **dietro un feature gate**. Dopo che chi usa la nightly l'ha provata, i team decidono se stabilizzarla: in quel caso il feature gate viene rimosso e la funzionalità «sale sul treno» verso una nuova release stable." }
      ]
    }
  ],
  keyPoints: [
    "Le keyword (in uso o riservate come `gen`, `try`, `yield`, `macro`) non si usano come identificatori, salvo con i raw identifier `r#nome`.",
    "I raw identifier servono anche per chiamare codice di un'altra edition (es. `r#try` da una libreria 2015).",
    "Gli operatori sovraccaricabili hanno un trait in `std::ops` / `std::cmp` (`Add`, `Mul`, `Neg`, `Not`, `PartialEq`, `PartialOrd`, `Index`…); `&&`, `||` e `?` non lo sono.",
    "`::<>` è il turbofish; `r#\"...\"#` raw string; `b\"...\"` byte string; `#[...]` attributo esterno, `#![...]` interno; `///` e `//!` doc comment.",
    "Trait derivabili della std: `Debug`, `PartialEq`, `Eq`, `PartialOrd`, `Ord`, `Clone`, `Copy`, `Hash`, `Default`. `Display` non è derivabile.",
    "`Eq` richiede `PartialEq`, `Ord` richiede `PartialOrd` + `Eq`, `Copy` richiede `Clone`; i float non sono `Eq`/`Ord` per via di NaN.",
    "`cargo fmt` formatta, `cargo fix` applica correzioni (anche tra edition), `cargo clippy` aggiunge lint, rust-analyzer integra l'IDE via LSP.",
    "Edition: 2015, 2018, 2021, 2024; circa ogni tre anni; chiave `edition` in Cargo.toml (default 2015); crate di edition diverse si collegano tra loro.",
    "Release ogni sei settimane con il modello a treni nightly → beta → stable; supportata solo l'ultima stable.",
    "Le feature instabili stanno dietro feature flag usabili solo su nightly; `rustup override set nightly` per un singolo progetto; le novità passano dal processo RFC."
  ],
  exercises: [
    {
      title: "Caccia ai lint",
      text: "Crea un piccolo progetto con alcune imperfezioni volute: una variabile `mut` mai modificata, un import inutilizzato, `3.14159` al posto di pi greco, un `if x == true`, codice mal indentato. Esegui nell'ordine `cargo fix --allow-dirty`, `cargo clippy` e `cargo fmt`, e annota quale strumento sistema (o segnala) ciascun problema.",
      hint: "cargo fix applica solo le correzioni automatiche sicure; Clippy segnala molto di più ma non tocca il codice (a meno di cargo clippy --fix)."
    },
    {
      title: "Derive consapevole",
      text: "Definisci una struct `Punto { x: f64, y: f64 }` e prova a derivare `Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Default`. Leggi gli errori del compilatore: quali trait non si possono derivare e perché? Poi crea `PuntoIntero { x: i32, y: i32 }` e usalo come chiave di una `HashMap` e come elemento di un `BTreeSet`.",
      hint: "f64 non implementa Eq, Ord né Hash per via di NaN."
    },
    {
      title: "Raw identifier ed edition",
      text: "Crea un workspace con due crate: una libreria con `edition = \"2015\"` in Cargo.toml che definisce `pub fn try() -> u32 { 7 }`, e un binario con `edition = \"2024\"` che la usa. Verifica che la chiamata compili solo come `libreria::r#try()`. Prova anche a chiamare una tua funzione `r#match` o `r#gen`.",
      hint: "Le edition cambiano solo il parsing di ciascun crate: crate di edition diverse si collegano senza problemi."
    }
  ],
  quiz: [
    {
      q: "Come si chiama una funzione di nome `match`?",
      options: ["Non è possibile in nessun modo", "Con il raw identifier `r#match`, sia nella definizione sia nella chiamata", "Con `\"match\"` tra virgolette", "Con `#[allow(keyword)]`"],
      answer: 1,
      explain: "Il prefisso `r#` permette di usare una keyword come identificatore; va ripetuto ovunque si usi il nome. Senza, il compilatore dice «expected identifier, found keyword `match`».",
      section: "22.1"
    },
    {
      q: "Quali di queste sono keyword **riservate per il futuro** (oggi senza funzionalità)? (più risposte)",
      options: ["`gen`", "`yield`", "`dyn`", "`typeof`"],
      answer: [0, 1, 3],
      multi: true,
      explain: "`gen`, `yield`, `typeof` (insieme ad `abstract`, `become`, `box`, `do`, `final`, `macro`, `override`, `priv`, `try`, `unsized`, `virtual`) sono riservate. `dyn` è già in uso per il dispatch dinamico verso trait object.",
      section: "22.1"
    },
    {
      q: "Una libreria scritta nell'edition 2015 ha una funzione `try`. Come la chiami da un crate 2024?",
      options: ["`lib::try()`", "`lib::r#try()`", "Non si può: le edition non si mescolano", "`lib::try!()`"],
      answer: 1,
      explain: "`try` non era keyword nel 2015 ma lo è dal 2018 in poi. Crate di edition diverse si collegano senza problemi, ma dal codice 2024 serve il raw identifier `r#try`.",
      section: "22.1"
    },
    {
      q: "Quale trait si implementa per sovraccaricare l'operatore unario `-expr`?",
      options: ["`Sub`", "`Neg`", "`Not`", "`Minus`"],
      answer: 1,
      explain: "`-` unario (negazione) corrisponde a `Neg`; `-` binario (sottrazione) a `Sub`; `!expr` a `Not`.",
      section: "22.2"
    },
    {
      q: "Quale di questi operatori **non** è sovraccaricabile?",
      options: ["`%`", "`<<`", "`&&`", "`[]` (indicizzazione)"],
      answer: 2,
      explain: "`&&` e `||` (con corto circuito) non hanno un trait associato. `%` usa `Rem`, `<<` usa `Shl`, l'indicizzazione usa `Index`/`IndexMut`.",
      section: "22.2"
    },
    {
      q: "Cosa indica `\"42\".parse::<i32>()`?",
      options: ["Un cast", "Il turbofish: specifica il parametro generico di una funzione o metodo in un'espressione", "Una macro", "Un raw pointer"],
      answer: 1,
      explain: "`::<...>` è il turbofish, usato nelle espressioni per indicare i parametri generici (in un tipo si scrive invece `Vec<u8>`, senza `::`).",
      section: "22.2"
    },
    {
      q: "Qual è la differenza tra `#[meta]` e `#![meta]`?",
      options: ["Nessuna", "`#[meta]` è un attributo esterno (si applica all'elemento che segue), `#![meta]` è un attributo interno (si applica all'elemento che lo contiene)", "`#![meta]` è deprecato", "`#[meta]` vale solo per le macro"],
      answer: 1,
      explain: "La tabella B-6 distingue outer attribute `#[...]` e inner attribute `#![...]`; allo stesso modo `///` è un doc comment esterno e `//!` uno interno.",
      section: "22.2"
    },
    {
      q: "Perché `Display` non è derivabile mentre `Debug` sì?",
      options: ["Per motivi di performance", "Perché come mostrare un tipo all'utente finale (quali parti, che formato) è una scelta che il compilatore non può fare", "Perché `Display` è unsafe", "Perché `Display` richiede `Clone`"],
      answer: 1,
      explain: "I trait derivabili hanno un comportamento di default sensato. Per l'output destinato agli utenti non esiste: devi decidere tu cosa mostrare.",
      section: "22.3"
    },
    {
      q: "Perché `f64` implementa `PartialEq` ma non `Eq`?",
      options: ["Perché i float sono imprecisi", "Perché due valori NaN non sono uguali tra loro, quindi non vale che ogni valore sia uguale a se stesso", "Perché `f64` non è `Copy`", "Perché `Eq` richiede `Hash`"],
      answer: 1,
      explain: "`Eq` non ha metodi: garantisce che ogni valore sia uguale a se stesso. Con NaN non è vero. Per lo stesso motivo `partial_cmp` con NaN restituisce `None` e i float non sono `Ord`.",
      section: "22.3"
    },
    {
      q: "Derivando `PartialOrd` su `enum Livello { Basso, Medio, Alto }`, quanto vale `Livello::Alto < Livello::Basso`?",
      options: ["`true`", "`false`", "Non compila", "Dipende dal valore numerico assegnato a runtime"],
      answer: 1,
      explain: "Per gli enum, le varianti dichiarate prima sono considerate minori: `Basso < Medio < Alto`, quindi `Alto < Basso` è `false`. Per le struct si confrontano i campi nell'ordine di definizione.",
      section: "22.3"
    },
    {
      q: "Perché il trait `Copy` non definisce metodi?",
      options: ["Perché è un trait unsafe", "Per impedire di sovraccaricarli: così si può sempre assumere che copiare un valore sia velocissimo e non esegua codice arbitrario", "Perché eredita i metodi di `Clone`", "Perché è deprecato"],
      answer: 1,
      explain: "`Copy` copia solo bit sullo stack. Senza metodi da sovrascrivere nessuno può inserirvi codice arbitrario. Un tipo `Copy` deve comunque implementare `Clone` (in modo banale).",
      section: "22.3"
    },
    {
      q: "Quale trait è richiesto dal metodo `unwrap_or_default` su `Option<T>`?",
      options: ["`Clone`", "`Default`", "`Debug`", "`Copy`"],
      answer: 1,
      explain: "Se l'`Option` è `None`, `unwrap_or_default` restituisce `T::default()`. `Default` si usa anche con la struct update syntax `..Default::default()`.",
      section: "22.3"
    },
    {
      q: "Quale strumento rimuove automaticamente un `mut` inutile segnalato da un warning del compilatore?",
      options: ["`cargo fmt`", "`cargo fix` (rustfix)", "rust-analyzer", "`rustup`"],
      answer: 1,
      explain: "`cargo fix` applica le correzioni dei warning che hanno una soluzione chiara. `cargo fmt` cambia solo lo stile, non la semantica; `cargo fix` serve anche a migrare tra edition.",
      section: "22.4"
    },
    {
      q: "Cosa segnala Clippy su `let x = 3.1415;`?",
      options: ["Nulla", "Un errore (lint `approx_constant`): esiste già la costante più precisa `std::f64::consts::PI`", "Un warning di formattazione", "Che `x` deve essere `mut`"],
      answer: 1,
      explain: "Il lint `clippy::approx_constant` è deny per default e suggerisce di usare la costante della libreria standard.",
      section: "22.4"
    },
    {
      q: "Che protocollo usa rust-analyzer per comunicare con gli IDE?",
      options: ["HTTP", "Language Server Protocol (LSP)", "Debug Adapter Protocol", "gRPC"],
      answer: 1,
      explain: "rust-analyzer è un insieme di strumenti incentrati sul compilatore che parla LSP, una specifica per la comunicazione tra IDE e linguaggi; così qualsiasi editor compatibile ottiene completamento, go-to-definition ed errori inline.",
      section: "22.4"
    },
    {
      q: "Se `Cargo.toml` non contiene la chiave `edition`, quale edition usa il compilatore?",
      options: ["2024", "2021", "2015", "L'ultima installata"],
      answer: 2,
      explain: "Per retrocompatibilità il default è 2015. `cargo new` però aggiunge sempre la chiave con l'edition più recente.",
      section: "22.5"
    },
    {
      q: "Un progetto in edition 2024 può dipendere da un crate scritto in edition 2015?",
      options: ["No, tutte le dipendenze devono avere la stessa edition", "Sì: le edition influenzano solo il parsing iniziale del codice e il compilatore collega crate di edition diverse", "Solo con un feature flag nightly", "Solo se il crate viene migrato con cargo fix"],
      answer: 1,
      explain: "Ogni compilatore supporta tutte le edition precedenti al suo rilascio e può collegarle tra loro, in entrambe le direzioni.",
      section: "22.5"
    },
    {
      q: "Il libro esiste anche in italiano?",
      options: ["No, solo in inglese", "Sì: l'appendice F elenca anche una traduzione italiana, tra le molte (in gran parte ancora in corso)", "Solo in versione cartacea", "Solo per l'edition 2015"],
      answer: 1,
      explain: "L'appendice F elenca traduzioni in molte lingue, italiano compreso; la maggior parte è ancora in corso e può essere indietro rispetto alla versione inglese.",
      section: "22.6"
    },
    {
      q: "Ogni quanto esce una nuova versione stable di Rust e per quanto è supportata?",
      options: ["Ogni anno, supportata 3 anni", "Ogni sei settimane; è supportata solo l'ultima stable, quindi ogni versione per circa sei settimane", "Ogni tre anni, con le edition", "Ogni notte"],
      answer: 1,
      explain: "Il modello a treni produce una stable ogni sei settimane. Quando ne esce una nuova, la precedente arriva a end of life. Ogni notte esce invece una nightly; le edition arrivano circa ogni tre anni.",
      section: "22.7"
    },
    {
      q: "Come puoi usare una funzionalità instabile dietro un feature flag?",
      options: ["Su stable con `#![feature(...)]`", "Usando una toolchain nightly e annotando il sorgente con il flag appropriato", "Su beta con `--unstable`", "Non si può in nessun modo"],
      answer: 1,
      explain: "I feature flag funzionano solo su nightly; su beta e stable non si possono usare. Per un singolo progetto puoi impostare la nightly con `rustup override set nightly`.",
      section: "22.7"
    },
    {
      q: "Cosa succede a una RFC accettata?",
      options: ["Entra subito in stable", "Si apre una issue, qualcuno la implementa e arriva su nightly dietro un feature gate; dopo la sperimentazione i team decidono se stabilizzarla", "Viene inclusa nella prossima edition", "Diventa una crate su crates.io"],
      answer: 1,
      explain: "Il processo RFC porta all'implementazione dietro feature gate; solo dopo che gli utenti nightly l'hanno provata il gate viene rimosso e la funzionalità «sale sul treno» verso una stable.",
      section: "22.7"
    }
  ]
});
