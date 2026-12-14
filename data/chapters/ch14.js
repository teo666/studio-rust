(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch14",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Finora abbiamo usato Cargo solo per compilare, eseguire e testare. Questo capitolo mostra le sue funzioni più avanzate: personalizzare la compilazione con i **profili** (`dev` e `release`), documentare e **pubblicare** librerie su crates.io (doc comment, `pub use`, metadati, `cargo publish`, `cargo yank`), organizzare progetti grandi con i **workspace**, **installare** binari con `cargo install` ed **estendere** Cargo con comandi personalizzati.",
  sections: [
    {
      id: "14.1",
      title: "Personalizzare le build con i profili di rilascio",
      blocks: [
        { type: "p", text: "I **release profile** (profili) sono configurazioni predefinite e personalizzabili che controllano le opzioni di compilazione. Ogni profilo è configurato indipendentemente dagli altri. Cargo ne ha due principali:" },
        { type: "list", items: [
          "**`dev`**: usato da `cargo build`, con impostazioni pensate per lo sviluppo;",
          "**`release`**: usato da `cargo build --release`, con impostazioni pensate per il rilascio."
        ] },
        { type: "code", code: String.raw`$ cargo build
    Finished ` + "`dev`" + String.raw` profile [unoptimized + debuginfo] target(s) in 0.00s
$ cargo build --release
    Finished ` + "`release`" + String.raw` profile [optimized] target(s) in 0.32s`, caption: "I nomi dei profili compaiono nell'output di Cargo" },
        { type: "p", text: "Se `Cargo.toml` non contiene sezioni `[profile.*]`, valgono i default. Aggiungendo una sezione `[profile.dev]` o `[profile.release]` puoi sovrascrivere **qualsiasi sottoinsieme** delle impostazioni: quelle che non scrivi restano ai valori predefiniti. Ad esempio questi sono i default di `opt-level`:" },
        { type: "code", code: String.raw`[profile.dev]
opt-level = 0

[profile.release]
opt-level = 3`, caption: "Cargo.toml — valori predefiniti di opt-level" },
        { type: "p", text: "`opt-level` controlla quante ottimizzazioni applicare, da **0 a 3**. Più ottimizzazioni significano compilazioni più lunghe. In sviluppo compili spesso e vuoi tempi brevi anche se il codice gira più lento, quindi `dev` usa 0. Per il rilascio compili una volta ma esegui il programma molte volte: conviene spendere più tempo di compilazione per un codice più veloce, quindi `release` usa 3." },
        { type: "code", code: String.raw`[profile.dev]
opt-level = 1`, caption: "Cargo.toml — più ottimizzazioni anche in sviluppo" },
        { type: "p", text: "Con questa modifica `cargo build` usa i default del profilo `dev` più la nostra personalizzazione: più ottimizzazioni del normale, ma meno di una build di release." },
        { type: "tip", text: "Per l'elenco completo delle opzioni e dei valori predefiniti di ogni profilo consulta la documentazione di Cargo (sezione *Profiles*)." },
        { type: "warn", text: "Le misure di prestazioni vanno fatte con `--release`: il profilo `dev` (opt-level 0) privilegia la velocità di compilazione, non quella di esecuzione." }
      ]
    },
    {
      id: "14.2",
      title: "Pubblicare un crate su crates.io",
      blocks: [
        { type: "p", text: "Oltre a usare pacchetti da [crates.io](https://crates.io), puoi pubblicare i tuoi. Il registry distribuisce il **codice sorgente** dei pacchetti, quindi ospita principalmente codice open source. Rust e Cargo offrono strumenti per rendere il tuo pacchetto facile da trovare e da usare." },
        { type: "p", text: "**Commenti di documentazione.** Oltre ai commenti `//`, Rust ha i *documentation comment*, con **tre barre** `///`, che supportano il Markdown e generano documentazione HTML. Si mettono subito prima dell'elemento che documentano e spiegano *come usare* il crate (non come è implementato):" },
        { type: "code", code: String.raw`/// Adds one to the number given.
///
/// # Examples
///
/// ` + "```" + String.raw`
/// let arg = 5;
/// let answer = my_crate::add_one(arg);
///
/// assert_eq!(6, answer);
/// ` + "```" + String.raw`
pub fn add_one(x: i32) -> i32 {
    x + 1
}`, caption: "Listing 14-1: doc comment per una funzione (src/lib.rs del crate my_crate)" },
        { type: "p", text: "`cargo doc` esegue lo strumento `rustdoc` e mette l'HTML generato in `target/doc`. `cargo doc --open` genera la documentazione del tuo crate **e di tutte le sue dipendenze** e la apre nel browser." },
        { type: "p", text: "**Sezioni usate di frequente**, oltre a `# Examples`:" },
        { type: "list", items: [
          "**Panics**: gli scenari in cui la funzione può andare in panic, così chi chiama sa cosa evitare;",
          "**Errors**: se la funzione restituisce un `Result`, quali errori possono verificarsi e in quali condizioni, così chi chiama può gestirli in modo diverso;",
          "**Safety**: se la funzione è `unsafe` (capitolo 20), perché lo è e quali invarianti chi chiama deve rispettare."
        ] },
        { type: "p", text: "Non servono tutte in ogni commento, ma sono una buona checklist. **I doc comment sono anche test**: `cargo test` esegue i blocchi di codice degli esempi come *doc-test*. Se cambi la funzione e l'esempio non è più valido, il test fallisce: niente è peggio di un esempio che non funziona più." },
        { type: "code", code: String.raw`   Doc-tests my_crate

running 1 test
test src/lib.rs - add_one (line 5) ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.27s`, caption: "Output di cargo test con un doc-test" },
        { type: "p", text: "**Commenti sull'elemento contenitore.** Lo stile `//!` documenta l'elemento che **contiene** il commento, non quello che segue. Si usa tipicamente all'inizio di `src/lib.rs` (la radice del crate) o di un modulo per descrivere il crate o il modulo nel suo insieme; compare nella pagina principale della documentazione, sopra l'elenco degli elementi pubblici." },
        { type: "code", code: String.raw`//! # My Crate
//!
//! ` + "`my_crate`" + String.raw` is a collection of utilities to make performing certain
//! calculations more convenient.

/// Adds one to the number given.
// --snip--
pub fn add_one(x: i32) -> i32 {
    x + 1
}`, caption: "Listing 14-2: documentare il crate nel suo insieme" },
        { type: "p", text: "**Esportare un'API pubblica comoda con `pub use`.** La struttura dei moduli comoda per chi sviluppa il crate può essere scomoda per chi lo usa: dover scrivere `use my_crate::some_module::another_module::UsefulType;` invece di `use my_crate::UsefulType;` è fastidioso, e i tipi annidati in profondità sono difficili da scoprire. Non serve riorganizzare il codice: con `pub use` puoi **ri-esportare** un elemento pubblico in un'altra posizione, come se fosse definito lì." },
        { type: "code", code: String.raw`mod art {
    //! # Art
    //!
    //! A library for modeling artistic concepts.

    pub use self::kinds::PrimaryColor;
    pub use self::kinds::SecondaryColor;
    pub use self::utils::mix;

    pub mod kinds {
        /// The primary colors according to the RYB color model.
        #[derive(Debug)]
        pub enum PrimaryColor {
            Red,
            Yellow,
            Blue,
        }

        /// The secondary colors according to the RYB color model.
        #[derive(Debug)]
        pub enum SecondaryColor {
            Orange,
            Green,
            Purple,
        }
    }

    pub mod utils {
        use crate::art::kinds::*;

        /// Combines two primary colors in equal amounts to create
        /// a secondary color.
        pub fn mix(c1: PrimaryColor, c2: PrimaryColor) -> SecondaryColor {
            SecondaryColor::Orange
        }
    }
}

// Percorso interno (funziona ancora) e percorso ri-esportato (più comodo):
use art::kinds::PrimaryColor as InternalPath;
use art::{mix, PrimaryColor};

fn main() {
    let red = PrimaryColor::Red;
    let yellow: InternalPath = InternalPath::Yellow;
    println!("{:?}", mix(red, yellow));
}`, caption: "Listing 14-3/14-5/14-6 in un solo file: il crate art con le ri-esportazioni", runnable: true },
        { type: "p", text: "Nel libro `art` è un crate separato: senza `pub use`, chi lo usa deve sapere che `PrimaryColor` sta in `art::kinds` e `mix` in `art::utils` (Listing 14-4), e la pagina principale della documentazione mostra solo i moduli `kinds` e `utils`. Con le tre righe `pub use` in cima a `lib.rs`, la documentazione elenca e collega le ri-esportazioni in prima pagina, e l'utente può scrivere semplicemente `use art::PrimaryColor; use art::mix;`. La struttura interna resta comunque utilizzabile." },
        { type: "tip", text: "Un altro uso comune di `pub use` è ri-esportare definizioni di una **dipendenza** per renderle parte dell'API pubblica del tuo crate. Progettare una buona API pubblica è più arte che scienza: `pub use` disaccoppia la struttura interna da quella presentata agli utenti, così puoi iterare liberamente." },
        { type: "p", text: "**Account su crates.io.** Prima di pubblicare serve un account: si accede a crates.io con un account GitHub (al momento obbligatorio), si recupera la chiave API dalle impostazioni (https://crates.io/me/) e la si comunica a Cargo con `cargo login`, che la salva in `~/.cargo/credentials.toml`." },
        { type: "warn", text: "Il token API è **segreto**: non condividerlo con nessuno. Se per qualsiasi motivo l'hai condiviso, revocalo e generane uno nuovo su crates.io." },
        { type: "p", text: "**Metadati.** I nomi su crates.io sono assegnati **in ordine di arrivo**: una volta preso, nessun altro può pubblicare un crate con quel nome. Cerca prima se il nome è libero. Anche con un nome unico, `cargo publish` fallisce se mancano i metadati obbligatori: `description` (una o due frasi, mostrate nei risultati di ricerca) e `license` (un identificatore SPDX, ad esempio `MIT`). Se la licenza non è nell'elenco SPDX, metti il testo in un file del progetto e usa `license-file` al posto di `license`. Molti progetti Rust usano la doppia licenza come Rust stesso: `MIT OR Apache-2.0` (più identificatori separati da `OR`)." },
        { type: "code", code: String.raw`[package]
name = "guessing_game"
version = "0.1.0"
edition = "2024"
description = "A fun game where you guess what number the computer has chosen."
license = "MIT OR Apache-2.0"

[dependencies]`, caption: "Cargo.toml pronto per la pubblicazione" },
        { type: "p", text: "**Pubblicare.** `cargo publish` impacchetta, verifica (compila il pacchetto), carica e attende che la versione sia disponibile sul registry. Da quel momento chiunque può aggiungere il tuo crate come dipendenza." },
        { type: "warn", text: "La pubblicazione è **permanente**: una versione non può mai essere sovrascritta e il codice non può essere cancellato (salvo circostanze particolari). crates.io vuole essere un archivio permanente, così che le build di tutti i progetti che dipendono da quei crate continuino a funzionare. Non c'è invece limite al numero di versioni che puoi pubblicare." },
        { type: "p", text: "**Nuove versioni.** Modifica il campo `version` in `Cargo.toml` seguendo le regole del **Semantic Versioning** in base al tipo di modifiche, poi lancia di nuovo `cargo publish`." },
        { type: "p", text: "**Deprecare versioni con `cargo yank`.** Non puoi cancellare versioni, ma puoi impedire che **nuovi** progetti le adottino (utile se una versione è difettosa). Lo *yank* fa sì che i progetti con un `Cargo.lock` esistente continuino a funzionare, mentre i futuri `Cargo.lock` non useranno quella versione." },
        { type: "code", code: String.raw`$ cargo yank --vers 1.0.1
    Updating crates.io index
        Yank guessing_game@1.0.1

$ cargo yank --vers 1.0.1 --undo
    Updating crates.io index
      Unyank guessing_game@1.0.1`, caption: "Yank e annullamento dello yank (dalla directory del crate)" },
        { type: "warn", text: "Uno yank **non cancella codice**. Se hai pubblicato per errore dei segreti (password, token…), lo yank non li rimuove: devi revocarli/cambiarli immediatamente." }
      ]
    },
    {
      id: "14.3",
      title: "Workspace di Cargo",
      blocks: [
        { type: "p", text: "Quando una libreria cresce può convenire dividerla in più crate. I **workspace** aiutano a gestire più package correlati sviluppati insieme. Un workspace è un insieme di package che condividono **lo stesso `Cargo.lock`** e **la stessa directory di output** (`target`)." },
        { type: "p", text: "Esempio del libro: un workspace `add` con un binario `adder` che dipende da due librerie, `add_one` e `add_two`. Si crea la directory e un `Cargo.toml` **senza** sezione `[package]`, con una sezione `[workspace]`. Si imposta anche `resolver = \"3\"`, la versione più recente dell'algoritmo di risoluzione delle dipendenze di Cargo." },
        { type: "code", code: String.raw`$ mkdir add
$ cd add

# Cargo.toml
[workspace]
resolver = "3"

$ cargo new adder
     Created binary (application) ` + "`adder`" + String.raw` package
      Adding ` + "`adder`" + String.raw` as member of workspace at ` + "`file:///projects/add`" + String.raw`

$ cargo new add_one --lib`, caption: "Creare il workspace e i suoi membri" },
        { type: "p", text: "Lanciare `cargo new` dentro un workspace aggiunge **automaticamente** il nuovo package alla chiave `members`:" },
        { type: "code", code: String.raw`[workspace]
resolver = "3"
members = ["adder", "add_one"]`, caption: "Cargo.toml del workspace dopo i due cargo new" },
        { type: "code", code: String.raw`├── Cargo.lock
├── Cargo.toml
├── add_one
│   ├── Cargo.toml
│   └── src
│       └── lib.rs
├── adder
│   ├── Cargo.toml
│   └── src
│       └── main.rs
└── target`, caption: "Struttura del workspace" },
        { type: "p", text: "C'è **una sola** directory `target`, al livello più alto: anche lanciando `cargo build` da dentro `adder`, gli artefatti finiscono in `add/target`, non in `add/adder/target`. Il motivo: i crate di un workspace sono pensati per dipendere l'uno dall'altro; con una `target` per crate, ognuno dovrebbe ricompilare gli altri. Condividendola si evitano ricompilazioni inutili." },
        { type: "p", text: "**Dipendenze tra membri.** Cargo non presume che i crate di un workspace dipendano l'uno dall'altro: va dichiarato esplicitamente con una **path dependency**:" },
        { type: "code", code: String.raw`# adder/Cargo.toml
[dependencies]
add_one = { path = "../add_one" }

// add_one/src/lib.rs
pub fn add_one(x: i32) -> i32 {
    x + 1
}

// adder/src/main.rs
fn main() {
    let num = 10;
    println!("Hello, world! {num} plus one is {}!", add_one::add_one(num));
}`, caption: "Listing 14-7 e la dipendenza di percorso" },
        { type: "code", code: String.raw`$ cargo build
   Compiling add_one v0.1.0 (file:///projects/add/add_one)
   Compiling adder v0.1.0 (file:///projects/add/adder)
$ cargo run -p adder
Hello, world! 10 plus one is 11!`, caption: "Compilare tutto e scegliere quale package eseguire con -p" },
        { type: "p", text: "**Dipendenze esterne.** C'è un solo `Cargo.lock`, quindi tutti i crate del workspace usano la **stessa versione** di ogni dipendenza. Se `rand` compare sia in `adder/Cargo.toml` sia in `add_one/Cargo.toml`, Cargo risolve entrambe in un'unica versione (se compatibili) e non la scarica due volte: i crate restano compatibili tra loro e si risparmia spazio. Se le versioni richieste sono incompatibili, Cargo le risolve separatamente ma cerca comunque di usarne il minor numero possibile." },
        { type: "code", code: String.raw`# add_one/Cargo.toml
[dependencies]
rand = "0.10.1"`, caption: "Aggiungere rand solo ad add_one" },
        { type: "warn", text: "Il fatto che `rand` sia usato da **un** membro non lo rende disponibile agli altri. Scrivere `use rand;` in `adder/src/main.rs` senza dichiararlo in `adder/Cargo.toml` dà `error[E0432]: unresolved import `rand``. Ogni package deve elencare le proprie dipendenze." },
        { type: "p", text: "**Test nel workspace.** `cargo test` lanciato nella directory principale esegue i test di **tutti** i crate del workspace (vedrai una sezione per gli unit test di `add_one`, una per `adder` e una per i doc-test). Per testarne uno solo: `cargo test -p add_one`." },
        { type: "code", code: String.raw`pub fn add_one(x: i32) -> i32 {
    x + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() {
        assert_eq!(3, add_one(2));
    }
}`, caption: "add_one/src/lib.rs con un test" },
        { type: "tip", text: "Se pubblichi i crate di un workspace su crates.io, ognuno va pubblicato **separatamente**; come per i test, puoi scegliere quale con `cargo publish -p nome_crate`." },
        { type: "tip", text: "Quando il progetto cresce, un workspace permette di lavorare con componenti più piccoli e comprensibili invece che con un unico blocco di codice, e facilita il coordinamento tra crate che cambiano spesso insieme." }
      ]
    },
    {
      id: "14.4",
      title: "Installare binari con cargo install",
      blocks: [
        { type: "p", text: "`cargo install` installa e permette di usare localmente dei **crate binari**. Non vuole sostituire i pacchetti di sistema: è un modo comodo per gli sviluppatori Rust di installare strumenti condivisi da altri su crates.io." },
        { type: "p", text: "Si possono installare solo package con un **target binario**, cioè il programma eseguibile creato se il crate ha `src/main.rs` o un altro file indicato come binario, a differenza di un target libreria, che non si esegue da solo ma si include in altri programmi. Di solito il README del crate dice se è una libreria, ha un binario, o entrambe le cose." },
        { type: "p", text: "Tutti i binari installati finiscono nella cartella `bin` della radice d'installazione. Se hai installato Rust con *rustup* senza configurazioni particolari, è **`$HOME/.cargo/bin`**: assicurati che sia nel tuo `$PATH` per poter lanciare i programmi installati." },
        { type: "code", code: String.raw`$ cargo install ripgrep
    Updating crates.io index
  Downloaded ripgrep v14.1.1
  Downloaded 1 crate (213.6 KB) in 0.40s
  Installing ripgrep v14.1.1
--snip--
   Compiling grep v0.3.2
    Finished ` + "`release`" + String.raw` profile [optimized + debuginfo] target(s) in 6.73s
  Installing ~/.cargo/bin/rg
   Installed package ` + "`ripgrep v14.1.1`" + String.raw` (executable ` + "`rg`" + String.raw`)`, caption: "Installare ripgrep (l'implementazione di grep citata nel capitolo 12)" },
        { type: "p", text: "La penultima riga mostra posizione e **nome del binario**, che non coincide per forza con il nome del crate: per `ripgrep` l'eseguibile si chiama `rg`. Se la cartella è nel `$PATH`, puoi lanciare subito `rg --help`." },
        { type: "tip", text: "Nota che `cargo install` compila il crate dal sorgente con il profilo `release`: l'installazione può richiedere un po' di tempo, ma ottieni un binario ottimizzato." }
      ]
    },
    {
      id: "14.5",
      title: "Estendere Cargo con comandi personalizzati",
      blocks: [
        { type: "p", text: "Cargo è progettato per essere esteso con nuovi sottocomandi **senza modificarlo**. Se nel tuo `$PATH` c'è un eseguibile chiamato `cargo-something`, puoi lanciarlo come se fosse un sottocomando di Cargo: `cargo something`. Questi comandi personalizzati compaiono anche nell'elenco di `cargo --list`." },
        { type: "code", code: String.raw`# un binario chiamato cargo-hello nel PATH...
$ cargo hello
# ...equivale a eseguire cargo-hello
$ cargo --list   # elenca anche i comandi personalizzati`, caption: "La convenzione dei nomi cargo-*" },
        { type: "p", text: "Combinato con `cargo install`, è molto comodo: installi un'estensione da crates.io e la usi esattamente come gli strumenti integrati di Cargo." },
        { type: "tip", text: "Per creare il tuo sottocomando basta un package binario chiamato `cargo-qualcosa`: una volta che il suo eseguibile è nel `$PATH` (ad esempio dopo averlo pubblicato e installato con `cargo install cargo-qualcosa`) potrai invocarlo con `cargo qualcosa`." },
        { type: "p", text: "In sintesi: condividere codice con Cargo e crates.io è parte di ciò che rende l'ecosistema Rust utile in tanti ambiti. La libreria standard è piccola e stabile, mentre i crate si condividono, usano e migliorano facilmente con tempi diversi da quelli del linguaggio. Non esitare a pubblicare codice che ti è utile: probabilmente lo sarà anche per qualcun altro." }
      ]
    }
  ],
  keyPoints: [
    "Profili: `dev` (`cargo build`, opt-level 0, compilazione veloce) e `release` (`cargo build --release`, opt-level 3, esecuzione veloce).",
    "Le sezioni `[profile.dev]`/`[profile.release]` in `Cargo.toml` sovrascrivono solo le impostazioni indicate.",
    "`///` documenta l'elemento che segue (Markdown); `//!` documenta l'elemento che contiene il commento (crate o modulo).",
    "Sezioni tipiche dei doc: Examples, Panics, Errors, Safety. Gli esempi nei doc sono eseguiti da `cargo test` come doc-test.",
    "`cargo doc --open` genera e apre la documentazione HTML (in `target/doc`), dipendenze incluse.",
    "`pub use` ri-esporta elementi per offrire un'API pubblica comoda indipendente dalla struttura interna.",
    "Per pubblicare: account crates.io (via GitHub), `cargo login` (token segreto in `~/.cargo/credentials.toml`), `description` e `license` nel `[package]`, poi `cargo publish`.",
    "Una pubblicazione è permanente; `cargo yank --vers X` impedisce nuovi usi di una versione senza rompere chi ha già un `Cargo.lock` (e non cancella il codice).",
    "Un workspace condivide `Cargo.lock` e directory `target`; le dipendenze tra membri si dichiarano con `path`; ogni membro elenca le proprie dipendenze esterne.",
    "`-p nome` seleziona il package per `cargo run`, `cargo test`, `cargo publish` in un workspace.",
    "`cargo install` installa binari in `$HOME/.cargo/bin`; un eseguibile `cargo-xyz` nel `$PATH` diventa il comando `cargo xyz`."
  ],
  exercises: [
    {
      title: "Profili a confronto",
      text: "Crea un progetto con un ciclo pesante (es. somma dei primi 500 milioni di interi con un iteratore) e misura il tempo di esecuzione con `cargo run` e con `cargo run --release` (usa `std::time::Instant`). Poi aggiungi `[profile.dev] opt-level = 1` (e poi 2, 3) e osserva come cambiano tempo di compilazione ed esecuzione.",
      hint: "Usa `std::hint::black_box` o stampa il risultato, altrimenti l'ottimizzatore potrebbe eliminare il calcolo."
    },
    {
      title: "Documenta una libreria",
      text: "Crea una libreria `cargo new geometria --lib` con un modulo annidato `forme::piane` che contiene `pub struct Rettangolo` e `pub fn area(r: &Rettangolo) -> f64`. Aggiungi un commento `//!` per il crate, commenti `///` con le sezioni `# Examples` e `# Panics` (fai andare in panic `area` se una dimensione è negativa), e ri-esporta tutto in cima con `pub use`. Verifica con `cargo doc --open` e con `cargo test` che i doc-test passino; poi rompi apposta un esempio e guarda il doc-test fallire.",
      hint: "Negli esempi dei doc usa il percorso ri-esportato, es. `geometria::Rettangolo`."
    },
    {
      title: "Workspace con add_two",
      text: "Ricrea il workspace `add` del libro (resolver = \"3\", membri `adder` e `add_one`), poi aggiungi come suggerito un crate libreria `add_two` con un test. Fai dipendere `adder` da entrambe le librerie e stampa i due risultati. Prova `cargo run -p adder`, `cargo test` e `cargo test -p add_two`, e verifica che esista un solo `Cargo.lock` e una sola `target`.",
      hint: "Dopo `cargo new add_two --lib` controlla che il Cargo.toml del workspace sia stato aggiornato automaticamente in `members`."
    }
  ],
  quiz: [
    {
      q: "Quale profilo usa Cargo quando lanci `cargo build` senza opzioni?",
      options: ["`release`", "`dev`", "`test`", "`debug`"],
      answer: 1,
      explain: "`cargo build` usa il profilo `dev` (output: *Finished `dev` profile [unoptimized + debuginfo]*), `cargo build --release` usa `release`. Il nome della cartella di output è `target/debug`, ma il profilo si chiama `dev`.",
      section: "14.1"
    },
    {
      q: "Quali sono i valori predefiniti di `opt-level` per i profili `dev` e `release`?",
      options: ["dev = 1, release = 2", "dev = 0, release = 3", "dev = 0, release = 1", "dev = 3, release = 3"],
      answer: 1,
      explain: "`opt-level` va da 0 a 3. In sviluppo si preferisce compilare velocemente (0); per il rilascio si accetta una compilazione più lunga in cambio di codice più veloce (3).",
      section: "14.1"
    },
    {
      q: "Se in `Cargo.toml` aggiungi solo `[profile.dev]` con `opt-level = 1`, cosa succede alle altre impostazioni del profilo `dev`?",
      options: [
        "Vengono azzerate",
        "Restano ai valori predefiniti: si sovrascrive solo ciò che scrivi",
        "Vengono copiate dal profilo `release`",
        "Cargo dà errore perché mancano le altre impostazioni"
      ],
      answer: 1,
      explain: "Le sezioni `[profile.*]` sovrascrivono qualsiasi sottoinsieme delle impostazioni predefinite. `cargo build` userà i default di `dev` più la tua personalizzazione di `opt-level`.",
      section: "14.1"
    },
    {
      q: "Che differenza c'è tra `///` e `//!`?",
      options: [
        "Nessuna, sono sinonimi",
        "`///` documenta l'elemento che segue; `//!` documenta l'elemento che contiene il commento (es. il crate in `lib.rs`)",
        "`//!` è un commento normale ignorato da rustdoc",
        "`///` si usa solo per le funzioni, `//!` solo per le struct"
      ],
      answer: 1,
      explain: "`///` va subito prima dell'elemento da documentare. `//!` documenta il contenitore: all'inizio di `src/lib.rs` descrive l'intero crate e compare nella prima pagina della documentazione.",
      section: "14.2"
    },
    {
      q: "Cosa succede agli esempi di codice nei commenti di documentazione quando lanci `cargo test`?",
      options: [
        "Vengono ignorati",
        "Vengono compilati ed eseguiti come doc-test",
        "Vengono solo controllati sintatticamente",
        "Vengono eseguiti solo con `cargo doc`"
      ],
      answer: 1,
      explain: "I blocchi di codice nei doc comment sono doc-test: se la funzione cambia e l'esempio non è più corretto (es. un `assert_eq!` fallisce), `cargo test` lo segnala. Così documentazione e codice restano allineati.",
      section: "14.2"
    },
    {
      q: "Quale sezione della documentazione dovrebbe spiegare le invarianti che chi chiama deve rispettare per una funzione `unsafe`?",
      options: ["Examples", "Panics", "Errors", "Safety"],
      answer: 3,
      explain: "**Safety** spiega perché la funzione è unsafe e quali invarianti vanno garantite. **Panics** descrive quando la funzione può andare in panic, **Errors** quali errori può restituire un `Result`, **Examples** mostra come usarla.",
      section: "14.2"
    },
    {
      q: "A cosa serve `pub use self::kinds::PrimaryColor;` in `src/lib.rs` del crate `art`?",
      options: [
        "A rendere privato `PrimaryColor`",
        "A ri-esportare `PrimaryColor` alla radice del crate, così gli utenti possono scrivere `use art::PrimaryColor;`",
        "A spostare fisicamente il codice di `PrimaryColor` in `lib.rs`",
        "A importare `PrimaryColor` solo per uso interno"
      ],
      answer: 1,
      explain: "`pub use` rende pubblico un elemento in una nuova posizione, come se fosse definito lì, senza cambiare la struttura interna. Il percorso originale `art::kinds::PrimaryColor` continua a funzionare, e la documentazione elenca le ri-esportazioni in prima pagina.",
      section: "14.2"
    },
    {
      q: "Quali campi del `[package]` sono richiesti da crates.io, oltre a nome e versione, per far riuscire `cargo publish`?",
      options: ["`authors` e `readme`", "`description` e `license` (o `license-file`)", "`repository` e `homepage`", "`edition` e `keywords`"],
      answer: 1,
      explain: "Senza descrizione e licenza il server risponde con *missing or empty metadata fields: description, license*. `license` accetta identificatori SPDX (anche combinati con `OR`, es. `MIT OR Apache-2.0`); per licenze non SPDX si usa `license-file`.",
      section: "14.2"
    },
    {
      q: "Hai pubblicato `guessing_game 1.0.1` con un bug grave. Cosa puoi fare?",
      options: [
        "Cancellare la versione con `cargo publish --delete`",
        "Ripubblicare la 1.0.1 corretta sovrascrivendola",
        "Fare `cargo yank --vers 1.0.1`: i nuovi progetti non la useranno, quelli con un `Cargo.lock` che la include continueranno a funzionare",
        "Niente: una volta pubblicata non si può più intervenire"
      ],
      answer: 2,
      explain: "Le pubblicazioni sono permanenti: niente sovrascritture né cancellazioni. Lo yank impedisce nuove dipendenze da quella versione senza rompere le build esistenti, e si annulla con `--undo`. Poi pubblichi una nuova versione corretta (es. 1.0.2).",
      section: "14.2"
    },
    {
      q: "Hai pubblicato per errore un file con una password. Lo yank della versione risolve il problema?",
      options: [
        "Sì, lo yank cancella il codice",
        "No: lo yank non cancella nulla; devi cambiare/revocare subito quella password",
        "Sì, se lo fai entro 24 ore",
        "Sì, se aggiungi `--undo`"
      ],
      answer: 1,
      explain: "Il libro è esplicito: uno yank non elimina codice e non può rimuovere segreti caricati per errore. L'unica difesa è resettare immediatamente i segreti.",
      section: "14.2"
    },
    {
      q: "Cosa condividono i package di un workspace Cargo?",
      options: [
        "Lo stesso `src/main.rs`",
        "Lo stesso `Cargo.lock` e la stessa directory di output `target`",
        "Le stesse dipendenze, senza bisogno di dichiararle",
        "Lo stesso numero di versione"
      ],
      answer: 1,
      explain: "Un workspace è un insieme di package che condividono `Cargo.lock` e `target`. Le dipendenze, invece, ogni package le deve dichiarare nel proprio `Cargo.toml`.",
      section: "14.3"
    },
    {
      q: "In un workspace, `add_one/Cargo.toml` dichiara `rand`, ma `adder/Cargo.toml` no. Cosa succede scrivendo `use rand;` in `adder/src/main.rs`?",
      options: [
        "Funziona, perché `rand` è nel `Cargo.lock` comune",
        "Errore E0432: unresolved import `rand` — `adder` deve dichiarare `rand` nelle sue dipendenze",
        "Cargo scarica una seconda copia di `rand` per `adder`",
        "Funziona solo con `cargo run -p adder`"
      ],
      answer: 1,
      explain: "Il `Cargo.lock` condiviso garantisce versioni coerenti, ma non rende le dipendenze di un membro disponibili agli altri. Aggiungendo `rand` anche ad `adder/Cargo.toml` (con versione compatibile) non verrà scaricata un'altra copia.",
      section: "14.3"
    },
    {
      q: "Come fai dipendere il binario `adder` dalla libreria `add_one` dello stesso workspace?",
      options: [
        "Non serve: i membri di un workspace si vedono automaticamente",
        "Aggiungendo `add_one = { path = \"../add_one\" }` in `[dependencies]` di `adder/Cargo.toml`",
        "Aggiungendo `add_one` a `members` nel Cargo.toml del workspace",
        "Con `use crate::add_one;` in `main.rs`"
      ],
      answer: 1,
      explain: "Cargo non presume che i crate del workspace dipendano l'uno dall'altro: la relazione va resa esplicita con una path dependency. `members` dice solo quali package fanno parte del workspace.",
      section: "14.3"
    },
    {
      q: "Nella directory principale del workspace, quale comando esegue solo i test del crate `add_one`?",
      options: ["`cargo test add_one`", "`cargo test -p add_one`", "`cargo test --lib`", "`cd add_one && cargo build`"],
      answer: 1,
      explain: "`-p` (package) seleziona il crate su cui agire: `cargo test -p add_one`, `cargo run -p adder`, `cargo publish -p add_one`. `cargo test add_one` invece filtrerebbe i test per nome in tutto il workspace.",
      section: "14.3"
    },
    {
      q: "Dove vengono installati, di default con rustup, i binari di `cargo install`?",
      options: ["`/usr/local/bin`", "`target/release`", "`$HOME/.cargo/bin`", "Nella directory corrente"],
      answer: 2,
      explain: "I binari vanno nella cartella `bin` della radice d'installazione, che con rustup e senza configurazioni particolari è `$HOME/.cargo/bin`. Va aggiunta al `$PATH` per lanciare i programmi installati.",
      section: "14.4"
    },
    {
      q: "Quale di questi crate puoi installare con `cargo install`?",
      options: [
        "Solo crate che hanno un target binario (es. `src/main.rs`)",
        "Qualsiasi crate, anche solo libreria",
        "Solo crate scritti dal team di Rust",
        "Solo crate già presenti nel tuo `Cargo.toml`"
      ],
      answer: 0,
      explain: "`cargo install` serve a installare eseguibili: un crate solo-libreria non produce nulla da eseguire. Il README del crate di solito indica se offre un binario. Il nome dell'eseguibile può differire dal crate (ripgrep → `rg`).",
      section: "14.4"
    },
    {
      q: "Nel `$PATH` c'è un eseguibile chiamato `cargo-tree2`. Come puoi lanciarlo?",
      options: ["Solo con `cargo-tree2`", "Con `cargo tree2` (e compare in `cargo --list`)", "Con `cargo run tree2`", "Non si può: Cargo accetta solo comandi integrati"],
      answer: 1,
      explain: "Cargo tratta ogni binario `cargo-xyz` nel `$PATH` come un sottocomando `cargo xyz`, e lo mostra in `cargo --list`. Così si estende Cargo senza modificarlo, spesso installando le estensioni con `cargo install`.",
      section: "14.5"
    }
  ]
});
