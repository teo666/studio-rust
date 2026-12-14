(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch20",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Un capitolo-riferimento sulle funzionalità che non si usano tutti i giorni ma che prima o poi incontrerai: unsafe Rust (i cinque «superpoteri», FFI, static mutabili, Miri), trait avanzati (associated type, parametri di default, sintassi completamente qualificata, supertrait, newtype), tipi avanzati (alias, never type `!`, tipi a dimensione dinamica), puntatori a funzione e closure restituite, e infine le macro dichiarative e procedurali.",
  sections: [
    {
      id: "20.1",
      title: "Unsafe Rust",
      blocks: [
        { type: "p", text: "Tutto il codice visto finora ha le garanzie di memory safety verificate a compile time. Dentro Rust però c'è un «secondo linguaggio» che non le impone: **unsafe Rust**. Funziona come Rust normale, ma concede dei superpoteri extra." },
        { type: "p", text: "Esiste per due motivi. Primo: l'analisi statica è per natura **conservativa**; il compilatore preferisce rifiutare qualche programma valido piuttosto che accettarne uno non valido. Quando sai che il codice è corretto ma il compilatore non ha abbastanza informazioni, `unsafe` è il modo di dire «fidati, so cosa sto facendo». Secondo: l'hardware sottostante è intrinsecamente unsafe, e Rust vuole permettere la programmazione di sistema a basso livello (interagire col sistema operativo, o scriverne uno)." },
        { type: "warn", text: "Usi unsafe a tuo rischio: se lo usi male possono comparire problemi di memoria come la dereferenziazione di un puntatore nullo, cioè **undefined behavior** (comportamento indefinito)." },
        { type: "p", text: "**I cinque superpoteri.** Con la keyword `unsafe` apri un blocco in cui puoi fare cinque cose vietate nel Rust safe:" },
        { type: "list", items: [
          "Dereferenziare un **raw pointer**.",
          "Chiamare una funzione o un metodo **unsafe**.",
          "Accedere a o modificare una variabile **static mutabile**.",
          "Implementare un **trait unsafe**.",
          "Accedere ai campi di una **union**."
        ] },
        { type: "p", text: "Importante: `unsafe` **non** spegne il borrow checker né gli altri controlli. Un riferimento usato dentro un blocco unsafe viene controllato comunque. La keyword dà solo accesso a queste cinque funzionalità, che il compilatore non verifica per la memory safety. E unsafe non significa che il codice sia per forza pericoloso: significa che **tu**, programmatore, garantisci che l'accesso alla memoria sia valido." },
        { type: "tip", text: "Tieni i blocchi `unsafe` piccoli: se c'è un bug di memoria, sai che deve trovarsi lì dentro. Ancora meglio, racchiudi il codice unsafe in un'**astrazione safe** con un'API sicura: molte parti della standard library sono fatte così, codice unsafe verificato dietro un'interfaccia safe." },
        { type: "p", text: "**Raw pointer.** Esistono due tipi: `*const T` (immutabile) e `*mut T` (mutabile). L'asterisco qui fa parte del nome del tipo, non è l'operatore di dereferenziazione. «Immutabile» significa che il puntatore, dopo essere stato dereferenziato, non può essere assegnato direttamente. A differenza di riferimenti e smart pointer, i raw pointer:" },
        { type: "list", items: [
          "possono ignorare le regole di borrowing (più puntatori mutabili, o mutabili e immutabili insieme, alla stessa posizione);",
          "non garantiscono di puntare a memoria valida;",
          "possono essere nulli;",
          "non fanno alcuna pulizia automatica."
        ] },
        { type: "p", text: "Si creano con gli operatori di **raw borrow** `&raw const` e `&raw mut`. Creare un raw pointer è permesso nel codice safe: è la **dereferenziazione** che richiede `unsafe`." },
        { type: "code", code: `fn main() {
    let mut num = 5;

    let r1 = &raw const num; // *const i32
    let r2 = &raw mut num;   // *mut i32

    unsafe {
        println!("r1 vale: {}", *r1);
        println!("r2 vale: {}", *r2);
    }
}`, caption: "Creare raw pointer è safe; dereferenziarli richiede un blocco unsafe", runnable: true },
        { type: "p", text: "Nota che `r1` e `r2` puntano alla stessa posizione, uno immutabile e uno mutabile: con i riferimenti normali (`&num` e `&mut num` insieme) non compilerebbe. Con i raw pointer sì, e si può modificare il dato tramite quello mutabile, rischiando una data race. Attenzione!" },
        { type: "p", text: "Si può anche creare un raw pointer da un indirizzo arbitrario con `as`: `let r = 0x012345usize as *const i32;`. Usare memoria arbitraria è undefined behavior: può esserci un dato oppure no, il compilatore può ottimizzare via l'accesso, o il programma può terminare con un segmentation fault. Di solito non c'è alcun buon motivo per farlo." },
        { type: "p", text: "Perché usarli allora? Principalmente per interfacciarsi con codice C e per costruire astrazioni safe che il borrow checker non riesce a capire." },
        { type: "p", text: "**Funzioni e metodi unsafe.** Hanno `unsafe` davanti a `fn`. Significa: questa funzione ha dei requisiti che Rust non può verificare, e chi la chiama deve rispettarli. Chiamarla dentro un blocco `unsafe` equivale a dire «ho letto la documentazione e mi prendo la responsabilità del contratto». Senza il blocco: `error[E0133]: call to unsafe function `dangerous` is unsafe and requires unsafe block`." },
        { type: "code", code: `unsafe fn dangerous() {}

fn main() {
    unsafe {
        dangerous();
    }
}`, runnable: true },
        { type: "tip", text: "Anche **dentro** il corpo di una `unsafe fn` le operazioni unsafe vanno racchiuse in un blocco `unsafe { }` (il compilatore ti avvisa se te ne dimentichi). Così i blocchi restano piccoli e mirati." },
        { type: "p", text: "**Astrazione safe sopra codice unsafe: `split_at_mut`.** Questo metodo safe della libreria standard divide una slice mutabile in due. Proviamo a scriverlo solo con Rust safe:" },
        { type: "code", code: `fn split_at_mut(values: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    let len = values.len();

    assert!(mid <= len);

    (&mut values[..mid], &mut values[mid..])
}

fn main() {
    let mut vector = vec![1, 2, 3, 4, 5, 6];
    let (left, right) = split_at_mut(&mut vector, 3);
}`, compileError: true, caption: "error[E0499]: cannot borrow `*values` as mutable more than once at a time" },
        { type: "p", text: "Il borrow checker vede solo due prestiti mutabili della stessa slice; non capisce che le due parti non si sovrappongono. Quando sappiamo che il codice è corretto ma Rust no, è il momento di unsafe:" },
        { type: "code", code: `use std::slice;

fn split_at_mut(values: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    let len = values.len();
    let ptr = values.as_mut_ptr(); // *mut i32

    assert!(mid <= len);

    unsafe {
        (
            slice::from_raw_parts_mut(ptr, mid),
            slice::from_raw_parts_mut(ptr.add(mid), len - mid),
        )
    }
}

fn main() {
    let mut vector = vec![1, 2, 3, 4, 5, 6];
    let (left, right) = split_at_mut(&mut vector, 3);
    left[0] = 10;
    right[0] = 40;
    println!("{vector:?}");
}`, caption: "Una funzione safe che usa unsafe internamente in modo corretto", runnable: true },
        { type: "p", text: "Una slice è un puntatore ai dati più una lunghezza. `as_mut_ptr` dà il raw pointer `*mut i32`; `slice::from_raw_parts_mut` (unsafe, perché deve fidarsi che il puntatore sia valido) crea una slice da puntatore e lunghezza; `add` (unsafe, perché deve fidarsi che l'offset sia valido) sposta il puntatore di `mid` elementi. Grazie all'`assert!` sappiamo che tutti i puntatori sono validi e interni alla slice: è un uso appropriato di unsafe, e la funzione risultante **non** va marcata unsafe." },
        { type: "warn", text: "Il contrario: `slice::from_raw_parts_mut(0x01234usize as *mut i32, 10000)` crea una slice di 10.000 elementi su memoria che non possediamo. Usarla è undefined behavior e probabilmente farà crashare il programma." },
        { type: "p", text: "**Funzioni `extern` e FFI.** La keyword `extern` serve alla **Foreign Function Interface** (FFI), il meccanismo con cui un linguaggio chiama funzioni definite in un altro. Le funzioni dichiarate in un blocco `extern` sono in generale unsafe da chiamare (gli altri linguaggi non rispettano le regole di Rust), quindi il blocco stesso va marcato `unsafe extern`:" },
        { type: "code", code: `unsafe extern "C" {
    fn abs(input: i32) -> i32;
}

fn main() {
    unsafe {
        println!("Valore assoluto di -3 secondo C: {}", abs(-3));
    }
}`, caption: "Chiamare abs della libreria standard C", runnable: true },
        { type: "p", text: "`\"C\"` indica l'**ABI** (application binary interface), cioè come chiamare la funzione a livello assembly; quella C è la più comune. Ogni elemento di un `unsafe extern` è implicitamente unsafe, ma se sai che una funzione è sicura per qualsiasi input (come `abs` con qualunque `i32`) puoi marcarla con `safe` e chiamarla senza blocco unsafe:" },
        { type: "code", code: `unsafe extern "C" {
    safe fn abs(input: i32) -> i32;
}

fn main() {
    println!("Valore assoluto di -3 secondo C: {}", abs(-3));
}`, runnable: true },
        { type: "warn", text: "Marcare una funzione `safe` non la rende sicura: è una **promessa** che fai a Rust, e mantenerla resta tua responsabilità." },
        { type: "p", text: "**Chiamare Rust da altri linguaggi.** Si mette `extern \"C\"` prima di `fn` e l'attributo `#[unsafe(no_mangle)]`, che impedisce al compilatore di fare **name mangling** (cambiare il nome della funzione aggiungendo informazioni per il compilatore). È unsafe perché senza mangling possono esserci collisioni di nomi tra librerie: sta a te scegliere un nome sicuro da esportare. Qui `unsafe` serve solo nell'attributo." },
        { type: "code", code: `#[unsafe(no_mangle)]
pub extern "C" fn call_from_c() {
    println!("Ho appena chiamato una funzione Rust da C!");
}`, caption: "Diventa chiamabile da C dopo averla compilata come libreria condivisa" },
        { type: "p", text: "**Variabili static.** In Rust le variabili globali si chiamano **static**. Si scrivono in SCREAMING_SNAKE_CASE e possono contenere solo riferimenti con lifetime `'static` (che il compilatore deduce, senza annotazione). Leggere una static immutabile è safe." },
        { type: "table", head: ["", "`const`", "`static`"], rows: [
          ["Indirizzo in memoria", "Nessuno fisso: il valore può essere duplicato a ogni uso", "Fisso: ogni uso accede agli stessi dati"],
          ["Può essere mutabile?", "No", "Sì, `static mut` (accesso unsafe)"]
        ] },
        { type: "code", code: `static HELLO_WORLD: &str = "Ciao, mondo!";

static mut COUNTER: u32 = 0;

/// SAFETY: chiamarla da più thread contemporaneamente è undefined behavior,
/// quindi *devi* garantire di chiamarla da un solo thread alla volta.
unsafe fn add_to_count(inc: u32) {
    unsafe {
        COUNTER += inc;
    }
}

fn main() {
    println!("valore: {HELLO_WORLD}");
    unsafe {
        // SAFETY: chiamata solo da un singolo thread, in main.
        add_to_count(3);
        println!("COUNTER: {}", *(&raw const COUNTER));
    }
}`, caption: "Stampa COUNTER: 3", runnable: true },
        { type: "p", text: "Leggere o scrivere `COUNTER` richiede un blocco unsafe: con più thread ci sarebbero data race. Per questo `add_to_count` è marcata unsafe e documentata. È idiomatico scrivere un commento **`SAFETY`** sia sulle funzioni unsafe (cosa deve fare il chiamante) sia su ogni operazione unsafe (perché le regole sono rispettate)." },
        { type: "warn", text: "Il compilatore **nega per default** (lint `static_mut_refs`) la creazione di riferimenti a una `static mut`, anche quelli creati in modo invisibile, come dentro `println!`. Devi accedervi tramite un raw pointer (`&raw const COUNTER`) oppure disattivare esplicitamente il lint con `#[allow(static_mut_refs)]`. Quando possibile, preferisci le tecniche di concorrenza del capitolo 16." },
        { type: "p", text: "**Trait unsafe.** Un trait è unsafe quando almeno uno dei suoi metodi ha un invariante che il compilatore non può verificare. Si dichiara `unsafe trait` e si implementa con `unsafe impl`, promettendo di rispettare quegli invarianti. Esempio tipico: `Send` e `Sync`. Il compilatore li implementa automaticamente se il tipo è composto solo da tipi `Send`/`Sync`; se il tuo tipo contiene, per esempio, raw pointer e vuoi dichiararlo `Send` o `Sync`, devi usare `unsafe impl`." },
        { type: "code", code: `unsafe trait Foo {
    // metodi
}

unsafe impl Foo for i32 {
    // implementazioni
}

fn main() {}`, runnable: true },
        { type: "p", text: "**Union.** Una `union` è simile a una struct, ma in ogni istanza è in uso un solo campo alla volta. Servono soprattutto a interfacciarsi con le union del C. Accedere ai campi è unsafe perché Rust non può sapere quale tipo di dato è memorizzato in quel momento." },
        { type: "p", text: "**Miri.** È lo strumento ufficiale per rilevare undefined behavior. Mentre il borrow checker è uno strumento **statico** (compile time), Miri è **dinamico**: esegue il programma o i test e segnala quando violi le regole. Richiede la toolchain nightly: `rustup +nightly component add miri`, poi `cargo +nightly miri run` o `cargo +nightly miri test` (non cambia la versione di Rust usata dal progetto). Sull'esempio della slice da indirizzo arbitrario, Miri avvisa del cast intero→puntatore e poi segnala «Undefined Behavior: ... encountered a dangling reference»." },
        { type: "warn", text: "Miri trova solo i problemi nel codice che viene effettivamente eseguito, e non copre ogni possibile forma di unsoundness. Se Miri trova un problema, c'è un bug; se non trova nulla, non è una prova che il codice sia corretto. Va affiancato a buoni test." },
        { type: "tip", text: "Usare unsafe per uno dei cinque superpoteri non è sbagliato né disapprovato: è solo più difficile da fare bene. L'annotazione esplicita rende più facile trovare l'origine dei problemi. Per approfondire c'è la guida ufficiale **The Rustonomicon**." }
      ]
    }
    ,{
      id: "20.2",
      title: "Trait avanzati",
      blocks: [
        { type: "p", text: "**Associated type.** Un associated type collega un segnaposto di tipo a un trait, così che le firme dei metodi del trait possano usarlo; chi implementa il trait sceglie il tipo concreto. Si usano meno delle funzionalità del resto del libro, ma più delle altre di questo capitolo. L'esempio classico è `Iterator`:" },
        { type: "code", code: `pub trait Iterator {
    type Item;

    fn next(&mut self) -> Option<Self::Item>;
}`, caption: "Item è un segnaposto: ogni implementazione dice cosa produce" },
        { type: "code", code: `struct Counter {
    count: u32,
}

impl Iterator for Counter {
    type Item = u32;

    fn next(&mut self) -> Option<Self::Item> {
        if self.count < 5 {
            self.count += 1;
            Some(self.count)
        } else {
            None
        }
    }
}

fn main() {
    let c = Counter { count: 0 };
    let v: Vec<u32> = c.collect();
    println!("{v:?}");
}`, runnable: true },
        { type: "p", text: "Perché non scrivere `trait Iterator<T> { fn next(&mut self) -> Option<T>; }` con un generico? Con un parametro generico un trait può essere implementato **più volte** per lo stesso tipo (`Iterator<u32> for Counter`, `Iterator<String> for Counter`…), e a ogni chiamata di `next` bisognerebbe annotare quale implementazione si vuole. Con un associated type invece c'è **una sola** `impl Iterator for Counter`: il tipo di `Item` si sceglie una volta, e non serve annotarlo a ogni uso." },
        { type: "tip", text: "Gli associated type fanno parte del **contratto** del trait: chi lo implementa deve fornirli. Dagli un nome che descriva come vengono usati e documentali nell'API." },
        { type: "p", text: "**Parametri generici di default e operator overloading.** Quando dichiari un parametro generico puoi dargli un tipo concreto di default con la sintassi `<Segnaposto=TipoConcreto>`: chi implementa il trait non deve specificarlo se il default va bene. Il caso tipico è l'**operator overloading**: Rust non permette di creare nuovi operatori né di sovraccaricarne di arbitrari, ma puoi sovraccaricare quelli elencati in `std::ops` implementando il trait corrispondente." },
        { type: "code", code: `use std::ops::Add;

#[derive(Debug, Copy, Clone, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point {
            x: self.x + other.x,
            y: self.y + other.y,
        }
    }
}

fn main() {
    assert_eq!(
        Point { x: 1, y: 0 } + Point { x: 2, y: 3 },
        Point { x: 3, y: 3 }
    );
    println!("ok");
}`, caption: "Sovraccaricare + per Point", runnable: true },
        { type: "p", text: "Ecco la definizione di `Add`: `trait Add<Rhs=Self> { type Output; fn add(self, rhs: Rhs) -> Self::Output; }`. `Rhs=Self` è un **default type parameter**: `Rhs` («right-hand side») è il tipo del parametro `rhs`; se non lo specifichi vale `Self`, cioè il tipo su cui stai implementando. Per sommare tipi diversi lo specifichi tu:" },
        { type: "code", code: `use std::ops::Add;

struct Millimeters(u32);
struct Meters(u32);

impl Add<Meters> for Millimeters {
    type Output = Millimeters;

    fn add(self, other: Meters) -> Millimeters {
        Millimeters(self.0 + (other.0 * 1000))
    }
}

fn main() {
    let totale = Millimeters(500) + Meters(2);
    println!("{} mm", totale.0);
}`, caption: "impl Add<Meters>: Rhs non è più il default Self", runnable: true },
        { type: "p", text: "I parametri di default si usano in due modi: (1) per **estendere un tipo senza rompere il codice esistente** — aggiungi un parametro a un trait già usato, con un default, e le implementazioni esistenti continuano a funzionare; (2) per **permettere personalizzazioni in casi particolari** che la maggior parte degli utenti non userà, come `Add`: di solito sommi tipi uguali e non devi scrivere nulla in più." },
        { type: "p", text: "**Disambiguare metodi con lo stesso nome.** Nulla vieta a due trait di avere un metodo con lo stesso nome, né di implementarli entrambi su un tipo che ha anche un proprio metodo omonimo. Di default Rust chiama il metodo implementato **direttamente sul tipo**; per gli altri si specifica il trait:" },
        { type: "code", code: `trait Pilot {
    fn fly(&self);
}

trait Wizard {
    fn fly(&self);
}

struct Human;

impl Pilot for Human {
    fn fly(&self) {
        println!("Vi parla il comandante.");
    }
}

impl Wizard for Human {
    fn fly(&self) {
        println!("Su!");
    }
}

impl Human {
    fn fly(&self) {
        println!("*agita le braccia furiosamente*");
    }
}

fn main() {
    let person = Human;
    Pilot::fly(&person);
    Wizard::fly(&person);
    person.fly(); // equivale a Human::fly(&person)
}`, runnable: true },
        { type: "p", text: "Questo funziona perché `fly` ha un parametro `self`: dal tipo di `self` Rust capisce quale implementazione usare. Le **funzioni associate senza `self`** però sono un problema:" },
        { type: "code", code: `trait Animal {
    fn baby_name() -> String;
}

struct Dog;

impl Dog {
    fn baby_name() -> String {
        String::from("Spot")
    }
}

impl Animal for Dog {
    fn baby_name() -> String {
        String::from("cucciolo")
    }
}

fn main() {
    println!("Un cane piccolo si chiama {}", Dog::baby_name());          // Spot
    println!("Un cane piccolo si chiama {}", <Dog as Animal>::baby_name()); // cucciolo
}`, caption: "Sintassi completamente qualificata", runnable: true },
        { type: "p", text: "`Dog::baby_name()` chiama la funzione definita direttamente su `Dog` («Spot»). Scrivere `Animal::baby_name()` non compila (`error[E0790]: cannot call associated function on trait without specifying the corresponding impl type`): senza `self`, Rust non può sapere quale tipo che implementa `Animal` intendi. Serve la **sintassi completamente qualificata** `<Dog as Animal>::baby_name()`: «tratta `Dog` come `Animal` per questa chiamata»." },
        { type: "code", code: `<Type as Trait>::function(receiver_if_method, next_arg, ...);`, caption: "Forma generale (per le funzioni associate non c'è il receiver)" },
        { type: "tip", text: "Potresti usare la sintassi completamente qualificata ovunque, ma puoi omettere tutto ciò che Rust deduce da solo. Serve solo quando ci sono più implementazioni con lo stesso nome e Rust ha bisogno di aiuto." },
        { type: "p", text: "**Supertrait.** A volte un trait dipende da un altro: per implementare il primo, un tipo deve implementare anche il secondo, così il primo può usarne gli elementi. Il trait richiesto si chiama **supertrait**. Si scrive `trait OutlinePrint: fmt::Display`, in modo simile a un trait bound." },
        { type: "code", code: `use std::fmt;

trait OutlinePrint: fmt::Display {
    fn outline_print(&self) {
        let output = self.to_string(); // disponibile grazie a Display
        let len = output.len();
        println!("{}", "*".repeat(len + 4));
        println!("*{}*", " ".repeat(len + 2));
        println!("* {output} *");
        println!("*{}*", " ".repeat(len + 2));
        println!("{}", "*".repeat(len + 4));
    }
}

struct Point {
    x: i32,
    y: i32,
}

impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}

impl OutlinePrint for Point {}

fn main() {
    let p = Point { x: 1, y: 3 };
    p.outline_print();
}`, caption: "Stampa (1, 3) incorniciato da asterischi", runnable: true },
        { type: "warn", text: "Senza `: fmt::Display` nella definizione del trait, `self.to_string()` darebbe errore (nessun metodo `to_string` per `&Self`). E se implementi `OutlinePrint` per un tipo che non implementa `Display`, ottieni `error[E0277]: `Point` doesn't implement `std::fmt::Display``." },
        { type: "p", text: "**Newtype pattern per trait esterni.** La **orphan rule** (capitolo 10) permette di implementare un trait su un tipo solo se il trait o il tipo (o entrambi) sono locali al tuo crate. Per aggirarla si usa il **newtype pattern**: una tuple struct con un solo campo, wrapper sottile del tipo esterno. Il wrapper è locale, quindi puoi implementarci sopra il trait. Il termine viene da Haskell; non c'è **alcun costo a runtime**, il wrapper sparisce in compilazione." },
        { type: "code", code: `use std::fmt;

struct Wrapper(Vec<String>);

impl fmt::Display for Wrapper {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.0.join(", "))
    }
}

fn main() {
    let w = Wrapper(vec![String::from("ciao"), String::from("mondo")]);
    println!("w = {w}");
}`, caption: "Display su Vec<String> tramite un wrapper (self.0 è il Vec interno)", runnable: true },
        { type: "p", text: "Lo svantaggio: `Wrapper` è un tipo nuovo e **non ha i metodi** del valore che contiene. Puoi delegare a mano i metodi che ti servono a `self.0`, oppure implementare `Deref` (capitolo 15) per restituire il tipo interno ed esporre tutti i suoi metodi. Se invece vuoi limitare il comportamento, implementi manualmente solo i metodi desiderati." }
      ]
    }
    ,{
      id: "20.3",
      title: "Tipi avanzati",
      blocks: [
        { type: "p", text: "**Newtype per type safety e astrazione.** Oltre ad aggirare la orphan rule, il newtype pattern serve a: (1) **impedire staticamente di confondere valori** e indicarne l'unità di misura — una funzione che prende `Millimeters` non compila se le passi `Meters` o un `u32` nudo; (2) **astrarre dettagli di implementazione**, esponendo un'API pubblica diversa da quella del tipo interno privato. Per esempio un tipo `People` che avvolge una `HashMap<i32, String>`: chi lo usa chiama un metodo per aggiungere un nome e non sa che internamente ogni nome riceve un ID `i32`. È un modo leggero di ottenere l'incapsulamento visto nel capitolo 18." },
        { type: "code", code: `struct Millimeters(u32);
struct Meters(u32);

fn lunghezza_pezzo(mm: Millimeters) -> u32 {
    mm.0
}

fn main() {
    println!("{}", lunghezza_pezzo(Millimeters(1200)));
    // lunghezza_pezzo(Meters(1)); // errore: expected Millimeters, found Meters
    // lunghezza_pezzo(1200);      // errore: expected Millimeters, found integer
    let _ = Meters(1);
}`, runnable: true },
        { type: "p", text: "**Type alias.** Con la keyword `type` si dà un altro nome a un tipo esistente. A differenza del newtype, un alias **non** crea un tipo nuovo: è un sinonimo." },
        { type: "code", code: `fn main() {
    type Kilometers = i32;

    let x: i32 = 5;
    let y: Kilometers = 5;

    println!("x + y = {}", x + y); // stesso tipo: si possono sommare
}`, runnable: true },
        { type: "warn", text: "Proprio perché `Kilometers` e `i32` sono lo stesso tipo, se li confondi il compilatore **non** ti avvisa: gli alias non danno i benefici di type checking del newtype pattern." },
        { type: "p", text: "L'uso principale degli alias è **ridurre la ripetizione** di tipi lunghi, e un buon nome comunica anche l'intenzione (un *thunk* è codice da valutare più tardi, nome adatto per una closure memorizzata):" },
        { type: "code", code: `type Thunk = Box<dyn Fn() + Send + 'static>;

fn takes_long_type(f: Thunk) {
    f();
}

fn returns_long_type() -> Thunk {
    Box::new(|| println!("ciao dal thunk"))
}

fn main() {
    let f: Thunk = Box::new(|| println!("hi"));
    f();
    takes_long_type(returns_long_type());
}`, caption: "Al posto di ripetere Box<dyn Fn() + Send + 'static> ovunque", runnable: true },
        { type: "p", text: "Gli alias sono comuni anche con `Result<T, E>`. In `std::io` molte funzioni restituiscono `Result<_, std::io::Error>`, quindi il modulo dichiara `type Result<T> = std::result::Result<T, std::io::Error>;`. Così le firme diventano `fn write(&mut self, buf: &[u8]) -> Result<usize>;` e si usa `std::io::Result<T>` ovunque. Essendo un alias, resta un normale `Result<T, E>`: funzionano tutti i suoi metodi e l'operatore `?`." },
        { type: "p", text: "**Il never type `!`.** In teoria dei tipi si chiama *empty type* perché non ha valori; Rust lo chiama **never type** perché sta al posto del tipo di ritorno di una funzione che **non ritorna mai**. Queste funzioni si chiamano **funzioni divergenti**." },
        { type: "code", code: `fn bar() -> ! {
    panic!("non ritorno mai");
}`, caption: "Si legge: «la funzione bar restituisce never»" },
        { type: "p", text: "A cosa serve un tipo senza valori? Ricordi che i bracci di un `match` devono avere tutti lo stesso tipo? Eppure nel gioco dell'indovinello scrivevamo:" },
        { type: "code", code: `fn main() {
    for input in ["42", "ciao", "7"] {
        let guess: u32 = match input.trim().parse() {
            Ok(num) => num,
            Err(_) => continue,
        };
        println!("Hai scritto: {guess}");
    }
}`, caption: "Un braccio è u32, l'altro termina con continue", runnable: true },
        { type: "p", text: "`continue` ha tipo `!`. Calcolando il tipo di `guess`, Rust vede un braccio `u32` e uno `!`; siccome `!` non può mai avere un valore, il tipo complessivo è `u32`. Formalmente: **le espressioni di tipo `!` possono essere convertite (coerced) in qualunque altro tipo**. Nel caso `Err` non si assegna mai nulla a `guess`, perché il controllo torna all'inizio del ciclo. Al contrario, `Ok(_) => 5, Err(_) => \"hello\"` non compila: un intero e una stringa non sono lo stesso tipo." },
        { type: "p", text: "Lo stesso vale per `panic!`, che ha tipo `!`. È il motivo per cui `unwrap` funziona: in `match self { Some(val) => val, None => panic!(...) }` un braccio è `T`, l'altro `!`, quindi il `match` è di tipo `T`. Anche un `loop` senza `break` ha tipo `!`, perché non termina mai (con un `break` non sarebbe più così)." },
        { type: "p", text: "**Tipi a dimensione dinamica (DST) e `Sized`.** Rust deve sapere quanto spazio occupa ogni valore di un tipo, e tutti i valori dello stesso tipo devono occupare lo stesso spazio. I **DST** (dynamically sized types, o *unsized types*) sono tipi la cui dimensione si conosce solo a runtime. Esempio: `str` — non `&str`, proprio `str` — è un DST." },
        { type: "code", code: `fn main() {
    let s1: str = "Hello there!";
    let s2: str = "How's it going?";
}`, compileError: true, caption: "Non compila: s1 richiederebbe 12 byte e s2 15, ma valori dello stesso tipo devono avere la stessa dimensione" },
        { type: "p", text: "La soluzione è usare `&str`: una string slice memorizza **due valori**, l'indirizzo dello `str` e la sua lunghezza, quindi la sua dimensione è nota a compile time (due `usize`), qualunque sia la lunghezza del testo. In generale i DST si usano così: con un metadato extra che memorizza la dimensione." },
        { type: "tip", text: "**Regola d'oro dei DST:** vanno sempre messi dietro un puntatore di qualche tipo: `&str`, `Box<str>`, `Rc<str>`. Anche i trait sono DST: per questo i trait object si usano come `&dyn Trait`, `Box<dyn Trait>` o `Rc<dyn Trait>`." },
        { type: "p", text: "Il trait **`Sized`** indica se la dimensione di un tipo è nota a compile time; è implementato automaticamente per tutti questi tipi. Inoltre Rust aggiunge **implicitamente** il bound `Sized` a ogni parametro generico: `fn generic<T>(t: T)` è trattata come `fn generic<T: Sized>(t: T)`. Per rilassare il vincolo si usa la sintassi speciale `?Sized`:" },
        { type: "code", code: `use std::fmt::Display;

fn mostra<T: ?Sized + Display>(t: &T) {
    println!("{t}");
}

fn main() {
    mostra("una str, che è unsized"); // T = str
    mostra(&42);                      // T = i32
}`, caption: "?Sized: «T può essere Sized oppure no»; per questo il parametro è &T e non T", runnable: true },
        { type: "warn", text: "La sintassi `?Trait` con questo significato esiste **solo** per `Sized`, non per altri trait. E con `T: ?Sized` il parametro deve stare dietro un puntatore (`&T`), perché il tipo potrebbe non avere dimensione nota." }
      ]
    }
    ,{
      id: "20.4",
      title: "Funzioni e closure avanzate",
      blocks: [
        { type: "p", text: "**Puntatori a funzione.** Oltre alle closure, puoi passare a una funzione anche **funzioni normali** già definite. Le funzioni vengono convertite nel tipo `fn` (con la f minuscola), da non confondere con il trait `Fn` delle closure. Il tipo `fn` si chiama **function pointer**." },
        { type: "code", code: `fn add_one(x: i32) -> i32 {
    x + 1
}

fn do_twice(f: fn(i32) -> i32, arg: i32) -> i32 {
    f(arg) + f(arg)
}

fn main() {
    let answer = do_twice(add_one, 5);
    println!("La risposta è: {answer}"); // 12
}`, runnable: true },
        { type: "p", text: "A differenza delle closure, `fn` è un **tipo**, non un trait: lo si usa direttamente come tipo del parametro, invece di dichiarare un generico con un bound `Fn`. I function pointer implementano **tutti e tre** i trait delle closure (`Fn`, `FnMut`, `FnOnce`), quindi puoi sempre passare un function pointer a una funzione che si aspetta una closure." },
        { type: "tip", text: "In generale conviene scrivere le funzioni con un parametro generico e un trait delle closure (`F: Fn(i32) -> i32`): così accettano sia funzioni sia closure. Accettare solo `fn` ha senso, per esempio, quando ti interfacci con codice esterno senza closure, come il C." },
        { type: "p", text: "Esempio con `map`: puoi passare una closure oppure il nome di una funzione. Con `to_string` serve la sintassi qualificata `ToString::to_string`, perché esistono più funzioni con quel nome (qui usiamo quella del trait `ToString`, implementato per ogni tipo che implementa `Display`). Anche i **nomi delle varianti di enum** sono funzioni inizializzatrici e si possono usare come function pointer:" },
        { type: "code", code: `#[derive(Debug)]
enum Status {
    Value(u32),
    Stop,
}

fn main() {
    let list_of_numbers = vec![1, 2, 3];

    let a: Vec<String> = list_of_numbers.iter().map(|i| i.to_string()).collect();
    let b: Vec<String> = list_of_numbers.iter().map(ToString::to_string).collect();
    println!("{a:?} {b:?}");

    let list_of_statuses: Vec<Status> = (0u32..3).map(Status::Value).collect();
    println!("{list_of_statuses:?} {:?}", Status::Stop);
}`, caption: "Closure, funzione di trait e inizializzatore di variante: compilano allo stesso codice", runnable: true },
        { type: "p", text: "Closure o funzione con nome? È una questione di stile: compilano allo stesso codice, usa quello che trovi più chiaro." },
        { type: "p", text: "**Restituire closure.** Le closure sono rappresentate da trait, quindi non puoi restituirle «direttamente» come un tipo concreto: non hanno un tipo concreto che si possa scrivere, e non puoi usare `fn` come tipo di ritorno se la closure cattura valori dal suo ambiente. Di solito si usa la sintassi `impl Trait` (capitolo 10), con `Fn`, `FnMut` o `FnOnce`:" },
        { type: "code", code: `fn returns_closure() -> impl Fn(i32) -> i32 {
    |x| x + 1
}

fn main() {
    let f = returns_closure();
    println!("{}", f(5));
}`, runnable: true },
        { type: "p", text: "Però ogni closure ha un **tipo distinto**, e ogni `impl Trait` restituito crea un **opaque type** unico (un tipo di cui non vediamo i dettagli e che non potremmo scrivere noi). Due funzioni che restituiscono entrambe `impl Fn(i32) -> i32` restituiscono quindi tipi diversi:" },
        { type: "code", code: `fn main() {
    let handlers = vec![returns_closure(), returns_initialized_closure(123)];
    for handler in handlers {
        let output = handler(5);
        println!("{output}");
    }
}

fn returns_closure() -> impl Fn(i32) -> i32 {
    |x| x + 1
}

fn returns_initialized_closure(init: i32) -> impl Fn(i32) -> i32 {
    move |x| x + init
}`, compileError: true, caption: "error[E0308]: mismatched types — expected opaque type, found a different opaque type (distinct uses of `impl Trait` result in different opaque types)" },
        { type: "p", text: "È lo stesso fenomeno visto con i blocchi `async` nel capitolo 17. La soluzione è un **trait object**:" },
        { type: "code", code: `fn main() {
    let handlers = vec![returns_closure(), returns_initialized_closure(123)];
    for handler in handlers {
        let output = handler(5);
        println!("{output}");
    }
}

fn returns_closure() -> Box<dyn Fn(i32) -> i32> {
    Box::new(|x| x + 1)
}

fn returns_initialized_closure(init: i32) -> Box<dyn Fn(i32) -> i32> {
    Box::new(move |x| x + init)
}`, caption: "Box<dyn Fn> dà a entrambe lo stesso tipo: stampa 6 e 128", runnable: true }
      ]
    }
    ,{
      id: "20.5",
      title: "Macro",
      blocks: [
        { type: "p", text: "Il termine **macro** indica una famiglia di funzionalità: le **macro dichiarative** con `macro_rules!` e tre tipi di **macro procedurali**:" },
        { type: "list", items: [
          "macro **`#[derive]` personalizzate**, che aggiungono codice a struct ed enum tramite l'attributo `derive`;",
          "macro **attribute-like**, che definiscono attributi personalizzati utilizzabili su qualsiasi elemento;",
          "macro **function-like**, che sembrano chiamate di funzione ma operano sui token passati come argomento."
        ] },
        { type: "p", text: "**Macro vs funzioni.** Le macro sono codice che scrive altro codice: **metaprogrammazione**. `println!`, `vec!` e `derive` si espandono in più codice di quello che hai scritto. Come le funzioni riducono il codice da scrivere e mantenere, ma hanno poteri in più:" },
        { type: "list", items: [
          "Una funzione deve dichiarare numero e tipo dei parametri; una macro può accettare un **numero variabile** di argomenti (`println!(\"ciao\")` oppure `println!(\"ciao {}\", nome)`).",
          "Le macro vengono **espanse prima** che il compilatore interpreti il significato del codice: una macro può quindi, per esempio, implementare un trait su un tipo. Una funzione no, perché viene chiamata a runtime mentre i trait vanno implementati a compile time."
        ] },
        { type: "warn", text: "Gli svantaggi: le definizioni di macro sono più complesse (è codice Rust che scrive codice Rust), quindi più difficili da leggere e mantenere. E una macro va **definita o portata nello scope prima** di chiamarla nel file, mentre le funzioni si possono definire e chiamare ovunque." },
        { type: "p", text: "**Macro dichiarative (`macro_rules!`).** Sono la forma più usata, chiamate anche «macro by example». Funzionano come un `match`: il «valore» è il **codice sorgente** passato alla macro, i pattern vengono confrontati con la **struttura** di quel codice, e il codice associato al pattern che combacia **sostituisce** la chiamata. Tutto durante la compilazione. Ecco una versione semplificata di `vec!` (quella vera pre-alloca anche la memoria giusta):" },
        { type: "code", code: `#[macro_export]
macro_rules! vec {
    ( $( $x:expr ),* ) => {
        {
            let mut temp_vec = Vec::new();
            $(
                temp_vec.push($x);
            )*
            temp_vec
        }
    };
}`, caption: "Una versione semplificata di vec! (in src/lib.rs)" },
        { type: "list", items: [
          "`#[macro_export]`: la macro diventa disponibile quando il crate che la definisce viene portato nello scope; senza, non si può importare.",
          "`macro_rules! vec { ... }`: il nome si scrive **senza** punto esclamativo nella definizione.",
          "`( $( $x:expr ),* ) => { ... }`: un braccio, come in un `match`. Se nessun braccio combacia, errore di compilazione.",
          "`$` dichiara una variabile del sistema di macro; `$x:expr` combacia con qualsiasi espressione Rust e la chiama `$x`.",
          "`$( ... ),*`: ripetizione; la virgola è il separatore letterale tra le occorrenze, `*` significa «zero o più volte».",
          "Nel corpo, `$( temp_vec.push($x); )*` viene generato una volta per ogni occorrenza catturata."
        ] },
        { type: "p", text: "Con `vec![1, 2, 3]` il pattern `$x` combacia tre volte, e la chiamata viene sostituita da un blocco con `let mut temp_vec = Vec::new();`, tre `temp_vec.push(...)` e infine `temp_vec`. Nota: la sintassi dei pattern delle macro è **diversa** da quella del capitolo 19, perché confronta struttura di codice, non valori." },
        { type: "code", code: `macro_rules! mio_vec {
    ( $( $x:expr ),* ) => {
        {
            let mut temp_vec = Vec::new();
            $(
                temp_vec.push($x);
            )*
            temp_vec
        }
    };
}

fn main() {
    let v: Vec<u32> = mio_vec![1, 2, 3];
    let parole = mio_vec!["a", "b"];
    let vuoto: Vec<i32> = mio_vec![];
    println!("{v:?} {parole:?} {vuoto:?}");
}`, caption: "La stessa macro con un altro nome, da provare: numero e tipo di argomenti variabili", runnable: true },
        { type: "tip", text: "Per approfondire la scrittura di macro dichiarative: la documentazione online, il Rust Reference (sintassi completa dei pattern) e «The Little Book of Rust Macros»." },
        { type: "p", text: "**Macro procedurali.** Si comportano più come funzioni: ricevono del codice in input, ci lavorano e producono codice in output, invece di confrontare pattern e sostituire. Le definizioni devono stare in un **crate dedicato** con un tipo di crate speciale (per ragioni tecniche che si spera di eliminare in futuro). La forma generale:" },
        { type: "code", code: `use proc_macro::TokenStream;

#[some_attribute]
pub fn some_name(input: TokenStream) -> TokenStream {
}`, caption: "some_attribute è un segnaposto per il tipo specifico di macro" },
        { type: "p", text: "La funzione prende un **`TokenStream`** e restituisce un `TokenStream`. Il tipo è definito dal crate `proc_macro`, incluso con Rust, e rappresenta una sequenza di token: il codice su cui opera la macro è l'input, il codice prodotto è l'output. L'attributo sulla funzione dice di che tipo di macro si tratta; un crate può contenerne di più tipi." },
        { type: "p", text: "**Macro `derive` personalizzate: l'esempio `HelloMacro`.** Vogliamo che l'utente possa scrivere `#[derive(HelloMacro)] struct Pancakes;` e poi chiamare `Pancakes::hello_macro()`, che stampa «Hello, Macro! My name is Pancakes!». Una implementazione di default nel trait non basterebbe: Rust **non ha reflection**, quindi non può scoprire il nome del tipo a runtime. Serve generare codice a compile time." },
        { type: "list", items: [
          "Crate `hello_macro` (`cargo new hello_macro --lib`) con `pub trait HelloMacro { fn hello_macro(); }`.",
          "Crate `hello_macro_derive` (convenzione: per un crate `foo`, la macro derive sta in `foo_derive`), creato dentro la cartella di `hello_macro` perché i due sono strettamente legati. Vanno pubblicati separatamente e chi li usa li aggiunge entrambi come dipendenze.",
          "Nel `Cargo.toml` di `hello_macro_derive`: `[lib] proc-macro = true` e le dipendenze `syn = \"2.0\"` e `quote = \"1.0\"`."
        ] },
        { type: "code", code: `use proc_macro::TokenStream;
use quote::quote;

#[proc_macro_derive(HelloMacro)]
pub fn hello_macro_derive(input: TokenStream) -> TokenStream {
    // Costruisce una rappresentazione del codice Rust come albero sintattico
    let ast = syn::parse(input).unwrap();

    // Costruisce l'implementazione del trait
    impl_hello_macro(&ast)
}

fn impl_hello_macro(ast: &syn::DeriveInput) -> TokenStream {
    let name = &ast.ident;
    let generated = quote! {
        impl HelloMacro for #name {
            fn hello_macro() {
                println!("Hello, Macro! My name is {}!", stringify!(#name));
            }
        }
    };
    generated.into()
}`, caption: "hello_macro_derive/src/lib.rs (richiede le crate esterne syn e quote)" },
        { type: "list", items: [
          "`proc_macro`: l'API del compilatore per leggere e manipolare codice Rust (inclusa in Rust, non va in Cargo.toml).",
          "`syn`: fa il parsing del codice Rust in una struttura dati; `syn::parse` restituisce una `DeriveInput`, il cui campo `ident` contiene il nome del tipo (`Pancakes`) e `data` la sua forma (qui una unit struct).",
          "`quote`: trasforma le strutture di `syn` di nuovo in codice Rust. In `quote!`, `#name` viene sostituito con il valore della variabile `name`; `.into()` converte il risultato in `TokenStream`.",
          "`#[proc_macro_derive(HelloMacro)]`: la funzione viene chiamata quando un utente scrive `#[derive(HelloMacro)]`; per convenzione il nome coincide con quello del trait.",
          "`stringify!`: macro integrata che trasforma un'espressione in una stringa letterale **a compile time** (`1 + 2` → `\"1 + 2\"`), senza valutarla e senza allocare, a differenza di `format!`."
        ] },
        { type: "p", text: "La divisione in due funzioni è una comodità: la funzione esterna (parsing del `TokenStream`) è quasi identica in ogni crate di macro procedurali; quella interna (trasformazione dell'albero) cambia in base allo scopo. Nel progetto binario `pancakes` si aggiungono le due dipendenze, anche come path dependency (`hello_macro = { path = \"../hello_macro\" }` e `hello_macro_derive = { path = \"../hello_macro/hello_macro_derive\" }`), e `cargo run` stampa il messaggio senza che `pancakes` abbia implementato il trait a mano." },
        { type: "warn", text: "Le funzioni `proc_macro_derive` devono restituire `TokenStream`, non `Result`: per questo l'esempio usa `unwrap` e va in panic se il parsing fallisce. In codice di produzione usa `panic!` o `expect` con messaggi d'errore più specifici." },
        { type: "p", text: "**Macro attribute-like.** Simili alle derive, ma creano **nuovi attributi** e sono più flessibili: `derive` funziona solo su struct ed enum, gli attributi si applicano anche ad altri elementi, come le funzioni. Esempio in un framework web: `#[route(GET, \"/\")] fn index() {}`. La definizione riceve **due** `TokenStream`: il contenuto dell'attributo (`GET, \"/\"`) e l'elemento a cui è applicato (la funzione `index` col suo corpo)." },
        { type: "code", code: `#[proc_macro_attribute]
pub fn route(attr: TokenStream, item: TokenStream) -> TokenStream {
    // ...
}`, caption: "Firma di una macro attribute-like" },
        { type: "p", text: "**Macro function-like.** Sembrano chiamate di funzione e, come `macro_rules!`, accettano un numero variabile di argomenti; ma invece della sintassi «a match» manipolano un `TokenStream` con codice Rust, quindi possono fare elaborazioni molto più complesse. Esempio: `let sql = sql!(SELECT * FROM posts WHERE id=1);` potrebbe analizzare e verificare la sintassi SQL a compile time." },
        { type: "code", code: `#[proc_macro]
pub fn sql(input: TokenStream) -> TokenStream {
    // ...
}`, caption: "Firma di una macro function-like" },
        { type: "table", head: ["Tipo di macro", "Attributo di definizione", "Input"], rows: [
          ["Dichiarativa", "`macro_rules!`", "Codice confrontato con pattern"],
          ["Derive personalizzata", "`#[proc_macro_derive(Nome)]`", "Un `TokenStream` (la struct/enum)"],
          ["Attribute-like", "`#[proc_macro_attribute]`", "Due `TokenStream` (attributo + elemento)"],
          ["Function-like", "`#[proc_macro]`", "Un `TokenStream` (i token tra parentesi)"]
        ] }
      ]
    }
  ]
,
  keyPoints: [
    "`unsafe` sblocca cinque superpoteri: dereferenziare raw pointer, chiamare funzioni unsafe, accedere/modificare `static mut`, implementare trait unsafe, accedere ai campi di una union. Il borrow checker resta attivo.",
    "I raw pointer (`*const T`, `*mut T`) si creano nel codice safe con `&raw const`/`&raw mut`; solo la dereferenziazione richiede `unsafe`.",
    "Tieni i blocchi unsafe piccoli e racchiudili in astrazioni safe (come `split_at_mut`); documentali con commenti `SAFETY`.",
    "FFI: `unsafe extern \"C\" { ... }` per chiamare C (con `safe fn` per le funzioni che prometti sicure); `#[unsafe(no_mangle)] pub extern \"C\" fn` per esporre Rust.",
    "Le `static` hanno un indirizzo fisso; le `static mut` sono unsafe da usare e i riferimenti ad esse sono negati dal lint `static_mut_refs`: usa `&raw const`.",
    "Miri (nightly) rileva undefined behavior a runtime, ma solo nel codice eseguito.",
    "Associated type: un solo tipo per implementazione (es. `Iterator::Item`); con un generico il trait si potrebbe implementare più volte per lo stesso tipo.",
    "Default type parameter `<Rhs=Self>`: usato da `Add`; serve a estendere trait senza rompere codice e a permettere personalizzazioni rare.",
    "`<Tipo as Trait>::funzione(...)` disambigua, indispensabile per funzioni associate senza `self`.",
    "Supertrait: `trait A: B` richiede che chi implementa A implementi anche B.",
    "Newtype: aggira la orphan rule, separa unità/significati, incapsula; costo zero a runtime ma non eredita i metodi del tipo interno.",
    "`type Alias = ...` è solo un sinonimo (nessun controllo in più); utile per ridurre ripetizioni (`io::Result<T>`).",
    "`!` (never type) è il tipo di `panic!`, `continue`, `loop` senza `break`: si converte in qualsiasi tipo.",
    "I DST (`str`, `dyn Trait`) vanno sempre dietro un puntatore; i generici hanno un bound implicito `Sized`, rilassabile con `?Sized`.",
    "`fn` è un tipo (function pointer) che implementa `Fn`, `FnMut` e `FnOnce`; varianti di enum e funzioni di trait si possono passare come function pointer.",
    "Restituire closure: `impl Fn(...)` per una sola closure; `Box<dyn Fn(...)>` quando servono tipi uniformi.",
    "`macro_rules!` confronta codice con pattern (`$x:expr`, `$(...),*`); le macro procedurali (derive, attribute-like, function-like) trasformano `TokenStream` e vivono in un crate `proc-macro`."
  ],
  exercises: [
    {
      title: "Il tuo split_at_mut generico",
      text: "Riscrivi `split_at_mut` dell'esempio rendendola generica: `fn split_at_mut<T>(values: &mut [T], mid: usize) -> (&mut [T], &mut [T])`. Aggiungi un commento `// SAFETY:` che spieghi perché i puntatori sono validi, e scrivi test che verifichino i casi `mid = 0`, `mid = len` e il panic per `mid > len` (`#[should_panic]`). Se hai la toolchain nightly, prova `cargo +nightly miri test`.",
      hint: "values.as_mut_ptr() restituisce *mut T; ptr.add(mid) e slice::from_raw_parts_mut sono unsafe."
    },
    {
      title: "Unità di misura con newtype e Add",
      text: "Crea i newtype `Metri(f64)` e `Centimetri(f64)`. Implementa `Add` per `Metri + Metri` (Rhs di default) e `Add<Centimetri> for Metri`, con `Output = Metri`. Implementa `Display` per entrambi. Verifica che una funzione `fn area(lato: Metri) -> f64` non accetti `Centimetri` né un `f64` nudo, e prova a definire `type Km = f64;` per vedere la differenza.",
      hint: "impl Add<Centimetri> for Metri { type Output = Metri; fn add(self, rhs: Centimetri) -> Metri { Metri(self.0 + rhs.0 / 100.0) } }"
    },
    {
      title: "Una macro hashmap!",
      text: "Scrivi una macro dichiarativa `hashmap!` che permetta di scrivere `let m = hashmap!{ \"a\" => 1, \"b\" => 2 };` e restituisca una `HashMap`. Fai in modo che accetti anche la virgola finale e la mappa vuota.",
      hint: "Pattern: ( $( $k:expr => $v:expr ),* $(,)? ). Nel corpo usa std::collections::HashMap::new() e una ripetizione $( m.insert($k, $v); )*."
    },
    {
      title: "Pipeline di trasformazioni",
      text: "Scrivi `fn crea_pipeline(passi: &[&str]) -> Vec<Box<dyn Fn(i32) -> i32>>` che per ogni stringa (\"doppio\", \"piu_uno\", \"quadrato\") aggiunga la closure corrispondente. Poi applica le trasformazioni in sequenza a un numero. Prova anche a passare una funzione con nome (`fn doppio(x: i32) -> i32`) dentro un `Box` e a usare un parametro `fn(i32) -> i32`.",
      hint: "Box::new(|x| x * 2); e per la funzione: Box::new(doppio)."
    }
  ],
  quiz: [
    {
      q: "Quale di queste operazioni **non** è uno dei cinque superpoteri di unsafe?",
      options: ["Dereferenziare un raw pointer", "Disattivare il borrow checker per i riferimenti", "Accedere ai campi di una union", "Implementare un trait unsafe"],
      answer: 1,
      explain: "`unsafe` non spegne il borrow checker: i riferimenti usati in un blocco unsafe vengono controllati comunque. I cinque superpoteri sono: dereferenziare raw pointer, chiamare funzioni unsafe, accedere/modificare static mutabili, implementare trait unsafe, accedere ai campi di union.",
      section: "20.1"
    },
    {
      q: "Questo codice compila senza blocco `unsafe`?",
      code: "fn main() {\n    let mut num = 5;\n    let r1 = &raw const num;\n    let r2 = &raw mut num;\n}",
      options: ["No, creare raw pointer richiede unsafe", "Sì: creare raw pointer è safe, è la dereferenziazione che richiede unsafe", "No, non si possono avere un puntatore const e uno mut alla stessa variabile", "Sì, ma solo con edition 2021"],
      answer: 1,
      explain: "I raw pointer si possono creare nel codice safe; il pericolo nasce solo quando si accede al valore puntato, quindi `*r1` richiede un blocco unsafe. Inoltre i raw pointer possono ignorare le regole di borrowing: const e mut alla stessa posizione sono ammessi.",
      section: "20.1"
    },
    {
      q: "Perché `(&mut values[..mid], &mut values[mid..])` non compila nella versione safe di `split_at_mut`?",
      options: ["Perché `mid` potrebbe essere fuori range", "Perché il borrow checker vede due prestiti mutabili della stessa slice e non capisce che non si sovrappongono", "Perché le slice non si possono restituire in una tupla", "Perché manca una lifetime esplicita"],
      answer: 1,
      explain: "Errore E0499: il borrow checker sa solo che si prende in prestito mutabilmente `values` due volte. Le due metà sono disgiunte, quindi il codice sarebbe corretto: è il caso tipico in cui serve unsafe dentro un'astrazione safe.",
      section: "20.1"
    },
    {
      q: "La funzione `split_at_mut` implementata con un blocco `unsafe` interno deve essere dichiarata `unsafe fn`?",
      options: ["Sì, qualsiasi funzione che contiene unsafe deve esserlo", "No: se il codice unsafe è usato correttamente può essere un'astrazione safe chiamabile da codice safe", "Sì, altrimenti il compilatore dà errore E0133", "Solo se è `pub`"],
      answer: 1,
      explain: "Contenere codice unsafe non obbliga a marcare la funzione unsafe. Grazie all'`assert!(mid <= len)` tutti i puntatori creati sono validi, quindi la funzione è un'astrazione safe, come molte della standard library.",
      section: "20.1"
    },
    {
      q: "In un blocco `unsafe extern \"C\" { ... }`, cosa significa marcare una funzione con `safe`?",
      options: ["Il compilatore verifica che la funzione C sia sicura", "È una promessa del programmatore che la funzione è sicura da chiamare: si può chiamare senza blocco unsafe", "La funzione viene eseguita in una sandbox", "Disattiva il name mangling"],
      answer: 1,
      explain: "Ogni elemento di un `unsafe extern` è implicitamente unsafe. `safe fn abs(...)` permette di chiamarla da codice safe, ma non la rende sicura: è una promessa di cui resti responsabile.",
      section: "20.1"
    },
    {
      q: "A cosa serve `#[unsafe(no_mangle)]` su `pub extern \"C\" fn call_from_c()`?",
      options: ["Rende la funzione thread-safe", "Impedisce al compilatore di cambiare il nome della funzione, così altri linguaggi possono chiamarla", "Permette alla funzione di usare raw pointer", "Rende la funzione inline"],
      answer: 1,
      explain: "Il name mangling cambia il nome della funzione aggiungendo informazioni per il compilatore. Per esporla al C il nome deve restare invariato; è unsafe perché senza mangling possono esserci collisioni di nomi tra librerie.",
      section: "20.1"
    },
    {
      q: "Qual è una differenza tra `const` e una `static` immutabile?",
      options: ["Le `static` non possono contenere riferimenti", "Una `static` ha un indirizzo fisso in memoria, mentre i `const` possono essere duplicati a ogni uso", "Leggere una `static` immutabile richiede unsafe", "I `const` possono essere mutabili"],
      answer: 1,
      explain: "I valori di una static stanno sempre allo stesso indirizzo; le costanti possono essere duplicate dove vengono usate. Inoltre solo le static possono essere `mut` (e allora l'accesso è unsafe). Leggere una static immutabile è safe.",
      section: "20.1"
    },
    {
      q: "Perché nell'esempio si stampa `COUNTER` con `*(&raw const COUNTER)` invece di `{COUNTER}`?",
      options: ["Per motivi di performance", "Perché il lint `static_mut_refs` nega per default la creazione di riferimenti (anche impliciti, come in `println!`) a una `static mut`", "Perché `COUNTER` non implementa `Display`", "Perché le static non si possono leggere"],
      answer: 1,
      explain: "Il compilatore rifiuta per default i riferimenti a static mutabili, compresi quelli creati invisibilmente da `println!`. Si accede tramite un raw pointer creato con `&raw const`, oppure si disattiva il lint con `#[allow(static_mut_refs)]`.",
      section: "20.1"
    },
    {
      q: "Cosa si può concludere se Miri non segnala nessun problema?",
      options: ["Il codice unsafe è sicuramente corretto", "Nulla di definitivo: Miri controlla solo il codice eseguito e non copre ogni forma di unsoundness", "Che il codice non contiene blocchi unsafe", "Che il codice compila anche su stable"],
      answer: 1,
      explain: "Miri è uno strumento dinamico: se trova un problema c'è un bug, ma se non trova nulla non è una garanzia. Va usato insieme a buoni test che esercitino il codice unsafe.",
      section: "20.1"
    },
    {
      q: "Perché `Iterator` usa un associated type (`type Item`) invece di un parametro generico `Iterator<T>`?",
      options: ["Per motivi di performance", "Perché così un tipo può implementare il trait una sola volta, e non serve annotare il tipo a ogni chiamata di `next`", "Perché i generici non sono ammessi nei trait", "Perché gli associated type possono essere `?Sized`"],
      answer: 1,
      explain: "Con un generico si potrebbero avere `Iterator<u32> for Counter` e `Iterator<String> for Counter`, e a ogni `next` servirebbe dire quale. Con l'associated type c'è una sola `impl Iterator for Counter` e il tipo `Item` è fissato una volta.",
      section: "20.2"
    },
    {
      q: "Nella definizione `trait Add<Rhs=Self>`, cosa indica `Rhs=Self`?",
      options: ["Che `Rhs` deve sempre essere uguale a `Self`", "Un parametro di tipo di default: se non specificato, il tipo dell'operando destro è il tipo stesso", "Un associated type", "Un supertrait"],
      answer: 1,
      explain: "È un default type parameter. `impl Add for Point` usa il default (Point + Point); `impl Add<Meters> for Millimeters` lo sovrascrive per sommare tipi diversi.",
      section: "20.2"
    },
    {
      q: "Cosa stampa `person.fly()` se `Human` ha un metodo `fly` proprio e implementa anche `Pilot::fly` e `Wizard::fly`?",
      options: ["Il metodo di `Pilot`", "Il metodo di `Wizard`", "Il metodo implementato direttamente su `Human`", "Errore di ambiguità"],
      answer: 2,
      explain: "Per default Rust chiama il metodo implementato direttamente sul tipo. Per gli altri si scrive `Pilot::fly(&person)` o `Wizard::fly(&person)`.",
      section: "20.2"
    },
    {
      q: "`Animal::baby_name()` (funzione associata senza `self`) dà errore E0790. Come si chiama la versione di `Animal` implementata per `Dog`?",
      options: ["`Dog::baby_name()`", "`Animal::baby_name::<Dog>()`", "`<Dog as Animal>::baby_name()`", "`Dog.baby_name()`"],
      answer: 2,
      explain: "Senza `self` Rust non può dedurre il tipo. Serve la sintassi completamente qualificata `<Tipo as Trait>::funzione(...)`. `Dog::baby_name()` chiamerebbe invece la funzione definita direttamente su `Dog`.",
      section: "20.2"
    },
    {
      q: "Cosa significa `trait OutlinePrint: fmt::Display { ... }`?",
      options: ["OutlinePrint eredita i campi di Display", "Chi implementa OutlinePrint deve implementare anche Display, e i metodi di OutlinePrint possono usare quelli di Display", "OutlinePrint implementa automaticamente Display", "Display diventa un associated type"],
      answer: 1,
      explain: "`Display` è un supertrait di `OutlinePrint`: è come un trait bound sul trait. Per questo dentro `outline_print` si può chiamare `self.to_string()`; implementare `OutlinePrint` su un tipo senza `Display` dà E0277.",
      section: "20.2"
    },
    {
      q: "Quale problema risolve il newtype `struct Wrapper(Vec<String>)` con `impl Display for Wrapper`?",
      options: ["Rende `Vec` thread-safe", "Aggira la orphan rule: non si può implementare `Display` (esterno) su `Vec<T>` (esterno), ma sul wrapper locale sì", "Evita allocazioni", "Permette di usare `Vec` senza importarlo"],
      answer: 1,
      explain: "La orphan rule richiede che trait o tipo siano locali. Il wrapper è locale, non ha costi a runtime, ma non espone i metodi di `Vec`: bisogna delegarli o implementare `Deref`.",
      section: "20.2"
    },
    {
      q: "Questo codice compila?",
      code: "type Kilometers = i32;\nlet x: i32 = 5;\nlet y: Kilometers = 5;\nprintln!(\"{}\", x + y);",
      options: ["No: `Kilometers` e `i32` sono tipi diversi", "Sì: un type alias è solo un sinonimo, `Kilometers` è esattamente `i32`", "No: gli alias si dichiarano con `alias`", "Sì, ma solo con un cast `as`"],
      answer: 1,
      explain: "Un type alias non crea un tipo nuovo. Proprio per questo non dà i benefici di type checking del newtype: se confondi `Kilometers` e `i32` il compilatore non ti avvisa.",
      section: "20.3"
    },
    {
      q: "Perché questo `match` compila, se i bracci devono avere lo stesso tipo?",
      code: "let guess: u32 = match guess.trim().parse() {\n    Ok(num) => num,\n    Err(_) => continue,\n};",
      options: ["Perché `continue` restituisce `0`", "Perché `continue` ha tipo `!`, che può essere convertito in qualsiasi tipo, quindi il `match` è `u32`", "Perché il compilatore ignora i bracci con `continue`", "Perché `parse` restituisce sempre `Ok`"],
      answer: 1,
      explain: "`continue` non produce un valore: riporta il controllo all'inizio del ciclo. Ha il never type `!`, e le espressioni di tipo `!` si convertono in qualsiasi tipo. Lo stesso vale per `panic!` e per un `loop` senza `break`.",
      section: "20.3"
    },
    {
      q: "Perché `let s1: str = \"Hello there!\";` non compila?",
      options: ["Perché le stringhe letterali sono `String`", "Perché `str` è un tipo a dimensione dinamica: Rust deve conoscere la dimensione di ogni variabile e tutti i valori di un tipo devono avere la stessa dimensione", "Perché manca `mut`", "Perché `str` non implementa `Display`"],
      answer: 1,
      explain: "`str` è un DST: \"Hello there!\" occupa 12 byte, un'altra stringa ne occuperebbe un numero diverso. I DST vanno sempre dietro un puntatore: `&str` memorizza indirizzo e lunghezza, quindi ha dimensione nota (due `usize`).",
      section: "20.3"
    },
    {
      q: "Cosa significa il bound `T: ?Sized` in `fn generic<T: ?Sized>(t: &T)`?",
      options: ["T non deve essere Sized", "T può essere Sized oppure no; per questo il parametro è un riferimento `&T`", "T deve implementare un trait opzionale", "È un errore di sintassi"],
      answer: 1,
      explain: "Ogni generico ha un bound implicito `Sized`; `?Sized` lo rilassa. Poiché `T` potrebbe non avere dimensione nota, va usato dietro un puntatore. La sintassi `?Trait` esiste solo per `Sized`.",
      section: "20.3"
    },
    {
      q: "Qual è la differenza tra `fn` e `Fn`?",
      options: ["Nessuna, sono sinonimi", "`fn` è un tipo (function pointer), `Fn` è un trait delle closure; i function pointer implementano `Fn`, `FnMut` e `FnOnce`", "`fn` è per le closure, `Fn` per le funzioni", "`Fn` è deprecato"],
      answer: 1,
      explain: "`fn(i32) -> i32` è un tipo concreto, usabile direttamente come tipo di parametro. Siccome implementa tutti i trait delle closure, un function pointer si può passare ovunque si aspetti una closure; il contrario non vale (una closure che cattura non è un `fn`).",
      section: "20.4"
    },
    {
      q: "Cosa produce `(0u32..3).map(Status::Value).collect::<Vec<Status>>()`, con `enum Status { Value(u32), Stop }`?",
      options: ["Errore: le varianti non sono funzioni", "`[Status::Value(0), Status::Value(1), Status::Value(2)]`", "`[Status::Stop, Status::Stop, Status::Stop]`", "Un vettore vuoto"],
      answer: 1,
      explain: "Il nome di ogni variante tupla è anche una funzione inizializzatrice, utilizzabile come function pointer che implementa i trait delle closure. Compila allo stesso codice di `.map(|n| Status::Value(n))`.",
      section: "20.4"
    },
    {
      q: "Perché `vec![returns_closure(), returns_initialized_closure(123)]` non compila se entrambe restituiscono `impl Fn(i32) -> i32`?",
      options: ["Perché `impl Fn` non si può mettere in un Vec", "Perché ogni `impl Trait` restituito è un opaque type distinto, quindi i due elementi hanno tipi diversi", "Perché una delle closure usa `move`", "Perché manca un'annotazione di lifetime"],
      answer: 1,
      explain: "Errore E0308: «distinct uses of `impl Trait` result in different opaque types». Per avere un tipo uniforme si restituisce un trait object, `Box<dyn Fn(i32) -> i32>`.",
      section: "20.4"
    },
    {
      q: "In `macro_rules! vec { ( $( $x:expr ),* ) => { ... } }`, cosa indicano `,` e `*`?",
      options: ["`,` separa i bracci, `*` dereferenzia", "La virgola è il separatore letterale tra le ripetizioni, `*` significa «zero o più volte»", "`*` significa «almeno una volta»", "Sono operatori aritmetici sulle espressioni"],
      answer: 1,
      explain: "`$( ... ),*` cattura zero o più occorrenze separate da virgole; ogni occorrenza è un'espressione chiamata `$x`. Nel corpo, `$( temp_vec.push($x); )*` viene ripetuto per ogni occorrenza.",
      section: "20.5"
    },
    {
      q: "Quale cosa può fare una macro ma non una funzione?",
      options: ["Restituire un valore", "Accettare un numero variabile di argomenti e generare codice (es. implementare un trait) prima che il compilatore interpreti il programma", "Essere chiamata da altri crate", "Usare generici"],
      answer: 1,
      explain: "Le funzioni hanno numero e tipo di parametri fissi e vengono eseguite a runtime. Le macro si espandono a compile time, prima dell'analisi del significato del codice, e possono quindi, ad esempio, implementare trait.",
      section: "20.5"
    },
    {
      q: "Quale affermazione sulle macro procedurali è corretta?",
      options: ["Si possono definire in qualsiasi modulo del proprio crate", "Devono stare in un crate dedicato con `proc-macro = true` e trasformano un `TokenStream` in un altro `TokenStream`", "Si definiscono con `macro_rules!`", "Possono restituire `Result` per segnalare errori"],
      answer: 1,
      explain: "Le macro procedurali vivono in un crate con tipo speciale (`[lib] proc-macro = true`), ricevono e restituiscono `TokenStream`. Devono restituire `TokenStream`, non `Result`: per questo in caso di errore vanno in panic.",
      section: "20.5"
    },
    {
      q: "Perché `HelloMacro` non può avere un'implementazione di default che stampa il nome del tipo, senza macro?",
      options: ["Perché i trait non ammettono implementazioni di default", "Perché Rust non ha reflection: non può conoscere il nome del tipo a runtime, serve generare codice a compile time", "Perché `println!` non funziona nei trait", "Perché le unit struct non hanno nome"],
      answer: 1,
      explain: "Senza reflection, il nome del tipo va inserito nel codice generato: la derive macro lo legge da `ast.ident` (via `syn`) e lo inserisce con `quote!` e `stringify!(#name)`.",
      section: "20.5"
    },
    {
      q: "Quante `TokenStream` riceve la funzione di una macro attribute-like come `#[route(GET, \"/\")]`?",
      options: ["Nessuna", "Una", "Due: il contenuto dell'attributo e l'elemento a cui è applicato", "Tre"],
      answer: 2,
      explain: "`pub fn route(attr: TokenStream, item: TokenStream) -> TokenStream`: `attr` contiene `GET, \"/\"`, `item` la funzione annotata. Le derive e le function-like ne ricevono una sola.",
      section: "20.5"
    },
    {
      q: "Che differenza c'è tra `stringify!(1 + 2)` e `format!(\"{}\", 1 + 2)`?",
      options: ["Nessuna", "`stringify!` produce la stringa letterale \"1 + 2\" a compile time senza valutare; `format!` valuta l'espressione e crea la `String` \"3\"", "`stringify!` produce \"3\"", "`format!` lavora a compile time"],
      answer: 1,
      explain: "`stringify!` trasforma i token in una stringa letterale durante la compilazione (nessuna allocazione); `format!` e `println!` valutano l'espressione e poi la formattano.",
      section: "20.5"
    }
  ]
});
