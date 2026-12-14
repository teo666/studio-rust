(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch10",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "I **generics** sono segnaposto astratti per tipi concreti: permettono di scrivere una sola volta funzioni, struct, enum e metodi che funzionano con molti tipi, senza costi a runtime (monomorfizzazione). I **trait** definiscono comportamenti condivisi e, come *trait bound*, limitano i generici ai tipi che hanno quel comportamento. I **lifetime** sono un tipo speciale di generico che descrive come le durate dei riferimenti sono collegate tra loro, così il borrow checker può garantire che nessun riferimento resti «appeso».",
  sections: [
    {
      id: "10.1",
      title: "Tipi di dato generici",
      blocks: [
        { type: "p", text: "Ogni linguaggio ha strumenti per evitare la duplicazione dei concetti. In Rust uno di questi sono i **generics** (generici): sostituti astratti di tipi concreti o di altre proprietà. Li hai già usati: `Option<T>` (cap. 6), `Vec<T>` e `HashMap<K, V>` (cap. 8), `Result<T, E>` (cap. 9). Come una funzione accetta parametri con valori sconosciuti per eseguire lo stesso codice su valori diversi, può accettare parametri di un **tipo** generico." },
        { type: "p", text: "**Primo passo: estrarre una funzione.** Prima dei generici, ripassiamo la tecnica base per togliere duplicazione. Questo programma trova il numero più grande di una lista:" },
        { type: "code", code: `fn largest(list: &[i32]) -> &i32 {
    let mut largest = &list[0];

    for item in list {
        if item > largest {
            largest = item;
        }
    }

    largest
}

fn main() {
    let number_list = vec![34, 50, 25, 100, 65];
    let result = largest(&number_list);
    println!("The largest number is {result}");

    let number_list = vec![102, 34, 6000, 89, 54, 2, 43, 8];
    let result = largest(&number_list);
    println!("The largest number is {result}");
}`, caption: "Listing 10-3: la logica duplicata estratta nella funzione largest", runnable: true },
        { type: "p", text: "I passi sono stati: (1) individuare il codice duplicato; (2) spostarlo nel corpo di una funzione, specificando input e valore di ritorno nella firma; (3) sostituire le copie con chiamate alla funzione. Con i generici applicheremo gli stessi passi, ma astraendo sul **tipo** invece che sui valori." },
        { type: "p", text: "**Nelle definizioni di funzione.** Immagina di avere `largest_i32(list: &[i32]) -> &i32` e `largest_char(list: &[char]) -> &char` con corpi identici. Per unificarle introduciamo un **parametro di tipo**. Per convenzione si chiama `T` (nomi brevi, in UpperCamelCase) e va **dichiarato** tra parentesi angolari tra il nome della funzione e la lista dei parametri:" },
        { type: "code", code: `fn largest<T>(list: &[T]) -> &T {`, caption: "Si legge: «la funzione largest è generica su un tipo T»" },
        { type: "p", text: "Però questa versione **non compila ancora**:" },
        { type: "code", code: `fn largest<T>(list: &[T]) -> &T {
    let mut largest = &list[0];

    for item in list {
        if item > largest {
            largest = item;
        }
    }

    largest
}

fn main() {
    let number_list = vec![34, 50, 25, 100, 65];
    println!("{}", largest(&number_list));
}`, compileError: true, caption: "NON compila: error[E0369]: binary operation `>` cannot be applied to type `&T` — help: consider restricting type parameter `T` with trait `PartialOrd`" },
        { type: "p", text: "L'errore dice che il corpo non funziona per **tutti** i possibili tipi `T`: per confrontare con `>` servono valori ordinabili. La libreria standard ha il trait `std::cmp::PartialOrd` per questo. Seguendo il suggerimento del compilatore, limitiamo `T` ai tipi che implementano `PartialOrd` (lo vedremo meglio nella prossima sezione); `i32` e `char` lo implementano entrambi:" },
        { type: "code", code: `fn largest<T: PartialOrd>(list: &[T]) -> &T {
    let mut largest = &list[0];

    for item in list {
        if item > largest {
            largest = item;
        }
    }

    largest
}

fn main() {
    let number_list = vec![34, 50, 25, 100, 65];
    let result = largest(&number_list);
    println!("The largest number is {result}");

    let char_list = vec!['y', 'm', 'a', 'q'];
    let result = largest(&char_list);
    println!("The largest char is {result}");
}`, caption: "Il largest generico, corretto con il trait bound PartialOrd", runnable: true },
        { type: "p", text: "**Nelle definizioni di struct.** Si dichiara il parametro di tipo dopo il nome della struct e lo si usa nei campi:" },
        { type: "code", code: `struct Point<T> {
    x: T,
    y: T,
}

fn main() {
    let integer = Point { x: 5, y: 10 };
    let float = Point { x: 1.0, y: 4.0 };
    println!("{} {}", integer.x, float.y);
}`, caption: "Listing 10-6: Point<T>", runnable: true },
        { type: "p", text: "Con **un solo** parametro `T`, `x` e `y` devono avere **lo stesso** tipo, qualunque esso sia. Assegnare `5` a `x` fissa `T` come intero per quell'istanza, quindi `4.0` per `y` è un errore:" },
        { type: "code", code: `struct Point<T> {
    x: T,
    y: T,
}

fn main() {
    let wont_work = Point { x: 5, y: 4.0 };
}`, compileError: true, caption: "Listing 10-7 — NON compila: error[E0308]: mismatched types — expected integer, found floating-point number" },
        { type: "p", text: "Per permettere tipi diversi servono **più parametri di tipo**:" },
        { type: "code", code: `struct Point<T, U> {
    x: T,
    y: U,
}

fn main() {
    let both_integer = Point { x: 5, y: 10 };
    let both_float = Point { x: 1.0, y: 4.0 };
    let integer_and_float = Point { x: 5, y: 4.0 };
    println!("{} {}", integer_and_float.x, integer_and_float.y);
}`, caption: "Listing 10-8: Point<T, U> generico su due tipi", runnable: true },
        { type: "tip", text: "Puoi usare tutti i parametri generici che vuoi, ma oltre a pochi il codice diventa difficile da leggere: se te ne servono tanti, probabilmente il codice va ristrutturato in pezzi più piccoli." },
        { type: "p", text: "**Nelle definizioni di enum.** Ora le definizioni della libreria standard dovrebbero essere chiare: `Option<T>` è generico su `T` con le varianti `Some(T)` e `None`; `Result<T, E>` è generico su due tipi, con `Ok(T)` ed `Err(E)`. Quando vedi più struct o enum che differiscono solo per il tipo dei valori contenuti, puoi sostituirle con una definizione generica." },
        { type: "code", code: `enum Option<T> {
    Some(T),
    None,
}

enum Result<T, E> {
    Ok(T),
    Err(E),
}`, caption: "Le definizioni (semplificate) di Option e Result" },
        { type: "p", text: "**Nelle definizioni di metodo.** Per implementare metodi su `Point<T>` bisogna dichiarare `T` **subito dopo `impl`**: così Rust sa che il `T` in `Point<T>` è un tipo generico e non un tipo concreto chiamato `T`. Si possono anche scrivere blocchi `impl` solo per un tipo concreto, come `Point<f32>`: in quel caso dopo `impl` non si dichiara nulla." },
        { type: "code", code: `struct Point<T> {
    x: T,
    y: T,
}

impl<T> Point<T> {
    fn x(&self) -> &T {
        &self.x
    }
}

impl Point<f32> {
    fn distance_from_origin(&self) -> f32 {
        (self.x.powi(2) + self.y.powi(2)).sqrt()
    }
}

fn main() {
    let p = Point { x: 5, y: 10 };
    println!("p.x = {}", p.x());

    let q = Point { x: 3.0_f32, y: 4.0_f32 };
    println!("distanza = {}", q.distance_from_origin()); // 5
    // p.distance_from_origin(); // errore: Point<i32> non ha questo metodo
}`, caption: "Listing 10-9 e 10-10: metodi per ogni T e metodi solo per Point<f32>", runnable: true },
        { type: "p", text: "Solo `Point<f32>` ha `distance_from_origin` (usa operazioni disponibili solo per i float); un `Point<i32>` non ha quel metodo. I parametri generici dei metodi, inoltre, possono essere **diversi** da quelli della struct:" },
        { type: "code", code: `struct Point<X1, Y1> {
    x: X1,
    y: Y1,
}

impl<X1, Y1> Point<X1, Y1> {
    fn mixup<X2, Y2>(self, other: Point<X2, Y2>) -> Point<X1, Y2> {
        Point {
            x: self.x,
            y: other.y,
        }
    }
}

fn main() {
    let p1 = Point { x: 5, y: 10.4 };
    let p2 = Point { x: "Hello", y: 'c' };

    let p3 = p1.mixup(p2);

    println!("p3.x = {}, p3.y = {}", p3.x, p3.y);
}`, caption: "Listing 10-11: stampa p3.x = 5, p3.y = c", runnable: true },
        { type: "p", text: "`X1` e `Y1` sono dichiarati dopo `impl` perché appartengono alla definizione della struct; `X2` e `Y2` sono dichiarati dopo `fn mixup` perché riguardano solo quel metodo." },
        { type: "p", text: "**Prestazioni: la monomorfizzazione.** Usare i generici **non rallenta** il programma rispetto ai tipi concreti. Rust esegue la **monomorphization** a compile time: guarda tutti i punti in cui il codice generico viene usato e genera una versione specifica per ogni tipo concreto. Per `Some(5)` e `Some(5.0)` il compilatore produce, concettualmente, qualcosa del genere:" },
        { type: "code", code: `enum Option_i32 {
    Some(i32),
    None,
}

enum Option_f64 {
    Some(f64),
    None,
}

fn main() {
    let integer = Option_i32::Some(5);
    let float = Option_f64::Some(5.0);
}`, caption: "Come appare il codice dopo la monomorfizzazione (nomi illustrativi)", runnable: true },
        { type: "tip", text: "Il risultato a runtime è identico a quello che otterresti duplicando a mano ogni definizione: zero costi aggiuntivi. Il prezzo si paga semmai in tempo di compilazione e dimensione del binario, perché vengono generate più copie del codice." }
      ]
    },
    {
      id: "10.2",
      title: "Comportamento condiviso con i trait",
      blocks: [
        { type: "p", text: "Un **trait** definisce funzionalità che un tipo possiede e può condividere con altri tipi. Serve a definire comportamenti comuni in modo astratto, e con i **trait bound** a specificare che un tipo generico può essere qualunque tipo con un certo comportamento. I trait somigliano a ciò che in altri linguaggi si chiama **interfaccia**, con alcune differenze." },
        { type: "p", text: "**Definire un trait.** Il comportamento di un tipo è l'insieme dei metodi che puoi chiamarci sopra. Un trait raggruppa firme di metodi. Nell'esempio del libro, una libreria `aggregator` vuole mostrare riassunti di articoli (`NewsArticle`) e post social (`SocialPost`):" },
        { type: "code", code: `pub trait Summary {
    fn summarize(&self) -> String;
}`, caption: "Listing 10-12: il trait Summary" },
        { type: "p", text: "Dopo la firma c'è un **punto e virgola** invece del corpo: ogni tipo che implementa il trait deve fornire il proprio comportamento, e il compilatore verifica che la firma sia esattamente quella. Un trait può avere più metodi, uno per riga, ognuno terminato da `;`. Il `pub` permette ad altri crate di usare il trait." },
        { type: "p", text: "**Implementare un trait su un tipo.** Si scrive `impl NomeTrait for NomeTipo` e dentro si forniscono i corpi dei metodi:" },
        { type: "code", code: `pub trait Summary {
    fn summarize(&self) -> String;
}

pub struct NewsArticle {
    pub headline: String,
    pub location: String,
    pub author: String,
    pub content: String,
}

impl Summary for NewsArticle {
    fn summarize(&self) -> String {
        format!("{}, by {} ({})", self.headline, self.author, self.location)
    }
}

pub struct SocialPost {
    pub username: String,
    pub content: String,
    pub reply: bool,
    pub repost: bool,
}

impl Summary for SocialPost {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

fn main() {
    let post = SocialPost {
        username: String::from("horse_ebooks"),
        content: String::from("of course, as you probably already know, people"),
        reply: false,
        repost: false,
    };

    println!("1 new post: {}", post.summarize());
}`, caption: "Listing 10-13 (in un solo file): Summary implementato su due tipi", runnable: true },
        { type: "warn", text: "Per chiamare un metodo di un trait da un altro crate devi portare in scope **anche il trait**, non solo il tipo: `use aggregator::{SocialPost, Summary};`. Senza `Summary` in scope, `post.summarize()` non viene trovato." },
        { type: "p", text: "**La regola dell'orfano (orphan rule).** Puoi implementare un trait su un tipo solo se **il trait o il tipo (o entrambi) sono locali** al tuo crate. Nel crate `aggregator` puoi implementare `Display` (esterno) su `SocialPost` (locale), oppure `Summary` (locale) su `Vec<T>` (esterno). Non puoi implementare un trait esterno su un tipo esterno, per esempio `Display` su `Vec<T>`:" },
        { type: "code", code: `use std::fmt;

impl fmt::Display for Vec<i32> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "vettore")
    }
}

fn main() {}`, compileError: true, caption: "NON compila: error[E0117]: only traits defined in the current crate can be implemented for types defined outside of the crate" },
        { type: "p", text: "Questa restrizione fa parte di una proprietà chiamata **coerenza** (coherence). Garantisce che il codice altrui non possa rompere il tuo e viceversa: senza la regola, due crate potrebbero implementare lo stesso trait per lo stesso tipo e Rust non saprebbe quale implementazione usare." },
        { type: "p", text: "**Implementazioni di default.** Un metodo del trait può avere un corpo predefinito. Implementando il trait puoi tenerlo o sovrascriverlo; un blocco `impl` vuoto usa tutti i default:" },
        { type: "code", code: `pub trait Summary {
    fn summarize(&self) -> String {
        String::from("(Read more...)")
    }
}

pub struct NewsArticle {
    pub headline: String,
}

impl Summary for NewsArticle {} // usa il default

pub struct SocialPost {
    pub username: String,
    pub content: String,
}

impl Summary for SocialPost {
    // sovrascrive il default: stessa sintassi di un metodo senza default
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

fn main() {
    let article = NewsArticle { headline: String::from("Penguins win!") };
    println!("New article available! {}", article.summarize());
}`, caption: "Listing 10-14 (semplificato): stampa New article available! (Read more...)", runnable: true },
        { type: "p", text: "Un'implementazione di default può chiamare **altri metodi dello stesso trait**, anche se questi non hanno un default. Così un trait può offrire molte funzionalità chiedendo agli implementatori di scriverne solo una piccola parte:" },
        { type: "code", code: `pub trait Summary {
    fn summarize_author(&self) -> String;

    fn summarize(&self) -> String {
        format!("(Read more from {}...)", self.summarize_author())
    }
}

pub struct SocialPost {
    pub username: String,
    pub content: String,
}

impl Summary for SocialPost {
    fn summarize_author(&self) -> String {
        format!("@{}", self.username)
    }
}

fn main() {
    let post = SocialPost {
        username: String::from("horse_ebooks"),
        content: String::from("of course, as you probably already know, people"),
    };
    println!("1 new post: {}", post.summarize());
}`, caption: "Stampa: 1 new post: (Read more from @horse_ebooks...)", runnable: true },
        { type: "warn", text: "Non è possibile chiamare l'implementazione di default **dall'interno di un'implementazione che la sovrascrive**: una volta sovrascritto `summarize`, il corpo predefinito non è più raggiungibile per quel tipo." },
        { type: "p", text: "**Trait come parametri: `impl Trait`.** Per scrivere una funzione che accetta qualunque tipo che implementa `Summary`:" },
        { type: "code", code: `pub trait Summary {
    fn summarize(&self) -> String;
}

pub struct SocialPost {
    pub username: String,
    pub content: String,
}

impl Summary for SocialPost {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

pub fn notify(item: &impl Summary) {
    println!("Breaking news! {}", item.summarize());
}

fn main() {
    let post = SocialPost {
        username: String::from("rustlang"),
        content: String::from("Rust 1.98 released"),
    };
    notify(&post);
    // notify(&String::from("ciao")); // errore: String non implementa Summary
}`, caption: "Il parametro accetta qualunque tipo che implementa Summary", runnable: true },
        { type: "p", text: "**Sintassi dei trait bound.** `impl Trait` è **zucchero sintattico** per una forma più lunga, il trait bound, in cui il vincolo si scrive accanto alla dichiarazione del parametro generico, dopo i due punti:" },
        { type: "code", code: `pub fn notify<T: Summary>(item: &T) {
    println!("Breaking news! {}", item.summarize());
}`, caption: "Equivalente a notify(item: &impl Summary)" },
        { type: "p", text: "La differenza diventa importante con più parametri. `fn notify(item1: &impl Summary, item2: &impl Summary)` permette che `item1` e `item2` abbiano **tipi diversi** (purché entrambi implementino `Summary`). Se vuoi **forzare lo stesso tipo**, serve un parametro generico con trait bound:" },
        { type: "code", code: `pub trait Summary {
    fn summarize(&self) -> String;
}

struct A;
struct B;

impl Summary for A {
    fn summarize(&self) -> String { String::from("A") }
}
impl Summary for B {
    fn summarize(&self) -> String { String::from("B") }
}

fn notify_any(item1: &impl Summary, item2: &impl Summary) {
    println!("{} {}", item1.summarize(), item2.summarize());
}

fn notify_same<T: Summary>(item1: &T, item2: &T) {
    println!("{} {}", item1.summarize(), item2.summarize());
}

fn main() {
    notify_any(&A, &B);  // ok: tipi diversi ammessi
    notify_same(&A, &A); // ok: stesso tipo
    notify_same(&A, &B); // ERRORE: T è già A, B non va bene
}`, compileError: true, caption: "NON compila (ultima riga): error[E0308]: mismatched types — con T: Summary entrambi gli argomenti devono avere lo stesso tipo" },
        { type: "p", text: "**Più trait bound con `+`.** Se `item` deve sia essere riassumibile sia stampabile con `{}`, richiedi entrambi i trait: `fn notify(item: &(impl Summary + Display))` oppure `fn notify<T: Summary + Display>(item: &T)`. Nel corpo potrai chiamare `summarize` e usare `{}`." },
        { type: "p", text: "**Clausole `where`.** Con molti generici, ognuno con i suoi bound, la firma diventa illeggibile. La clausola `where` sposta i vincoli dopo la firma:" },
        { type: "code", code: `use std::fmt::{Debug, Display};

// Invece di: fn some_function<T: Display + Clone, U: Clone + Debug>(t: &T, u: &U) -> i32
fn some_function<T, U>(t: &T, u: &U) -> i32
where
    T: Display + Clone,
    U: Clone + Debug,
{
    println!("t = {t}, u = {u:?}");
    42
}

fn main() {
    let n = some_function(&"ciao", &vec![1, 2]);
    println!("{n}");
}`, caption: "Nome, parametri e tipo di ritorno restano vicini e leggibili", runnable: true },
        { type: "p", text: "**Restituire tipi che implementano un trait.** `impl Trait` si può usare anche in posizione di ritorno: la funzione restituisce «un qualche tipo che implementa il trait» senza nominarlo. È utilissimo con closure e iteratori (capitolo 13), i cui tipi sono noti solo al compilatore o lunghissimi da scrivere: potrai dire semplicemente «restituisce qualcosa che implementa `Iterator`»." },
        { type: "code", code: `pub trait Summary {
    fn summarize(&self) -> String;
}

pub struct SocialPost {
    pub username: String,
    pub content: String,
}

impl Summary for SocialPost {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

fn returns_summarizable() -> impl Summary {
    SocialPost {
        username: String::from("horse_ebooks"),
        content: String::from("of course, as you probably already know, people"),
    }
}

fn main() {
    println!("{}", returns_summarizable().summarize());
}`, caption: "Il chiamante sa solo che riceve «qualcosa che implementa Summary»", runnable: true },
        { type: "warn", text: "Con `-> impl Trait` puoi restituire **un solo tipo concreto**. Una funzione che a seconda di un `if` restituisce un `NewsArticle` oppure un `SocialPost` con firma `-> impl Summary` **non compila**, per come `impl Trait` è implementato nel compilatore. Per questo serviranno i trait object (capitolo 18)." },
        { type: "code", code: `pub trait Summary {
    fn summarize(&self) -> String;
}
pub struct NewsArticle;
pub struct SocialPost;
impl Summary for NewsArticle {
    fn summarize(&self) -> String { String::from("news") }
}
impl Summary for SocialPost {
    fn summarize(&self) -> String { String::from("post") }
}

fn returns_summarizable(switch: bool) -> impl Summary {
    if switch {
        NewsArticle
    } else {
        SocialPost
    }
}

fn main() {}`, compileError: true, caption: "NON compila: error[E0308] — `if` and `else` have incompatible types (impl Trait richiede un unico tipo concreto)" },
        { type: "p", text: "**Implementare metodi in modo condizionale.** Un trait bound su un blocco `impl` generico fa sì che i metodi esistano solo per i tipi che soddisfano il vincolo. `Pair<T>` ha sempre `new`, ma `cmp_display` solo se `T` implementa sia `Display` sia `PartialOrd`:" },
        { type: "code", code: `use std::fmt::Display;

struct Pair<T> {
    x: T,
    y: T,
}

impl<T> Pair<T> {
    fn new(x: T, y: T) -> Self {
        Self { x, y }
    }
}

impl<T: Display + PartialOrd> Pair<T> {
    fn cmp_display(&self) {
        if self.x >= self.y {
            println!("The largest member is x = {}", self.x);
        } else {
            println!("The largest member is y = {}", self.y);
        }
    }
}

fn main() {
    let p = Pair::new(3, 7);
    p.cmp_display(); // i32 è Display + PartialOrd

    struct Opaco;
    let _q = Pair::new(Opaco, Opaco); // new esiste sempre...
    // _q.cmp_display(); // ...ma cmp_display no: Opaco non è Display né PartialOrd
}`, caption: "Listing 10-15 (con main): metodi condizionati dai trait bound", runnable: true },
        { type: "p", text: "**Blanket implementation.** Si può anche implementare un trait **per qualunque tipo che implementa un altro trait**. Sono le *blanket implementation*, usatissime nella libreria standard. Per esempio `ToString` è implementato per ogni tipo che implementa `Display`, più o meno così: `impl<T: Display> ToString for T { ... }`. Per questo puoi chiamare `3.to_string()`: gli interi implementano `Display`. Le blanket implementation compaiono nella sezione «Implementors» della documentazione del trait." },
        { type: "code", code: `use std::fmt::Display;

trait Annuncia {
    fn annuncia(&self) -> String;
}

// Blanket implementation: ogni tipo Display riceve gratis Annuncia
impl<T: Display> Annuncia for T {
    fn annuncia(&self) -> String {
        format!(">> {self}")
    }
}

fn main() {
    let s = 3.to_string(); // grazie alla blanket impl di ToString nella std
    println!("{s}");
    println!("{}", 42.annuncia());
    println!("{}", "ciao".annuncia());
}`, caption: "Una blanket implementation fatta in casa, accanto a quella di ToString", runnable: true },
        { type: "tip", text: "Il grande vantaggio dei trait bound: in un linguaggio dinamico, chiamare un metodo che un tipo non ha produce un errore **a runtime**. Rust sposta questi errori **a compile time**, e non deve nemmeno controllare il comportamento a runtime: flessibilità dei generici senza perdere prestazioni." }
      ]
    },
    {
      id: "10.3",
      title: "Validare i riferimenti con i lifetime",
      blocks: [
        { type: "p", text: "I **lifetime** sono un altro tipo di generico. Invece di garantire che un tipo abbia un certo comportamento, garantiscono che i **riferimenti restino validi** per tutto il tempo in cui servono. Ogni riferimento in Rust ha un lifetime, cioè l'ambito (scope) in cui è valido. Quasi sempre è implicito e dedotto, come i tipi; va annotato solo quando le durate dei riferimenti potrebbero essere collegate in più modi diversi." },
        { type: "p", text: "**Riferimenti pendenti (dangling references).** Lo scopo principale dei lifetime è impedirli: un riferimento pendente punterebbe a dati diversi da quelli voluti. Ecco un tentativo:" },
        { type: "code", code: `fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("r: {r}");
}`, compileError: true, caption: "Listing 10-16 — NON compila: error[E0597]: `x` does not live long enough" },
        { type: "p", text: "`x` esce dallo scope alla fine del blocco interno, ma `r` viene usato dopo: punterebbe a memoria già liberata. (Dichiarare `let r;` senza valore non contraddice l'assenza di null: usare `r` prima di assegnarlo è un errore di compilazione.) Come se ne accorge Rust? Con il **borrow checker**, che confronta gli scope per decidere se tutti i prestiti sono validi:" },
        { type: "code", code: `fn main() {
    let r;                // ---------+-- 'a
                          //          |
    {                     //          |
        let x = 5;        // -+-- 'b  |
        r = &x;           //  |       |
    }                     // -+       |
                          //          |
    println!("r: {r}");   //          |
}                         // ---------+`, caption: "Listing 10-17: 'b (vita di x) è più corto di 'a (vita di r) → rifiutato" },
        { type: "p", text: "`r` ha lifetime `'a` ma si riferisce a memoria con lifetime `'b`, più breve: **il soggetto del riferimento non vive quanto il riferimento**. La versione corretta inverte la situazione: il dato vive più a lungo del riferimento." },
        { type: "code", code: `fn main() {
    let x = 5;            // ----------+-- 'b
                          //           |
    let r = &x;           // --+-- 'a  |
                          //   |       |
    println!("r: {r}");   //   |       |
                          // --+       |
}                         // ----------+`, caption: "Listing 10-18: valido, perché 'b è più lungo di 'a", runnable: true },
        { type: "p", text: "**Lifetime generici nelle funzioni.** Vogliamo una funzione `longest` che restituisca la più lunga di due string slice (prende `&str` per non acquisire l'ownership dei parametri). La versione ingenua non compila:" },
        { type: "code", code: `fn longest(x: &str, y: &str) -> &str {
    if x.len() > y.len() { x } else { y }
}

fn main() {
    let string1 = String::from("abcd");
    let string2 = "xyz";
    let result = longest(string1.as_str(), string2);
    println!("The longest string is {result}");
}`, compileError: true, caption: "Listing 10-20 — NON compila: error[E0106]: missing lifetime specifier — this function's return type contains a borrowed value, but the signature does not say whether it is borrowed from `x` or `y`" },
        { type: "p", text: "Il compilatore non sa se il riferimento restituito proviene da `x` o da `y` (e nemmeno noi: dipende dall'`if` a runtime). Non conosce i lifetime concreti degli argomenti, quindi non può verificare che il risultato sarà sempre valido. Dobbiamo descrivere **la relazione** tra i lifetime." },
        { type: "p", text: "**Sintassi delle annotazioni.** Le annotazioni di lifetime **non cambiano** quanto vive un riferimento: descrivono le relazioni tra i lifetime di più riferimenti. I nomi iniziano con un apostrofo, sono brevi e minuscoli (`'a` è il classico) e si scrivono dopo la `&`, separati da uno spazio dal tipo:" },
        { type: "code", code: `&i32        // un riferimento
&'a i32     // un riferimento con un lifetime esplicito
&'a mut i32 // un riferimento mutabile con un lifetime esplicito`, caption: "Una singola annotazione da sola dice poco: conta la relazione tra più riferimenti" },
        { type: "p", text: "**Nelle firme di funzione.** I parametri di lifetime si dichiarano tra parentesi angolari dopo il nome della funzione, come i parametri di tipo. Vogliamo esprimere: «il riferimento restituito è valido finché lo sono **entrambi** i parametri»:" },
        { type: "code", code: `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}

fn main() {
    let string1 = String::from("abcd");
    let string2 = "xyz";

    let result = longest(string1.as_str(), string2);
    println!("The longest string is {result}");
}`, caption: "Listing 10-21: tutti i riferimenti della firma condividono il lifetime 'a", runnable: true },
        { type: "p", text: "La firma dice: per un certo lifetime `'a`, entrambi i parametri vivono **almeno** quanto `'a`, e anche la slice restituita vivrà almeno quanto `'a`. In pratica, il lifetime del risultato è **il più piccolo** dei lifetime degli argomenti: il lifetime concreto sostituito a `'a` è la parte dello scope di `x` che si sovrappone a quello di `y`." },
        { type: "tip", text: "Le annotazioni vanno nella **firma**, non nel corpo: diventano parte del **contratto** della funzione, come i tipi. Grazie a questo il compilatore può analizzare ogni funzione separatamente e indicare con precisione dove un vincolo è violato, invece di segnalare un errore in un punto lontano dalla causa." },
        { type: "p", text: "Vediamo il vincolo all'opera con lifetime concreti diversi. Questo compila, perché `result` viene usato mentre entrambe le stringhe sono ancora valide:" },
        { type: "code", code: `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}

fn main() {
    let string1 = String::from("long string is long");

    {
        let string2 = String::from("xyz");
        let result = longest(string1.as_str(), string2.as_str());
        println!("The longest string is {result}");
    }
}`, caption: "Listing 10-22: compila e stampa The longest string is long string is long", runnable: true },
        { type: "p", text: "Questo invece no: `result` viene usato **dopo** che `string2` è uscita dallo scope." },
        { type: "code", code: `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}

fn main() {
    let string1 = String::from("long string is long");
    let result;
    {
        let string2 = String::from("xyz");
        result = longest(string1.as_str(), string2.as_str());
    }
    println!("The longest string is {result}");
}`, compileError: true, caption: "Listing 10-23 — NON compila: error[E0597]: `string2` does not live long enough" },
        { type: "warn", text: "Noi umani vediamo che `string1` è più lunga e che quindi `result` punterebbe a `string1`, ancora valida. Ma il compilatore ragiona **sulla firma**: abbiamo dichiarato che il risultato vive quanto il più breve dei due argomenti, quindi deve rifiutare il codice come potenzialmente non valido." },
        { type: "p", text: "**Pensare in termini di relazioni.** Come annotare dipende da cosa fa la funzione. Se `longest` restituisse sempre il primo parametro, `y` non avrebbe bisogno di alcun lifetime, perché non ha relazione con il risultato:" },
        { type: "code", code: `fn longest<'a>(x: &'a str, y: &str) -> &'a str {
    x
}

fn main() {
    let string1 = String::from("abcd");
    let string2 = "efghijklmnopqrstuvwxyz";
    let result = longest(string1.as_str(), string2);
    println!("The longest string is {result}");
}`, caption: "Solo x è legato al valore restituito", runnable: true },
        { type: "p", text: "Quando si restituisce un riferimento, il suo lifetime deve corrispondere a quello di **uno dei parametri**. Se non si riferisce a un parametro, deve riferirsi a un valore creato dentro la funzione, che però viene distrutto alla fine della funzione: sarebbe un riferimento pendente, e **nessuna annotazione** può rimediare." },
        { type: "code", code: `fn longest<'a>(x: &str, y: &str) -> &'a str {
    let result = String::from("really long string");
    result.as_str()
}

fn main() {
    println!("{}", longest("a", "b"));
}`, compileError: true, caption: "NON compila: error[E0515]: cannot return value referencing local variable `result`" },
        { type: "tip", text: "In casi come questo la soluzione migliore è restituire un **tipo posseduto** (`String` invece di `&str`): sarà il chiamante a occuparsi di liberarlo." },
        { type: "p", text: "**Nelle definizioni di struct.** Una struct può contenere riferimenti, ma ogni riferimento nella definizione richiede un'annotazione di lifetime. L'annotazione significa che un'istanza della struct **non può sopravvivere** al riferimento che contiene:" },
        { type: "code", code: `struct ImportantExcerpt<'a> {
    part: &'a str,
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first_sentence = novel.split('.').next().unwrap();
    let i = ImportantExcerpt {
        part: first_sentence,
    };
    println!("{}", i.part);
}`, caption: "Listing 10-24: novel vive più a lungo dell'istanza i, quindi è valido", runnable: true },
        { type: "p", text: "**Lifetime elision.** Perché allora `first_word` del capitolo 4 compilava senza annotazioni, pur prendendo e restituendo riferimenti?" },
        { type: "code", code: `fn first_word(s: &str) -> &str {
    let bytes = s.as_bytes();

    for (i, &item) in bytes.iter().enumerate() {
        if item == b' ' {
            return &s[0..i];
        }
    }

    &s[..]
}

fn main() {
    let my_string = String::from("hello world");
    let word = first_word(&my_string[..]);
    println!("{word}");
}`, caption: "Listing 10-25: nessuna annotazione esplicita necessaria", runnable: true },
        { type: "p", text: "Prima di Rust 1.0 ogni riferimento richiedeva un lifetime esplicito (`fn first_word<'a>(s: &'a str) -> &'a str`). Il team di Rust notò che in certe situazioni prevedibili si scrivevano sempre le stesse annotazioni, e programmò quegli schemi nel compilatore: sono le **regole di elisione dei lifetime**. Non sono regole che devi seguire tu: sono casi che il compilatore riconosce. Non fanno inferenza completa: se dopo averle applicate resta ambiguità, il compilatore **non tira a indovinare** ma dà errore, e tu aggiungi le annotazioni. In futuro potrebbero aggiungersi altri schemi." },
        { type: "p", text: "I lifetime dei parametri si chiamano **input lifetime**, quelli dei valori restituiti **output lifetime**. Le regole sono tre (valgono sia per le `fn` sia per i blocchi `impl`):" },
        { type: "table", head: ["Regola", "Si applica a", "Cosa fa", "Esempio"], rows: [
          ["1", "input", "Ogni parametro che è un riferimento riceve un **proprio** parametro di lifetime", "`fn foo<'a, 'b>(x: &'a i32, y: &'b i32)`"],
          ["2", "output", "Se c'è **esattamente un** input lifetime, viene assegnato a tutti gli output lifetime", "`fn foo<'a>(x: &'a i32) -> &'a i32`"],
          ["3", "output", "Se ci sono più input lifetime ma uno è `&self` o `&mut self` (metodo), il lifetime di `self` va a tutti gli output", "`fn f(&self, s: &str) -> &str` → risultato legato a `self`"]
        ] },
        { type: "p", text: "Facciamo i compilatori. `fn first_word(s: &str) -> &str`: la regola 1 dà `fn first_word<'a>(s: &'a str) -> &str`; c'è un solo input lifetime, quindi la regola 2 dà `-> &'a str`. Tutto risolto, nessuna annotazione necessaria." },
        { type: "p", text: "`fn longest(x: &str, y: &str) -> &str`: la regola 1 dà `fn longest<'a, 'b>(x: &'a str, y: &'b str) -> &str`. La regola 2 non si applica (due input lifetime), la 3 nemmeno (non è un metodo, non c'è `self`). L'output resta senza lifetime → ecco l'errore E0106 del Listing 10-20." },
        { type: "p", text: "**Nei metodi.** I lifetime dei campi della struct vanno sempre dichiarati dopo `impl` e usati dopo il nome del tipo, perché fanno parte del tipo stesso. Nelle firme dei metodi, grazie alle regole di elisione, spesso non serve altro:" },
        { type: "code", code: `struct ImportantExcerpt<'a> {
    part: &'a str,
}

impl<'a> ImportantExcerpt<'a> {
    // regola 1: &self riceve il suo lifetime; nessun riferimento in uscita
    fn level(&self) -> i32 {
        3
    }

    // regole 1 e 3: due input lifetime, ma uno è &self → l'output prende quello di self
    fn announce_and_return_part(&self, announcement: &str) -> &str {
        println!("Attention please: {announcement}");
        self.part
    }
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first_sentence = novel.split('.').next().unwrap();
    let i = ImportantExcerpt {
        part: first_sentence,
    };
    println!("{} {}", i.level(), i.announce_and_return_part("ciao"));
}`, caption: "Metodi su una struct con lifetime: l'elisione fa quasi tutto", runnable: true },
        { type: "p", text: "**Il lifetime `'static`.** È un lifetime speciale: indica che il riferimento **può vivere per tutta la durata del programma**. Tutti i letterali stringa sono `'static`, perché il loro testo è memorizzato direttamente nel binario, sempre disponibile:" },
        { type: "code", code: `fn main() {
    let s: &'static str = "I have a static lifetime.";
    println!("{s}");
}`, caption: "I letterali stringa hanno tipo &'static str", runnable: true },
        { type: "warn", text: "A volte i messaggi d'errore suggeriscono di usare `'static`. Prima di farlo chiediti se il riferimento vive **davvero** per tutto il programma, e se lo vuoi. Quasi sempre quel suggerimento nasce da un tentativo di creare un riferimento pendente o da un disallineamento tra lifetime: la soluzione è correggere quel problema, **non** aggiungere `'static`." },
        { type: "p", text: "**Tutto insieme: generici, trait bound e lifetime.** Poiché i lifetime sono un tipo di generico, `'a` e `T` si dichiarano nella **stessa lista** tra parentesi angolari:" },
        { type: "code", code: `use std::fmt::Display;

fn longest_with_an_announcement<'a, T>(
    x: &'a str,
    y: &'a str,
    ann: T,
) -> &'a str
where
    T: Display,
{
    println!("Announcement! {ann}");
    if x.len() > y.len() { x } else { y }
}

fn main() {
    let string1 = String::from("abcd");
    let string2 = "xyz";

    let result = longest_with_an_announcement(
        string1.as_str(),
        string2,
        "Today is someone's birthday!",
    );
    println!("The longest string is {result}");
}`, caption: "Lifetime 'a, tipo generico T e trait bound Display nella stessa firma", runnable: true },
        { type: "tip", text: "Tutta questa analisi (generici, trait bound, lifetime) avviene **a compile time** e non ha alcun costo a runtime. Esistono scenari di lifetime più avanzati, trattati nel Rust Reference; i trait object arriveranno nel capitolo 18." }
      ]
    }
  ],
  keyPoints: [
    "Un parametro generico si dichiara tra `<>` prima di usarlo: `fn f<T>(...)`, `struct S<T>`, `enum E<T>`, `impl<T> S<T>`.",
    "Con un solo parametro `T`, tutti i campi di tipo `T` devono avere lo stesso tipo concreto; per tipi diversi servono più parametri (`Point<T, U>`).",
    "`impl Point<f32>` definisce metodi solo per quel tipo concreto; i metodi possono avere parametri generici propri, diversi da quelli della struct.",
    "Monomorfizzazione: il compilatore genera una versione concreta per ogni tipo usato, quindi i generici non costano nulla a runtime.",
    "Un trait raggruppa firme di metodi; si implementa con `impl Trait for Tipo`; per usarne i metodi il trait deve essere in scope.",
    "Orphan rule (coerenza): puoi implementare un trait su un tipo solo se almeno uno dei due è locale al tuo crate.",
    "I metodi di default possono chiamare altri metodi del trait; un'implementazione che sovrascrive non può richiamare il default.",
    "`&impl Trait` è zucchero per `<T: Trait>(&T)`; due `impl Trait` ammettono tipi diversi, un unico `T` forza lo stesso tipo.",
    "Bound multipli con `+`; con molti bound usa una clausola `where`.",
    "`-> impl Trait` nasconde il tipo concreto ma può restituire un solo tipo (per tipi diversi: trait object, cap. 18).",
    "Trait bound su `impl` = metodi condizionali; `impl<T: Display> ToString for T` è una blanket implementation.",
    "Le annotazioni di lifetime non allungano né accorciano nulla: descrivono relazioni; il risultato di `longest<'a>` vive quanto il più breve degli argomenti.",
    "Non si può restituire un riferimento a un valore locale: restituisci un tipo posseduto.",
    "Struct con riferimenti richiedono lifetime: l'istanza non può sopravvivere ai dati a cui punta.",
    "Tre regole di elisione: (1) un lifetime per ogni parametro riferimento; (2) un solo input → va all'output; (3) con `&self`/`&mut self` l'output prende il lifetime di self.",
    "`'static` = valido per tutto il programma (es. letterali stringa); non usarlo per «zittire» il compilatore."
  ],
  exercises: [
    {
      title: "Il più piccolo, generico",
      text: "Scrivi `fn smallest<T: PartialOrd>(list: &[T]) -> &T` e provala con `i32`, `f64`, `char` e `&str`. Poi crea una struct `Persona { nome: String, eta: u32 }` e osserva l'errore chiamando `smallest` su un `Vec<Persona>`. Risolvilo con `#[derive(PartialEq, PartialOrd)]` e verifica come vengono confrontati i campi.",
      hint: "Il derive di `PartialOrd` confronta i campi nell'ordine in cui sono dichiarati."
    },
    {
      title: "Un trait con metodo di default",
      text: "Definisci un trait `Forma` con `fn area(&self) -> f64` (obbligatorio) e `fn descrivi(&self) -> String` (default che usa `area`). Implementalo per `Cerchio` e `Rettangolo`, sovrascrivendo `descrivi` solo per uno dei due. Scrivi poi `fn stampa_tutte(a: &impl Forma, b: &impl Forma)` e una versione `fn piu_grande<T: Forma>(a: &T, b: &T) -> f64`: quale accetta un cerchio e un rettangolo insieme, e perché?",
      hint: "Due `impl Forma` sono due parametri generici distinti; un solo `T` forza lo stesso tipo."
    },
    {
      title: "Blanket implementation e metodi condizionali",
      text: "Crea un trait `Urla` con `fn urla(&self) -> String` e fornisci una blanket implementation per ogni `T: Display` che restituisce il testo in maiuscolo con un punto esclamativo. Poi crea `struct Scatola<T>(T)` con un metodo `mostra` disponibile solo quando `T: Debug`. Verifica che `42.urla()` e `\"ciao\".urla()` funzionino.",
      hint: "`impl<T: Display> Urla for T { ... }` e `impl<T: std::fmt::Debug> Scatola<T> { fn mostra(&self) { ... } }`."
    },
    {
      title: "Lifetime: prevedi, poi compila",
      text: "Scrivi `fn prima_parola_piu_lunga<'a>(a: &'a str, b: &'a str) -> &'a str` che restituisce la prima parola (fino al primo spazio) più lunga tra le due stringhe. Poi crea tre varianti di `main` con scope diversi per le stringhe (come i Listing 10-22 e 10-23) e, **prima** di compilare, scrivi in un commento se secondo te passeranno il borrow checker. Infine, aggiungi a una struct `Parser<'a> { input: &'a str }` un metodo `fn prossimo(&mut self) -> Option<&str>` e spiega quale regola di elisione si applica.",
      hint: "Nel metodo si applica la regola 3: l'output prende il lifetime di `&mut self`. Pensa se invece vorresti legarlo a `'a`."
    }
  ],
  quiz: [
    {
      q: "Perché questa funzione non compila?",
      code: "fn largest<T>(list: &[T]) -> &T {\n    let mut largest = &list[0];\n    for item in list {\n        if item > largest {\n            largest = item;\n        }\n    }\n    largest\n}",
      options: [
        "Perché le funzioni generiche non possono restituire riferimenti",
        "error[E0369]: `>` non si può applicare a `&T`, perché non tutti i tipi `T` sono ordinabili: serve il bound `T: PartialOrd`",
        "Perché manca un'annotazione di lifetime",
        "Perché `T` deve essere dichiarato dopo i parametri"
      ],
      answer: 1,
      explain: "Il corpo deve funzionare per qualunque `T`, ma non tutti i tipi supportano il confronto. Il compilatore suggerisce `fn largest<T: std::cmp::PartialOrd>`. L'elisione dei lifetime qui funziona: c'è un solo parametro riferimento (regola 2).",
      section: "10.1"
    },
    {
      q: "Questo codice compila?",
      code: "struct Point<T> {\n    x: T,\n    y: T,\n}\n\nfn main() {\n    let p = Point { x: 5, y: 4.0 };\n}",
      options: [
        "Sì, `T` diventa automaticamente `f64`",
        "No: error[E0308] mismatched types, perché `x` e `y` devono avere lo stesso tipo `T`",
        "Sì, ma con un warning",
        "No, perché le struct non possono essere generiche"
      ],
      answer: 1,
      explain: "Con un unico parametro `T`, assegnare `5` a `x` fissa `T` come intero, e `4.0` per `y` non corrisponde. Per tipi diversi si dichiarano due parametri: `struct Point<T, U> { x: T, y: U }`.",
      section: "10.1"
    },
    {
      q: "Perché in `impl<T> Point<T> { ... }` bisogna scrivere `<T>` subito dopo `impl`?",
      options: [
        "È solo una convenzione di stile, si può omettere",
        "Per dichiarare `T` come parametro generico, così Rust sa che il `T` in `Point<T>` non è un tipo concreto chiamato `T`",
        "Per rendere i metodi pubblici",
        "Per limitare i metodi ai tipi `Copy`"
      ],
      answer: 1,
      explain: "Come per le funzioni, un parametro generico va dichiarato prima dell'uso. Senza `impl<T>`, `Point<T>` farebbe riferimento a un tipo concreto `T`. Per implementare metodi solo su un tipo specifico si scrive invece `impl Point<f32>`, senza dichiarazioni dopo `impl`.",
      section: "10.1"
    },
    {
      q: "Dato `impl Point<f32> { fn distance_from_origin(&self) -> f32 { ... } }`, cosa succede chiamando `distance_from_origin` su un `Point<i32>`?",
      options: [
        "Funziona: `i32` viene convertito in `f32`",
        "Errore di compilazione: il metodo esiste solo per `Point<f32>`",
        "Panic a runtime",
        "Restituisce 0"
      ],
      answer: 1,
      explain: "Un blocco `impl` per un tipo concreto definisce metodi solo per quell'istanziazione. `Point<i32>` ha i metodi di `impl<T> Point<T>` ma non quelli di `impl Point<f32>`.",
      section: "10.1"
    },
    {
      q: "Cosa stampa questo programma?",
      code: "struct Point<X1, Y1> { x: X1, y: Y1 }\n\nimpl<X1, Y1> Point<X1, Y1> {\n    fn mixup<X2, Y2>(self, other: Point<X2, Y2>) -> Point<X1, Y2> {\n        Point { x: self.x, y: other.y }\n    }\n}\n\nfn main() {\n    let p1 = Point { x: 5, y: 10.4 };\n    let p2 = Point { x: \"Hello\", y: 'c' };\n    let p3 = p1.mixup(p2);\n    println!(\"p3.x = {}, p3.y = {}\", p3.x, p3.y);\n}",
      options: [
        "`p3.x = Hello, p3.y = 10.4`",
        "`p3.x = 5, p3.y = c`",
        "`p3.x = 5, p3.y = 10.4`",
        "Non compila: i parametri del metodo devono essere uguali a quelli della struct"
      ],
      answer: 1,
      explain: "`x` viene da `self` (p1, quindi 5) e `y` da `other` (p2, quindi 'c'). I parametri `X2`, `Y2` sono dichiarati sul metodo perché riguardano solo `mixup`: possono essere diversi da quelli della struct.",
      section: "10.1"
    },
    {
      q: "Che cos'è la monomorfizzazione?",
      options: [
        "Un controllo a runtime che verifica il tipo effettivo dei generici",
        "Il processo con cui, a compile time, il compilatore genera una versione concreta del codice generico per ogni tipo con cui è usato",
        "La conversione automatica di tutti i tipi in `i32`",
        "Un'ottimizzazione che rimuove i generici inutilizzati a runtime"
      ],
      answer: 1,
      explain: "Il compilatore fa l'inverso di ciò che abbiamo fatto noi creando la funzione generica: per `Some(5)` e `Some(5.0)` genera di fatto `Option_i32` e `Option_f64`. Per questo i generici non hanno costo a runtime.",
      section: "10.1"
    },
    {
      q: "Nel crate `aggregator` (che definisce il trait `Summary` e la struct `SocialPost`), quale implementazione **non** è permessa?",
      options: [
        "`impl Summary for SocialPost`",
        "`impl std::fmt::Display for SocialPost`",
        "`impl Summary for Vec<String>`",
        "`impl std::fmt::Display for Vec<String>`"
      ],
      answer: 3,
      explain: "Per la **orphan rule** (parte della coerenza) almeno uno tra trait e tipo deve essere locale al crate. `Display` e `Vec` sono entrambi della libreria standard. Senza questa regola due crate potrebbero implementare lo stesso trait per lo stesso tipo e Rust non saprebbe quale usare.",
      section: "10.2"
    },
    {
      q: "Un trait ha `fn summarize_author(&self) -> String;` e `fn summarize(&self) -> String { format!(\"(Read more from {}...)\", self.summarize_author()) }`. Implementando il trait per un tipo, cosa devi scrivere obbligatoriamente?",
      options: [
        "Entrambi i metodi",
        "Solo `summarize_author`; `summarize` ha un default che lo usa",
        "Solo `summarize`",
        "Nessuno dei due: basta `impl Summary for Tipo {}`"
      ],
      answer: 1,
      explain: "I metodi senza corpo sono obbligatori; quelli con un default possono essere omessi. Un default può chiamare altri metodi del trait, anche senza default: così il trait offre molte funzionalità chiedendo poco all'implementatore.",
      section: "10.2"
    },
    {
      q: "Se un tipo sovrascrive un metodo che ha un'implementazione di default, può chiamare il default dall'interno della propria versione?",
      options: [
        "Sì, con `super.summarize()`",
        "Sì, con `Summary::default()`",
        "No, non è possibile chiamare il default da un'implementazione che lo sovrascrive",
        "Sì, ma solo se il trait è `pub`"
      ],
      answer: 2,
      explain: "Il libro lo dice esplicitamente: non è possibile chiamare l'implementazione di default da un'implementazione che sovrascrive quello stesso metodo. Se ti serve logica condivisa, mettila in un altro metodo del trait.",
      section: "10.2"
    },
    {
      q: "Qual è la differenza tra queste due firme?",
      code: "fn notify(item1: &impl Summary, item2: &impl Summary)\nfn notify<T: Summary>(item1: &T, item2: &T)",
      options: [
        "Nessuna: sono identiche",
        "La prima permette che `item1` e `item2` abbiano tipi diversi; la seconda li obbliga ad avere lo stesso tipo",
        "La prima è più lenta a runtime",
        "La seconda accetta anche tipi che non implementano `Summary`"
      ],
      answer: 1,
      explain: "Ogni `impl Trait` in posizione di parametro equivale a un parametro generico anonimo distinto. Con un solo `T`, il tipo concreto dei due argomenti deve coincidere.",
      section: "10.2"
    },
    {
      q: "Come si richiede che `item` implementi sia `Summary` sia `Display`?",
      options: [
        "`fn notify(item: &impl Summary, Display)`",
        "`fn notify(item: &(impl Summary + Display))` oppure `fn notify<T: Summary + Display>(item: &T)`",
        "`fn notify(item: &impl Summary & Display)`",
        "`fn notify(item: &impl Summary | Display)`"
      ],
      answer: 1,
      explain: "Più trait bound si combinano con `+`, sia con `impl Trait` (servono le parentesi dopo `&`) sia nella sintassi con parametro generico. Nel corpo potrai chiamare `summarize` e usare `{}`.",
      section: "10.2"
    },
    {
      q: "A cosa serve una clausola `where`?",
      options: [
        "A filtrare gli elementi di una collezione",
        "A spostare i trait bound dopo la firma, rendendo leggibili funzioni con molti generici e vincoli",
        "A dichiarare i lifetime",
        "A rendere opzionali i trait bound"
      ],
      answer: 1,
      explain: "`fn f<T, U>(t: &T, u: &U) -> i32 where T: Display + Clone, U: Clone + Debug` è equivalente alla forma con i bound tra `<>`, ma tiene vicini nome, parametri e tipo di ritorno.",
      section: "10.2"
    },
    {
      q: "Questa funzione compila?",
      code: "fn returns_summarizable(switch: bool) -> impl Summary {\n    if switch {\n        NewsArticle { /* ... */ }\n    } else {\n        SocialPost { /* ... */ }\n    }\n}",
      options: [
        "Sì, entrambi implementano `Summary`",
        "No: con `-> impl Trait` la funzione deve restituire un solo tipo concreto",
        "Sì, ma solo in edition 2024",
        "No, perché `impl Trait` non si può usare come tipo di ritorno"
      ],
      answer: 1,
      explain: "`impl Trait` in ritorno nasconde il tipo concreto al chiamante, ma quel tipo deve essere unico. Restituire tipi diversi a seconda del ramo non è permesso per come è implementato `impl Trait`; servono i trait object (`Box<dyn Summary>`), capitolo 18.",
      section: "10.2"
    },
    {
      q: "Perché `impl Trait` in posizione di ritorno è particolarmente utile con closure e iteratori?",
      options: [
        "Perché li rende più veloci",
        "Perché i loro tipi sono noti solo al compilatore o molto lunghi da scrivere",
        "Perché closure e iteratori non hanno un tipo",
        "Perché permette di restituire più tipi diversi"
      ],
      answer: 1,
      explain: "Closure e iteratori generano tipi che non puoi nominare o che sono lunghissimi. Con `-> impl Iterator<Item = u32>` dici solo quale comportamento ha il valore restituito, senza scriverne il tipo.",
      section: "10.2"
    },
    {
      q: "Con `impl<T> Pair<T> { fn new(...) }` e `impl<T: Display + PartialOrd> Pair<T> { fn cmp_display(&self) }`, quali metodi ha `Pair<Vec<i32>>`?",
      options: [
        "Sia `new` sia `cmp_display`",
        "Solo `new`, perché `Vec<i32>` non implementa `Display`",
        "Solo `cmp_display`",
        "Nessuno"
      ],
      answer: 1,
      explain: "Il secondo blocco `impl` ha un trait bound: i suoi metodi esistono solo se `T` soddisfa **entrambi** i vincoli. `Vec<i32>` implementa `PartialOrd` ma non `Display`, quindi `cmp_display` non è disponibile.",
      section: "10.2"
    },
    {
      q: "Perché si può scrivere `3.to_string()`?",
      options: [
        "Perché ogni tipo ha automaticamente un metodo `to_string`",
        "Perché la libreria standard ha una blanket implementation `impl<T: Display> ToString for T`, e gli interi implementano `Display`",
        "Perché `to_string` è una macro",
        "Perché gli interi sono `Copy`"
      ],
      answer: 1,
      explain: "Una **blanket implementation** implementa un trait per tutti i tipi che soddisfano un bound. Ogni tipo `Display` riceve gratis `ToString`. Le blanket impl compaiono nella sezione «Implementors» della documentazione del trait.",
      section: "10.2"
    },
    {
      q: "Che effetto hanno le annotazioni di lifetime come `'a` sulla durata dei valori?",
      options: [
        "Allungano la vita dei valori fino alla fine di `'a`",
        "Nessuno: descrivono le relazioni tra i lifetime dei riferimenti, e il borrow checker rifiuta il codice che non le rispetta",
        "Spostano i valori sullo heap",
        "Rendono i riferimenti mutabili"
      ],
      answer: 1,
      explain: "Le annotazioni non cambiano quanto vive alcun valore. Fanno parte del contratto della firma: dicono, per esempio, che il risultato vive almeno quanto `'a`, e il borrow checker verifica che chi chiama rispetti questi vincoli.",
      section: "10.3"
    },
    {
      q: "Perché `fn longest(x: &str, y: &str) -> &str` non compila?",
      options: [
        "Perché `&str` non può essere restituito",
        "error[E0106]: dopo le regole di elisione il lifetime dell'output resta indeterminato: ci sono due input lifetime e nessun `self`",
        "Perché `x` e `y` devono essere `String`",
        "Perché manca `mut`"
      ],
      answer: 1,
      explain: "La regola 1 assegna `'a` a `x` e `'b` a `y`. La regola 2 non si applica (più di un input lifetime), la 3 nemmeno (non è un metodo). Il compilatore non indovina: serve `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str`.",
      section: "10.3"
    },
    {
      q: "Con `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str`, per quanto tempo è valido il riferimento restituito?",
      options: [
        "Per tutto il programma",
        "Quanto il più lungo dei due argomenti",
        "Quanto il più breve dei due argomenti (la parte di scope in cui entrambi sono validi)",
        "Solo fino alla fine della funzione"
      ],
      answer: 2,
      explain: "Il lifetime concreto sostituito a `'a` è la sovrapposizione degli scope di `x` e `y`, cioè il più piccolo dei due. Per questo il Listing 10-23 non compila: `result` è usato dopo che `string2` è stata distrutta, anche se in realtà punterebbe a `string1`.",
      section: "10.3"
    },
    {
      q: "Questo codice compila?",
      code: "fn longest<'a>(x: &str, y: &str) -> &'a str {\n    let result = String::from(\"really long string\");\n    result.as_str()\n}",
      options: [
        "Sì, perché il lifetime `'a` è dichiarato",
        "No: error[E0515], restituisce un riferimento a una variabile locale che viene distrutta alla fine della funzione",
        "Sì, se si aggiunge `'static`",
        "No, perché mancano i lifetime su `x` e `y`"
      ],
      answer: 1,
      explain: "Nessuna annotazione può salvare un riferimento a un valore creato nella funzione: sarebbe pendente. La soluzione è restituire un tipo posseduto (`String`), lasciando al chiamante la responsabilità di liberarlo.",
      section: "10.3"
    },
    {
      q: "Cosa significa `struct ImportantExcerpt<'a> { part: &'a str }`?",
      options: [
        "Che `part` viene copiato dentro la struct",
        "Che un'istanza di `ImportantExcerpt` non può sopravvivere al riferimento contenuto in `part`",
        "Che la struct vive per tutto il programma",
        "Che `part` è mutabile"
      ],
      answer: 1,
      explain: "Ogni riferimento nella definizione di una struct richiede un lifetime. L'annotazione lega la vita dell'istanza a quella dei dati puntati: il borrow checker impedirà di usare la struct dopo che i dati sono stati distrutti.",
      section: "10.3"
    },
    {
      q: "Quale regola di elisione permette di scrivere `fn announce_and_return_part(&self, announcement: &str) -> &str` senza annotazioni?",
      options: [
        "Solo la regola 2: c'è un solo input lifetime",
        "Le regole 1 e 3: ogni riferimento riceve un lifetime e, essendoci `&self`, l'output prende il lifetime di `self`",
        "Nessuna: serve un'annotazione esplicita",
        "La regola dello `'static` implicito"
      ],
      answer: 1,
      explain: "La regola 1 dà lifetime distinti a `&self` e `announcement`. La regola 2 non si applica (sono due), ma la 3 sì: in un metodo con `&self`/`&mut self` gli output ricevono il lifetime di `self`.",
      section: "10.3"
    },
    {
      q: "Il compilatore suggerisce di aggiungere `'static` a un riferimento. Qual è l'approccio corretto secondo il libro?",
      options: [
        "Aggiungerlo sempre: risolve l'errore",
        "Chiedersi se il riferimento vive davvero per tutto il programma; di solito il problema è un riferimento pendente o un disallineamento di lifetime da correggere",
        "Convertire tutto in `String`",
        "Usare `unsafe`"
      ],
      answer: 1,
      explain: "`'static` significa «valido per tutta la durata del programma» (come i letterali stringa, memorizzati nel binario). Usarlo per far tacere il compilatore nasconde il vero problema, che va risolto alla radice.",
      section: "10.3"
    },
    {
      q: "In `fn longest_with_an_announcement<'a, T>(x: &'a str, y: &'a str, ann: T) -> &'a str where T: Display`, cosa è corretto? (scegli tutte le risposte giuste)",
      options: [
        "Lifetime e parametri di tipo si dichiarano nella stessa lista tra `<>`",
        "Il bound `Display` serve perché `ann` viene stampato con `{}`",
        "`'a` deve essere dichiarato dopo `T`",
        "Il valore restituito vive quanto il più breve tra `x` e `y`"
      ],
      answer: [0, 1, 3],
      multi: true,
      explain: "I lifetime sono un tipo di generico, quindi stanno nella stessa lista (i lifetime si scrivono **prima** dei tipi: `<'a, T>`, non dopo). `Display` è necessario per `{}`. Il risultato è legato a `'a`, che corrisponde alla sovrapposizione degli scope di `x` e `y`.",
      section: "10.3"
    }
  ]
});
