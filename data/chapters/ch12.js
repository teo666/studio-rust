(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch12",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Un capitolo-progetto: costruiamo `minigrep`, una versione semplificata del classico `grep`, che cerca una stringa dentro un file e stampa le righe che la contengono. È un ripasso pratico di moduli, vettori, stringhe, gestione degli errori, trait, lifetime e test, con qualche novità della libreria standard: argomenti da riga di comando (`std::env::args`), lettura di file (`std::fs`), variabili d'ambiente (`env::var`) e output su standard error (`eprintln!`). Soprattutto, insegna a strutturare un programma binario in modo che sia testabile e manutenibile.",
  sections: [
    {
      id: "12.1",
      title: "Accettare argomenti da riga di comando",
      blocks: [
        { type: "p", text: "Rust è ottimo per gli strumenti da riga di comando: è veloce, sicuro, produce un singolo binario e funziona su tutte le piattaforme. In questo capitolo scriviamo `minigrep`, una piccola versione di `grep` (*globally search a regular expression and print*): riceve come argomenti una stringa da cercare e il percorso di un file, legge il file e stampa le righe che contengono la stringa. (Esiste una versione completa e velocissima scritta in Rust dalla community, `ripgrep`: il nostro progetto ti dà le basi per capire codice reale come quello.)" },
        { type: "p", text: "Si parte come sempre con `cargo new minigrep`. Vogliamo poter lanciare il programma così: `cargo run -- searchstring example-filename.txt`. I due trattini `--` separano gli argomenti destinati a Cargo da quelli destinati al **nostro** programma: tutto ciò che viene dopo `--` arriva a `minigrep`." },
        { type: "code", code: String.raw`$ cargo new minigrep
$ cd minigrep
$ cargo run -- searchstring example-filename.txt`, caption: "Creare il progetto e passare argomenti al programma" },
        { type: "p", text: "Per leggere gli argomenti usiamo la funzione `std::env::args`, che restituisce un **iteratore** sugli argomenti. Gli iteratori li vedremo a fondo nel capitolo 13; per ora bastano due cose: un iteratore produce una serie di valori, e il metodo `collect` lo trasforma in una collezione, ad esempio un `Vec`." },
        { type: "code", code: String.raw`use std::env;

fn main() {
    let args: Vec<String> = env::args().collect();
    dbg!(args);
}`, caption: "Listing 12-1: raccogliere gli argomenti in un vettore e stamparli (src/main.rs)" },
        { type: "p", text: "Nota due scelte di stile. Primo: importiamo il **modulo genitore** `std::env` e chiamiamo `env::args()`, invece di importare direttamente la funzione con `use std::env::args`. È la convenzione vista nel capitolo 7 per le funzioni annidate in più moduli: così possiamo usare anche altre funzioni di `std::env`, ed è meno ambiguo (un `args()` da solo potrebbe sembrare una funzione definita nel modulo corrente). Secondo: annotiamo il tipo `Vec<String>`. In Rust raramente serve annotare i tipi, ma `collect` è un caso tipico in cui il compilatore non può dedurre *quale* collezione vuoi costruire." },
        { type: "code", code: String.raw`$ cargo run -- needle haystack
[src/main.rs:5:5] args = [
    "target/debug/minigrep",
    "needle",
    "haystack",
]`, caption: "Il primo elemento è il nome del binario" },
        { type: "p", text: "Il primo valore del vettore (`args[0]`) è il nome con cui è stato invocato il programma, come in C. Può servire per stampare messaggi o cambiare comportamento in base all'alias usato; noi lo ignoriamo e salviamo i due argomenti che ci interessano in variabili:" },
        { type: "code", code: String.raw`use std::env;

fn main() {
    let args: Vec<String> = env::args().collect();

    let query = &args[1];
    let file_path = &args[2];

    println!("Searching for {query}");
    println!("In file {file_path}");
}`, caption: "Listing 12-2: variabili per la query e il percorso del file" },
        { type: "warn", text: "`std::env::args` va in **panic** se un argomento contiene Unicode non valido. Se il tuo programma deve accettare argomenti del genere usa `std::env::args_os`, che produce valori `OsString` invece di `String` (più scomodi da usare, perché diversi da piattaforma a piattaforma)." },
        { type: "warn", text: "Per ora, se l'utente non passa abbastanza argomenti, `&args[1]` provoca un panic *index out of bounds*. Lo sistemeremo nella sezione 12.3." }
      ]
    },
    {
      id: "12.2",
      title: "Leggere un file",
      blocks: [
        { type: "p", text: "Ora leggiamo il file indicato da `file_path`. Per provare serve un file di testo con più righe e qualche parola ripetuta: il libro usa la poesia di Emily Dickinson *I'm Nobody! Who are you?*, salvata in `poem.txt` nella **radice del progetto** (accanto a `Cargo.toml`, non dentro `src/`), perché `cargo run` esegue il programma con la radice del progetto come directory corrente." },
        { type: "code", code: String.raw`I'm nobody! Who are you?
Are you nobody, too?
Then there's a pair of us - don't tell!
They'd banish us, you know.

How dreary to be somebody!
How public, like a frog
To tell your name the livelong day
To an admiring bog!`, caption: "Listing 12-3: poem.txt" },
        { type: "code", code: String.raw`use std::env;
use std::fs;

fn main() {
    let args: Vec<String> = env::args().collect();

    let query = &args[1];
    let file_path = &args[2];

    println!("Searching for {query}");
    println!("In file {file_path}");

    let contents = fs::read_to_string(file_path)
        .expect("Should have been able to read the file");

    println!("With text:\n{contents}");
}`, caption: "Listing 12-4: leggere il contenuto del file indicato dal secondo argomento" },
        { type: "p", text: "Portiamo in scope `std::fs` (il modulo per i file). `fs::read_to_string(file_path)` apre il file e restituisce un `std::io::Result<String>` con tutto il contenuto. Per ora gestiamo l'errore con `expect` e stampiamo il testo per verificare che tutto funzioni: `cargo run -- the poem.txt` stampa la query, il percorso e la poesia." },
        { type: "p", text: "Il programma funziona, ma ha due difetti di progettazione: `main` ha **troppe responsabilità** (interpreta gli argomenti *e* legge i file — in generale una funzione è più chiara se si occupa di una sola idea) e gli **errori non sono gestiti bene**. Con un programma piccolo non è grave, ma conviene rifattorizzare presto: è molto più facile farlo quando il codice è ancora poco." },
        { type: "tip", text: "`read_to_string` legge l'intero file in memoria in una `String`: comodo e adatto a file di testo di dimensioni ragionevoli." }
      ]
    },
    {
      id: "12.3",
      title: "Refactoring per modularità e gestione degli errori",
      blocks: [
        { type: "p", text: "Il libro individua **quattro problemi**: (1) `main` fa più cose (parsing degli argomenti e lettura del file); (2) le variabili di configurazione (`query`, `file_path`) sono mescolate a quelle della logica (`contents`) — meglio raggrupparle in una struttura; (3) `expect` stampa sempre lo stesso messaggio, qualunque sia la causa dell'errore (file mancante, permessi…); (4) se mancano argomenti l'utente vede un oscuro *index out of bounds*. Sarebbe meglio avere tutta la gestione degli errori in un solo posto, con messaggi comprensibili per l'utente finale." },
        { type: "p", text: "**Separare le responsabilità nei progetti binari.** La community Rust segue questo schema quando `main` cresce:" },
        { type: "list", items: [
          "dividere il programma in `main.rs` e `lib.rs`, spostando la **logica** in `lib.rs`;",
          "finché il parsing della riga di comando è piccolo può restare in `main`; quando si complica, estrarlo in altre funzioni o tipi;",
          "a `main` restano solo: chiamare il parsing con gli argomenti, impostare l'eventuale altra configurazione, chiamare una funzione `run`, gestire l'errore se `run` fallisce."
        ] },
        { type: "p", text: "Il motivo: `main` non si può testare direttamente; spostando fuori la logica, la si può testare tutta, e ciò che resta in `main` è così piccolo da verificarlo a occhio. Procediamo a piccoli passi, ricompilando e provando dopo ognuno." },
        { type: "p", text: "**Passo 1 — estrarre il parser.** Una funzione `parse_config(args: &[String]) -> (&str, &str)` restituisce le due stringhe. Ma restituire una tupla che poi viene subito spezzata è un segnale che manca l'astrazione giusta: i due valori sono parte di *una* configurazione. **Passo 2 — raggrupparli in una struct** `Config` con campi dal nome significativo:" },
        { type: "code", code: String.raw`struct Config {
    query: String,
    file_path: String,
}

fn parse_config(args: &[String]) -> Config {
    let query = args[1].clone();
    let file_path = args[2].clone();

    Config { query, file_path }
}`, caption: "Listing 12-6 (estratto): Config possiede i suoi dati" },
        { type: "p", text: "`Config` contiene `String` **possedute**, non slice: `args` in `main` è il proprietario degli argomenti e li sta solo prestando a `parse_config`, quindi `Config` non può prenderne l'ownership. La via più semplice è `clone()`: costa un po' di tempo e memoria, ma ci evita di gestire lifetime. Qui il compromesso vale la pena: si clona una volta sola e le stringhe sono piccole." },
        { type: "tip", text: "Molti rustacei evitano `clone` per risolvere problemi di ownership a causa del costo a runtime. Nel capitolo 13 vedremo un modo più efficiente (passare l'iteratore). Ma un programma funzionante un po' inefficiente è meglio di un tentativo di iper-ottimizzare al primo giro." },
        { type: "p", text: "**Passo 3 — un costruttore.** Visto che `parse_config` crea un `Config`, è più idiomatico trasformarla in una funzione associata `Config::new`, come `String::new`. **Passo 4 — sistemare gli errori.** Prima aggiungiamo un controllo `if args.len() < 3 { panic!(\"not enough arguments\"); }`: il messaggio è migliore, ma l'output contiene ancora `thread 'main' panicked at ...` e la nota su `RUST_BACKTRACE`, informazioni inutili per l'utente. Come visto nel capitolo 9, `panic!` è adatto a un *errore di programmazione*, non a un *errore d'uso*: meglio restituire un `Result`." },
        { type: "p", text: "Cambiamo anche il nome da `new` a `build`, perché molti programmatori si aspettano che una funzione `new` non fallisca mai:" },
        { type: "code", code: String.raw`use std::process;

struct Config {
    query: String,
    file_path: String,
}

impl Config {
    fn build(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("not enough arguments");
        }

        let query = args[1].clone();
        let file_path = args[2].clone();

        Ok(Config { query, file_path })
    }
}

fn main() {
    // Simuliamo env::args() con un vettore scritto a mano
    let args = vec![String::from("minigrep"), String::from("frog")];

    let config = Config::build(&args).unwrap_or_else(|err| {
        println!("Problem parsing arguments: {err}");
        process::exit(1);
    });

    println!("Searching for {}", config.query);
}`, caption: "Listing 12-9/12-10 (variante eseguibile): Config::build restituisce Result, main esce con codice 1", runnable: true },
        { type: "p", text: "L'errore è una stringa letterale, quindi di tipo `&'static str`. In `main` usiamo `unwrap_or_else`, definito su `Result<T, E>`: se il valore è `Ok` si comporta come `unwrap` e restituisce il contenuto; se è `Err`, chiama la **closure** (una funzione anonima, capitolo 13) passandole il valore d'errore nell'argomento `err` tra le barre verticali. Nella closure stampiamo il messaggio e chiamiamo `process::exit(1)`, che termina subito il programma con quel codice di uscita. Un codice **diverso da zero** è la convenzione per dire al processo chiamante che il programma è terminato con un errore. Risultato: `Problem parsing arguments: not enough arguments`, senza rumore." },
        { type: "p", text: "**Passo 5 — estrarre `run`.** Tutta la logica che non riguarda configurazione o errori va in una funzione `run(config: Config)`. Poi la facciamo restituire un `Result` invece di usare `expect`:" },
        { type: "code", code: String.raw`use std::error::Error;
use std::fs;

fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;

    println!("With text:\n{contents}");

    Ok(())
}`, caption: "Listing 12-12 (estratto): run restituisce Result<(), Box<dyn Error>>" },
        { type: "list", items: [
          "`Box<dyn Error>` è un **trait object** (capitolo 18): significa \"un qualsiasi tipo che implementa il trait `Error`\", senza dover dire quale. Così possiamo restituire errori di tipi diversi in casi diversi. `dyn` sta per *dynamic*.",
          "Al posto di `expect` usiamo l'operatore `?`: in caso di errore restituisce l'errore al chiamante invece di andare in panic.",
          "In caso di successo restituiamo `Ok(())`: il tipo unit `()` indica in modo idiomatico che chiamiamo `run` solo per i suoi effetti collaterali."
        ] },
        { type: "p", text: "Se in `main` scriviamo solo `run(config);` il compilatore avvisa: *unused `Result` that must be used* — stiamo ignorando un possibile errore. Lo gestiamo con `if let`, perché in caso di successo `run` restituisce `()` e non c'è nulla da \"scartare\" con `unwrap_or_else`:" },
        { type: "code", code: String.raw`if let Err(e) = run(config) {
    println!("Application error: {e}");
    process::exit(1);
}`, caption: "Gestire l'errore di run in main" },
        { type: "p", text: "**Passo 6 — creare il crate libreria.** Spostiamo la funzione di ricerca in `src/lib.rs`, marcata `pub` perché fa parte dell'API pubblica della libreria. Per ora il corpo è `unimplemented!()`. Da `src/main.rs` la importiamo con `use minigrep::search;` (il crate libreria ha lo stesso nome del package). Nella versione attuale del libro `Config`, `build` e `run` restano in `main.rs`; in `lib.rs` va la logica di ricerca, quella che vogliamo testare." },
        { type: "code", code: String.raw`// src/lib.rs
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    unimplemented!();
}

// src/main.rs
use minigrep::search;
// ...
fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;

    for line in search(&config.query, &contents) {
        println!("{line}");
    }

    Ok(())
}`, caption: "Listing 12-13/12-14: search in lib.rs, usata da main.rs" },
        { type: "tip", text: "Ora che `run` stampa i risultati, togliamo i `println!` di debug su query e percorso, così il programma stampa solo le righe trovate. Nota anche che `search` raccoglie tutti i risultati in un vettore prima di stampare: su file enormi i risultati compaiono tutti alla fine. Nel capitolo 13 vedremo come risolvere con gli iteratori." }
      ]
    },
    {
      id: "12.4",
      title: "Aggiungere funzionalità con il Test-Driven Development",
      blocks: [
        { type: "p", text: "Con la logica in `lib.rs` possiamo testare `search` chiamandola direttamente, senza lanciare il binario. Usiamo il **TDD** (Test-Driven Development), un ciclo in quattro passi:" },
        { type: "list", items: [
          "scrivi un test che fallisce e lancialo, per verificare che fallisca per il motivo che ti aspetti;",
          "scrivi o modifica giusto il codice necessario a far passare il nuovo test;",
          "rifattorizza il codice appena scritto e controlla che i test continuino a passare;",
          "ricomincia dal punto 1."
        ] },
        { type: "p", text: "Il TDD è solo uno dei tanti modi di scrivere software, ma aiuta a guidare il design e mantiene alta la copertura dei test. Primo test:" },
        { type: "code", code: String.raw`pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    vec![]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_result() {
        let query = "duct";
        let contents = "\
Rust:
safe, fast, productive.
Pick three.";

        assert_eq!(vec!["safe, fast, productive."], search(query, contents));
    }
}`, caption: "Listing 12-15/12-16: un test che fallisce e uno stub che restituisce un vettore vuoto" },
        { type: "p", text: "Il backslash dopo le virgolette d'apertura (`\"\\`) dice a Rust di non mettere un a-capo all'inizio della stringa. Con `unimplemented!()` il test andrebbe in panic (\"not implemented\"); restituendo `vec![]` il test compila e fallisce *per il motivo giusto*: un vettore vuoto non è uguale a quello atteso." },
        { type: "p", text: "**Perché il lifetime `'a`?** La firma dice che il vettore restituito contiene slice che provengono da `contents`, non da `query`: i dati restituiti vivono quanto quelli passati in `contents`. È fondamentale, perché una slice è valida solo finché lo sono i dati a cui punta. Se ometti le annotazioni ottieni `error[E0106]: missing lifetime specifier`: con due parametri riferimento, Rust non può sapere da quale dei due arriva il risultato." },
        { type: "warn", text: "Il messaggio di aiuto del compilatore suggerisce di mettere lo **stesso** lifetime su tutti i parametri e sul risultato (`query: &'a str, contents: &'a str`). Qui è sbagliato concettualmente: solo `contents` è collegato al valore restituito. Mettere `'a` anche su `query` obbligherebbe chi chiama a tenere in vita la query inutilmente." },
        { type: "p", text: "Per implementare `search`: iterare sulle righe (`contents.lines()`, che restituisce un iteratore), controllare se la riga contiene la query (`line.contains(query)`), in caso affermativo aggiungerla a un vettore mutabile, infine restituirlo:" },
        { type: "code", code: String.raw`pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let mut results = Vec::new();

    for line in contents.lines() {
        if line.contains(query) {
            results.push(line);
        }
    }

    results
}

fn main() {
    let poem = "\
I'm nobody! Who are you?
Are you nobody, too?
Then there's a pair of us - don't tell!
They'd banish us, you know.

How dreary to be somebody!
How public, like a frog
To tell your name the livelong day
To an admiring bog!";

    for line in search("body", poem) {
        println!("{line}");
    }
}`, caption: "Listing 12-19 + un main di prova: stampa le 3 righe che contengono \"body\"", runnable: true },
        { type: "p", text: "Ora `cargo test` passa, e il programma completo funziona: `cargo run -- frog poem.txt` stampa `How public, like a frog`; `cargo run -- body poem.txt` stampa tre righe; una parola assente come `monomorphization` non stampa nulla. Il ciclo `for` con il vettore mutabile si potrebbe migliorare con gli adattatori di iteratori: lo faremo nel capitolo 13." },
        { type: "tip", text: "Con un package che ha sia `lib.rs` sia `main.rs`, `cargo test` esegue separatamente gli unit test della libreria, quelli del binario e i doc-test: nell'output vedrai tre sezioni." }
      ]
    },
    {
      id: "12.5",
      title: "Lavorare con le variabili d'ambiente",
      blocks: [
        { type: "p", text: "Aggiungiamo una ricerca **case-insensitive** attivabile con una variabile d'ambiente. Si potrebbe usare un'opzione da riga di comando, ma con una variabile d'ambiente l'utente la imposta una volta e vale per tutte le ricerche di quella sessione del terminale." },
        { type: "p", text: "Sempre in TDD: rinominiamo il vecchio test in `case_sensitive` e gli aggiungiamo la riga `\"Duct tape.\"` (con la D maiuscola, che **non** deve combaciare con `\"duct\"`), così ci assicuriamo di non rompere la ricerca esistente. Poi un nuovo test `case_insensitive` con query `\"rUsT\"` che deve trovare sia `\"Rust:\"` sia `\"Trust me.\"`." },
        { type: "code", code: String.raw`pub fn search_case_insensitive<'a>(
    query: &str,
    contents: &'a str,
) -> Vec<&'a str> {
    let query = query.to_lowercase();
    let mut results = Vec::new();

    for line in contents.lines() {
        if line.to_lowercase().contains(&query) {
            results.push(line);
        }
    }

    results
}

fn main() {
    let contents = "\
Rust:
safe, fast, productive.
Pick three.
Trust me.";
    println!("{:?}", search_case_insensitive("rUsT", contents));
}`, caption: "Listing 12-21 + main di prova: stampa [\"Rust:\", \"Trust me.\"]", runnable: true },
        { type: "list", items: [
          "`query.to_lowercase()` crea una **nuova** `String` (shadowing della `query` originale): non può essere una slice, perché `\"rUsT\"` non contiene le lettere minuscole da referenziare.",
          "Per questo passiamo `&query` a `contains`, che si aspetta una slice di stringa.",
          "Anche ogni riga viene convertita in minuscolo prima del confronto, ma nel vettore mettiamo la `line` **originale**, che è una slice di `contents` (rispettando il lifetime `'a`).",
          "`to_lowercase` gestisce Unicode di base ma non è accurato al 100%: per un'applicazione reale servirebbe più lavoro."
        ] },
        { type: "p", text: "Poi aggiungiamo a `Config` (in `main.rs`) un campo `ignore_case: bool`, e `run` sceglie quale funzione chiamare. Nota che `if` è un'espressione, quindi può produrre direttamente il vettore dei risultati:" },
        { type: "code", code: String.raw`use minigrep::{search, search_case_insensitive};

pub struct Config {
    pub query: String,
    pub file_path: String,
    pub ignore_case: bool,
}

impl Config {
    fn build(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("not enough arguments");
        }

        let query = args[1].clone();
        let file_path = args[2].clone();

        let ignore_case = env::var("IGNORE_CASE").is_ok();

        Ok(Config { query, file_path, ignore_case })
    }
}

fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;

    let results = if config.ignore_case {
        search_case_insensitive(&config.query, &contents)
    } else {
        search(&config.query, &contents)
    };

    for line in results {
        println!("{line}");
    }

    Ok(())
}`, caption: "Listing 12-22/12-23 (estratto di src/main.rs)" },
        { type: "p", text: "`env::var(\"IGNORE_CASE\")` restituisce un `Result`: `Ok` con il valore se la variabile è impostata (a **qualsiasi** valore), `Err` se non lo è. Non ci interessa il valore, solo se è presente, quindi usiamo `is_ok()` invece di `unwrap` o `expect`." },
        { type: "code", code: String.raw`$ cargo run -- to poem.txt
Are you nobody, too?
How dreary to be somebody!

$ IGNORE_CASE=1 cargo run -- to poem.txt
Are you nobody, too?
How dreary to be somebody!
To tell your name the livelong day
To an admiring bog!

PS> $Env:IGNORE_CASE=1; cargo run -- to poem.txt
PS> Remove-Item Env:IGNORE_CASE`, caption: "Senza e con la variabile d'ambiente (in fondo: la sintassi di PowerShell)" },
        { type: "warn", text: "Poiché controlliamo solo `is_ok()`, anche `IGNORE_CASE=0` o `IGNORE_CASE=false` **attivano** la ricerca case-insensitive: conta solo che la variabile esista. In PowerShell la variabile resta impostata per tutta la sessione finché non la rimuovi con `Remove-Item`." },
        { type: "tip", text: "Alcuni programmi accettano la stessa impostazione sia da argomento sia da variabile d'ambiente e decidono quale ha la precedenza. È un ottimo esercizio (vedi sotto). Il modulo `std::env` offre molte altre funzioni utili: vale la pena sfogliarne la documentazione." }
      ]
    },
    {
      id: "12.6",
      title: "Scrivere gli errori su standard error",
      blocks: [
        { type: "p", text: "I terminali distinguono due flussi d'uscita: lo **standard output** (`stdout`) per le informazioni normali e lo **standard error** (`stderr`) per i messaggi d'errore. Così l'utente può redirigere l'output buono su un file continuando a vedere gli errori a schermo. `println!` scrive solo su stdout." },
        { type: "p", text: "Verifichiamo il problema: `cargo run > output.txt` senza argomenti. L'operatore `>` della shell redirige stdout su `output.txt`. A schermo non compare nulla e il file contiene `Problem parsing arguments: not enough arguments`: il messaggio d'errore è finito nel file, mentre dovrebbe vederlo l'utente." },
        { type: "p", text: "Grazie al refactoring, tutta la stampa degli errori è in un solo posto, `main`. Basta sostituire i due `println!` con la macro **`eprintln!`**, che scrive su standard error:" },
        { type: "code", code: String.raw`fn main() {
    let args: Vec<String> = env::args().collect();

    let config = Config::build(&args).unwrap_or_else(|err| {
        eprintln!("Problem parsing arguments: {err}");
        process::exit(1);
    });

    if let Err(e) = run(config) {
        eprintln!("Application error: {e}");
        process::exit(1);
    }
}`, caption: "Listing 12-24: errori su stderr con eprintln!" },
        { type: "code", code: String.raw`$ cargo run > output.txt
Problem parsing arguments: not enough arguments

$ cargo run -- to poem.txt > output.txt
$ cat output.txt
Are you nobody, too?
How dreary to be somebody!`, caption: "Ora l'errore va a schermo, i risultati nel file" },
        { type: "p", text: "Ora l'errore compare a schermo e `output.txt` resta vuoto; con argomenti validi, invece, nel terminale non si vede nulla e i risultati finiscono nel file. È il comportamento che ci si aspetta da un buon programma da riga di comando: **stdout per i dati, stderr per gli errori**." },
        { type: "code", code: String.raw`fn main() {
    println!("questo va su stdout");
    eprintln!("questo va su stderr");
}`, caption: "Prova: lancialo con `> out.txt` e guarda cosa resta a schermo", runnable: true },
        { type: "tip", text: "Riepilogo del capitolo: argomenti (`env::args`), file (`fs::read_to_string`), variabili d'ambiente (`env::var`), stderr (`eprintln!`), più una struttura con `main.rs` sottile, `Config::build` che restituisce `Result`, `run` che propaga gli errori con `?` e la logica testabile in `lib.rs`." }
      ]
    }
  ],
  keyPoints: [
    "`std::env::args()` restituisce un iteratore sugli argomenti; `args[0]` è il nome del programma. Con `collect` va annotato il tipo (`Vec<String>`).",
    "`cargo run -- arg1 arg2`: ciò che segue `--` è passato al tuo programma, non a Cargo.",
    "`fs::read_to_string(path)` restituisce `io::Result<String>` con l'intero contenuto del file.",
    "Schema per i binari: logica in `lib.rs`, `main` minimale che fa parsing, chiama `run` e gestisce gli errori.",
    "Una funzione che può fallire si chiama meglio `build` che `new` e restituisce `Result`; `panic!` è per errori di programmazione, non per errori d'uso.",
    "`unwrap_or_else(|err| { ...; process::exit(1) })` gestisce l'errore senza il rumore di `panic!`; un codice d'uscita non zero segnala errore.",
    "`Result<(), Box<dyn Error>>` + `?` permette di propagare errori di tipi diversi; `Ok(())` indica che la funzione serve per i suoi effetti.",
    "Il lifetime in `search<'a>(query: &str, contents: &'a str) -> Vec<&'a str>` lega il risultato a `contents`, non a `query`.",
    "TDD: test che fallisce → codice minimo per farlo passare → refactoring → ripeti.",
    "`env::var(\"X\").is_ok()` controlla solo se la variabile esiste, qualunque sia il valore.",
    "`eprintln!` scrive su stderr: i dati vanno su stdout, gli errori su stderr."
  ],
  exercises: [
    {
      title: "minigrep completo",
      text: "Ricostruisci minigrep da zero seguendo il capitolo: `src/lib.rs` con `search` e `search_case_insensitive` e i due test, `src/main.rs` con `Config::build`, `run`, gestione errori con `eprintln!` e `process::exit(1)`. Verifica `cargo test`, poi prova `cargo run -- body poem.txt` e `IGNORE_CASE=1 cargo run -- to poem.txt`, e controlla che `cargo run > output.txt` mostri l'errore a schermo.",
      hint: "Ricorda `use minigrep::{search, search_case_insensitive};` in main.rs e che la libreria ha lo stesso nome del package."
    },
    {
      title: "Argomento o variabile d'ambiente?",
      text: "Estendi `Config::build` in modo che la ricerca case-insensitive si possa attivare sia con `IGNORE_CASE` sia con un terzo argomento opzionale (es. `--ignore-case` / `--case-sensitive`). Decidi quale delle due fonti ha la precedenza e documentalo in un commento. Scrivi un test per `Config::build` (spostandolo in lib.rs se serve) che copra i casi.",
      hint: "`args.get(3)` restituisce un `Option<&String>`: comodo per un argomento facoltativo senza rischiare il panic."
    },
    {
      title: "Conteggio delle occorrenze",
      text: "Aggiungi a `lib.rs` una funzione `pub fn count<'a>(query: &str, contents: &'a str) -> usize` che conta le righe che contengono la query. Procedi in TDD: prima il test che fallisce (con uno stub che restituisce 0), poi l'implementazione. Infine fai stampare a `run` un riepilogo `N righe trovate` su stderr, così non sporca l'output redirezionato.",
      hint: "Ti serve davvero il lifetime `'a` se restituisci un `usize`? Prova a toglierlo."
    }
  ],
  quiz: [
    {
      q: "Lanci `cargo run -- needle haystack`. Qual è il valore di `args[1]` dopo `let args: Vec<String> = env::args().collect();`?",
      options: ["`\"--\"`", "`\"needle\"`", "`\"target/debug/minigrep\"`", "`\"haystack\"`"],
      answer: 1,
      explain: "`args[0]` è il nome del binario (es. `target/debug/minigrep`); `--` non arriva al programma perché serve a Cargo per separare i propri argomenti da quelli del programma. Quindi `args[1]` è `\"needle\"` e `args[2]` è `\"haystack\"`.",
      section: "12.1"
    },
    {
      q: "Perché nella riga `let args: Vec<String> = env::args().collect();` serve l'annotazione di tipo?",
      options: [
        "Perché `env::args` restituisce dati non validi senza annotazione",
        "Perché `collect` può creare molti tipi di collezione e Rust non può dedurre quale vuoi",
        "Perché le variabili di `main` vanno sempre annotate",
        "Perché `String` non implementa `Copy`"
      ],
      answer: 1,
      explain: "`collect` è generico sulla collezione di destinazione (`Vec`, `HashSet`, `String`…). Rust raramente richiede annotazioni, ma con `collect` spesso sì: qualcosa (l'annotazione della variabile o il turbofish `collect::<Vec<_>>()`) deve dire quale collezione costruire.",
      section: "12.1"
    },
    {
      q: "Cosa succede se un argomento passato al programma contiene Unicode non valido e usi `std::env::args`?",
      options: ["L'argomento viene saltato", "Viene sostituito con il carattere �", "Il programma va in panic", "`args` restituisce un `Err`"],
      answer: 2,
      explain: "`std::env::args` va in panic su Unicode non valido. Se devi gestire questi casi usa `std::env::args_os`, che produce `OsString` (dipendenti dalla piattaforma e meno comodi delle `String`).",
      section: "12.1"
    },
    {
      q: "Che tipo restituisce `fs::read_to_string(file_path)`?",
      options: ["`String`", "`Option<String>`", "`std::io::Result<String>`", "`&str`"],
      answer: 2,
      explain: "La lettura può fallire (file assente, permessi…), quindi restituisce `std::io::Result<String>`, cioè `Result<String, std::io::Error>`. Nel listing 12-4 lo si gestisce con `expect`, poi con `?` dentro `run`.",
      section: "12.2"
    },
    {
      q: "Secondo lo schema \"separare le responsabilità nei progetti binari\", quale di queste cose NON dovrebbe restare in `main`?",
      options: [
        "Chiamare il parsing della riga di comando",
        "Chiamare la funzione `run`",
        "La logica di ricerca nel testo",
        "Gestire l'errore restituito da `run`"
      ],
      answer: 2,
      explain: "`main` dovrebbe solo fare il parsing degli argomenti, impostare la configurazione, chiamare `run` e gestirne l'errore. La logica vera (qui la ricerca) va in `lib.rs`, dove si può testare: `main` non è testabile direttamente.",
      section: "12.3"
    },
    {
      q: "Perché il libro rinomina `Config::new` in `Config::build` quando la funzione inizia a restituire un `Result`?",
      options: [
        "Perché `new` è una parola chiave riservata",
        "Perché molti programmatori si aspettano che `new` non fallisca mai",
        "Perché le funzioni che restituiscono `Result` devono chiamarsi `build`",
        "Perché `new` non può essere una funzione associata"
      ],
      answer: 1,
      explain: "È una convenzione: `new` di solito non fallisce. Se la costruzione può fallire, un nome diverso (`build`) e un tipo di ritorno `Result` lo comunicano chiaramente a chi la usa. `new` non è una parola chiave in Rust.",
      section: "12.3"
    },
    {
      q: "In `Config::build(&args).unwrap_or_else(|err| { ... })`, cosa succede se il `Result` è `Ok(config)`?",
      options: [
        "Viene chiamata comunque la closure, con `err` vuoto",
        "Restituisce `config`, come farebbe `unwrap`",
        "Va in panic",
        "Restituisce `Ok(config)` senza modificarlo"
      ],
      answer: 1,
      explain: "Con `Ok` si comporta come `unwrap` e restituisce il valore interno. Solo con `Err` chiama la closure passandole il valore d'errore; nel nostro caso la closure stampa e chiama `process::exit(1)`.",
      section: "12.3"
    },
    {
      q: "Cosa significa il tipo di ritorno `Result<(), Box<dyn Error>>` di `run`?",
      options: [
        "`run` restituisce sempre un errore in una Box",
        "In caso di successo non restituisce dati utili; in caso d'errore restituisce un qualsiasi tipo che implementi il trait `Error`",
        "`run` può restituire solo errori di tipo `std::io::Error`",
        "È un tipo che vale solo dentro `main`"
      ],
      answer: 1,
      explain: "`()` nel caso `Ok` indica che chiamiamo `run` solo per i suoi effetti; `Box<dyn Error>` è un trait object che accetta errori di tipi diversi, purché implementino `Error`. Con `?` gli errori di I/O vengono propagati al chiamante.",
      section: "12.3"
    },
    {
      q: "Se in `main` scrivi solo `run(config);` (dove `run` restituisce un `Result`), cosa succede?",
      options: [
        "Errore di compilazione E0308",
        "Compila ma con un warning: *unused `Result` that must be used*",
        "Compila senza avvisi",
        "Panic a runtime se `run` fallisce"
      ],
      answer: 1,
      explain: "`Result` è marcato `#[must_use]`: ignorarlo produce un warning (`unused_must_use`), perché potresti star ignorando un errore. Il libro lo gestisce con `if let Err(e) = run(config) { ... }`.",
      section: "12.3"
    },
    {
      q: "Perché per gestire l'errore di `run` si usa `if let Err(e) = run(config)` invece di `unwrap_or_else`?",
      options: [
        "Perché `unwrap_or_else` non esiste su `Result`",
        "Perché in caso di successo `run` restituisce `()`, quindi non c'è un valore utile da estrarre: interessa solo rilevare l'errore",
        "Perché `if let` è più veloce",
        "Perché `run` restituisce un `Option`"
      ],
      answer: 1,
      explain: "`unwrap_or_else` serve quando vuoi il valore di successo (come il `Config` di `build`). Con `run`, il valore di successo sarebbe solo `()`: basta controllare se c'è un `Err`. Il corpo nei due casi è lo stesso: stampa ed esce.",
      section: "12.3"
    },
    {
      q: "Questa firma non compila. Qual è la correzione giusta secondo il libro?",
      code: String.raw`pub fn search(query: &str, contents: &str) -> Vec<&str> {
    vec![]
}`,
      options: [
        "`pub fn search<'a>(query: &'a str, contents: &'a str) -> Vec<&'a str>`",
        "`pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str>`",
        "`pub fn search(query: &'static str, contents: &str) -> Vec<&str>`",
        "`pub fn search(query: String, contents: String) -> Vec<String>`"
      ],
      answer: 1,
      explain: "L'errore è E0106 (*missing lifetime specifier*): con due parametri riferimento, Rust non sa da dove arriva il risultato. Le righe restituite sono slice di `contents`, quindi solo `contents` va legato a `'a`. Il compilatore suggerisce lo stesso lifetime ovunque (prima opzione), ma il libro sottolinea che è concettualmente sbagliato.",
      section: "12.4"
    },
    {
      q: "Qual è il primo passo del ciclo TDD descritto nel libro?",
      options: [
        "Scrivere l'implementazione completa",
        "Rifattorizzare il codice esistente",
        "Scrivere un test che fallisce e verificare che fallisca per il motivo atteso",
        "Scrivere la documentazione"
      ],
      answer: 2,
      explain: "TDD: (1) test che fallisce, verificando il motivo del fallimento; (2) codice minimo per farlo passare; (3) refactoring mantenendo i test verdi; (4) ripetere. Per questo il libro sostituisce `unimplemented!()` con `vec![]`: il test deve compilare e fallire per il motivo giusto, non per un panic.",
      section: "12.4"
    },
    {
      q: "Cosa stampa questo programma?",
      code: String.raw`fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let mut r = Vec::new();
    for line in contents.lines() {
        if line.contains(query) { r.push(line); }
    }
    r
}

fn main() {
    let text = "Rust:\nsafe, fast, productive.\nPick three.\nDuct tape.";
    println!("{}", search("duct", text).len());
}`,
      options: ["0", "1", "2", "3"],
      answer: 1,
      explain: "`contains` è case-sensitive: `\"duct\"` è contenuto in `productive` ma non in `Duct tape.` (D maiuscola). Il libro aggiunge proprio la riga `Duct tape.` al test per garantire che la ricerca case-sensitive non venga rotta.",
      section: "12.4"
    },
    {
      q: "In `search_case_insensitive`, perché si scrive `line.to_lowercase().contains(&query)` con la `&`?",
      options: [
        "Per evitare di spostare `line`",
        "Perché `query` ora è una `String` (creata da `to_lowercase`) e `contains` accetta una slice di stringa",
        "Perché `contains` richiede sempre un riferimento mutabile",
        "Non serve: è solo stile"
      ],
      answer: 1,
      explain: "`query.to_lowercase()` alloca una nuova `String` (con shadowing della `query` originale): non può essere una slice dei dati originali, perché ad esempio `\"rUsT\"` non contiene le minuscole. Passando `&query` otteniamo un `&String` che si converte nella slice richiesta da `contains`.",
      section: "12.5"
    },
    {
      q: "Con `let ignore_case = env::var(\"IGNORE_CASE\").is_ok();`, cosa succede lanciando `IGNORE_CASE=0 cargo run -- to poem.txt`?",
      options: [
        "Ricerca case-sensitive, perché il valore è 0",
        "Ricerca case-insensitive, perché la variabile è impostata",
        "Errore: il valore deve essere `true`",
        "Panic, perché `0` non è un booleano"
      ],
      answer: 1,
      explain: "`env::var` restituisce `Ok` se la variabile è impostata a qualunque valore, `Err` se non è impostata. `is_ok()` guarda solo questo, quindi anche `0` attiva la modalità case-insensitive.",
      section: "12.5"
    },
    {
      q: "Lanci `cargo run > output.txt` senza argomenti dopo aver sostituito i `println!` d'errore con `eprintln!`. Cosa ottieni?",
      options: [
        "Il messaggio d'errore finisce in `output.txt` e lo schermo resta vuoto",
        "Il messaggio d'errore appare a schermo e `output.txt` resta vuoto",
        "Il messaggio appare sia a schermo sia nel file",
        "Nessun messaggio da nessuna parte"
      ],
      answer: 1,
      explain: "`>` redirige solo lo standard output. `eprintln!` scrive su standard error, che non è rediretto e quindi resta a schermo. Prima della modifica, con `println!`, il messaggio finiva nel file: un comportamento scorretto per un programma da riga di comando.",
      section: "12.6"
    },
    {
      q: "Quale macro scrive su standard error?",
      options: ["`println!`", "`dbg!` soltanto", "`eprintln!`", "`panic!` soltanto"],
      answer: 2,
      explain: "`eprintln!` è l'equivalente di `println!` per stderr (esiste anche `eprint!` senza a-capo). Anche `dbg!` scrive su stderr, ma è pensata per il debug, non per i messaggi all'utente; `panic!` termina il thread. Il capitolo usa `eprintln!` per i due messaggi d'errore di `main`.",
      section: "12.6"
    }
  ]
});
