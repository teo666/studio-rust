(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch13",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Rust prende ispirazione dalla programmazione funzionale: usare funzioni come valori, passarle come argomenti, salvarle in variabili. Questo capitolo copre le **closure** (funzioni anonime che catturano l'ambiente, con i trait `Fn`, `FnMut`, `FnOnce` e la parola chiave `move`) e gli **iteratori** (il trait `Iterator`, `next`, adattatori pigri e metodi consumatori). Poi li usa per migliorare `minigrep` e mostra che non costano nulla a runtime: sono *zero-cost abstractions*.",
  sections: [
    {
      id: "13.1",
      title: "Closure",
      blocks: [
        { type: "p", text: "Le **closure** sono funzioni anonime che puoi salvare in una variabile o passare come argomento ad altre funzioni. Puoi crearne una in un punto e chiamarla altrove, in un contesto diverso. A differenza delle normali funzioni `fn`, le closure possono **catturare valori dallo scope in cui sono definite**. Padroneggiare closure e iteratori è fondamentale per scrivere Rust veloce e idiomatico." },
        { type: "p", text: "**Catturare l'ambiente.** Lo scenario del libro: un'azienda regala magliette. Se il vincitore ha un colore preferito riceve quello, altrimenti riceve il colore di cui l'azienda ha più scorte." },
        { type: "code", code: String.raw`#[derive(Debug, PartialEq, Copy, Clone)]
enum ShirtColor {
    Red,
    Blue,
}

struct Inventory {
    shirts: Vec<ShirtColor>,
}

impl Inventory {
    fn giveaway(&self, user_preference: Option<ShirtColor>) -> ShirtColor {
        user_preference.unwrap_or_else(|| self.most_stocked())
    }

    fn most_stocked(&self) -> ShirtColor {
        let mut num_red = 0;
        let mut num_blue = 0;

        for color in &self.shirts {
            match color {
                ShirtColor::Red => num_red += 1,
                ShirtColor::Blue => num_blue += 1,
            }
        }
        if num_red > num_blue {
            ShirtColor::Red
        } else {
            ShirtColor::Blue
        }
    }
}

fn main() {
    let store = Inventory {
        shirts: vec![ShirtColor::Blue, ShirtColor::Red, ShirtColor::Blue],
    };

    let user_pref1 = Some(ShirtColor::Red);
    let giveaway1 = store.giveaway(user_pref1);
    println!("The user with preference {:?} gets {:?}", user_pref1, giveaway1);

    let user_pref2 = None;
    let giveaway2 = store.giveaway(user_pref2);
    println!("The user with preference {:?} gets {:?}", user_pref2, giveaway2);
}`, caption: "Listing 13-1: stampa \"Some(Red) gets Red\" e \"None gets Blue\"", runnable: true },
        { type: "p", text: "`Option<T>::unwrap_or_else` accetta una closure **senza argomenti** che restituisce un `T`: se l'`Option` è `Some` restituisce il valore interno, se è `None` chiama la closure e ne restituisce il risultato. La closure `|| self.most_stocked()` non ha parametri (se li avesse starebbero tra le due barre verticali) e **cattura un riferimento immutabile a `self`**. La libreria standard non sa nulla di `Inventory` o `ShirtColor`: è la closure a portarsi dietro sia il codice sia i dati necessari. Una funzione `fn` non potrebbe catturare l'ambiente in questo modo." },
        { type: "p", text: "**Inferenza e annotazione dei tipi.** Le funzioni richiedono le annotazioni perché i tipi fanno parte di un'interfaccia esplicita esposta agli utenti. Le closure invece sono di solito brevi, usate in un contesto ristretto e non esposte: il compilatore deduce tipi dei parametri e del risultato, come fa con le variabili. Puoi comunque annotarle per chiarezza:" },
        { type: "code", code: String.raw`use std::thread;
use std::time::Duration;

fn generate_workout(intensity: u32, random_number: u32) {
    let expensive_closure = |num: u32| -> u32 {
        println!("calculating slowly...");
        thread::sleep(Duration::from_secs(2));
        num
    };

    if intensity < 25 {
        println!("Today, do {} pushups!", expensive_closure(intensity));
        println!("Next, do {} situps!", expensive_closure(intensity));
    } else {
        if random_number == 3 {
            println!("Take a break today! Remember to stay hydrated!");
        } else {
            println!("Today, run for {} minutes!", expensive_closure(intensity));
        }
    }
}

fn main() {
    let simulated_user_specified_value = 10;
    let simulated_random_number = 7;

    generate_workout(simulated_user_specified_value, simulated_random_number);
}`, caption: "Listing 13-2: una closure con annotazioni facoltative, salvata in una variabile", runnable: true },
        { type: "code", code: String.raw`fn  add_one_v1   (x: u32) -> u32 { x + 1 }
let add_one_v2 = |x: u32| -> u32 { x + 1 };
let add_one_v3 = |x|             { x + 1 };
let add_one_v4 = |x|               x + 1  ;`, caption: "Dalla funzione alla closure più compatta" },
        { type: "p", text: "Riga 1: una funzione. Riga 2: closure completamente annotata. Riga 3: senza annotazioni. Riga 4: senza graffe, possibili perché il corpo è una sola espressione. Tutte equivalenti; però `add_one_v3` e `add_one_v4` compilano solo se vengono **usate**, perché i tipi si deducono dall'uso (come `let v = Vec::new();` che ha bisogno di un'annotazione o di elementi inseriti)." },
        { type: "p", text: "Attenzione: per ogni closure il compilatore deduce **un solo tipo concreto** per ciascun parametro e per il valore restituito. Non è generica:" },
        { type: "code", code: String.raw`fn main() {
    let example_closure = |x| x;

    let s = example_closure(String::from("hello"));
    let n = example_closure(5);
}`, compileError: true, caption: "Listing 13-3 — NON compila: error[E0308]: mismatched types (expected `String`, found integer)" },
        { type: "p", text: "La prima chiamata con una `String` \"blocca\" il tipo di `x` e del risultato a `String`; la seconda chiamata con un intero è un errore di tipo." },
        { type: "p", text: "**Catturare riferimenti o spostare l'ownership.** Una closure può catturare valori in tre modi, che corrispondono ai tre modi in cui una funzione riceve un parametro: **prestito immutabile**, **prestito mutabile**, **ownership**. La closure sceglie da sola in base a cosa fa il corpo con il valore catturato." },
        { type: "code", code: String.raw`fn main() {
    let list = vec![1, 2, 3];
    println!("Before defining closure: {list:?}");

    let only_borrows = || println!("From closure: {list:?}");

    println!("Before calling closure: {list:?}");
    only_borrows();
    println!("After calling closure: {list:?}");
}`, caption: "Listing 13-4: la closure cattura un riferimento immutabile", runnable: true },
        { type: "p", text: "Qui basta un riferimento immutabile per stampare, e poiché i riferimenti immutabili possono coesistere, `list` resta usabile prima, durante e dopo. Nota anche che una variabile può contenere una closure, che si chiama poi con `nome()` come una funzione." },
        { type: "code", code: String.raw`fn main() {
    let mut list = vec![1, 2, 3];
    println!("Before defining closure: {list:?}");

    let mut borrows_mutably = || list.push(7);

    borrows_mutably();
    println!("After calling closure: {list:?}");
}`, caption: "Listing 13-5: la closure cattura un riferimento mutabile (stampa [1, 2, 3, 7])", runnable: true },
        { type: "warn", text: "Tra la definizione di `borrows_mutably` e la sua chiamata non c'è nessun `println!`: la closure tiene un prestito **mutabile** di `list` dal momento della definizione fino all'ultimo uso, e in quel tratto non sono ammessi altri prestiti. Aggiungendo un `println!(\"{list:?}\")` in mezzo ottieni `error[E0502]: cannot borrow `list` as immutable because it is also borrowed as mutable`. Nota anche che la variabile della closure va dichiarata `mut`." },
        { type: "p", text: "**La parola chiave `move`.** Per forzare la closure a prendere l'ownership dei valori che usa, anche se il corpo non ne avrebbe bisogno, metti `move` prima della lista dei parametri. Serve soprattutto quando passi una closure a un nuovo thread (capitolo 16):" },
        { type: "code", code: String.raw`use std::thread;

fn main() {
    let list = vec![1, 2, 3];
    println!("Before defining closure: {list:?}");

    thread::spawn(move || println!("From thread: {list:?}"))
        .join()
        .unwrap();
}`, caption: "Listing 13-6: move trasferisce list al nuovo thread", runnable: true },
        { type: "p", text: "Il corpo avrebbe bisogno solo di un riferimento immutabile, ma il nuovo thread potrebbe finire dopo il thread principale: se `main` tenesse l'ownership di `list` e la rilasciasse prima, il riferimento nel thread non sarebbe più valido. Per questo il compilatore richiede `move`. Senza, ottieni `error[E0373]: closure may outlive the current function, but it borrows `list``; e dopo il `move` non puoi più usare `list` nel thread principale." },
        { type: "p", text: "**Spostare valori fuori dalle closure e i trait `Fn`.** Il modo di catturare determina cosa *entra* nella closure; il corpo determina cosa succede quando la closure viene eseguita, cioè cosa eventualmente *esce*. Il corpo può: spostare fuori un valore catturato, mutarlo, né spostarlo né mutarlo, oppure non catturare nulla. In base a questo la closure implementa automaticamente uno, due o tutti e tre i trait `Fn`, in modo **additivo**:" },
        { type: "table", head: ["Trait", "Quando lo implementa", "Quante volte si può chiamare"], rows: [
          ["`FnOnce`", "Tutte le closure. Se il corpo **sposta fuori** un valore catturato, implementa *solo* questo.", "Almeno una volta (garantita solo una)"],
          ["`FnMut`", "Closure che non spostano fuori valori catturati ma possono **mutarli**.", "Più volte"],
          ["`Fn`", "Closure che non spostano fuori né mutano i valori catturati, oppure che **non catturano nulla**.", "Più volte, anche in modo concorrente"]
        ] },
        { type: "tip", text: "Gerarchia: ogni `Fn` è anche `FnMut`, e ogni `FnMut` è anche `FnOnce`. Chi **riceve** una closure sceglie il vincolo meno restrittivo di cui ha bisogno: `FnOnce` accetta qualsiasi closure, `Fn` ne accetta meno." },
        { type: "code", code: String.raw`impl<T> Option<T> {
    pub fn unwrap_or_else<F>(self, f: F) -> T
    where
        F: FnOnce() -> T
    {
        match self {
            Some(x) => x,
            None => f(),
        }
    }
}`, caption: "Definizione di unwrap_or_else nella libreria standard" },
        { type: "p", text: "Il parametro generico `F` è il tipo della closure `f`. Il vincolo `F: FnOnce() -> T` significa: chiamabile almeno una volta, nessun argomento, restituisce un `T`. Usare `FnOnce` esprime che `unwrap_or_else` chiamerà `f` **al massimo una volta** (mai se è `Some`, una volta se è `None`). E poiché tutte le closure implementano `FnOnce`, il metodo accetta tutti e tre i tipi: è il più flessibile possibile." },
        { type: "tip", text: "Se non devi catturare nulla puoi passare il **nome di una funzione** al posto di una closure: ad esempio `unwrap_or_else(Vec::new)` su un `Option<Vec<T>>` restituisce un vettore vuoto se il valore è `None`. Il compilatore implementa automaticamente per le funzioni i trait `Fn` applicabili." },
        { type: "p", text: "Confrontiamo con `sort_by_key`, definito sulle slice, che usa invece `FnMut`: chiama la closure **più volte**, una per elemento. La closure riceve un riferimento all'elemento e restituisce una chiave ordinabile `K`:" },
        { type: "code", code: String.raw`#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let mut list = [
        Rectangle { width: 10, height: 1 },
        Rectangle { width: 3, height: 5 },
        Rectangle { width: 7, height: 12 },
    ];

    list.sort_by_key(|r| r.width);
    println!("{list:#?}");
}`, caption: "Listing 13-7: ordina per larghezza (3, 7, 10)", runnable: true },
        { type: "code", code: String.raw`#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let mut list = [
        Rectangle { width: 10, height: 1 },
        Rectangle { width: 3, height: 5 },
        Rectangle { width: 7, height: 12 },
    ];

    let mut sort_operations = vec![];
    let value = String::from("closure called");

    list.sort_by_key(|r| {
        sort_operations.push(value);
        r.width
    });
    println!("{list:#?}");
}`, compileError: true, caption: "Listing 13-8 — NON compila: error[E0507]: cannot move out of `value`, a captured variable in an `FnMut` closure" },
        { type: "p", text: "Questa closure (un modo contorto di contare le chiamate) **sposta** `value` dentro `sort_operations`: dopo la prima chiamata `value` non c'è più, quindi la closure implementa solo `FnOnce`, e `sort_by_key` richiede `FnMut`. La soluzione corretta è non spostare nulla fuori: tenere un contatore nell'ambiente e incrementarlo, catturando solo un riferimento mutabile." },
        { type: "code", code: String.raw`#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let mut list = [
        Rectangle { width: 10, height: 1 },
        Rectangle { width: 3, height: 5 },
        Rectangle { width: 7, height: 12 },
    ];

    let mut num_sort_operations = 0;
    list.sort_by_key(|r| {
        num_sort_operations += 1;
        r.width
    });
    println!("{list:#?}, sorted in {num_sort_operations} operations");
}`, caption: "Listing 13-9: una closure FnMut va bene con sort_by_key", runnable: true },
        { type: "p", text: "Per fissare le idee, ecco tre funzioni che accettano closure con vincoli diversi, e cosa succede quando si prova a chiamare due volte una closure solo-`FnOnce`:" },
        { type: "code", code: String.raw`fn call_once<F: FnOnce() -> String>(f: F) -> String {
    f()
}

fn call_twice_mut<F: FnMut()>(mut f: F) {
    f();
    f();
}

fn call_twice<F: Fn() -> usize>(f: F) -> usize {
    f() + f()
}

fn main() {
    let name = String::from("Ferris");
    // sposta fuori name: solo FnOnce
    let give = move || name;
    println!("{}", call_once(give));

    let mut counter = 0;
    // muta counter: FnMut
    call_twice_mut(|| counter += 1);
    println!("counter = {counter}");

    let v = vec![1, 2, 3];
    // legge soltanto: Fn
    println!("{}", call_twice(|| v.len()));
}`, caption: "FnOnce, FnMut e Fn a confronto (stampa Ferris, counter = 2, 6)", runnable: true },
        { type: "code", code: String.raw`fn main() {
    let s = String::from("ciao");
    let consume = move || s;
    let a = consume();
    let b = consume();
}`, compileError: true, caption: "NON compila: error[E0382]: use of moved value: `consume` — closure cannot be invoked more than once because it moves the variable `s` out of its environment" }
      ]
    },
    {
      id: "13.2",
      title: "Elaborare una serie di elementi con gli iteratori",
      blocks: [
        { type: "p", text: "Il **pattern iteratore** permette di eseguire un'operazione su una sequenza di elementi, uno dopo l'altro. L'iteratore si occupa della logica di scorrimento e di capire quando la sequenza è finita, così non devi riscriverla tu (niente indice da far partire da 0, incrementare e confrontare con la lunghezza, con il rischio di errori). E funziona con molti tipi di sequenze, non solo strutture indicizzabili come i vettori." },
        { type: "p", text: "In Rust gli iteratori sono **lazy** (pigri): non fanno nulla finché non chiami un metodo che li consuma." },
        { type: "code", code: String.raw`fn main() {
    let v1 = vec![1, 2, 3];

    let v1_iter = v1.iter();

    for val in v1_iter {
        println!("Got: {val}");
    }
}`, caption: "Listing 13-10/13-11: creare un iteratore e usarlo in un for", runnable: true },
        { type: "p", text: "Creare `v1_iter` da solo non fa niente di utile. Il ciclo `for` lo consuma: ogni elemento viene usato in un'iterazione. In effetti ogni `for` su una collezione crea e consuma implicitamente un iteratore." },
        { type: "p", text: "**Il trait `Iterator` e il metodo `next`.** Tutti gli iteratori implementano il trait `Iterator` della libreria standard:" },
        { type: "code", code: String.raw`pub trait Iterator {
    type Item;

    fn next(&mut self) -> Option<Self::Item>;

    // metodi con implementazione di default omessi
}`, caption: "La definizione (semplificata) del trait Iterator" },
        { type: "p", text: "`type Item` e `Self::Item` definiscono un **tipo associato** (approfondito nel capitolo 20): implementare `Iterator` richiede di definire anche il tipo `Item`, che è il tipo degli elementi restituiti. L'unico metodo obbligatorio è `next`, che restituisce un elemento alla volta dentro `Some` e, a fine iterazione, `None`." },
        { type: "code", code: String.raw`fn main() {
    let v1 = vec![1, 2, 3];

    let mut v1_iter = v1.iter();

    assert_eq!(v1_iter.next(), Some(&1));
    assert_eq!(v1_iter.next(), Some(&2));
    assert_eq!(v1_iter.next(), Some(&3));
    assert_eq!(v1_iter.next(), None);
    println!("tutte le asserzioni passano");
}`, caption: "Listing 13-12 (come main): chiamare next a mano", runnable: true },
        { type: "list", items: [
          "`v1_iter` deve essere `mut`: `next` prende `&mut self` perché modifica lo stato interno che tiene traccia della posizione. Ogni chiamata \"consuma\" un elemento. Con il `for` non serve `mut` perché il ciclo prende l'ownership dell'iteratore e lo rende mutabile dietro le quinte.",
          "`iter()` produce un iteratore su **riferimenti immutabili** (`&1`, `&2`…).",
          "`into_iter()` prende l'ownership della collezione e produce **valori posseduti**.",
          "`iter_mut()` produce **riferimenti mutabili**."
        ] },
        { type: "p", text: "**Metodi che consumano l'iteratore.** Il trait `Iterator` ha molti metodi con implementazione di default (vedi la documentazione dell'API). Quelli che chiamano `next` internamente si chiamano **consuming adapters** (adattatori consumatori), perché esauriscono l'iteratore. Esempio: `sum` prende l'ownership dell'iteratore, chiama `next` ripetutamente sommando gli elementi e restituisce il totale." },
        { type: "code", code: String.raw`fn main() {
    let v1 = vec![1, 2, 3];

    let v1_iter = v1.iter();

    let total: i32 = v1_iter.sum();

    assert_eq!(total, 6);
    println!("total = {total}");
    // v1_iter non è più usabile qui: sum ne ha preso l'ownership
}`, caption: "Listing 13-13 (come main): sum consuma l'iteratore", runnable: true },
        { type: "warn", text: "Dopo `v1_iter.sum()` non puoi più usare `v1_iter`: riutilizzarlo dà `error[E0382]: use of moved value: `v1_iter``, perché `sum` prende `self` per valore." },
        { type: "p", text: "**Metodi che producono altri iteratori.** Gli **iterator adapters** (adattatori) non consumano l'iteratore: ne producono uno nuovo modificando qualche aspetto dell'originale. `map` prende una closure da chiamare su ogni elemento:" },
        { type: "code", code: String.raw`fn main() {
    let v1: Vec<i32> = vec![1, 2, 3];

    v1.iter().map(|x| x + 1);
}`, caption: "Listing 13-14: compila, ma con il warning \"unused `Map` that must be used — iterators are lazy and do nothing unless consumed\"" },
        { type: "p", text: "Questo codice non fa nulla: la closure non viene mai chiamata, perché gli adattatori sono pigri. Bisogna consumare il risultato, per esempio con `collect`, che raccoglie i valori in una collezione:" },
        { type: "code", code: String.raw`fn main() {
    let v1: Vec<i32> = vec![1, 2, 3];

    let v2: Vec<_> = v1.iter().map(|x| x + 1).collect();

    assert_eq!(v2, vec![2, 3, 4]);
    println!("{v2:?}");
}`, caption: "Listing 13-15: map + collect", runnable: true },
        { type: "p", text: "Con `Vec<_>` diciamo a `collect` che vogliamo un vettore e lasciamo dedurre il tipo degli elementi. Poiché `map` prende una closure, puoi specificare qualsiasi operazione: le closure personalizzano il comportamento, l'iteratore fornisce la logica di scorrimento. Puoi concatenare più adattatori per esprimere operazioni complesse in modo leggibile, ma alla fine serve sempre un metodo consumatore per ottenere i risultati." },
        { type: "p", text: "**Closure che catturano l'ambiente.** Molti adattatori prendono closure che catturano variabili. `filter` riceve una closure che, dato un elemento, restituisce un `bool`: se è `true` l'elemento resta nel nuovo iteratore, altrimenti viene scartato." },
        { type: "code", code: String.raw`#[derive(PartialEq, Debug)]
struct Shoe {
    size: u32,
    style: String,
}

fn shoes_in_size(shoes: Vec<Shoe>, shoe_size: u32) -> Vec<Shoe> {
    shoes.into_iter().filter(|s| s.size == shoe_size).collect()
}

fn main() {
    let shoes = vec![
        Shoe { size: 10, style: String::from("sneaker") },
        Shoe { size: 13, style: String::from("sandal") },
        Shoe { size: 10, style: String::from("boot") },
    ];

    let in_my_size = shoes_in_size(shoes, 10);
    println!("{in_my_size:?}");
}`, caption: "Listing 13-16 (con main): filter con una closure che cattura shoe_size", runnable: true },
        { type: "p", text: "`shoes_in_size` prende l'ownership del vettore e della taglia. `into_iter()` crea un iteratore che possiede le scarpe, `filter` lo adatta tenendo solo quelle per cui la closure restituisce `true` (la closure cattura `shoe_size` dall'ambiente) e `collect` raccoglie le scarpe rimaste nel vettore restituito." },
        { type: "tip", text: "Nota la differenza tra `filter(|s| ...)` su `into_iter()` (dove `s` è `&Shoe`, un riferimento all'elemento posseduto dall'iteratore) e il risultato di `collect` (che contiene le `Shoe` possedute). `filter` passa sempre alla closure un riferimento all'elemento, perché deve poterlo restituire intatto." }
      ]
    },
    {
      id: "13.3",
      title: "Migliorare il progetto I/O",
      blocks: [
        { type: "p", text: "Con gli iteratori possiamo rendere più chiari e concisi due punti di `minigrep`: `Config::build` e `search`." },
        { type: "p", text: "**Eliminare un `clone` usando un iteratore.** Nel capitolo 12 `Config::build` riceveva `&[String]`, una slice presa in prestito: per dare a `Config` delle `String` possedute dovevamo clonarle. Ma `env::args()` restituisce già un **iteratore** di `String` possedute (il tipo è `std::env::Args`, che implementa `Iterator<Item = String>`). Se `build` prende l'ownership dell'iteratore, può spostare le stringhe dentro `Config` senza clonarle." },
        { type: "code", code: String.raw`fn main() {
    let config = Config::build(env::args()).unwrap_or_else(|err| {
        eprintln!("Problem parsing arguments: {err}");
        process::exit(1);
    });

    // --snip--
}`, caption: "Listing 13-18: passare direttamente l'iteratore restituito da env::args" },
        { type: "code", code: String.raw`impl Config {
    fn build(
        mut args: impl Iterator<Item = String>,
    ) -> Result<Config, &'static str> {
        args.next();

        let query = match args.next() {
            Some(arg) => arg,
            None => return Err("Didn't get a query string"),
        };

        let file_path = match args.next() {
            Some(arg) => arg,
            None => return Err("Didn't get a file path"),
        };

        let ignore_case = env::var("IGNORE_CASE").is_ok();

        Ok(Config { query, file_path, ignore_case })
    }
}`, caption: "Listing 13-19/13-20: Config::build prende un iteratore e usa next" },
        { type: "list", items: [
          "`impl Iterator<Item = String>` è la sintassi `impl Trait` vista nel capitolo 10 (\"trait come parametri\"): `args` può essere di qualunque tipo che implementi `Iterator` e produca `String`.",
          "Il parametro è `mut args` perché, prendendone l'ownership, lo modificheremo chiamando `next`.",
          "La prima chiamata a `next()` scarta il nome del programma.",
          "Le successive estraggono query e percorso con `match`: se `next` restituisce `None` mancano argomenti, e si esce subito con un `Err` dal messaggio specifico.",
          "Niente più `len()`, indici o `clone()`: le `String` vengono spostate dall'iteratore a `Config`."
        ] },
        { type: "p", text: "Siccome `build` accetta qualsiasi iteratore di `String`, possiamo provarlo senza riga di comando, passando l'iteratore di un vettore:" },
        { type: "code", code: String.raw`struct Config {
    query: String,
    file_path: String,
}

impl Config {
    fn build(mut args: impl Iterator<Item = String>) -> Result<Config, &'static str> {
        args.next();

        let query = match args.next() {
            Some(arg) => arg,
            None => return Err("Didn't get a query string"),
        };

        let file_path = match args.next() {
            Some(arg) => arg,
            None => return Err("Didn't get a file path"),
        };

        Ok(Config { query, file_path })
    }
}

fn main() {
    let ok = vec!["minigrep".to_string(), "frog".to_string(), "poem.txt".to_string()];
    let config = Config::build(ok.into_iter()).unwrap();
    println!("query = {}, file = {}", config.query, config.file_path);

    let missing = vec!["minigrep".to_string(), "frog".to_string()];
    match Config::build(missing.into_iter()) {
        Ok(_) => println!("ok?"),
        Err(e) => println!("errore: {e}"),
    }
}`, caption: "Config::build testabile con un iteratore qualsiasi", runnable: true },
        { type: "p", text: "**Chiarire il codice con gli adattatori.** La `search` del capitolo 12 usa un `for` e un vettore mutabile intermedio. Con gli adattatori diventa:" },
        { type: "code", code: String.raw`pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    contents
        .lines()
        .filter(|line| line.contains(query))
        .collect()
}

fn main() {
    let contents = "\
Rust:
safe, fast, productive.
Pick three.
Duct tape.";
    println!("{:?}", search("duct", contents));
}`, caption: "Listing 13-22: search con filter e collect", runnable: true },
        { type: "p", text: "Come nell'esempio delle scarpe, `filter` tiene solo le righe per cui `line.contains(query)` è vero e `collect` le raccoglie. Lo stile funzionale preferisce **minimizzare lo stato mutabile**: senza il vettore `results` mutabile il codice è più chiaro, e in futuro si potrebbe persino parallelizzare la ricerca senza gestire l'accesso concorrente al vettore. Lo stesso cambiamento si può applicare a `search_case_insensitive`." },
        { type: "p", text: "**Un passo in più: restituire un iteratore.** Il libro suggerisce di togliere `collect` e cambiare il tipo di ritorno in `impl Iterator<Item = &'a str>`: `search` diventa essa stessa un adattatore. Su un file grande la differenza si vede: prima nessun risultato viene stampato finché non sono stati raccolti tutti; dopo, il `for` in `run` stampa ogni riga appena viene trovata, sfruttando la pigrizia dell'iteratore (i test vanno aggiornati, ad esempio aggiungendo `.collect::<Vec<_>>()`)." },
        { type: "code", code: String.raw`pub fn search<'a>(query: &str, contents: &'a str) -> impl Iterator<Item = &'a str> {
    contents.lines().filter(move |line| line.contains(query))
}

fn main() {
    let contents = "Rust:\nsafe, fast, productive.\nPick three.";
    for line in search("duct", contents) {
        println!("{line}");
    }
    let all: Vec<&str> = search("i", contents).collect();
    println!("{all:?}");
}`, caption: "Variante: search restituisce un iteratore pigro", runnable: true },
        { type: "warn", text: "In questa variante la closure deve essere `move`: l'iteratore restituito sopravvive alla chiamata e porta con sé la closure, che altrimenti terrebbe un riferimento alla variabile locale `query` (un `&str`) — errore E0373 *closure may outlive the current function*. Con `move` la closure copia dentro di sé il riferimento `query`, e con le regole dell'edition 2024 il tipo `impl Iterator` cattura automaticamente anche il lifetime di `query`." },
        { type: "p", text: "**Loop o iteratori?** La maggior parte dei programmatori Rust preferisce lo stile a iteratori. All'inizio è un po' più difficile, ma una volta presa confidenza con gli adattatori il codice si concentra sull'**obiettivo** del ciclo (qui, la condizione di filtro) invece che sui dettagli di indici e vettori temporanei. Resta la domanda: le due versioni sono davvero equivalenti in prestazioni?" }
      ]
    },
    {
      id: "13.4",
      title: "Prestazioni: loop contro iteratori",
      blocks: [
        { type: "p", text: "Il libro ha misurato con un benchmark le due versioni di `search` (ciclo `for` esplicito e iteratori), cercando la parola *the* nell'intero testo di *Le avventure di Sherlock Holmes* caricato in una `String`:" },
        { type: "code", code: String.raw`test bench_search_for  ... bench:  19,620,300 ns/iter (+/- 915,700)
test bench_search_iter ... bench:  19,234,900 ns/iter (+/- 657,200)`, caption: "Risultati del benchmark" },
        { type: "p", text: "Le prestazioni sono praticamente identiche (la versione con iteratori è persino leggermente più veloce in questa misura, ma entro il margine d'errore). Il benchmark non vuole *dimostrare* l'equivalenza — per quello servirebbero testi di dimensioni diverse, query diverse e molte altre varianti — ma dare un'idea generale." },
        { type: "p", text: "Il punto chiave: gli iteratori, pur essendo un'astrazione di alto livello, vengono compilati in codice più o meno uguale a quello che scriveresti a mano a basso livello. Sono una delle **zero-cost abstractions** di Rust: usare l'astrazione non aggiunge overhead a runtime. È l'analogo del principio *zero-overhead* che Bjarne Stroustrup, ideatore del C++, descrive così: ciò che non usi non lo paghi, e ciò che usi non potresti scriverlo a mano meglio di così." },
        { type: "p", text: "In molti casi il codice Rust con iteratori produce lo stesso assembly che scriveresti a mano. Si applicano ottimizzazioni come lo **srotolamento dei cicli** (*loop unrolling*) e l'**eliminazione dei controlli sui limiti** (*bounds checking*) negli accessi agli array, che rendono il codice risultante estremamente efficiente." },
        { type: "tip", text: "Conclusione: usa closure e iteratori senza paura. Rendono il codice più espressivo e di alto livello senza penalità a runtime. Questo fa parte dell'obiettivo di Rust di offrire astrazioni a costo zero." }
      ]
    }
  ],
  keyPoints: [
    "Una closure è una funzione anonima che può catturare l'ambiente: `|x| x + 1`, `|| self.most_stocked()`.",
    "I tipi delle closure di solito si deducono; ogni closure ha però un solo tipo concreto per parametri e risultato (non è generica).",
    "Le closure catturano per riferimento immutabile, riferimento mutabile o ownership, in base a cosa fa il corpo; `move` forza l'ownership (tipico con i thread).",
    "`FnOnce`: tutte le closure (solo questo se spostano fuori un valore catturato). `FnMut`: mutano ma non spostano fuori. `Fn`: né mutano né spostano fuori, o non catturano nulla.",
    "Chi accetta closure sceglie il vincolo: `unwrap_or_else` usa `FnOnce` (la chiama al massimo una volta), `sort_by_key` usa `FnMut` (la chiama per ogni elemento).",
    "Dove serve un `Fn*` senza cattura puoi passare il nome di una funzione, es. `unwrap_or_else(Vec::new)`.",
    "Gli iteratori sono lazy; il trait `Iterator` richiede solo `type Item` e `fn next(&mut self) -> Option<Self::Item>`.",
    "`iter()` → `&T`, `iter_mut()` → `&mut T`, `into_iter()` → `T` posseduti.",
    "Consuming adapters (`sum`, `collect`…) esauriscono l'iteratore; iterator adapters (`map`, `filter`…) ne creano uno nuovo e non fanno nulla finché non lo consumi.",
    "`Config::build(mut args: impl Iterator<Item = String>)` elimina i `clone` spostando le `String` dall'iteratore.",
    "Gli iteratori sono zero-cost abstractions: compilano in codice efficiente quanto un ciclo scritto a mano."
  ],
  exercises: [
    {
      title: "Classifica le closure",
      text: "Scrivi tre funzioni generiche `usa_fn<F: Fn()>(f: F)`, `usa_fnmut<F: FnMut()>(f: F)` e `usa_fnonce<F: FnOnce()>(f: F)`, ognuna che chiama `f` (due volte dove possibile). Poi crea almeno cinque closure diverse (che leggono, che mutano un contatore, che spostano fuori una `String`, che non catturano nulla, una con `move` che però legge soltanto) e prova a passarle a ciascuna funzione. Annota quali combinazioni compilano e spiega perché.",
      hint: "Una closure `move` che legge soltanto è comunque `Fn`: `move` decide come si *cattura*, non cosa fa il corpo."
    },
    {
      title: "Pipeline di iteratori",
      text: "Dato `let parole = vec![\"rust\", \"closure\", \"iteratore\", \"fn\", \"map\"];`, ottieni con un'unica catena di adattatori un `Vec<String>` con le parole di almeno 4 lettere, in maiuscolo. Poi calcola con `sum` la lunghezza totale di tutte le parole, e con `filter` + `count` quante contengono la lettera 'r'.",
      hint: "`iter()`, `filter(|p| p.len() >= 4)`, `map(|p| p.to_uppercase())`, `collect::<Vec<_>>()`."
    },
    {
      title: "minigrep con iteratori",
      text: "Applica al tuo minigrep le modifiche della sezione 13.3: `Config::build` che riceve `impl Iterator<Item = String>`, `search` e `search_case_insensitive` scritte con `filter` e `collect`. Poi trasformale in funzioni che restituiscono `impl Iterator<Item = &'a str>`, aggiorna i test e confronta il comportamento su un file molto grande.",
      hint: "Nella versione che restituisce un iteratore la closure di `filter` deve essere `move`; in `search_case_insensitive` la query in minuscolo è una `String` locale: spostala nella closure."
    },
    {
      title: "Implementa Iterator",
      text: "Partendo dalla definizione del trait `Iterator` vista nella sezione 13.2, crea una struct `Countdown { n: u32 }` e implementa `Iterator` con `type Item = u32;` in modo che `Countdown { n: 3 }` produca 3, 2, 1 e poi `None`. Verifica che funzionino gratis anche i metodi di default: `Countdown { n: 5 }.map(|x| x * 10).sum::<u32>()`.",
      hint: "Ti basta implementare `next(&mut self)`: tutti gli altri metodi (map, filter, sum…) hanno un'implementazione di default basata su `next`."
    }
  ],
  quiz: [
    {
      q: "Qual è la differenza principale tra una closure e una funzione `fn`?",
      options: [
        "Le closure sono più lente",
        "Le closure possono catturare valori dallo scope in cui sono definite",
        "Le closure non possono avere parametri",
        "Le closure devono sempre annotare i tipi"
      ],
      answer: 1,
      explain: "Una closure può catturare l'ambiente (come `|| self.most_stocked()` che cattura un riferimento a `self`); una funzione `fn` no. Le closure non sono più lente, possono avere parametri e di solito non richiedono annotazioni di tipo.",
      section: "13.1"
    },
    {
      q: "Questo codice compila?",
      code: String.raw`fn main() {
    let example_closure = |x| x;
    let s = example_closure(String::from("hello"));
    let n = example_closure(5);
}`,
      options: [
        "Sì, le closure senza annotazioni sono generiche",
        "No: error[E0308] mismatched types, il tipo di `x` è stato fissato a `String` dalla prima chiamata",
        "No: le closure senza annotazioni non compilano mai",
        "Sì, ma `n` diventa una `String`"
      ],
      answer: 1,
      explain: "Il compilatore deduce un solo tipo concreto per ciascun parametro e per il risultato. La prima chiamata fissa `String`, quindi passare un intero alla seconda è un errore di tipo.",
      section: "13.1"
    },
    {
      q: "Perché `let add_one_v3 = |x| { x + 1 };` da solo, senza mai essere chiamato, può non compilare?",
      options: [
        "Perché mancano le annotazioni e il tipo si deduce solo dall'uso",
        "Perché le graffe non sono ammesse nelle closure",
        "Perché `x + 1` va scritto `x.add(1)`",
        "Perché le closure devono essere `mut`"
      ],
      answer: 0,
      explain: "Senza annotazioni e senza alcun uso il compilatore non ha informazioni per dedurre il tipo di `x` (come `let v = Vec::new();` senza elementi né annotazioni). Basta una chiamata come `add_one_v3(5u32)` o un'annotazione `|x: u32|`.",
      section: "13.1"
    },
    {
      q: "Questo codice compila?",
      code: String.raw`fn main() {
    let mut list = vec![1, 2, 3];
    let mut borrows_mutably = || list.push(7);
    println!("{list:?}");
    borrows_mutably();
}`,
      options: [
        "Sì, stampa [1, 2, 3]",
        "Sì, stampa [1, 2, 3, 7]",
        "No: E0502, `list` è già presa in prestito in modo mutabile dalla closure",
        "No: le closure non possono chiamare `push`"
      ],
      answer: 2,
      explain: "La closure cattura un riferimento mutabile a `list` dalla definizione fino al suo ultimo uso (la chiamata). In mezzo, il `println!` richiede un prestito immutabile, che non è ammesso mentre esiste quello mutabile. Spostando il `println!` dopo la chiamata compila.",
      section: "13.1"
    },
    {
      q: "Perché nel Listing 13-6 serve `move` in `thread::spawn(move || println!(\"{list:?}\"))`?",
      options: [
        "Perché `println!` richiede l'ownership dei valori",
        "Perché il nuovo thread potrebbe vivere più a lungo di `main`, e un riferimento a `list` potrebbe diventare invalido",
        "Perché i vettori non possono essere presi in prestito",
        "Perché senza `move` la closure sarebbe `FnOnce`"
      ],
      answer: 1,
      explain: "Il corpo avrebbe bisogno solo di un riferimento immutabile, ma il compilatore non può garantire che `list` viva quanto il thread. Senza `move` si ottiene E0373 *closure may outlive the current function*. Con `move` la closure possiede `list`.",
      section: "13.1"
    },
    {
      q: "Quale trait implementa una closure che **sposta fuori** dal proprio corpo un valore catturato (es. `move || s` dove `s: String`)?",
      options: ["Solo `Fn`", "`Fn` e `FnMut`", "Solo `FnOnce`", "Tutti e tre"],
      answer: 2,
      explain: "Dopo la prima chiamata il valore catturato non c'è più, quindi la closure si può chiamare una sola volta: implementa solo `FnOnce`. Chiamarla due volte dà E0382 (*closure cannot be invoked more than once*).",
      section: "13.1"
    },
    {
      q: "Quali trait implementa la closure `|| println!(\"ciao\")`, che non cattura nulla?",
      options: ["Solo `FnOnce`", "`FnOnce` e `FnMut` ma non `Fn`", "`Fn`, `FnMut` e `FnOnce`", "Nessuno: senza cattura non è una closure"],
      answer: 2,
      explain: "I trait sono additivi: una closure che non sposta fuori né muta nulla (o non cattura niente) implementa `Fn`, e quindi anche `FnMut` e `FnOnce`. Può essere passata a qualsiasi funzione che accetta uno dei tre.",
      section: "13.1"
    },
    {
      q: "Perché `Option::unwrap_or_else` usa il vincolo `F: FnOnce() -> T`?",
      options: [
        "Perché chiama la closure al massimo una volta, e così accetta tutte le closure",
        "Perché deve mutare la closure",
        "Perché `FnOnce` è il trait più veloce",
        "Perché le closure senza argomenti sono sempre `FnOnce` e basta"
      ],
      answer: 0,
      explain: "`unwrap_or_else` non chiama `f` se l'`Option` è `Some` e la chiama una volta se è `None`. `FnOnce` esprime proprio questo vincolo, ed essendo implementato da tutte le closure rende il metodo il più flessibile possibile.",
      section: "13.1"
    },
    {
      q: "Perché il Listing 13-8 (che fa `sort_operations.push(value)` dentro la closure di `sort_by_key`) non compila?",
      options: [
        "Perché `sort_by_key` accetta solo funzioni, non closure",
        "Perché la closure sposta `value` fuori dall'ambiente, quindi è solo `FnOnce`, mentre `sort_by_key` richiede `FnMut`",
        "Perché `sort_operations` non è mutabile",
        "Perché `r.width` non è ordinabile"
      ],
      answer: 1,
      explain: "`sort_by_key` chiama la closure una volta per elemento, quindi richiede `FnMut`. Spostando `value` nel vettore, alla seconda chiamata `value` non esisterebbe più: errore E0507. La soluzione è un contatore `num_sort_operations += 1`, che cattura solo un riferimento mutabile.",
      section: "13.1"
    },
    {
      q: "Cosa puoi passare a `unwrap_or_else` su un `Option<Vec<i32>>` per ottenere un vettore vuoto in caso di `None`, senza scrivere una closure?",
      options: ["`Vec::new`", "`Vec::new()`", "`&Vec::new`", "`vec![]`"],
      answer: 0,
      explain: "Si può passare il **nome** di una funzione dove serve un `Fn*`: il compilatore implementa automaticamente i trait applicabili. `Vec::new()` (con le parentesi) sarebbe invece un `Vec` già creato, non qualcosa da chiamare.",
      section: "13.1"
    },
    {
      q: "Cosa significa che in Rust gli iteratori sono *lazy*?",
      options: [
        "Che calcolano tutti i valori in anticipo",
        "Che non hanno effetto finché non chiami un metodo che li consuma",
        "Che sono più lenti dei cicli",
        "Che non possono essere usati nei `for`"
      ],
      answer: 1,
      explain: "Creare un iteratore o un adattatore (`v.iter().map(...)`) non esegue nulla. Solo un metodo consumatore (`collect`, `sum`, un ciclo `for`…) fa partire le chiamate a `next`. Per questo `v1.iter().map(|x| x + 1);` da solo produce il warning *iterators are lazy and do nothing unless consumed*.",
      section: "13.2"
    },
    {
      q: "Quale metodo è l'unico obbligatorio da implementare per il trait `Iterator`?",
      options: ["`iter`", "`collect`", "`next`", "`map`"],
      answer: 2,
      explain: "Oltre al tipo associato `Item`, `Iterator` richiede solo `fn next(&mut self) -> Option<Self::Item>`. Tutti gli altri metodi (map, filter, sum, collect…) hanno implementazioni di default basate su `next`.",
      section: "13.2"
    },
    {
      q: "Perché nel Listing 13-12 `v1_iter` va dichiarato `let mut`?",
      options: [
        "Perché `next` prende `&mut self`: modifica lo stato interno che ricorda la posizione",
        "Perché il vettore `v1` è mutabile",
        "Perché `assert_eq!` richiede valori mutabili",
        "Non serve: è un errore del libro"
      ],
      answer: 0,
      explain: "Ogni chiamata a `next` avanza l'iteratore. Nel `for` non serve `mut` perché il ciclo prende l'ownership dell'iteratore e lo rende mutabile dietro le quinte.",
      section: "13.2"
    },
    {
      q: "Cosa restituisce `v1_iter.next()` la prima volta, se `let v1 = vec![1, 2, 3]; let mut v1_iter = v1.iter();`?",
      options: ["`1`", "`Some(1)`", "`Some(&1)`", "`&1`"],
      answer: 2,
      explain: "`iter()` produce riferimenti immutabili, e `next` li avvolge in `Some`. Per ottenere valori posseduti si usa `into_iter()`, per riferimenti mutabili `iter_mut()`.",
      section: "13.2"
    },
    {
      q: "Questo codice compila?",
      code: String.raw`fn main() {
    let v1 = vec![1, 2, 3];
    let v1_iter = v1.iter();
    let total: i32 = v1_iter.sum();
    let again: i32 = v1_iter.sum();
}`,
      options: [
        "Sì, `again` vale 6",
        "Sì, `again` vale 0 perché l'iteratore è esaurito",
        "No: E0382, `sum` ha preso l'ownership di `v1_iter`",
        "No: `sum` richiede un iteratore mutabile"
      ],
      answer: 2,
      explain: "`sum` è un adattatore consumatore: prende `self` per valore e consuma l'iteratore. Dopo la prima chiamata `v1_iter` è stato spostato. Per sommare di nuovo bisogna creare un nuovo iteratore con `v1.iter()`.",
      section: "13.2"
    },
    {
      q: "Cosa stampa questo programma?",
      code: String.raw`fn main() {
    let v = vec![1, 2, 3, 4, 5, 6];
    let r: Vec<i32> = v.iter().filter(|x| **x % 2 == 0).map(|x| x * 10).collect();
    println!("{r:?}");
}`,
      options: ["[10, 30, 50]", "[20, 40, 60]", "[2, 4, 6]", "Non compila"],
      answer: 1,
      explain: "`filter` tiene i pari (2, 4, 6) — riceve `&&i32`, da cui il doppio `*` — e `map` li moltiplica per 10. `collect` consuma la catena e produce il `Vec<i32>`.",
      section: "13.2"
    },
    {
      q: "Qual è la differenza tra un *iterator adapter* e un *consuming adapter*?",
      options: [
        "Gli iterator adapter consumano l'iteratore, i consuming adapter no",
        "Gli iterator adapter (es. `map`, `filter`) producono un nuovo iteratore; i consuming adapter (es. `sum`, `collect`) chiamano `next` fino a esaurirlo",
        "Sono sinonimi",
        "I consuming adapter funzionano solo sui vettori"
      ],
      answer: 1,
      explain: "Gli adattatori trasformano un iteratore in un altro senza eseguire nulla; i consumatori chiamano `next` ripetutamente e producono un risultato. Una catena di adattatori serve a qualcosa solo se termina con un consumatore.",
      section: "13.2"
    },
    {
      q: "Nella nuova `Config::build(mut args: impl Iterator<Item = String>)`, a cosa serve la prima chiamata `args.next();` senza usarne il risultato?",
      options: [
        "A verificare che l'iteratore non sia vuoto",
        "A saltare il primo valore, che è il nome del programma",
        "A leggere la query",
        "È necessaria per inizializzare l'iteratore"
      ],
      answer: 1,
      explain: "Il primo valore di `env::args()` è il nome del programma, che ignoriamo. Le chiamate successive a `next` estraggono query e percorso, restituendo un `Err` se l'iteratore finisce prima (`None`).",
      section: "13.3"
    },
    {
      q: "Perché la versione di `Config::build` che prende un iteratore non ha più bisogno di `clone()`?",
      options: [
        "Perché gli iteratori copiano automaticamente le stringhe",
        "Perché prende l'ownership dell'iteratore, che produce `String` possedute: queste possono essere spostate in `Config`",
        "Perché `Config` ora contiene `&str`",
        "Perché `env::args()` restituisce riferimenti statici"
      ],
      answer: 1,
      explain: "Con `&[String]` la funzione aveva solo un prestito e doveva clonare. `env::args()` produce `String` possedute: se `build` possiede l'iteratore, ogni `next()` le consegna per valore e si possono spostare in `Config` senza allocazioni extra.",
      section: "13.3"
    },
    {
      q: "Quale vantaggio cita il libro per la versione di `search` con `filter` e `collect` rispetto a quella con `for` e vettore mutabile?",
      options: [
        "È molto più veloce",
        "Evita lo stato mutabile intermedio, è più chiara e potrebbe facilitare una futura ricerca in parallelo",
        "Non ha bisogno dei lifetime",
        "Funziona anche su file binari"
      ],
      answer: 1,
      explain: "Lo stile funzionale riduce lo stato mutabile; il codice esprime l'obiettivo (filtrare le righe) invece della meccanica. Le prestazioni sono analoghe (sezione 13.4) e il lifetime `'a` resta necessario.",
      section: "13.3"
    },
    {
      q: "Se `search` restituisce `impl Iterator<Item = &'a str>` invece di `Vec<&'a str>`, cosa cambia quando si cerca in un file molto grande?",
      options: [
        "Niente",
        "I risultati vengono stampati man mano che le righe vengono trovate, invece che tutti alla fine",
        "Il programma usa più memoria",
        "La ricerca diventa case-insensitive"
      ],
      answer: 1,
      explain: "Senza `collect`, `search` è un adattatore pigro: il `for` in `run` chiama `next` e ogni riga trovata viene stampata subito. Con il `Vec`, invece, si stampa solo dopo aver raccolto tutti i risultati.",
      section: "13.3"
    },
    {
      q: "Cosa significa che gli iteratori sono una *zero-cost abstraction*?",
      options: [
        "Che non occupano memoria",
        "Che usarli non aggiunge overhead a runtime rispetto al codice di basso livello equivalente scritto a mano",
        "Che sono gratuiti da compilare",
        "Che non possono andare in panic"
      ],
      answer: 1,
      explain: "Gli iteratori compilano in codice equivalente a un ciclo scritto a mano (spesso lo stesso assembly), con ottimizzazioni come loop unrolling ed eliminazione dei controlli sui limiti. Nel benchmark del libro le due versioni di `search` hanno prestazioni simili.",
      section: "13.4"
    },
    {
      q: "Quali ottimizzazioni cita il libro come motivo dell'efficienza del codice con iteratori?",
      options: [
        "Garbage collection e JIT",
        "Loop unrolling ed eliminazione dei controlli sui limiti negli accessi agli array",
        "Caching dei risultati di `next`",
        "Esecuzione parallela automatica"
      ],
      answer: 1,
      explain: "Il compilatore srotola i cicli ed elimina i bounds check quando può dimostrare che sono inutili, producendo codice estremamente efficiente. Rust non ha garbage collector né JIT, e gli iteratori non sono parallelizzati automaticamente.",
      section: "13.4"
    }
  ]
});
