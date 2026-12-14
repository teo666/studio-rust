(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch09",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Rust non ha eccezioni: distingue gli errori **irrecuperabili** (bug, gestiti con la macro `panic!`) da quelli **recuperabili** (gestiti con il tipo `Result<T, E>`). Il capitolo mostra come provocare e leggere un panic, come gestire e propagare un `Result` (anche con l'operatore `?`) e come decidere, caso per caso, se è meglio andare in panic o restituire un errore al chiamante.",
  sections: [
    {
      id: "9.1",
      title: "Errori irrecuperabili con panic!",
      blocks: [
        { type: "p", text: "Gli errori fanno parte della vita di ogni programma, e Rust ti costringe spesso a riconoscere la possibilità di un errore **prima ancora che il codice compili**. Questo rende il programma più robusto: scopri e gestisci i problemi durante lo sviluppo invece che in produzione." },
        { type: "p", text: "Rust divide gli errori in due grandi categorie. Gli errori **recuperabili** (per esempio «file non trovato») sono situazioni in cui di solito vuoi segnalare il problema all'utente e magari riprovare. Gli errori **irrecuperabili** sono sempre sintomi di un bug, come accedere a una posizione oltre la fine di un array: in quel caso vuoi fermare il programma immediatamente." },
        { type: "p", text: "La maggior parte dei linguaggi tratta i due casi allo stesso modo, con le **eccezioni**. Rust non ha eccezioni: per gli errori recuperabili usa il tipo `Result<T, E>`, per quelli irrecuperabili la macro `panic!`, che interrompe l'esecuzione." },
        { type: "table", head: ["Tipo di errore", "Strumento", "Esempio"], rows: [
          ["Recuperabile", "`Result<T, E>`", "Il file da aprire non esiste: lo creo o chiedo un altro nome"],
          ["Irrecuperabile (bug)", "`panic!`", "Indice 99 su un vettore di 3 elementi"]
        ] },
        { type: "p", text: "In pratica un panic può nascere in due modi: compiendo un'azione che fa andare in panic il codice (come leggere oltre la fine di un vettore) oppure chiamando esplicitamente `panic!`. In entrambi i casi, per impostazione predefinita, il programma stampa un messaggio di errore, fa l'**unwinding** (risale lo stack ripulendo i dati), e termina." },
        { type: "p", text: "**Unwinding o abort?** Durante l'unwinding Rust risale lo stack e ripulisce i dati di ogni funzione che incontra: è un lavoro considerevole. L'alternativa è l'**abort** immediato, che termina il programma senza pulire nulla; sarà il sistema operativo a recuperare la memoria. Se vuoi un binario il più piccolo possibile puoi passare all'abort aggiungendo `panic = 'abort'` nelle sezioni `[profile]` del `Cargo.toml`. Per esempio, solo in modalità release:" },
        { type: "code", code: `[profile.release]
panic = 'abort'`, caption: "Cargo.toml: abort al posto dell'unwinding nel profilo release" },
        { type: "p", text: "Proviamo a chiamare `panic!` direttamente:" },
        { type: "code", code: `fn main() {
    panic!("crash and burn");
}`, caption: "Un panic esplicito: il programma termina subito", runnable: true },
        { type: "code", code: `thread 'main' (6018279) panicked at src/main.rs:2:5:
crash and burn
note: run with \`RUST_BACKTRACE=1\` environment variable to display a backtrace`, caption: "Output: messaggio, file, riga (2) e colonna (5) del panic" },
        { type: "p", text: "Il messaggio indica il testo passato a `panic!` e la posizione nel sorgente: `src/main.rs:2:5` significa riga 2, carattere 5. Qui la riga è nel nostro codice, ma spesso il `panic!` si trova dentro codice che noi chiamiamo (per esempio la libreria standard): allora file e riga indicati appartengono a **qualcun altro**, non alla riga del nostro codice che ha causato il problema." },
        { type: "p", text: "Vediamo proprio un panic che nasce dentro la libreria a causa di un bug nel nostro codice: accediamo all'indice 99 di un vettore di tre elementi." },
        { type: "code", code: `fn main() {
    let v = vec![1, 2, 3];
    v[99];
}`, caption: "Listing 9-1: accesso oltre la fine del vettore → panic", runnable: true },
        { type: "code", code: `thread 'main' (6017887) panicked at src/main.rs:4:6:
index out of bounds: the len is 3 but the index is 99
note: run with \`RUST_BACKTRACE=1\` environment variable to display a backtrace`, caption: "Output" },
        { type: "p", text: "Perché un panic e non «un valore qualsiasi»? In C leggere oltre la fine di una struttura dati è **undefined behavior**: potresti ottenere ciò che si trova in quella zona di memoria, anche se non appartiene alla struttura. Si chiama **buffer overread** e può diventare una vulnerabilità di sicurezza se un attaccante riesce a manipolare l'indice per leggere dati che non dovrebbe. Rust invece si rifiuta di continuare: con `[]` non esiste un elemento corretto da restituire, quindi si ferma." },
        { type: "p", text: "La riga `note:` suggerisce la variabile d'ambiente `RUST_BACKTRACE`. Un **backtrace** è l'elenco di tutte le funzioni chiamate fino al punto del panic. Il trucco per leggerlo: parti dall'alto e scendi finché non trovi file **scritti da te**. Quello è il punto da cui nasce il problema; le righe sopra sono codice chiamato dal tuo, quelle sotto sono codice che ha chiamato il tuo (core, libreria standard, crate esterni)." },
        { type: "code", code: `$ RUST_BACKTRACE=1 cargo run
thread 'main' panicked at src/main.rs:4:6:
index out of bounds: the len is 3 but the index is 99
stack backtrace:
   0: rust_begin_unwind
   1: core::panicking::panic_fmt
   2: core::panicking::panic_bounds_check
   3: <usize as core::slice::index::SliceIndex<[T]>>::index
   4: core::slice::index::<impl core::ops::index::Index<I> for [T]>::index
   5: <alloc::vec::Vec<T,A> as core::ops::index::Index<I>>::index
   6: panic::main
             at ./src/main.rs:4:6
   7: core::ops::function::FnOnce::call_once
note: Some details are omitted, run with \`RUST_BACKTRACE=full\` for a verbose backtrace.`, caption: "Listing 9-2 (abbreviato): la riga 6 è la prima che punta al nostro file" },
        { type: "tip", text: "`RUST_BACKTRACE` va impostata a **qualsiasi valore diverso da `0`** (di solito `1`; `full` per il backtrace completo). Per avere backtrace con file e righe servono i **simboli di debug**, attivi di default con `cargo build`/`cargo run` **senza** `--release`." },
        { type: "warn", text: "Il file indicato nella prima riga del panic non è sempre il colpevole: se il panic avviene dentro la libreria standard (come per `v[99]`), cerca nel backtrace la prima riga che menziona un file tuo. Poi chiediti quale azione, con quali valori, ha causato il panic, e cosa il codice avrebbe dovuto fare invece." }
      ]
    },
    {
      id: "9.2",
      title: "Errori recuperabili con Result",
      blocks: [
        { type: "p", text: "La maggior parte degli errori non è così grave da dover fermare tutto. Se apri un file e l'operazione fallisce perché il file non esiste, potresti volerlo creare invece di terminare il processo. Per questi casi c'è l'enum `Result`, già visto nel capitolo 2:" },
        { type: "code", code: `enum Result<T, E> {
    Ok(T),
    Err(E),
}`, caption: "Definizione di Result (fornita dalla libreria standard)" },
        { type: "p", text: "`T` ed `E` sono **parametri di tipo generici** (li vedremo a fondo nel capitolo 10): `T` è il tipo del valore restituito in caso di successo dentro `Ok`, `E` è il tipo dell'errore dentro `Err`. Grazie ai generici, lo stesso `Result` (e tutti i suoi metodi) funziona per qualunque combinazione di tipi di successo e di errore." },
        { type: "p", text: "`File::open` restituisce un `Result<std::fs::File, std::io::Error>`: in caso di successo un **file handle**, in caso di errore un `io::Error` con le informazioni sul problema (file inesistente, permessi insufficienti…). Il modo più basilare di gestirlo è un `match`:" },
        { type: "code", code: `use std::fs::File;

fn main() {
    let greeting_file_result = File::open("hello.txt");

    let greeting_file = match greeting_file_result {
        Ok(file) => file,
        Err(error) => panic!("Problem opening the file: {error:?}"),
    };
}`, caption: "Listing 9-4: gestire le varianti di Result con match", runnable: true },
        { type: "p", text: "Come `Option`, anche `Result` e le sue varianti `Ok`/`Err` sono nel **prelude**: non serve scrivere `Result::Ok`. Se `hello.txt` non esiste, l'output sarà qualcosa come `Problem opening the file: Os { code: 2, kind: NotFound, message: \"No such file or directory\" }`." },
        { type: "p", text: "**Distinguere errori diversi.** Il codice sopra va in panic qualunque sia il motivo del fallimento. Spesso però vogliamo reazioni diverse: se il file non esiste lo creiamo, per altri errori (es. permessi) andiamo in panic. `io::Error` ha un metodo `kind()` che restituisce un `io::ErrorKind`, un enum con una variante per ogni tipo di errore di I/O:" },
        { type: "code", code: `use std::fs::File;
use std::io::ErrorKind;

fn main() {
    let greeting_file_result = File::open("hello.txt");

    let greeting_file = match greeting_file_result {
        Ok(file) => file,
        Err(error) => match error.kind() {
            ErrorKind::NotFound => match File::create("hello.txt") {
                Ok(fc) => fc,
                Err(e) => panic!("Problem creating the file: {e:?}"),
            },
            _ => {
                panic!("Problem opening the file: {error:?}");
            }
        },
    };
}`, caption: "Listing 9-5: reagire in modo diverso a errori diversi", runnable: true },
        { type: "p", text: "Nota che anche `File::create` può fallire, quindi serve un secondo `match` annidato. Tre livelli di `match` sono tanti: `match` è potente ma primitivo. Con le **closure** (capitolo 13) potrai usare i metodi di `Result` come `unwrap_or_else` per esprimere la stessa logica in modo più compatto:" },
        { type: "code", code: `use std::fs::File;
use std::io::ErrorKind;

fn main() {
    let greeting_file = File::open("hello.txt").unwrap_or_else(|error| {
        if error.kind() == ErrorKind::NotFound {
            File::create("hello.txt").unwrap_or_else(|error| {
                panic!("Problem creating the file: {error:?}");
            })
        } else {
            panic!("Problem opening the file: {error:?}");
        }
    });
}`, caption: "Stesso comportamento del Listing 9-5, senza match", runnable: true },
        { type: "p", text: "**Scorciatoie per il panic: `unwrap` ed `expect`.** `unwrap` si comporta esattamente come il `match` del Listing 9-4: se il `Result` è `Ok` restituisce il valore interno, se è `Err` chiama `panic!` per noi, con un messaggio predefinito. `expect` fa lo stesso ma ti lascia scegliere il messaggio:" },
        { type: "code", code: `use std::fs::File;

fn main() {
    let greeting_file = File::open("hello.txt")
        .expect("hello.txt should be included in this project");
}`, caption: "expect: il messaggio spiega perché ci aspettavamo il successo", runnable: true },
        { type: "code", code: `// con unwrap():
called \`Result::unwrap()\` on an \`Err\` value: Os { code: 2, kind: NotFound, message: "No such file or directory" }
// con expect(...):
hello.txt should be included in this project: Os { code: 2, kind: NotFound, message: "No such file or directory" }`, caption: "I due messaggi di panic a confronto" },
        { type: "tip", text: "Nel codice di qualità «da produzione» la maggior parte dei Rustacean preferisce `expect` a `unwrap`, scrivendo nel messaggio **perché** l'operazione dovrebbe sempre riuscire. Se un giorno l'ipotesi si rivela sbagliata, avrai più informazioni per il debug." },
        { type: "p", text: "**Propagare gli errori.** Quando una funzione chiama qualcosa che può fallire, invece di gestire l'errore internamente può **restituirlo al chiamante**, che magari ha più contesto per decidere cosa fare. Si chiama **propagazione** dell'errore. Ecco una funzione che legge un nome utente da file, scritta «a mano» con `match`:" },
        { type: "code", code: `use std::fs::File;
use std::io::{self, Read};

fn read_username_from_file() -> Result<String, io::Error> {
    let username_file_result = File::open("hello.txt");

    let mut username_file = match username_file_result {
        Ok(file) => file,
        Err(e) => return Err(e),
    };

    let mut username = String::new();

    match username_file.read_to_string(&mut username) {
        Ok(_) => Ok(username),
        Err(e) => Err(e),
    }
}

fn main() {
    match read_username_from_file() {
        Ok(name) => println!("Utente: {name}"),
        Err(e) => println!("Impossibile leggere il nome: {e}"),
    }
}`, caption: "Listing 9-6 (con un main aggiunto): propagazione con match", runnable: true },
        { type: "p", text: "Il tipo di ritorno è `Result<String, io::Error>`: abbiamo scelto `io::Error` perché è proprio il tipo d'errore restituito da entrambe le operazioni che possono fallire (`File::open` e `read_to_string`). Nel primo `match` usiamo `return Err(e)` per uscire subito; nel secondo non serve `return` perché è l'ultima espressione della funzione. Sarà il chiamante a decidere se andare in panic, usare un nome di default o cercarlo altrove." },
        { type: "p", text: "**L'operatore `?`.** Questo schema è così comune che Rust offre una scorciatoia. Messo dopo un `Result`, `?` funziona quasi come il `match` precedente: se il valore è `Ok`, l'espressione vale il contenuto di `Ok` e il programma prosegue; se è `Err`, l'errore viene **restituito dall'intera funzione** come con `return`." },
        { type: "code", code: `use std::fs::File;
use std::io::{self, Read};

fn read_username_from_file() -> Result<String, io::Error> {
    let mut username_file = File::open("hello.txt")?;
    let mut username = String::new();
    username_file.read_to_string(&mut username)?;
    Ok(username)
}

fn main() {
    println!("{:?}", read_username_from_file());
}`, caption: "Listing 9-7: la stessa funzione con ?", runnable: true },
        { type: "p", text: "C'è una differenza importante rispetto al `match`: i valori d'errore su cui si usa `?` passano per la funzione `from` del trait `From`, che converte un tipo in un altro. L'errore ricevuto viene così **convertito nel tipo d'errore dichiarato nel tipo di ritorno** della funzione corrente. È utile quando una funzione usa un unico tipo d'errore per rappresentare tutti i modi in cui può fallire: se definisci `impl From<io::Error> for OurError`, ogni `?` su un `io::Error` lo trasformerà automaticamente in `OurError`." },
        { type: "code", code: `use std::fs::File;
use std::io;

#[derive(Debug)]
enum OurError {
    Io(io::Error),
}

impl From<io::Error> for OurError {
    fn from(e: io::Error) -> Self {
        OurError::Io(e)
    }
}

fn open_config() -> Result<File, OurError> {
    // File::open restituisce io::Error: ? chiama OurError::from automaticamente
    let f = File::open("config.txt")?;
    Ok(f)
}

fn main() {
    println!("{:?}", open_config().is_err());
}`, caption: "Variante: ? converte io::Error in un tipo d'errore nostro tramite From", runnable: true },
        { type: "p", text: "Si può accorciare ancora concatenando le chiamate subito dopo il `?`, e la libreria standard offre perfino `fs::read_to_string`, che apre il file, crea la `String`, la riempie e la restituisce in un colpo solo:" },
        { type: "code", code: `use std::fs::{self, File};
use std::io::{self, Read};

// Listing 9-8: concatenare dopo ?
fn read_username_chained() -> Result<String, io::Error> {
    let mut username = String::new();
    File::open("hello.txt")?.read_to_string(&mut username)?;
    Ok(username)
}

// Listing 9-9: la versione più corta
fn read_username_short() -> Result<String, io::Error> {
    fs::read_to_string("hello.txt")
}

fn main() {
    println!("{:?}", read_username_chained().is_ok());
    println!("{:?}", read_username_short().is_ok());
}`, caption: "Due forme equivalenti e più compatte", runnable: true },
        { type: "p", text: "**Dove si può usare `?`.** Poiché `?` fa un ritorno anticipato dalla funzione, si può usare solo in funzioni il cui tipo di ritorno è **compatibile** con il valore su cui lo applichi: `Result`, `Option` o un altro tipo che implementa `FromResidual`. Usarlo in un `main` che restituisce `()` non compila:" },
        { type: "code", code: `use std::fs::File;

fn main() {
    let greeting_file = File::open("hello.txt")?;
}`, compileError: true, caption: "Listing 9-10 — NON compila: error[E0277]: the `?` operator can only be used in a function that returns `Result` or `Option`" },
        { type: "p", text: "Le soluzioni sono due: cambiare il tipo di ritorno della funzione in uno compatibile (se nulla lo impedisce), oppure gestire il `Result` con `match` o con uno dei suoi metodi." },
        { type: "p", text: "**`?` su `Option`.** Funziona in modo analogo, ma solo in funzioni che restituiscono `Option`: se il valore è `None`, la funzione restituisce subito `None`; se è `Some`, l'espressione vale il contenuto e si prosegue." },
        { type: "code", code: `fn last_char_of_first_line(text: &str) -> Option<char> {
    text.lines().next()?.chars().last()
}

fn main() {
    assert_eq!(
        last_char_of_first_line("Hello, world\\nHow are you today?"),
        Some('d')
    );
    assert_eq!(last_char_of_first_line(""), None);
    assert_eq!(last_char_of_first_line("\\nhi"), None);
    println!("Tutte le asserzioni sono passate");
}`, caption: "Listing 9-11: ? su Option", runnable: true },
        { type: "p", text: "Qui `next()` restituisce `None` se il testo è vuoto (e `?` esce con `None`); altrimenti estrae la prima riga, di cui prendiamo l'ultimo carattere. Anche `last()` restituisce un `Option`, perché la prima riga può essere vuota (come in `\"\\nhi\"`)." },
        { type: "warn", text: "Non puoi **mescolare**: `?` su un `Result` funziona in una funzione che restituisce `Result`, `?` su un `Option` in una che restituisce `Option`. `?` non converte automaticamente un `Result` in `Option` o viceversa: usa esplicitamente `.ok()` (su `Result`) o `.ok_or(...)` (su `Option`)." },
        { type: "p", text: "**`main` che restituisce `Result`.** `main` è speciale (è il punto di ingresso e di uscita del programma), ma oltre a `()` può restituire `Result<(), E>`. Così puoi usare `?` anche dentro `main`:" },
        { type: "code", code: `use std::error::Error;
use std::fs::File;

fn main() -> Result<(), Box<dyn Error>> {
    let greeting_file = File::open("hello.txt")?;

    Ok(())
}`, caption: "Listing 9-12: main restituisce Result e può usare ?", runnable: true },
        { type: "p", text: "`Box<dyn Error>` è un **trait object** (capitolo 18): per ora leggilo come «qualsiasi tipo di errore». Anche se oggi il corpo restituisce solo `io::Error`, questa firma resterà corretta se in futuro aggiungi codice che produce altri tipi di errore." },
        { type: "p", text: "Quando `main` restituisce `Result<(), E>`, l'eseguibile termina con codice di uscita `0` se `main` restituisce `Ok(())` e con un codice **diverso da zero** se restituisce `Err`, seguendo la convenzione dei programmi C. Più in generale, `main` può restituire qualunque tipo che implementi il trait `std::process::Termination`, che ha una funzione `report` che restituisce un `ExitCode`." }
      ]
    },
    {
      id: "9.3",
      title: "panic! o non panic!?",
      blocks: [
        { type: "p", text: "Quando il codice va in panic non c'è modo di recuperare. Chiamando `panic!` stai decidendo **al posto del chiamante** che la situazione è irrecuperabile. Restituendo un `Result`, invece, gli lasci la scelta: può tentare un recupero adatto al suo contesto, oppure decidere che quell'`Err` è irrecuperabile e chiamare lui `panic!`. Per questo **restituire `Result` è una buona scelta predefinita** per una funzione che può fallire." },
        { type: "p", text: "**Esempi, prototipi e test.** In un esempio didattico, un codice di gestione degli errori robusto renderebbe meno chiaro il concetto: un `unwrap` è inteso come segnaposto per la gestione degli errori vera. Durante la prototipazione `unwrap` ed `expect` sono comodissimi e lasciano **marcatori chiari** dei punti da irrobustire più tardi. Nei test, se una chiamata fallisce vuoi che fallisca l'intero test, anche se quella chiamata non è la funzionalità sotto test: poiché un test fallisce proprio con un panic, `unwrap` ed `expect` sono esattamente ciò che serve." },
        { type: "p", text: "**Quando ne sai più del compilatore.** È accettabile usare `expect` quando una logica che il compilatore non capisce garantisce che il `Result` sarà `Ok`. Documenta il motivo nel messaggio:" },
        { type: "code", code: `use std::net::IpAddr;

fn main() {
    let home: IpAddr = "127.0.0.1"
        .parse()
        .expect("Hardcoded IP address should be valid");
    println!("{home}");
}`, caption: "Un indirizzo scritto nel codice è sicuramente valido", runnable: true },
        { type: "p", text: "Avere una stringa valida scritta nel codice non cambia il tipo di ritorno di `parse`: è sempre un `Result`, e il compilatore ci obbliga a gestirlo. Il messaggio dell'`expect` documenta l'ipotesi («è hardcoded»): se un giorno l'indirizzo arriverà dall'utente, ci ricorderà di sostituire `expect` con una gestione degli errori vera." },
        { type: "p", text: "**Linee guida.** È consigliabile andare in panic quando il codice potrebbe finire in uno **stato non valido** (bad state): un'ipotesi, una garanzia, un contratto o un invariante è stato violato, per esempio da valori non validi, contraddittori o mancanti, **e** in più vale almeno uno di questi punti:" },
        { type: "list", items: [
          "lo stato non valido è **inatteso**, non qualcosa che capita ogni tanto (come un utente che inserisce dati nel formato sbagliato);",
          "il codice successivo **ha bisogno** di non trovarsi in quello stato, invece di ricontrollare il problema a ogni passo;",
          "non c'è un buon modo di **codificare** questa informazione nei tipi che usi (vedremo un esempio nel capitolo 18)."
        ] },
        { type: "p", text: "Se qualcuno chiama il tuo codice con valori privi di senso, è meglio restituire un errore, se possibile, così chi usa la libreria decide cosa fare. Ma se continuare potrebbe essere **insicuro o dannoso**, `panic!` è la scelta migliore: avvisa lo sviluppatore del bug nel suo codice, da correggere durante lo sviluppo. `panic!` è appropriato anche quando codice esterno fuori dal tuo controllo restituisce uno stato non valido che non hai modo di sistemare." },
        { type: "p", text: "Quando invece il fallimento è **previsto**, è più giusto restituire un `Result`: un parser che riceve dati malformati, una richiesta HTTP che risponde che hai superato il rate limit. Il `Result` comunica che il fallimento è una possibilità attesa che il chiamante deve gestire." },
        { type: "p", text: "**Contratti.** Se un'operazione con valori non validi può mettere a rischio l'utente, verifica prima i valori e vai in panic se non sono validi: è soprattutto una questione di **sicurezza**. È il motivo per cui la libreria standard va in panic su un accesso fuori dai limiti. Molte funzioni hanno un **contratto**: il loro comportamento è garantito solo se gli input rispettano certi requisiti. Una violazione del contratto indica sempre un bug **del chiamante**, che non ha modo ragionevole di recuperare: deve correggere il codice. I contratti, soprattutto quando la violazione causa un panic, vanno spiegati nella documentazione dell'API." },
        { type: "tip", text: "Molti controlli li fa il **sistema dei tipi** al posto tuo. Se un parametro ha un tipo concreto invece di un `Option`, sai già che c'è un valore: chi prova a passare «niente» non compila nemmeno. Se usi `u32`, il valore non può essere negativo. Meno controlli a runtime, meno codice verboso." },
        { type: "p", text: "**Tipi personalizzati per la validazione.** Nel gioco dell'indovinello del capitolo 2 il numero doveva stare tra 1 e 100, ma non lo verificavamo. Potremmo controllarlo con un `if` dentro il ciclo, ma se molte funzioni avessero lo stesso requisito, ripetere il controllo ovunque sarebbe noioso (e potrebbe pesare sulle prestazioni). Meglio creare un **tipo** la cui sola esistenza garantisce la validità:" },
        { type: "code", code: `pub struct Guess {
    value: i32, // privato: nessuno può impostarlo senza passare da new
}

impl Guess {
    pub fn new(value: i32) -> Guess {
        if value < 1 || value > 100 {
            panic!("Guess value must be between 1 and 100, got {value}.");
        }

        Guess { value }
    }

    pub fn value(&self) -> i32 {
        self.value
    }
}

fn main() {
    let g = Guess::new(42);
    println!("Valore valido: {}", g.value());
    // Guess::new(200); // andrebbe in panic: violazione del contratto
}`, caption: "Listing 9-13 (con main): un Guess esiste solo con valori tra 1 e 100", runnable: true },
        { type: "p", text: "`Guess::new` controlla l'intervallo e va in panic se il valore è fuori: chi la chiama con 200 ha un bug da correggere. Il metodo `value` è un **getter**, necessario perché il campo `value` è **privato**: il codice fuori dal modulo non può costruire un `Guess` scrivendo direttamente il campo, quindi deve passare per `new`. Ogni funzione che accetta o restituisce un `Guess` invece di un `i32` può fidarsi del valore senza ricontrollarlo." },
        { type: "warn", text: "Il campo deve restare privato: se fosse `pub`, qualcuno potrebbe scrivere `Guess { value: 500 }` aggirando la validazione, e l'intera garanzia crollerebbe." }
      ]
    }
  ],
  keyPoints: [
    "Rust non ha eccezioni: `panic!` per gli errori irrecuperabili (bug), `Result<T, E>` per quelli recuperabili.",
    "Di default un panic fa l'unwinding dello stack; con `panic = 'abort'` nel profilo di Cargo.toml si termina subito (binario più piccolo).",
    "`RUST_BACKTRACE=1` mostra il backtrace: leggilo dall'alto fino alla prima riga che punta a un tuo file; servono i simboli di debug (niente `--release`).",
    "`unwrap` va in panic con un messaggio predefinito; `expect` permette di spiegare perché ci si aspettava il successo, ed è preferito nel codice di produzione.",
    "`io::Error::kind()` restituisce un `io::ErrorKind` (es. `NotFound`) per reagire in modo diverso a errori diversi.",
    "L'operatore `?` restituisce subito l'`Err` (o il `None`) dalla funzione corrente, convertendo l'errore con `From::from` nel tipo d'errore del tipo di ritorno.",
    "`?` si usa solo in funzioni che restituiscono `Result`, `Option` o un tipo che implementa `FromResidual`; non converte da `Result` a `Option` o viceversa (usa `ok()` / `ok_or()`).",
    "`main` può restituire `Result<(), Box<dyn Error>>`: `Ok` → exit code 0, `Err` → exit code diverso da 0 (trait `Termination`).",
    "Restituire `Result` è la scelta predefinita; `panic!` è adatto a esempi, prototipi, test, contratti violati e stati non validi inattesi o pericolosi.",
    "Si possono usare i tipi (campi privati + costruttore che valida) per garantire invarianti senza ripetere i controlli ovunque."
  ],
  exercises: [
    {
      title: "Leggi un numero da file",
      text: "Scrivi `fn leggi_numero(path: &str) -> Result<i32, Box<dyn std::error::Error>>` che legge un file con `fs::read_to_string`, fa `trim()` e `parse::<i32>()`, usando `?` per entrambe le operazioni. In `main` (che restituisce anch'esso `Result<(), Box<dyn Error>>`) stampa il numero. Prova con un file mancante, con un file contenente `abc` e con uno contenente `42`, osservando messaggio e codice di uscita (`echo $?`).",
      hint: "`?` funziona su errori di tipo diverso (`io::Error` e `ParseIntError`) perché entrambi si convertono in `Box<dyn Error>` tramite `From`."
    },
    {
      title: "Crea il file se manca",
      text: "Riscrivi il Listing 9-5 in una funzione `apri_o_crea(path: &str) -> Result<File, io::Error>` che, invece di andare in panic, **propaga** gli errori diversi da `NotFound` e crea il file se non esiste. Chiamala da `main` e gestisci il risultato con `match`.",
      hint: "Fai `match File::open(path)`; nel ramo `Err(e) if e.kind() == ErrorKind::NotFound` restituisci `File::create(path)`, negli altri `Err(e)` restituisci `Err(e)`."
    },
    {
      title: "Un tipo che valida",
      text: "Crea in un modulo `percentuale` una struct `Percentuale` con un campo privato `u8` e un costruttore `pub fn new(v: u8) -> Result<Percentuale, String>` che rifiuta valori sopra 100. Poi aggiungi una seconda versione `new_or_panic` che va in panic. Rifletti: in quali situazioni useresti l'una o l'altra secondo le linee guida della sezione 9.3?",
      hint: "Valori che arrivano dall'utente → `Result` (il fallimento è previsto). Valori scritti dal programmatore che violano il contratto → panic."
    },
    {
      title: "Esplora il backtrace",
      text: "Crea un progetto con tre funzioni annidate (`main` → `a` → `b`) dove `b` accede a `v[10]` su un vettore di 3 elementi. Esegui `RUST_BACKTRACE=1 cargo run`, poi `cargo run --release` con la stessa variabile, e confronta: qual è la prima riga che punta al tuo codice? Cosa cambia senza simboli di debug?"
    }
  ],
  quiz: [
    {
      q: "Come gestisce Rust i due grandi gruppi di errori?",
      options: [
        "Con le eccezioni (`try`/`catch`) per entrambi",
        "Con `Result<T, E>` per gli errori recuperabili e con `panic!` per quelli irrecuperabili",
        "Con `Option<T>` per tutti gli errori",
        "Con codici di ritorno interi come in C"
      ],
      answer: 1,
      explain: "Rust non ha eccezioni. Distingue esplicitamente gli errori recuperabili (es. file non trovato), rappresentati con il tipo `Result<T, E>`, dagli errori irrecuperabili, che sono sintomi di bug e fermano il programma con `panic!`.",
      section: "9.1"
    },
    {
      q: "Cosa fa per impostazione predefinita un programma Rust quando va in panic?",
      options: [
        "Termina immediatamente senza pulire nulla",
        "Ignora l'errore e continua",
        "Stampa un messaggio, fa l'unwinding dello stack ripulendo i dati delle funzioni, ed esce",
        "Chiede all'utente se continuare"
      ],
      answer: 2,
      explain: "Il comportamento predefinito è l'**unwinding**: Rust risale lo stack e ripulisce i dati di ogni funzione. Terminare subito senza pulizia è l'**abort**, che va attivato esplicitamente con `panic = 'abort'` in un profilo del `Cargo.toml`.",
      section: "9.1"
    },
    {
      q: "Perché potresti aggiungere `panic = 'abort'` al profilo `[profile.release]`?",
      options: [
        "Per rendere il binario più piccolo, rinunciando all'unwinding",
        "Per poter recuperare dai panic",
        "Per avere backtrace più dettagliati",
        "Per trasformare i panic in `Result`"
      ],
      answer: 0,
      explain: "L'unwinding richiede parecchio lavoro (e codice). Con l'abort il programma termina senza pulizia e la memoria viene recuperata dal sistema operativo: il libro lo suggerisce quando serve un binario il più piccolo possibile.",
      section: "9.1"
    },
    {
      q: "Leggendo un backtrace prodotto con `RUST_BACKTRACE=1`, dove trovi di solito l'origine del problema?",
      options: [
        "Nella primissima riga, sempre",
        "Nell'ultima riga del backtrace",
        "Partendo dall'alto, nella prima riga che menziona un file scritto da te",
        "Nella riga che contiene `rust_begin_unwind`"
      ],
      answer: 2,
      explain: "Il backtrace elenca le funzioni chiamate fino al panic. Le righe in alto sono spesso codice della libreria standard (chiamato dal tuo), quelle in basso codice che ha chiamato il tuo. La prima riga che punta a un tuo file è il punto da cui partire per l'indagine.",
      section: "9.1"
    },
    {
      q: "Che cosa succede eseguendo questo programma?",
      code: "fn main() {\n    let v = vec![1, 2, 3];\n    v[99];\n}",
      options: [
        "Non compila: indice fuori dai limiti",
        "Legge un valore casuale dalla memoria (buffer overread)",
        "Va in panic a runtime: `index out of bounds: the len is 3 but the index is 99`",
        "Restituisce `None`"
      ],
      answer: 2,
      explain: "Compila, ma a runtime Rust si rifiuta di leggere oltre la fine del vettore e va in panic. In C sarebbe undefined behavior (buffer overread, potenziale falla di sicurezza). Se vuoi un `Option` devi usare `v.get(99)`, non `[]`.",
      section: "9.1"
    },
    {
      q: "Qual è la differenza tra `unwrap()` ed `expect(\"msg\")` su un `Result`?",
      options: [
        "`expect` non va mai in panic",
        "Entrambi restituiscono il valore in `Ok` o vanno in panic su `Err`; `expect` usa il messaggio che gli passi invece di quello predefinito",
        "`unwrap` propaga l'errore al chiamante, `expect` no",
        "`expect` funziona solo su `Option`"
      ],
      answer: 1,
      explain: "Si comportano allo stesso modo, ma `expect` permette di scrivere perché ci si aspettava il successo, rendendo il panic più facile da diagnosticare. Per questo nel codice di produzione la maggior parte dei Rustacean preferisce `expect`.",
      section: "9.2"
    },
    {
      q: "Cosa fa l'operatore `?` applicato a un valore `Err(e)` dentro una funzione che restituisce `Result<T, MioErrore>`?",
      options: [
        "Va in panic con il messaggio di `e`",
        "Restituisce subito dalla funzione `Err(From::from(e))`, convertendo l'errore nel tipo `MioErrore`",
        "Ignora l'errore e continua con un valore di default",
        "Restituisce `None`"
      ],
      answer: 1,
      explain: "`?` fa un ritorno anticipato dell'errore come farebbe `return Err(e)`, ma prima lo passa per `From::from`: se esiste `impl From<TipoDiE> for MioErrore`, la conversione avviene automaticamente. Questa è la differenza rispetto al `match` scritto a mano.",
      section: "9.2"
    },
    {
      q: "Questo codice compila?",
      code: "use std::fs::File;\n\nfn main() {\n    let f = File::open(\"hello.txt\")?;\n}",
      options: [
        "Sì, `?` funziona ovunque",
        "No: error[E0277], `?` si può usare solo in una funzione che restituisce `Result`, `Option` o un altro tipo che implementa `FromResidual`",
        "Sì, ma va sempre in panic",
        "No: manca `use std::io::Read`"
      ],
      answer: 1,
      explain: "Questo `main` restituisce `()`, che non è compatibile con il ritorno anticipato di un `Err`. Le soluzioni: cambiare la firma in `fn main() -> Result<(), Box<dyn Error>>` (aggiungendo `Ok(())` in fondo) oppure gestire il `Result` con `match` o con i suoi metodi.",
      section: "9.2"
    },
    {
      q: "In una funzione che restituisce `Option<char>`, puoi usare `?` su un `Result<String, io::Error>`?",
      options: [
        "Sì, `?` converte automaticamente il `Result` in `Option`",
        "Sì, ma solo se l'errore implementa `Display`",
        "No: `?` non converte tra `Result` e `Option`; puoi convertire esplicitamente con `.ok()` prima di applicare `?`",
        "No, `?` non funziona mai con `Option`"
      ],
      answer: 2,
      explain: "`?` su `Result` funziona in funzioni che restituiscono `Result`, su `Option` in funzioni che restituiscono `Option`; non si possono mescolare. Per passare da uno all'altro si usa `ok()` su `Result` (scarta l'errore) o `ok_or(err)` su `Option`.",
      section: "9.2"
    },
    {
      q: "Cosa restituisce `last_char_of_first_line(\"\\nhi\")`?",
      code: "fn last_char_of_first_line(text: &str) -> Option<char> {\n    text.lines().next()?.chars().last()\n}",
      options: ["`Some('i')`", "`Some('h')`", "`None`", "Va in panic"],
      answer: 2,
      explain: "La prima riga di `\"\\nhi\"` è la stringa vuota: `next()` restituisce `Some(\"\")`, quindi `?` non esce, ma `chars().last()` su una stringa vuota dà `None`. Il `?` uscirebbe con `None` solo se il testo intero fosse vuoto.",
      section: "9.2"
    },
    {
      q: "Se `main` ha firma `fn main() -> Result<(), Box<dyn Error>>` e restituisce un `Err`, cosa succede all'uscita del processo?",
      options: [
        "L'eseguibile termina con codice 0",
        "L'eseguibile termina con un codice diverso da 0",
        "Il programma non compila",
        "L'errore viene ignorato silenziosamente"
      ],
      answer: 1,
      explain: "Seguendo la convenzione dei programmi C, `Ok(())` produce exit code 0 e `Err` un codice diverso da zero. In generale `main` può restituire qualunque tipo che implementi `std::process::Termination`, il cui metodo `report` restituisce un `ExitCode`.",
      section: "9.2"
    },
    {
      q: "Come si ottiene il tipo specifico di un errore di I/O, per esempio per distinguere «file non trovato» dagli altri errori?",
      options: [
        "Confrontando il messaggio dell'errore con una stringa",
        "Chiamando `error.kind()`, che restituisce una variante di `io::ErrorKind` come `ErrorKind::NotFound`",
        "Con `error.code() == 404`",
        "Non è possibile: tutti gli errori di I/O sono uguali"
      ],
      answer: 1,
      explain: "`io::Error` è una struct con un metodo `kind()` che restituisce un `io::ErrorKind`, un enum con una variante per ogni categoria di errore di I/O. Fare `match` su `error.kind()` permette di creare il file se manca e andare in panic (o propagare) negli altri casi.",
      section: "9.2"
    },
    {
      q: "Secondo il libro, qual è la scelta predefinita più sensata per una funzione che può fallire?",
      options: [
        "Chiamare sempre `panic!`, così l'errore non passa inosservato",
        "Restituire un `Result`, lasciando al chiamante la decisione su come gestire l'errore",
        "Restituire un valore di default",
        "Stampare l'errore e continuare"
      ],
      answer: 1,
      explain: "Con `panic!` decidi tu, al posto del chiamante, che la situazione è irrecuperabile. Con `Result` il chiamante può recuperare in modo adatto al suo contesto oppure trasformare l'errore in panic. Per questo `Result` è un buon default.",
      section: "9.3"
    },
    {
      q: "In quale di questi casi il libro considera appropriato restituire un `Result` invece di andare in panic?",
      options: [
        "Il chiamante ha violato il contratto della funzione passando un indice negativo",
        "Un parser riceve dati malformati",
        "Un invariante interno della struttura dati è stato rotto",
        "Continuare l'esecuzione potrebbe esporre una vulnerabilità di sicurezza"
      ],
      answer: 1,
      explain: "Quando il fallimento è **previsto** (dati malformati in un parser, una risposta HTTP di rate limit) si restituisce `Result`. Contratti violati, invarianti rotti e situazioni pericolose sono invece casi in cui il panic è giustificato.",
      section: "9.3"
    },
    {
      q: "Perché è accettabile scrivere `\"127.0.0.1\".parse::<IpAddr>().expect(\"Hardcoded IP address should be valid\")`?",
      options: [
        "Perché `parse` su stringhe letterali non restituisce `Result`",
        "Perché sappiamo, a differenza del compilatore, che la stringa scritta nel codice è valida; il messaggio documenta questa ipotesi",
        "Perché `expect` non può mai andare in panic",
        "Perché gli indirizzi IP sono sempre validi"
      ],
      answer: 1,
      explain: "Il tipo di ritorno di `parse` resta un `Result` anche con un input hardcoded, ma qui il programmatore ha più informazioni del compilatore. Il messaggio di `expect` documenta l'ipotesi: se in futuro l'IP arriverà dall'utente, bisognerà gestire l'errore davvero.",
      section: "9.3"
    },
    {
      q: "Nel tipo `Guess` del Listing 9-13, perché il campo `value` deve restare privato?",
      options: [
        "Per motivi di prestazioni",
        "Perché i campi `i32` non possono essere pubblici",
        "Così il codice esterno al modulo deve passare da `Guess::new`, che valida il valore: nessun `Guess` può contenere un valore non controllato",
        "Perché altrimenti il metodo `value()` non compilerebbe"
      ],
      answer: 2,
      explain: "Se il campo fosse pubblico, si potrebbe scrivere `Guess { value: 500 }` aggirando il controllo. Con il campo privato e un getter, ogni funzione che riceve un `Guess` può fidarsi che il valore sia tra 1 e 100, senza ricontrollarlo.",
      section: "9.3"
    }
  ]
});
