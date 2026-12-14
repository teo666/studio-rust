(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch07",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Quando un programma cresce bisogna organizzarlo. Il **sistema dei moduli** di Rust comprende **package** (funzionalità di Cargo per compilare, testare e condividere crate), **crate** (un albero di moduli che produce una libreria o un eseguibile), **moduli** e `use` (organizzazione, scope e privacy) e **path** (il modo di nominare un elemento). Il capitolo spiega come dichiarare moduli, come la privacy è il comportamento di default, come rendere pubblici elementi con `pub`, come accorciare i path con `use`, e come spostare i moduli in file separati.",
  sections: [
    {
      id: "7.1",
      title: "Package e crate",
      blocks: [
        { type: "p", text: "Finora i nostri programmi stavano in un solo modulo e in un solo file. Man mano che un progetto cresce conviene dividerlo in **moduli** e poi in più **file**; un package può contenere più crate binari e al massimo un crate libreria, e parti del codice possono diventare crate separati usati come dipendenze esterne (per progetti molto grandi Cargo offre i *workspace*, capitolo 14). Il sistema dei moduli permette anche di **incapsulare** i dettagli implementativi: chi usa il tuo codice passa dall'interfaccia pubblica senza dover sapere come funziona dentro." },
        { type: "table", head: ["Concetto", "Cos'è"], rows: [
          ["Package", "funzionalità di Cargo che permette di compilare, testare e condividere crate; ha un `Cargo.toml`"],
          ["Crate", "un albero di moduli che produce una libreria o un eseguibile"],
          ["Moduli e `use`", "controllano organizzazione, scope e privacy dei path"],
          ["Path", "il modo di nominare un elemento: struct, funzione, modulo…"]
        ] },
        { type: "p", text: "Un **crate** è la più piccola quantità di codice che il compilatore considera alla volta. Anche se lanci `rustc` su un singolo file, quel file è un crate. Un crate può contenere moduli, eventualmente definiti in altri file compilati insieme al crate." },
        { type: "list", items: [
          "**Crate binario**: un programma compilabile in un eseguibile (una CLI, un server). Deve avere una funzione `main`. Tutti i crate scritti finora erano binari.",
          "**Crate libreria**: non ha `main` e non produce un eseguibile; definisce funzionalità da condividere tra più progetti (es. il crate `rand` del capitolo 2). Quando i Rustacean dicono «crate» di solito intendono un crate libreria, come sinonimo di «libreria»."
        ] },
        { type: "p", text: "La **crate root** è il file sorgente da cui parte il compilatore e che forma il **modulo radice** del crate. Un **package** è un insieme di uno o più crate che fornisce un insieme di funzionalità, descritto da un file `Cargo.toml`. Cargo stesso è un package: contiene il crate binario dello strumento da riga di comando e un crate libreria da cui il binario dipende." },
        { type: "warn", text: "Regole del package: può contenere **quanti crate binari vuoi**, ma **al massimo un crate libreria**; e deve contenere **almeno un crate** (libreria o binario)." },
        { type: "code", code: `$ cargo new my-project
     Created binary (application) \`my-project\` package
$ ls my-project
Cargo.toml
src
$ ls my-project/src
main.rs`, caption: "Cosa crea cargo new" },
        { type: "p", text: "Nel `Cargo.toml` non c'è menzione di `src/main.rs`: Cargo segue delle **convenzioni**. `src/main.rs` è la crate root di un crate binario con lo stesso nome del package; se esiste `src/lib.rs`, il package contiene un crate libreria con lo stesso nome del package e quella è la sua crate root. Cargo passa le crate root a `rustc` per compilare." },
        { type: "list", items: [
          "Solo `src/main.rs` → un crate binario chiamato come il package.",
          "`src/main.rs` + `src/lib.rs` → due crate, un binario e una libreria, entrambi con il nome del package.",
          "File in `src/bin/` → ogni file è un **crate binario separato**."
        ] },
        { type: "tip", text: "Per creare un package con un crate libreria si usa `cargo new nome --lib`: viene generato `src/lib.rs` invece di `src/main.rs`." }
      ]
    },
    {
      id: "7.2",
      title: "Controllare scope e privacy con i moduli",
      blocks: [
        { type: "p", text: "**Promemoria rapido sui moduli** (il libro lo chiama *cheat sheet*), da rileggere quando hai un dubbio:" },
        { type: "list", items: [
          "**Si parte dalla crate root**: il compilatore cerca il codice prima in `src/lib.rs` (libreria) o `src/main.rs` (binario).",
          "**Dichiarare moduli**: nella crate root, `mod garden;` dichiara un modulo il cui codice il compilatore cerca: inline tra graffe al posto del `;`, in `src/garden.rs`, oppure in `src/garden/mod.rs`.",
          "**Dichiarare sottomoduli**: in un file diverso dalla crate root, ad es. `mod vegetables;` in `src/garden.rs`; il codice si cerca inline, in `src/garden/vegetables.rs` o in `src/garden/vegetables/mod.rs`.",
          "**Path**: una volta che un modulo fa parte del crate, si può riferire il suo codice da qualunque punto del crate (privacy permettendo), es. `crate::garden::vegetables::Asparagus`.",
          "**Privato vs pubblico**: il codice di un modulo è privato rispetto ai moduli genitori per default. `pub mod` rende pubblico il modulo; `pub` davanti agli elementi li rende pubblici.",
          "**`use`**: crea scorciatoie nello scope: dopo `use crate::garden::vegetables::Asparagus;` basta scrivere `Asparagus`."
        ] },
        { type: "code", code: `backyard
├── Cargo.lock
├── Cargo.toml
└── src
    ├── garden
    │   └── vegetables.rs
    ├── garden.rs
    └── main.rs

// src/main.rs
use crate::garden::vegetables::Asparagus;

pub mod garden;

fn main() {
    let plant = Asparagus {};
    println!("I'm growing {plant:?}!");
}

// src/garden.rs
pub mod vegetables;

// src/garden/vegetables.rs
#[derive(Debug)]
pub struct Asparagus {}`, caption: "Il crate binario backyard: più file (non eseguibile qui)" },
        { type: "p", text: "**Raggruppare codice correlato in moduli.** I moduli organizzano il codice di un crate per leggibilità e riuso, e controllano la **privacy**: gli elementi privati sono dettagli implementativi non disponibili all'esterno. Il libro modella un ristorante (`cargo new restaurant --lib`) diviso in *front of house* (dove stanno i clienti: accoglienza, sala, cassa) e *back of house* (cucina, lavaggio, amministrazione)." },
        { type: "code", code: `mod front_of_house {
    mod hosting {
        fn add_to_waitlist() {}

        fn seat_at_table() {}
    }

    mod serving {
        fn take_order() {}

        fn serve_order() {}

        fn take_payment() {}
    }
}`, caption: "src/lib.rs: moduli annidati con mod" },
        { type: "p", text: "Un modulo si definisce con `mod` seguito dal nome e dal corpo tra graffe. I moduli possono contenere altri moduli e definizioni di altri elementi: struct, enum, costanti, trait, funzioni. Raggruppando le definizioni e dando un nome al motivo per cui sono collegate, chi legge il codice lo naviga per gruppi, e chi aggiunge funzionalità sa dove metterle." },
        { type: "code", code: `crate
 └── front_of_house
     ├── hosting
     │   ├── add_to_waitlist
     │   └── seat_at_table
     └── serving
         ├── take_order
         ├── serve_order
         └── take_payment`, caption: "L'albero dei moduli (module tree)" },
        { type: "p", text: "`src/main.rs` e `src/lib.rs` si chiamano crate root perché il loro contenuto forma un modulo implicito chiamato **`crate`** alla radice dell'**albero dei moduli**. Terminologia: `hosting` è **figlio** (child) di `front_of_house`, che ne è il **genitore** (parent); `hosting` e `serving` sono **fratelli** (siblings), definiti nello stesso modulo. L'albero ricorda quello delle directory del filesystem, e infatti serve un modo per trovare i moduli: i path." }
      ]
    },
    {
      id: "7.3",
      title: "Path per riferirsi a un elemento nell'albero dei moduli",
      blocks: [
        { type: "p", text: "Per dire a Rust dove trovare un elemento si usa un **path**, come nel filesystem. Ha due forme, entrambe con identificatori separati da `::`:" },
        { type: "list", items: [
          "**Path assoluto**: parte dalla crate root. Per codice di un crate esterno inizia col nome del crate; per il crate corrente inizia con la parola `crate`.",
          "**Path relativo**: parte dal modulo corrente e usa `self`, `super` o un identificatore del modulo corrente."
        ] },
        { type: "code", code: `mod front_of_house {
    mod hosting {
        fn add_to_waitlist() {}
    }
}

pub fn eat_at_restaurant() {
    // Path assoluto
    crate::front_of_house::hosting::add_to_waitlist();

    // Path relativo
    front_of_house::hosting::add_to_waitlist();
}`, compileError: true, caption: "NON compila: error[E0603]: module `hosting` is private" },
        { type: "p", text: "I path sono corretti, ma Rust non ci lascia usarli: **in Rust tutti gli elementi (funzioni, metodi, struct, enum, moduli, costanti) sono privati rispetto ai moduli genitori per default**. Gli elementi di un modulo genitore non possono usare gli elementi privati dei moduli figli, ma gli elementi dei moduli figli possono usare gli elementi dei loro antenati: i figli nascondono i loro dettagli ma vedono il contesto in cui sono definiti. Come il retro di un ristorante: privato per i clienti, ma chi lo gestisce vede tutto il ristorante." },
        { type: "p", text: "**Esporre i path con pub.** Rendere pubblico il modulo (`pub mod hosting`) non basta: si ottiene `error[E0603]: function add_to_waitlist is private`. **`pub` su un modulo permette solo ai moduli antenati di riferirsi al modulo, non di accedere al suo contenuto**: bisogna rendere pubblici anche gli elementi interni." },
        { type: "code", code: `mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {
            println!("aggiunto alla lista d'attesa");
        }
    }
}

pub fn eat_at_restaurant() {
    // Path assoluto
    crate::front_of_house::hosting::add_to_waitlist();

    // Path relativo
    front_of_house::hosting::add_to_waitlist();
}

fn main() {
    eat_at_restaurant();
}`, caption: "pub mod + pub fn: ora compila", runnable: true },
        { type: "p", text: "Perché funziona? Nel path assoluto: `front_of_house` non è pubblico, ma è definito nello stesso modulo di `eat_at_restaurant` (sono fratelli), quindi è accessibile; `hosting` è `pub` e possiamo accedere al suo genitore; `add_to_waitlist` è `pub` e possiamo accedere al suo genitore. Il path relativo segue la stessa logica, partendo da `front_of_house` invece che dalla radice." },
        { type: "tip", text: "Assoluto o relativo? Dipende da come pensi di spostare il codice. Se sposti definizione e chiamata *insieme*, il path relativo resta valido; se le sposti *separatamente*, resta valido quello assoluto. Il libro in generale preferisce i **path assoluti**, perché è più probabile spostare definizioni e chiamate indipendentemente." },
        { type: "p", text: "**Package con binario e libreria: buone pratiche.** Se un package ha sia `src/main.rs` sia `src/lib.rs`, di solito il binario contiene solo il codice necessario per avviare l'eseguibile e chiama il codice della libreria. L'albero dei moduli va definito in `src/lib.rs`; il binario usa gli elementi pubblici con path che iniziano con il **nome del package**, esattamente come farebbe un crate esterno. Così sei sia autore sia cliente della tua API, e questo aiuta a progettarla bene. La tua API pubblica è il contratto con chi usa il crate (vedi le Rust API Guidelines)." },
        { type: "p", text: "**Path relativi con super.** `super` all'inizio di un path parte dal **modulo genitore**, come `..` nel filesystem. È utile quando un modulo è strettamente legato al genitore ma il genitore potrebbe essere spostato altrove un giorno." },
        { type: "code", code: `fn deliver_order() {
    println!("ordine consegnato");
}

mod back_of_house {
    pub fn fix_incorrect_order() {
        cook_order();
        super::deliver_order(); // sale al genitore (qui: crate)
    }

    fn cook_order() {
        println!("ordine cucinato");
    }
}

fn main() {
    back_of_house::fix_incorrect_order();
}`, caption: "super:: per riferirsi al modulo genitore", runnable: true },
        { type: "p", text: "**Struct ed enum pubblici.** `pub` davanti a una **struct** la rende pubblica, ma **i suoi campi restano privati**: ogni campo va reso pubblico caso per caso. Se una struct ha campi privati, serve una funzione associata pubblica che costruisca un'istanza, altrimenti dall'esterno non si potrebbe crearla (non si può dare un valore ai campi privati)." },
        { type: "code", code: `mod back_of_house {
    pub struct Breakfast {
        pub toast: String,
        seasonal_fruit: String,
    }

    impl Breakfast {
        pub fn summer(toast: &str) -> Breakfast {
            Breakfast {
                toast: String::from(toast),
                seasonal_fruit: String::from("peaches"),
            }
        }
    }

    pub enum Appetizer {
        Soup,
        Salad,
    }
}

pub fn eat_at_restaurant() {
    // Colazione estiva con pane di segale
    let mut meal = back_of_house::Breakfast::summer("Rye");
    // Cambiamo idea sul pane
    meal.toast = String::from("Wheat");
    println!("I'd like {} toast please", meal.toast);

    // Questa riga NON compilerebbe: seasonal_fruit è privato
    // meal.seasonal_fruit = String::from("blueberries");

    // Enum pubblico: tutte le varianti sono pubbliche
    let order1 = back_of_house::Appetizer::Soup;
    let order2 = back_of_house::Appetizer::Salad;
}

fn main() {
    eat_at_restaurant();
}`, caption: "Campi di struct privati per default, varianti di enum pubbliche", runnable: true },
        { type: "p", text: "Al contrario, **se rendi pubblico un enum, tutte le sue varianti sono pubbliche**: basta `pub` prima di `enum`. Il motivo: un enum con varianti private servirebbe a poco, e annotare ogni variante sarebbe noioso; le struct invece sono spesso utili anche con campi privati, quindi seguono la regola generale «tutto privato salvo `pub`»." },
        { type: "warn", text: "Errore frequente: rendere `pub struct` e aspettarsi di poter leggere o assegnare i campi dall'esterno, o di poter scrivere `Breakfast { toast: ..., seasonal_fruit: ... }` fuori dal modulo. Con anche un solo campo privato, l'istanza va costruita tramite una funzione pubblica del modulo." }
      ]
    },
    {
      id: "7.4",
      title: "Portare path nello scope con use",
      blocks: [
        { type: "p", text: "Riscrivere ogni volta `front_of_house::hosting::` è scomodo. Con `use` si crea **una volta** una scorciatoia e poi si usa il nome breve in tutto lo scope. È simile a creare un **link simbolico** nel filesystem; i path importati con `use` sono comunque soggetti ai controlli di privacy." },
        { type: "code", code: `mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {
            println!("in lista!");
        }
    }
}

use crate::front_of_house::hosting;

pub fn eat_at_restaurant() {
    hosting::add_to_waitlist();
}

fn main() {
    eat_at_restaurant();
}`, caption: "use porta il modulo hosting nello scope della crate root", runnable: true },
        { type: "warn", text: "`use` crea la scorciatoia **solo nello scope in cui compare**. Se sposti `eat_at_restaurant` in un modulo figlio `mod customer { ... }`, dentro quel modulo `hosting` non è definito: `error[E0433]: cannot find module or crate hosting in this scope`, più un avviso di import inutilizzato. Soluzione: sposta il `use` dentro `customer`, oppure usa `super::hosting` dal modulo figlio." },
        { type: "code", code: `mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {}
    }
}

use crate::front_of_house::hosting;

mod customer {
    pub fn eat_at_restaurant() {
        hosting::add_to_waitlist();
    }
}

fn main() {}`, compileError: true, caption: "NON compila: error[E0433] — lo use della radice non vale dentro mod customer" },
        { type: "p", text: "**Path `use` idiomatici.** Per le **funzioni** è idiomatico importare il **modulo genitore** e chiamare `hosting::add_to_waitlist()`: così è chiaro che la funzione non è definita localmente, pur riducendo la ripetizione. Importare direttamente `use crate::front_of_house::hosting::add_to_waitlist;` funziona ma rende poco chiaro dove sia definita. Per **struct, enum e altri elementi** invece è idiomatico specificare il **path completo**, es. `use std::collections::HashMap;`. Non c'è una ragione forte: è la convenzione che si è affermata." },
        { type: "code", code: `use std::collections::HashMap;

fn main() {
    let mut map = HashMap::new();
    map.insert(1, 2);
    println!("{map:?}");
}`, caption: "Idiomatico: path completo per i tipi", runnable: true },
        { type: "p", text: "L'eccezione: due elementi con **lo stesso nome** non possono stare nello stesso scope. In quel caso si importano i moduli genitori (`fmt::Result` e `io::Result`) oppure si rinomina con **`as`**, dando un alias locale. Entrambe le soluzioni sono considerate idiomatiche." },
        { type: "code", code: `use std::fmt;
use std::io;
use std::io::Result as IoResult;

fn function1() -> fmt::Result {
    Ok(())
}

fn function2() -> io::Result<()> {
    Ok(())
}

fn function3() -> IoResult<()> {
    Ok(())
}

fn main() {
    println!("{:?} {:?} {:?}", function1(), function2().is_ok(), function3().is_ok());
}`, caption: "Due Result omonimi: moduli genitori oppure alias con as", runnable: true },
        { type: "p", text: "**Riesportare con pub use.** Un nome importato con `use` è **privato** nello scope in cui è stato importato. Con `pub use` lo si **riesporta**: il codice esterno può usarlo come se fosse definito lì. Nel ristorante, con `pub use crate::front_of_house::hosting;` nella radice, il codice esterno può chiamare `restaurant::hosting::add_to_waitlist()` invece di `restaurant::front_of_house::hosting::add_to_waitlist()` (che richiederebbe anche `front_of_house` pubblico). È utile quando la struttura interna del codice è diversa da come gli utenti pensano al dominio: i clienti non ragionano in termini di «front of house» e «back of house»." },
        { type: "p", text: "**Usare package esterni.** Per usare `rand` (capitolo 2) si aggiunge al `Cargo.toml` la riga `rand = \"0.10.1\"`: Cargo scarica il package e le sue dipendenze da crates.io. Poi si porta nello scope con un `use` che inizia col nome del crate, ad es. `use rand::prelude::*;` per poter chiamare `rand::rng().random_range(1..=100)`. Anche la libreria standard `std` è un crate esterno al package, ma viene distribuita con Rust, quindi non va aggiunta al `Cargo.toml`; serve però `use` con un path assoluto che inizia con `std`, es. `use std::collections::HashMap;`." },
        { type: "p", text: "**Path annidati.** Per importare più elementi con lo stesso prefisso si scrive il prefisso comune, `::`, e tra graffe le parti che differiscono. Se uno dei path è il prefisso stesso, si usa `self` nella lista." },
        { type: "code", code: `// Queste due righe...
use std::cmp::Ordering;
use std::io;
// ...diventano:
use std::{cmp::Ordering, io};

// Queste due righe...
use std::io;
use std::io::Write;
// ...diventano (self = il prefisso stesso, cioè std::io):
use std::io::{self, Write};`, caption: "Path annidati: prima e dopo" },
        { type: "code", code: `use std::cmp::Ordering;
use std::io::{self, Write};

fn main() {
    let a = 3;
    match a.cmp(&5) {
        Ordering::Less => println!("minore"),
        Ordering::Greater => println!("maggiore"),
        Ordering::Equal => println!("uguale"),
    }

    // io (grazie a self) e il trait Write sono entrambi nello scope
    let mut out = io::stdout();
    writeln!(out, "scritto tramite il trait Write").unwrap();
}`, caption: "Un programma che usa std::io::{self, Write}", runnable: true },
        { type: "tip", text: "Un path annidato si può usare a qualunque livello del path, e riduce molto il numero di righe `use` nei programmi grandi." },
        { type: "p", text: "**L'operatore glob.** `use std::collections::*;` porta nello scope **tutti gli elementi pubblici** di quel path. Attenzione: rende più difficile capire quali nomi sono nello scope e dove sono definiti, e se la dipendenza aggiunge una definizione con lo stesso nome di una tua, all'aggiornamento potresti avere errori di compilazione. Si usa spesso nei test, per portare tutto ciò che si testa nel modulo `tests` (capitolo 11), e nel cosiddetto *prelude pattern*." }
      ]
    },
    {
      id: "7.5",
      title: "Separare i moduli in file diversi",
      blocks: [
        { type: "p", text: "Quando i moduli crescono conviene spostarli in file separati. Partiamo dal ristorante con `pub use` e svuotiamo il corpo di `front_of_house`, lasciando solo la dichiarazione `mod front_of_house;`. La procedura è la stessa per i crate binari con root `src/main.rs`." },
        { type: "code", code: `// src/lib.rs
mod front_of_house;

pub use crate::front_of_house::hosting;

pub fn eat_at_restaurant() {
    hosting::add_to_waitlist();
}

// src/front_of_house.rs
pub mod hosting {
    pub fn add_to_waitlist() {}
}`, caption: "Passo 1: front_of_house in un suo file" },
        { type: "p", text: "Il compilatore sa di dover guardare in `src/front_of_house.rs` perché ha incontrato nella crate root la dichiarazione del modulo con quel nome. Poi estraiamo anche `hosting`. Essendo figlio di `front_of_house` (non della radice), il suo file va in una **directory che porta il nome dei suoi antenati**: `src/front_of_house/`." },
        { type: "code", code: `// src/front_of_house.rs
pub mod hosting;

// src/front_of_house/hosting.rs
pub fn add_to_waitlist() {}`, caption: "Passo 2: hosting in src/front_of_house/hosting.rs" },
        { type: "warn", text: "Se mettessi `hosting.rs` direttamente in `src/`, il compilatore si aspetterebbe un modulo `hosting` dichiarato nella crate root, non come figlio di `front_of_house`. La struttura di file e directory rispecchia l'albero dei moduli." },
        { type: "warn", text: "`mod` **non è un'operazione di «include»** come in altri linguaggi. Un file va caricato con una dichiarazione `mod` **una sola volta** nell'albero dei moduli; gli altri file si riferiscono al suo codice tramite il path del punto in cui è stato dichiarato. E `use` non ha alcun effetto su quali file vengono compilati: è `mod` che dichiara i moduli." },
        { type: "p", text: "**Percorsi alternativi (stile vecchio).** Oltre allo stile idiomatico, Rust supporta ancora i file `mod.rs`:" },
        { type: "table", head: ["Modulo", "Stile idiomatico", "Stile vecchio (ancora supportato)"], rows: [
          ["`front_of_house` (nella radice)", "`src/front_of_house.rs`", "`src/front_of_house/mod.rs`"],
          ["`hosting` (figlio di front_of_house)", "`src/front_of_house/hosting.rs`", "`src/front_of_house/hosting/mod.rs`"]
        ] },
        { type: "list", items: [
          "Usare **entrambi gli stili per lo stesso modulo** è un errore di compilazione.",
          "Mescolare stili diversi per moduli diversi nello stesso progetto è permesso, ma può confondere.",
          "Lo svantaggio dello stile `mod.rs` è ritrovarsi con molti file chiamati `mod.rs` aperti nell'editor."
        ] },
        { type: "p", text: "Dopo lo spostamento l'albero dei moduli è identico: le chiamate in `eat_at_restaurant` funzionano senza modifiche e anche `pub use crate::front_of_house::hosting` resta com'è. Questa tecnica permette di spostare i moduli in nuovi file man mano che crescono." }
      ]
    }
  ],
  keyPoints: [
    "Un crate è l'unità minima di compilazione: binario (con `main`, produce un eseguibile) o libreria (senza `main`, codice da condividere).",
    "Un package ha un `Cargo.toml`, contiene almeno un crate, quanti binari vuoi e al massimo una libreria.",
    "Convenzioni Cargo: `src/main.rs` = root del binario, `src/lib.rs` = root della libreria, `src/bin/*.rs` = binari aggiuntivi.",
    "Le crate root formano il modulo implicito `crate`, radice dell'albero dei moduli.",
    "Path assoluti iniziano con `crate` (o il nome di un crate esterno); path relativi con `self`, `super` o un nome del modulo corrente.",
    "Tutto è privato per default verso i moduli genitori; i figli vedono gli elementi degli antenati.",
    "`pub mod` rende accessibile il modulo, non il suo contenuto: servono anche `pub` sugli elementi.",
    "`pub struct` lascia i campi privati (serve un costruttore pubblico se ce ne sono); `pub enum` rende pubbliche tutte le varianti.",
    "`use` crea scorciatoie valide solo nello scope in cui compare; idiomatico: modulo genitore per le funzioni, path completo per i tipi.",
    "`as` rinomina, `pub use` riesporta, `{a, b}` e `self` annidano i path, `*` importa tutto (con cautela).",
    "`mod nome;` carica il codice da `nome.rs` (o `nome/mod.rs`, stile vecchio); i sottomoduli stanno nella directory del genitore. `mod` non è un include."
  ],
  exercises: [
    {
      title: "Il ristorante completo",
      text: "Crea `cargo new restaurant --lib`. In `src/lib.rs` scrivi i moduli `front_of_house` (con `hosting` e `serving`) e `back_of_house` (con la struct `Breakfast` e l'enum `Appetizer`). Rendi pubblico solo ciò che serve a far compilare `pub fn eat_at_restaurant()`, che usa entrambi i moduli. Esegui `cargo build` dopo ogni passo e leggi gli errori E0603.",
      hint: "Ricorda che `pub mod` da solo non basta: anche le funzioni chiamate devono essere `pub`."
    },
    {
      title: "Binario + libreria",
      text: "Nello stesso package aggiungi `src/main.rs` che chiama `restaurant::eat_at_restaurant()`. Poi aggiungi `pub use crate::front_of_house::hosting;` in `lib.rs` e chiama dal binario `restaurant::hosting::add_to_waitlist()`. Cosa succede se togli il `pub` dal `use`?",
      hint: "Il binario usa la libreria come un crate esterno: vede solo l'API pubblica, e i path iniziano col nome del package."
    },
    {
      title: "Moduli in file",
      text: "Sposta `front_of_house` in `src/front_of_house.rs` e poi `hosting` in `src/front_of_house/hosting.rs`. Verifica che il codice compili senza cambiare le chiamate. Poi prova a creare anche `src/front_of_house/mod.rs` e osserva l'errore dovuto ai due stili per lo stesso modulo.",
      hint: "In `src/front_of_house.rs` deve restare solo `pub mod hosting;`."
    }
  ],
  quiz: [
    {
      q: "Quale affermazione su package e crate è corretta?",
      options: [
        "Un package può contenere al massimo un crate binario e quante librerie vuole",
        "Un package può contenere quanti crate binari vuole ma al massimo un crate libreria, e almeno un crate",
        "Un package contiene sempre esattamente un crate",
        "Un crate può contenere più package"
      ],
      answer: 1,
      explain: "È il contrario della prima opzione: binari illimitati (anche tramite `src/bin/`), al massimo una libreria, e almeno un crate in totale. È il package a contenere i crate, non viceversa.",
      section: "7.1"
    },
    {
      q: "Cosa distingue un crate libreria da un crate binario?",
      options: [
        "La libreria non ha una funzione `main` e non produce un eseguibile",
        "La libreria non può contenere moduli",
        "La libreria deve essere pubblicata su crates.io",
        "Il binario non può avere dipendenze"
      ],
      answer: 0,
      explain: "Un crate binario deve avere `main` e diventa un eseguibile; un crate libreria definisce funzionalità da condividere (come `rand`) e non ha `main`. Entrambi possono contenere moduli e avere dipendenze.",
      section: "7.1"
    },
    {
      q: "Un package contiene `src/main.rs` e `src/lib.rs`. Quanti crate ha e come si chiamano?",
      options: [
        "Un solo crate, chiamato `main`",
        "Due crate, un binario e una libreria, entrambi con il nome del package",
        "Due crate chiamati `main` e `lib`",
        "Errore: un package non può avere entrambi i file"
      ],
      answer: 1,
      explain: "Per convenzione Cargo, `src/main.rs` è la crate root di un binario e `src/lib.rs` di una libreria, entrambi con lo stesso nome del package. Non c'è bisogno di indicarlo nel `Cargo.toml`.",
      section: "7.1"
    },
    {
      q: "Se nella crate root scrivi `mod garden;`, dove cerca il compilatore il codice del modulo? (più risposte)",
      options: [
        "Inline, se al posto di `;` ci sono le graffe con il codice",
        "In `src/garden.rs`",
        "In `src/garden/mod.rs`",
        "In qualunque file che contiene la parola `garden`"
      ],
      answer: [0, 1, 2],
      multi: true,
      explain: "Le tre posizioni ammesse sono: inline tra graffe, `src/garden.rs` (stile idiomatico) e `src/garden/mod.rs` (stile vecchio, ancora supportato). Il compilatore non cerca per contenuto.",
      section: "7.2"
    },
    {
      q: "Qual è il nome del modulo implicito alla radice dell'albero dei moduli?",
      options: ["`root`", "`main`", "`crate`", "`self`"],
      answer: 2,
      explain: "Il contenuto di `src/main.rs` o `src/lib.rs` forma un modulo chiamato `crate`, ed è per questo che i path assoluti del crate corrente iniziano con `crate::`.",
      section: "7.2"
    },
    {
      q: "Nell'albero `crate → front_of_house → { hosting, serving }`, che relazione c'è tra `hosting` e `serving`?",
      options: [
        "`hosting` è genitore di `serving`",
        "Sono fratelli (siblings): definiti nello stesso modulo",
        "Sono cugini e non possono vedersi",
        "`serving` è figlio di `hosting`"
      ],
      answer: 1,
      explain: "Entrambi sono definiti dentro `front_of_house`, che è il loro genitore; tra loro sono siblings. L'albero dei moduli ricorda quello delle directory nel filesystem.",
      section: "7.2"
    },
    {
      q: "Come inizia un path assoluto verso un elemento del crate corrente?",
      options: ["Con `self::`", "Con `super::`", "Con `crate::`", "Con `::` da solo"],
      answer: 2,
      explain: "I path assoluti iniziano con `crate` per il crate corrente, o col nome del crate per un crate esterno. `self` e `super` iniziano path relativi.",
      section: "7.3"
    },
    {
      q: "Perché questo codice non compila anche dopo aver scritto `pub mod hosting`?",
      code: "mod front_of_house {\n    pub mod hosting {\n        fn add_to_waitlist() {}\n    }\n}\n\npub fn eat_at_restaurant() {\n    crate::front_of_house::hosting::add_to_waitlist();\n}",
      options: [
        "Perché `front_of_house` non è `pub`",
        "Perché `pub` su un modulo non rende pubblico il suo contenuto: `add_to_waitlist` è ancora privata (E0603)",
        "Perché il path assoluto è sbagliato",
        "Perché bisogna usare `super`"
      ],
      answer: 1,
      explain: "`pub mod` permette agli antenati di riferirsi al modulo, ma le funzioni dentro restano private. Serve `pub fn add_to_waitlist`. `front_of_house` invece è accessibile perché è fratello di `eat_at_restaurant` (stesso modulo radice).",
      section: "7.3"
    },
    {
      q: "Quale affermazione sulla privacy di default in Rust è vera?",
      options: [
        "I moduli figli non possono usare gli elementi privati dei moduli antenati",
        "I moduli genitori non possono usare gli elementi privati dei figli, ma i figli possono usare gli elementi dei loro antenati",
        "Tutto è pubblico finché non si scrive `priv`",
        "La privacy riguarda solo le funzioni"
      ],
      answer: 1,
      explain: "I figli nascondono i propri dettagli implementativi ma vedono il contesto in cui sono definiti. La privacy vale per funzioni, metodi, struct, enum, moduli e costanti; non esiste la parola chiave `priv`.",
      section: "7.3"
    },
    {
      q: "In `mod back_of_house { fn fix_incorrect_order() { super::deliver_order(); } }`, dove cerca `deliver_order`?",
      options: [
        "Dentro `back_of_house`",
        "Nel modulo genitore di `back_of_house` (qui la crate root)",
        "In un crate esterno chiamato `super`",
        "Nella libreria standard"
      ],
      answer: 1,
      explain: "`super` inizia un path relativo dal modulo genitore, come `..` nel filesystem. È utile quando il modulo e l'elemento del genitore tendono a essere spostati insieme.",
      section: "7.3"
    },
    {
      q: "Con questa definizione, cosa può fare `eat_at_restaurant` (fuori dal modulo)?",
      code: "mod back_of_house {\n    pub struct Breakfast {\n        pub toast: String,\n        seasonal_fruit: String,\n    }\n}",
      options: [
        "Creare `Breakfast { toast: ..., seasonal_fruit: ... }` direttamente",
        "Leggere e modificare `toast`, ma non `seasonal_fruit`; e per creare un'istanza serve una funzione pubblica del modulo",
        "Leggere tutti i campi, perché la struct è `pub`",
        "Niente: le struct pubbliche hanno tutti i campi privati e non si possono usare"
      ],
      answer: 1,
      explain: "`pub struct` rende pubblica la struct, ma i campi vanno resi pubblici uno per uno. Dato che `seasonal_fruit` è privato, dall'esterno non si può nemmeno costruire l'istanza: serve un costruttore pubblico come `Breakfast::summer`.",
      section: "7.3"
    },
    {
      q: "Se scrivi `pub enum Appetizer { Soup, Salad }` dentro un modulo, le varianti sono pubbliche?",
      options: [
        "No, ogni variante va marcata con `pub`",
        "Sì: rendere pubblico un enum rende pubbliche tutte le sue varianti",
        "Solo la prima variante",
        "Gli enum non possono essere pubblici"
      ],
      answer: 1,
      explain: "Al contrario dei campi delle struct, le varianti di un enum pubblico sono pubbliche: un enum con varianti private sarebbe poco utile, e annotarle tutte sarebbe scomodo.",
      section: "7.3"
    },
    {
      q: "Perché questo codice non compila?",
      code: "use crate::front_of_house::hosting;\n\nmod customer {\n    pub fn eat_at_restaurant() {\n        hosting::add_to_waitlist();\n    }\n}",
      options: [
        "Perché `use` deve stare dopo i moduli",
        "Perché `use` crea la scorciatoia solo nello scope in cui compare: dentro `mod customer` `hosting` non esiste (E0433)",
        "Perché `hosting` è privato",
        "Perché manca `fn main`"
      ],
      answer: 1,
      explain: "Il modulo `customer` è uno scope diverso dalla radice. Si risolve spostando il `use` dentro `customer`, oppure scrivendo `super::hosting::add_to_waitlist()`.",
      section: "7.4"
    },
    {
      q: "Qual è la forma idiomatica per usare una funzione e un tipo di altri moduli?",
      options: [
        "`use ...::hosting::add_to_waitlist;` e `use std::collections;` (poi `collections::HashMap`)",
        "`use ...::hosting;` (poi `hosting::add_to_waitlist()`) e `use std::collections::HashMap;`",
        "Usare sempre `*`",
        "Non usare mai `use` per i tipi"
      ],
      answer: 1,
      explain: "Per le funzioni si importa il modulo genitore, così è chiaro che la funzione non è locale; per struct, enum e altri elementi si usa il path completo. È una convenzione, con l'eccezione dei nomi in conflitto.",
      section: "7.4"
    },
    {
      q: "Come si portano nello scope `std::fmt::Result` e `std::io::Result` insieme? (più risposte)",
      options: [
        "`use std::fmt::Result; use std::io::Result;`",
        "`use std::fmt; use std::io;` e poi `fmt::Result` / `io::Result`",
        "`use std::fmt::Result; use std::io::Result as IoResult;`",
        "Non è possibile"
      ],
      answer: [1, 2],
      multi: true,
      explain: "Due elementi con lo stesso nome non possono stare nello stesso scope, quindi la prima opzione non compila. Si importano i moduli genitori oppure si rinomina uno dei due con `as`: entrambe le soluzioni sono idiomatiche.",
      section: "7.4"
    },
    {
      q: "Cosa ottiene `pub use crate::front_of_house::hosting;` nella radice di una libreria `restaurant`?",
      options: [
        "Rende pubblico `front_of_house`",
        "Riesporta `hosting`: il codice esterno può usare `restaurant::hosting::add_to_waitlist()`",
        "Copia il codice di `hosting` nella radice",
        "Niente di diverso da `use`"
      ],
      answer: 1,
      explain: "Un nome importato con `use` è privato nello scope di arrivo; `pub use` lo riesporta, permettendo di offrire una struttura pubblica diversa da quella interna. `front_of_house` resta privato.",
      section: "7.4"
    },
    {
      q: "A cosa equivale `use std::io::{self, Write};`?",
      options: [
        "`use std::io; use std::io::Write;`",
        "`use std::io::Write;` soltanto",
        "`use std::*;`",
        "`use self::Write;`"
      ],
      answer: 0,
      explain: "Nei path annidati `self` indica il prefisso comune stesso, quindi la riga porta nello scope sia `std::io` sia `std::io::Write`.",
      section: "7.4"
    },
    {
      q: "Per usare `std::collections::HashMap` serve aggiungere `std` al `Cargo.toml`?",
      options: [
        "Sì, come ogni crate esterno",
        "No: `std` viene distribuito con Rust, ma serve comunque `use` (o il path completo) per portare gli elementi nello scope",
        "No, e non serve nemmeno `use`: HashMap è nel prelude",
        "Sì, ma solo in modalità release"
      ],
      answer: 1,
      explain: "La libreria standard è un crate esterno al package, ma è fornita con il linguaggio, quindi non va nel `Cargo.toml`. HashMap non è nel prelude: serve `use std::collections::HashMap;` (path assoluto che inizia con `std`).",
      section: "7.4"
    },
    {
      q: "`hosting` è un sottomodulo di `front_of_house` (dichiarato con `pub mod hosting;` in `src/front_of_house.rs`). Dove va il suo codice?",
      options: [
        "`src/hosting.rs`",
        "`src/front_of_house/hosting.rs`",
        "`src/lib/hosting.rs`",
        "In qualunque file, basta un `use`"
      ],
      answer: 1,
      explain: "I file dei sottomoduli stanno in una directory col nome dei loro antenati. Un `src/hosting.rs` verrebbe interpretato come un modulo dichiarato nella crate root. E `use` non influenza quali file vengono compilati.",
      section: "7.5"
    },
    {
      q: "Quale affermazione su `mod` è corretta?",
      options: [
        "`mod` è come `#include`: va ripetuto in ogni file che usa il modulo",
        "Un file va caricato con `mod` una sola volta nell'albero dei moduli; altrove ci si riferisce al codice con il suo path",
        "`use` dichiara i moduli e `mod` crea le scorciatoie",
        "Si possono usare sia `src/x.rs` sia `src/x/mod.rs` per lo stesso modulo"
      ],
      answer: 1,
      explain: "`mod` dichiara un modulo e stabilisce la sua posizione nell'albero; non è un include. Avere sia `x.rs` sia `x/mod.rs` per lo stesso modulo è un errore di compilazione (mescolare gli stili su moduli diversi è permesso ma sconsigliato).",
      section: "7.5"
    }
  ]
});
