(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch21",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Il progetto finale: un web server che risponde «Hello!», costruito a mano sopra TCP e HTTP con la sola libreria standard. Si parte da un server single-thread, si scopre il problema delle richieste lente, si costruisce un thread pool con canali, `Arc` e `Mutex`, e infine si implementa `Drop` per uno spegnimento ordinato (graceful shutdown). Un ripasso pratico di ownership, closure, trait, thread e message passing.",
  sections: [
    {
      id: "21.1",
      title: "Un web server single-thread",
      blocks: [
        { type: "p", text: "Il piano: imparare un po' di TCP e HTTP, ascoltare connessioni TCP su un socket, interpretare alcune richieste HTTP, creare una risposta HTTP corretta e migliorare il throughput con un **thread pool**. Due premesse del libro: questo non è il modo migliore per fare un web server in Rust (su crates.io esistono crate pronti per la produzione, più completi), ma lo scopo è imparare; e non useremo `async`/`await`, perché costruire un thread pool è già una sfida sufficiente (molti runtime async, comunque, usano thread pool internamente)." },
        { type: "p", text: "**TCP e HTTP.** Sono entrambi protocolli **request-response**: il client invia richieste, il server ascolta e risponde. **TCP** è il protocollo di livello più basso: descrive come le informazioni arrivano da un server all'altro, ma non cosa siano. **HTTP** si appoggia a TCP e definisce il contenuto di richieste e risposte. Lavoreremo con i byte grezzi." },
        { type: "p", text: "**Ascoltare connessioni TCP.** Il modulo `std::net` offre `TcpListener`:" },
        { type: "code", code: `use std::net::TcpListener;

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();

    for stream in listener.incoming() {
        let stream = stream.unwrap();

        println!("Connessione stabilita!");
    }
}`, caption: "Listing 21-1 (non eseguibile nel playground: ascolta all'infinito su una porta)" },
        { type: "list", items: [
          "`127.0.0.1` è l'indirizzo IP del tuo computer, `7878` la porta: non è usata normalmente da HTTP e corrisponde a «rust» digitato su una tastiera telefonica.",
          "`bind` funziona come un `new` e restituisce un nuovo `TcpListener`; si chiama così perché collegarsi a una porta per ascoltare si dice «fare binding». Restituisce un `Result`: può fallire, per esempio se un altro programma ascolta già sulla stessa porta.",
          "`incoming` restituisce un iteratore di `TcpStream`. Ogni stream rappresenta una connessione aperta tra client e server; leggiamo dallo stream la richiesta e ci scriviamo la risposta.",
          "In realtà iteriamo sui **tentativi** di connessione, che possono fallire per vari motivi (per esempio il limite di connessioni simultanee del sistema operativo): per questo c'è `stream.unwrap()`."
        ] },
        { type: "p", text: "Con `cargo run` e il browser su `127.0.0.1:7878` vedrai un errore tipo «Connection reset» (il server non risponde nulla) ma nel terminale più righe «Connessione stabilita!». Più righe per una richiesta perché il browser chiede anche altre risorse (es. `favicon.ico`), riprova se la connessione viene chiusa (lo stream viene droppato a fine ciclo, e il `drop` chiude la connessione) o apre connessioni in anticipo senza inviare richieste." },
        { type: "tip", text: "Ricorda di fermare il server con ctrl-C e rilanciare `cargo run` dopo ogni modifica, altrimenti stai provando la versione vecchia." },
        { type: "p", text: "**Leggere la richiesta.** Separiamo le responsabilità con una funzione `handle_connection`:" },
        { type: "code", code: `use std::{
    io::{BufReader, prelude::*},
    net::{TcpListener, TcpStream},
};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();

    for stream in listener.incoming() {
        let stream = stream.unwrap();

        handle_connection(stream);
    }
}

fn handle_connection(mut stream: TcpStream) {
    let buf_reader = BufReader::new(&stream);
    let http_request: Vec<_> = buf_reader
        .lines()
        .map(|result| result.unwrap())
        .take_while(|line| !line.is_empty())
        .collect();

    println!("Request: {http_request:#?}");
}`, caption: "Listing 21-2: stampa le righe della richiesta" },
        { type: "list", items: [
          "`BufReader` avvolge un riferimento allo stream e aggiunge buffering gestendo per noi le chiamate ai metodi del trait `std::io::Read`.",
          "`BufReader` implementa `BufRead`, che fornisce `lines`: un iteratore di `Result<String, std::io::Error>` che divide i dati a ogni newline. L'errore può venire da dati non UTF-8 o da problemi di lettura.",
          "Il browser segnala la fine di una richiesta HTTP con due newline consecutivi: per questo prendiamo righe con `take_while` finché non troviamo una riga vuota.",
          "`{:#?}` è la formattazione debug «pretty»."
        ] },
        { type: "p", text: "**Com'è fatta una richiesta HTTP.** HTTP è un protocollo testuale:" },
        { type: "code", code: `Method Request-URI HTTP-Version CRLF
headers CRLF
message-body`, caption: "Formato di una richiesta" },
        { type: "p", text: "La prima riga è la **request line**: il metodo (`GET` per chiedere informazioni, `POST`…), l'URI richiesto (per i nostri scopi è come un URL, es. `/`) e la versione (`HTTP/1.1`), terminata da **CRLF** (carriage return + line feed, termini dell'epoca delle macchine da scrivere), cioè `\\r\\n`. Seguono gli **header** (da `Host:` in poi). Le richieste `GET` non hanno body. Nel nostro output la request line è `GET / HTTP/1.1`." },
        { type: "p", text: "**Scrivere una risposta.** Il formato è simile:" },
        { type: "code", code: `HTTP-Version Status-Code Reason-Phrase CRLF
headers CRLF
message-body`, caption: "Formato di una risposta" },
        { type: "p", text: "La **status line** contiene la versione, un codice di stato numerico e una reason phrase testuale. La risposta più piccola possibile è `HTTP/1.1 200 OK\\r\\n\\r\\n`: codice 200 (successo standard), nessun header, nessun body. In `handle_connection` la scriviamo così:" },
        { type: "code", code: `let response = "HTTP/1.1 200 OK\\r\\n\\r\\n";

stream.write_all(response.as_bytes()).unwrap();`, caption: "Listing 21-3: as_bytes converte in &[u8], write_all invia i byte sulla connessione" },
        { type: "p", text: "**Restituire vero HTML.** Creiamo `hello.html` nella **radice del progetto** (non in `src`), con un `<h1>Hello!</h1>` e un paragrafo «Hi from Rust». Poi leggiamo il file con `fs::read_to_string` e lo mettiamo nel body. Per avere una risposta HTTP valida aggiungiamo l'header **`Content-Length`** con la dimensione del body:" },
        { type: "code", code: `let status_line = "HTTP/1.1 200 OK";
let contents = fs::read_to_string("hello.html").unwrap();
let length = contents.len();

let response =
    format!("{status_line}\\r\\nContent-Length: {length}\\r\\n\\r\\n{contents}");

stream.write_all(response.as_bytes()).unwrap();`, caption: "Listing 21-5 (serve use std::fs)" },
        { type: "p", text: "**Validare la richiesta.** Finora rispondiamo sempre con lo stesso HTML, anche a `/qualcosa-altro`. Leggiamo solo la prima riga con `buf_reader.lines().next().unwrap().unwrap()` (il primo `unwrap` gestisce l'`Option` dell'iteratore, il secondo il `Result` della lettura) e la confrontiamo con `\"GET / HTTP/1.1\"`. Per tutto il resto rispondiamo con `HTTP/1.1 404 NOT FOUND` e il contenuto di un file `404.html` («Oops! Sorry, I don't know what you're asking for.»)." },
        { type: "p", text: "**Refactoring.** I rami `if` ed `else` ripetevano tutto tranne status line e nome del file. Li riduciamo a una tupla destrutturata con un pattern nel `let` (capitolo 19), e il codice comune resta in un solo posto:" },
        { type: "code", code: `use std::{
    fs,
    io::{BufReader, prelude::*},
    net::{TcpListener, TcpStream},
};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();

    for stream in listener.incoming() {
        let stream = stream.unwrap();

        handle_connection(stream);
    }
}

fn handle_connection(mut stream: TcpStream) {
    let buf_reader = BufReader::new(&stream);
    let request_line = buf_reader.lines().next().unwrap().unwrap();

    let (status_line, filename) = if request_line == "GET / HTTP/1.1" {
        ("HTTP/1.1 200 OK", "hello.html")
    } else {
        ("HTTP/1.1 404 NOT FOUND", "404.html")
    };

    let contents = fs::read_to_string(filename).unwrap();
    let length = contents.len();

    let response =
        format!("{status_line}\\r\\nContent-Length: {length}\\r\\n\\r\\n{contents}");

    stream.write_all(response.as_bytes()).unwrap();
}`, caption: "Listing 21-9: un web server completo in circa 40 righe" },
        { type: "p", text: "Per sperimentare con la logica senza aprire socket, ecco la stessa costruzione della risposta isolata in una funzione pura (con l'HTML al posto dei file):" },
        { type: "code", code: `fn risposta(request_line: &str) -> String {
    let (status_line, contents) = if request_line == "GET / HTTP/1.1" {
        ("HTTP/1.1 200 OK", "<h1>Hello!</h1>")
    } else {
        ("HTTP/1.1 404 NOT FOUND", "<h1>Oops!</h1>")
    };
    let length = contents.len();
    format!("{status_line}\\r\\nContent-Length: {length}\\r\\n\\r\\n{contents}")
}

fn main() {
    println!("{:?}", risposta("GET / HTTP/1.1"));
    println!("{:?}", risposta("GET /foo HTTP/1.1"));
}`, caption: "Il formato {:?} mostra i \\r\\n in modo visibile", runnable: true },
        { type: "warn", text: "Tutti questi `unwrap` vanno bene per imparare, ma un programma reale deve gestire gli errori (porta occupata, dati non UTF-8, file mancante, scrittura fallita) in modo più elegante." },
        { type: "p", text: "Il server gira su un solo thread: serve **una richiesta alla volta**. Vediamo perché è un problema." }
      ]
    }
    ,{
      id: "21.2",
      title: "Da single-thread a multithread",
      blocks: [
        { type: "p", text: "Il server elabora le richieste una dopo l'altra: se una richiesta è lenta, tutte le successive aspettano, anche se sarebbero velocissime. **Simuliamo una richiesta lenta** aggiungendo un percorso `/sleep` che dorme 5 secondi. Con tre casi passiamo da `if` a `match`:" },
        { type: "code", code: `let (status_line, filename) = match &request_line[..] {
    "GET / HTTP/1.1" => ("HTTP/1.1 200 OK", "hello.html"),
    "GET /sleep HTTP/1.1" => {
        thread::sleep(Duration::from_secs(5));
        ("HTTP/1.1 200 OK", "hello.html")
    }
    _ => ("HTTP/1.1 404 NOT FOUND", "404.html"),
};`, caption: "Listing 21-10 (con use std::{thread, time::Duration})" },
        { type: "warn", text: "Nota `&request_line[..]`: per confrontare con letterali stringa nel `match` serve esplicitamente una slice `&str`, perché `match` **non** fa referenziazione/dereferenziazione automatica come invece fa il metodo di uguaglianza `==`." },
        { type: "p", text: "Apri `/sleep` in una finestra e poi `/` in un'altra: `/` aspetta che `/sleep` abbia finito i suoi 5 secondi. Le soluzioni possibili sono varie (anche async, come nel capitolo 17); qui implementiamo un **thread pool**." },
        { type: "p", text: "**Cos'è un thread pool.** Un gruppo di thread già avviati, in attesa di compiti. Quando arriva un compito, uno dei thread liberi lo prende ed elabora; gli altri restano disponibili. Finito il compito, il thread torna nel pool. Il numero di thread è **fisso e piccolo**, per proteggerci da attacchi DoS: creando un thread per ogni richiesta, qualcuno con 10 milioni di richieste esaurirebbe le risorse del server. Le richieste in arrivo vanno in una **coda**; ogni thread prende una richiesta dalla coda, la gestisce, e ne chiede un'altra. Così si elaborano fino a N richieste in parallelo (N = numero di thread)." },
        { type: "tip", text: "Il thread pool è solo una delle tecniche per migliorare il throughput; altre sono il modello fork/join, l'I/O async single-thread e l'I/O async multithread. In un linguaggio di basso livello come Rust sono tutte realizzabili." },
        { type: "p", text: "**Progettare partendo dall'interfaccia.** Prima si scrive il codice client come vorremmo usarlo, poi si implementa: è il **compiler-driven development**, simile al TDD del capitolo 12 ma guidato dagli errori del compilatore. Come punto di partenza (che **non** useremo) vediamo un thread per ogni richiesta:" },
        { type: "code", code: `for stream in listener.incoming() {
    let stream = stream.unwrap();

    thread::spawn(|| {
        handle_connection(stream);
    });
}`, caption: "Listing 21-11: funziona, ma crea thread senza limite" },
        { type: "p", text: "L'interfaccia desiderata è quasi identica, così passare dai thread al pool non richiede grandi modifiche:" },
        { type: "code", code: `fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();
    let pool = ThreadPool::new(4);

    for stream in listener.incoming() {
        let stream = stream.unwrap();

        pool.execute(|| {
            handle_connection(stream);
        });
    }
}`, caption: "Listing 21-12: l'interfaccia ideale di ThreadPool" },
        { type: "p", text: "**Seguendo gli errori del compilatore** (`cargo check`):" },
        { type: "list", items: [
          "`error[E0433]: cannot find type ThreadPool` → trasformiamo il progetto aggiungendo un **library crate**: `src/lib.rs` con `pub struct ThreadPool;`, e in `main.rs` `use hello::ThreadPool;`. Il pool è indipendente dal web server e riutilizzabile.",
          "`error[E0599]: no associated function ... named new` → `pub fn new(size: usize) -> ThreadPool`. `usize` perché un numero negativo di thread non ha senso e perché indicherà la dimensione di una collezione.",
          "`error[E0599]: no method named execute` → serve un metodo che riceve una closure. Quale trait? Guardiamo la firma di `thread::spawn`: `F: FnOnce() -> T, F: Send + 'static, T: Send + 'static`."
        ] },
        { type: "code", code: `pub fn execute<F>(&self, f: F)
where
    F: FnOnce() + Send + 'static,
{
}`, caption: "FnOnce: ogni richiesta esegue la sua closure una sola volta; Send: la closure passa da un thread all'altro; 'static: non sappiamo quanto ci metterà il thread" },
        { type: "p", text: "Le parentesi in `FnOnce()` servono anche senza parametri: rappresenta una closure che non prende argomenti e restituisce `()` (il tipo di ritorno si può omettere come nelle funzioni). A questo punto il codice **compila ma non fa nulla**." },
        { type: "warn", text: "«Se compila, funziona» non è sempre vero, nemmeno in Rust o Haskell: il nostro progetto compila e non fa assolutamente niente. In un progetto reale questo è il momento di scrivere unit test." },
        { type: "p", text: "**Validare `size` in `new`.** Zero è un `usize` valido, ma un pool con zero thread non ha senso: aggiungiamo `assert!(size > 0);` e documentiamo il panic con un doc comment con sezione `# Panics` (buona pratica vista nel capitolo 14; prova `cargo doc --open`). In alternativa si potrebbe scrivere `pub fn build(size: usize) -> Result<ThreadPool, PoolCreationError>`, ma qui consideriamo un pool senza thread un errore irrecuperabile." },
        { type: "p", text: "**Dove memorizzare i thread.** `thread::spawn` restituisce un `JoinHandle<T>`; le nostre closure non restituiscono nulla, quindi `T = ()`. Usiamo `Vec::with_capacity(size)`, che **pre-alloca** lo spazio: più efficiente di `Vec::new`, che si ridimensiona man mano." },
        { type: "p", text: "**Il problema:** `thread::spawn` vuole subito il codice da eseguire, ma noi vogliamo creare i thread e farli **aspettare** codice che arriverà dopo. La libreria standard non lo prevede: introduciamo una struttura **`Worker`** (termine comune nei pool), come i cuochi in cucina che aspettano le ordinazioni. Ogni `Worker` ha un `id` (utile per log e debug) e un `JoinHandle<()>`; il `ThreadPool` contiene un `Vec<Worker>`. `Worker` e il suo `new` sono **privati**: il codice esterno non deve conoscere questo dettaglio." },
        { type: "tip", text: "Se il sistema operativo non riesce a creare un thread, `thread::spawn` va in panic e con lui tutto il server. Per semplicità va bene, ma in produzione useresti `std::thread::Builder` e il suo `spawn`, che restituisce un `Result`." },
        { type: "p", text: "**Inviare i job tramite un canale.** La coda dei job sarà un canale (capitolo 16): il `ThreadPool` crea il canale e tiene il **sender**; ogni `Worker` tiene il **receiver**; `execute` invia il job nel sender; il thread di ogni `Worker` cicla sul receiver ed esegue i job. Ma passare `receiver` a ogni `Worker` non compila:" },
        { type: "code", code: `for id in 0..size {
    workers.push(Worker::new(id, receiver));
}`, compileError: true, caption: "error[E0382]: use of moved value: `receiver`" },
        { type: "p", text: "I canali di Rust sono **multiple producer, single consumer**: il lato ricevente non si può clonare. E non vogliamo inviare ogni messaggio a tutti: vogliamo **una** lista di messaggi, ciascuno elaborato **una sola volta** da un worker. Inoltre prendere un job dalla coda modifica il receiver, quindi serve un modo sicuro di condividerlo e mutarlo: **`Arc<Mutex<T>>`**. `Arc` permette a più worker di possedere il receiver, `Mutex` garantisce che un solo worker alla volta prenda un job." },
        { type: "p", text: "**`execute` e il ciclo dei worker.** `Job` diventa un **type alias** (capitolo 20) per un trait object: `type Job = Box<dyn FnOnce() + Send + 'static>;`. Ecco la libreria completa a questo punto:" },
        { type: "code", code: `use std::{
    sync::{Arc, Mutex, mpsc},
    thread,
};

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: mpsc::Sender<Job>,
}

type Job = Box<dyn FnOnce() + Send + 'static>;

impl ThreadPool {
    /// Crea un nuovo ThreadPool.
    ///
    /// size è il numero di thread nel pool.
    ///
    /// # Panics
    ///
    /// La funzione \`new\` va in panic se size è zero.
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let (sender, receiver) = mpsc::channel();
        let receiver = Arc::new(Mutex::new(receiver));

        let mut workers = Vec::with_capacity(size);
        for id in 0..size {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }

        ThreadPool { workers, sender }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        let job = Box::new(f);
        self.sender.send(job).unwrap();
    }
}

struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            loop {
                let job = receiver.lock().unwrap().recv().unwrap();

                println!("Worker {id} ha ricevuto un job; lo eseguo.");

                job();
            }
        });

        Worker { id, thread }
    }
}`, caption: "src/lib.rs (Listing 21-20): il thread pool funzionante" },
        { type: "list", items: [
          "`Arc::clone(&receiver)` incrementa il reference count: tutti i worker condividono lo stesso receiver.",
          "`self.sender.send(job).unwrap()`: l'invio fallirebbe solo se tutti i thread si fossero fermati; per ora non può succedere, ma il compilatore non lo sa.",
          "`lock()` può fallire se il mutex è **poisoned** (un altro thread è andato in panic tenendo il lock): in quel caso il panic del thread è la reazione giusta (puoi usare `expect` con un messaggio).",
          "`recv()` **blocca** finché non arriva un job; fallirebbe se il sender venisse chiuso.",
          "Il `Mutex` garantisce che un solo worker alla volta stia chiedendo un job."
        ] },
        { type: "p", text: "Ora con `cargo run` vedi i job distribuiti tra «Worker 0», «Worker 2», «Worker 1»… (più qualche warning sui campi `workers`, `id` e `thread` mai letti). Non vengono mai creati più di quattro thread, e una richiesta a `/sleep` non blocca le altre." },
        { type: "tip", text: "Se apri `/sleep` in più finestre insieme potrebbero caricarsi una alla volta: alcuni browser eseguono in sequenza richieste identiche per via della cache. Non è colpa del server." },
        { type: "p", text: "**Perché non `while let`?** Sembrerebbe più elegante scrivere il ciclo così:" },
        { type: "code", code: `let thread = thread::spawn(move || {
    while let Ok(job) = receiver.lock().unwrap().recv() {
        println!("Worker {id} ha ricevuto un job; lo eseguo.");

        job();
    }
});`, caption: "Listing 21-21: compila e gira, ma una richiesta lenta blocca di nuovo le altre" },
        { type: "p", text: "Il motivo è sottile. `Mutex` non ha un metodo pubblico `unlock`: il lock è legato alla vita del **`MutexGuard<T>`** restituito (dentro un `LockResult`) da `lock`. Con `let job = receiver.lock().unwrap().recv().unwrap();` i valori temporanei dell'espressione a destra dell'uguale vengono droppati **appena finisce l'istruzione `let`**, quindi il lock viene rilasciato prima di `job()`. Invece `while let` (come `if let` e `match`) **non droppa i temporanei fino alla fine del blocco associato**: il lock resta acquisito durante tutta l'esecuzione di `job()`, e gli altri worker non possono ricevere job." },
        { type: "warn", text: "Lezione generale: fai attenzione alla durata del `MutexGuard`. Un guard temporaneo in un'espressione di `while let`/`if let`/`match` vive per tutto il blocco e può tenere il lock molto più a lungo del previsto." }
      ]
    }
    ,{
      id: "21.3",
      title: "Spegnimento ordinato e pulizia",
      blocks: [
        { type: "p", text: "Il pool funziona, ma i warning sui campi `workers`, `id` e `thread` mai letti ci ricordano che non puliamo nulla. Fermando il server con ctrl-C, tutti i thread vengono interrotti all'istante, anche a metà di una richiesta. Implementiamo quindi **`Drop`** per fare `join` su ogni thread (così finiscono il lavoro in corso), e un modo per dire ai thread di smettere di accettare job. Nota: nulla di questo tocca l'esecuzione delle closure, quindi sarebbe identico in un thread pool per un runtime async." },
        { type: "p", text: "**Primo tentativo di `Drop`:**" },
        { type: "code", code: `impl Drop for ThreadPool {
    fn drop(&mut self) {
        for worker in &mut self.workers {
            println!("Spengo il worker {}", worker.id);

            worker.thread.join().unwrap();
        }
    }
}`, compileError: true, caption: "error[E0507]: cannot move out of `worker.thread` which is behind a mutable reference" },
        { type: "p", text: "`JoinHandle::join` prende l'ownership di `self`, ma abbiamo solo un prestito mutabile di ogni worker. Una soluzione (come nel capitolo 18) sarebbe rendere il campo `Option<thread::JoinHandle<()>>` e usare `take()` per estrarre il valore lasciando `None`. Ma servirebbe solo nel `drop`, e in cambio dovremmo gestire l'`Option` ovunque si usi `worker.thread`." },
        { type: "tip", text: "Rust idiomatico usa molto `Option`, ma se ti trovi ad avvolgere in un `Option` qualcosa che sai essere sempre presente, solo come espediente, cerca un'alternativa più pulita e meno soggetta a errori." },
        { type: "p", text: "L'alternativa migliore è **`Vec::drain`**: accetta un range, rimuove quegli elementi dal vettore e restituisce un iteratore **che li possiede**. Con `..` li rimuove tutti:" },
        { type: "code", code: `impl Drop for ThreadPool {
    fn drop(&mut self) {
        for worker in self.workers.drain(..) {
            println!("Spengo il worker {}", worker.id);

            worker.thread.join().unwrap();
        }
    }
}`, caption: "Compila, senza altre modifiche" },
        { type: "warn", text: "`drop` può essere chiamato anche durante un panic: un `unwrap` che va in panic lì dentro causa un **doppio panic**, che fa crashare subito il programma interrompendo la pulizia in corso. Va bene per un esempio, non in produzione." },
        { type: "p", text: "**Segnalare ai thread di fermarsi.** Ora compila senza warning, ma non funziona: `join` aspetta che il thread finisca, e i thread ciclano **all'infinito** cercando job. Il thread principale resterebbe bloccato per sempre sul primo `join`. Servono due modifiche:" },
        { type: "list", items: [
          "Nel `drop`, **droppare esplicitamente il sender** prima dei `join`. Qui l'`Option` serve davvero: il campo diventa `sender: Option<mpsc::Sender<Job>>`, in `new` si salva `Some(sender)`, in `execute` si usa `self.sender.as_ref().unwrap().send(job)`, e nel `drop` si scrive `drop(self.sender.take());`.",
          "Droppare il sender **chiude il canale**: tutte le chiamate a `recv` dei worker restituiscono un errore. Nel ciclo del worker gestiamo quel caso con un `match` e usciamo con `break`."
        ] },
        { type: "code", code: `let thread = thread::spawn(move || {
    loop {
        let message = receiver.lock().unwrap().recv();

        match message {
            Ok(job) => {
                println!("Worker {id} ha ricevuto un job; lo eseguo.");

                job();
            }
            Err(_) => {
                println!("Worker {id} disconnesso; mi spengo.");
                break;
            }
        }
    }
});`, caption: "Listing 21-24: uscire dal ciclo quando recv restituisce un errore" },
        { type: "p", text: "Per vederlo all'opera, il `main` accetta solo due richieste con `listener.incoming().take(2)` (`take` è un metodo di `Iterator` che limita l'iterazione ai primi due elementi), poi stampa «Shutting down.». Alla fine di `main` il `ThreadPool` esce dallo scope e parte il `drop`. Ovviamente un server reale non si spegnerebbe dopo due richieste: serve solo a dimostrare lo spegnimento ordinato." },
        { type: "p", text: "Un output possibile (l'ordine può variare): Worker 0 riceve un job; «Shutting down.»; «Spengo il worker 0»; Worker 3 riceve un job; i worker 1, 2, 3, 0 si disconnettono; poi «Spengo il worker 1, 2, 3». Cosa è successo: il pool ha droppato il sender e, prima che qualunque worker ricevesse l'errore, ha provato a fare `join` del worker 0, che non aveva ancora ricevuto l'errore da `recv`. Il thread principale si è bloccato in attesa; intanto il worker 3 ha ricevuto il secondo job, poi tutti hanno ricevuto l'errore e sono usciti dal ciclo, e i `join` restanti sono terminati subito." },
        { type: "p", text: "Ecco il thread pool finale in un unico file eseguibile, con un `main` che al posto delle connessioni TCP invia alcuni job finti, così puoi osservare lo spegnimento ordinato senza aprire socket:" },
        { type: "code", code: `use std::{
    sync::{Arc, Mutex, mpsc},
    thread,
    time::Duration,
};

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<mpsc::Sender<Job>>,
}

type Job = Box<dyn FnOnce() + Send + 'static>;

impl ThreadPool {
    /// # Panics
    ///
    /// La funzione \`new\` va in panic se size è zero.
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let (sender, receiver) = mpsc::channel();
        let receiver = Arc::new(Mutex::new(receiver));

        let mut workers = Vec::with_capacity(size);
        for id in 0..size {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }

        ThreadPool {
            workers,
            sender: Some(sender),
        }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        let job = Box::new(f);
        self.sender.as_ref().unwrap().send(job).unwrap();
    }
}

impl Drop for ThreadPool {
    fn drop(&mut self) {
        drop(self.sender.take());

        for worker in self.workers.drain(..) {
            println!("Spengo il worker {}", worker.id);
            worker.thread.join().unwrap();
        }
    }
}

struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            loop {
                let message = receiver.lock().unwrap().recv();

                match message {
                    Ok(job) => {
                        println!("Worker {id} ha ricevuto un job; lo eseguo.");
                        job();
                    }
                    Err(_) => {
                        println!("Worker {id} disconnesso; mi spengo.");
                        break;
                    }
                }
            }
        });

        Worker { id, thread }
    }
}

fn main() {
    let pool = ThreadPool::new(3);

    for n in 1..=5 {
        pool.execute(move || {
            thread::sleep(Duration::from_millis(50));
            println!("  richiesta {n} servita");
        });
    }

    println!("Shutting down.");
} // qui pool viene droppato: chiude il canale e fa join di tutti i worker`, caption: "Tutti e 5 i job vengono completati prima che il programma termini", runnable: true },
        { type: "tip", text: "Il listing di riferimento finale del libro usa la variante con `thread: Option<thread::JoinHandle<()>>` e `if let Some(thread) = worker.thread.take() { thread.join().unwrap(); }` nel `drop`: è l'alternativa a `drain` discussa sopra; il comportamento è lo stesso." },
        { type: "p", text: "**Idee per continuare** suggerite dal libro: aggiungere documentazione a `ThreadPool` e ai suoi metodi pubblici; aggiungere test della libreria; sostituire gli `unwrap` con una gestione degli errori robusta; usare `ThreadPool` per altri compiti oltre al web; trovare un crate di thread pool su crates.io, rifare il server con quello e confrontarne API e robustezza." },
        { type: "p", text: "Con questo progetto si chiude il libro: hai un web server di base con thread pool e spegnimento ordinato, e gli strumenti per affrontare progetti Rust tuoi e contribuire a quelli altrui, con l'aiuto di una community accogliente di Rustacean." }
      ]
    }
  ]
,
  keyPoints: [
    "TCP trasporta i byte, HTTP definisce il contenuto di richieste e risposte; entrambi sono protocolli request-response.",
    "`TcpListener::bind(\"127.0.0.1:7878\")` restituisce un `Result`; `incoming()` itera sui tentativi di connessione (`TcpStream`).",
    "Richiesta HTTP: request line (`GET / HTTP/1.1`) + header + body, separati da CRLF (`\\r\\n`); una riga vuota chiude gli header.",
    "Risposta HTTP: status line (`HTTP/1.1 200 OK`), header come `Content-Length`, riga vuota, body.",
    "`BufReader` + `lines()` legge lo stream riga per riga; `write_all(response.as_bytes())` invia la risposta.",
    "Nel `match` su stringhe serve `&request_line[..]`: `match` non fa deref automatico come `==`.",
    "Un server single-thread fa aspettare tutte le richieste dietro una lenta; un thread per richiesta non ha limiti (rischio DoS); un thread pool ha N thread fissi e una coda.",
    "Compiler-driven development: scrivi l'API che vorresti usare e lascia che gli errori di `cargo check` guidino l'implementazione.",
    "`execute` accetta `F: FnOnce() + Send + 'static`, come `thread::spawn`; i job sono `Box<dyn FnOnce() + Send + 'static>` (type alias `Job`).",
    "Il receiver di un canale mpsc non si clona: si condivide con `Arc<Mutex<Receiver<Job>>>`.",
    "Con `let job = receiver.lock().unwrap().recv().unwrap();` il `MutexGuard` temporaneo viene droppato a fine istruzione; con `while let` resterebbe attivo per tutto il blocco.",
    "Graceful shutdown: in `Drop` si droppa il sender (`Option::take`) per chiudere il canale, i worker escono dal ciclo su `Err`, e si fa `join` dei thread presi con `Vec::drain(..)`."
  ],
  exercises: [
    {
      title: "Server con più pagine",
      text: "Estendi il server del capitolo: aggiungi una pagina `/about` con un suo file HTML e fai in modo che il `match` sul percorso legga il nome del file da una piccola tabella (es. un array di tuple `(percorso, file)`). Gestisci il caso del file mancante restituendo `500 INTERNAL SERVER ERROR` invece di fare `unwrap`.",
      hint: "Puoi separare metodo, percorso e versione con request_line.split_whitespace() e destrutturare il risultato con un pattern."
    },
    {
      title: "ThreadPool::build con Result",
      text: "Come suggerito dal libro, aggiungi `pub fn build(size: usize) -> Result<ThreadPool, PoolCreationError>` che restituisce un errore invece di andare in panic se `size` è zero. Definisci `PoolCreationError` (implementa `Display` e `std::error::Error`) e scrivi test per entrambi i casi.",
      hint: "Un test con #[should_panic] per new(0) e uno che verifica build(0).is_err()."
    },
    {
      title: "Osservare il problema del while let",
      text: "Nella versione eseguibile del pool della sezione 21.3, sostituisci il ciclo del worker con `while let Ok(job) = receiver.lock().unwrap().recv() { ... }` e fai durare ogni job 500 ms stampando l'ora di inizio (`std::time::Instant`). Confronta i tempi con la versione `let ... match`: noterai che i job vengono serializzati perché il lock resta acquisito durante `job()`.",
      hint: "Crea un Instant::now() in main, clonalo dentro le closure (Instant è Copy) e stampa start.elapsed() all'inizio di ogni job."
    }
  ],
  quiz: [
    {
      q: "Qual è la relazione tra TCP e HTTP?",
      options: ["HTTP è più a basso livello di TCP", "TCP descrive come le informazioni viaggiano ma non cosa siano; HTTP, sopra TCP, definisce il contenuto di richieste e risposte", "Sono lo stesso protocollo", "TCP è usato solo dai browser"],
      answer: 1,
      explain: "TCP è il livello più basso: trasporta dati da un punto all'altro. HTTP vi si appoggia (quasi sempre) e definisce il formato di richieste e risposte. Entrambi sono request-response.",
      section: "21.1"
    },
    {
      q: "Perché `listener.incoming()` produce `Result` da gestire (qui con `unwrap`)?",
      options: ["Perché le connessioni sono sempre cifrate", "Perché si itera sui tentativi di connessione, che possono fallire (es. limite di connessioni aperte del sistema operativo)", "Perché `TcpStream` non implementa `Copy`", "Perché la porta potrebbe essere occupata"],
      answer: 1,
      explain: "`incoming` non dà connessioni riuscite ma tentativi di connessione, che possono fallire per molti motivi specifici del sistema operativo. La porta occupata è invece un errore di `bind`.",
      section: "21.1"
    },
    {
      q: "Perché si leggono le righe della richiesta con `take_while(|line| !line.is_empty())`?",
      options: ["Per ignorare gli header", "Perché il browser segnala la fine della richiesta HTTP con due newline consecutivi, cioè una riga vuota", "Per evitare richieste troppo lunghe", "Perché `lines()` non termina mai"],
      answer: 1,
      explain: "Dopo l'ultimo header arriva una riga vuota (CRLF CRLF): fermarsi lì permette di raccogliere una richiesta completa (le GET non hanno body).",
      section: "21.1"
    },
    {
      q: "Qual è la risposta HTTP minima valida usata nel libro?",
      options: ["`200 OK`", "`HTTP/1.1 200 OK\\r\\n\\r\\n`", "`OK\\n`", "`GET / HTTP/1.1\\r\\n`"],
      answer: 1,
      explain: "Status line (versione, codice, reason phrase) seguita da CRLF, nessun header, poi un altro CRLF e nessun body. `GET / HTTP/1.1` è invece una request line.",
      section: "21.1"
    },
    {
      q: "Perché si aggiunge l'header `Content-Length` quando si invia `hello.html`?",
      options: ["Per comprimere la risposta", "Per avere una risposta HTTP valida che indica la dimensione del body", "Per abilitare la cache", "È obbligatorio solo per gli errori 404"],
      answer: 1,
      explain: "`Content-Length` dice al client quanti byte di body aspettarsi; il libro lo imposta a `contents.len()`, la dimensione del file HTML.",
      section: "21.1"
    },
    {
      q: "In `buf_reader.lines().next().unwrap().unwrap()`, cosa gestiscono i due `unwrap`?",
      options: ["Entrambi il `Result` della lettura", "Il primo l'`Option` di `next` (iteratore vuoto), il secondo il `Result` della lettura della riga", "Il primo la connessione, il secondo il file HTML", "Sono ridondanti"],
      answer: 1,
      explain: "`next()` restituisce `Option<Result<String, io::Error>>`: il primo `unwrap` fallisce se non ci sono righe, il secondo se la lettura (o la decodifica UTF-8) fallisce.",
      section: "21.1"
    },
    {
      q: "Perché nel `match` si scrive `match &request_line[..]` invece di `match request_line`?",
      options: ["Per evitare di spostare la String", "Perché per confrontare con letterali stringa serve una `&str`: `match` non fa referenziazione/dereferenziazione automatica come `==`", "Per motivi di performance", "Perché `request_line` è un `Vec`"],
      answer: 1,
      explain: "I pattern `\"GET / HTTP/1.1\"` sono `&str`; `request_line` è una `String`. `==` funziona tra `String` e `&str`, ma nel `match` va passata esplicitamente una slice.",
      section: "21.2"
    },
    {
      q: "Perché non creare semplicemente un thread per ogni richiesta?",
      options: ["Perché i thread non possono usare `TcpStream`", "Perché il numero di thread sarebbe illimitato: tante richieste esaurirebbero le risorse del server (rischio DoS)", "Perché `thread::spawn` è unsafe", "Perché le richieste verrebbero servite in ordine"],
      answer: 1,
      explain: "Il thread-per-richiesta funziona (le richieste a `/` non aspettano `/sleep`), ma 10 milioni di richieste creerebbero 10 milioni di thread. Il pool fissa N thread e mette in coda il resto.",
      section: "21.2"
    },
    {
      q: "Quale bound ha il parametro di `ThreadPool::execute`, e perché `FnOnce`?",
      options: ["`F: Fn()`, perché la closure viene chiamata più volte", "`F: FnOnce() + Send + 'static`: ogni job viene eseguito una sola volta, deve poter passare tra thread e non sappiamo quanto vivrà il thread", "`F: FnMut() + Sync`", "`F: Copy`"],
      answer: 1,
      explain: "Si ricalca `thread::spawn`. `FnOnce` perché ogni richiesta esegue la sua closure una volta; `Send` per trasferirla a un altro thread; `'static` perché non si sa quanto il thread impiegherà.",
      section: "21.2"
    },
    {
      q: "Perché questo codice non compila? `for id in 0..size { workers.push(Worker::new(id, receiver)); }`",
      options: ["Perché `id` è `usize`", "Perché `receiver` viene spostato alla prima iterazione (E0382), e il receiver di un canale mpsc non si può clonare", "Perché `Worker::new` è privata", "Perché manca `mut`"],
      answer: 1,
      explain: "I canali sono multiple producer, single consumer: c'è un solo lato ricevente. Per condividerlo tra worker (e poterlo mutare in sicurezza) si usa `Arc<Mutex<Receiver<Job>>>` e si passa `Arc::clone(&receiver)`.",
      section: "21.2"
    },
    {
      q: "Perché `while let Ok(job) = receiver.lock().unwrap().recv() { job(); }` fa aspettare le richieste dietro una lenta?",
      options: ["Perché `while let` è più lento di `loop`", "Perché in `while let` il `MutexGuard` temporaneo vive fino alla fine del blocco, quindi il lock resta acquisito durante `job()`", "Perché `recv` non blocca", "Perché `Mutex` ha un metodo `unlock` che non viene chiamato"],
      answer: 1,
      explain: "Con `let job = ...;` i temporanei a destra dell'uguale vengono droppati alla fine dell'istruzione, rilasciando il lock prima di `job()`. `while let`, `if let` e `match` mantengono i temporanei fino alla fine del blocco. `Mutex` non ha un `unlock` pubblico: il lock dura quanto il guard.",
      section: "21.2"
    },
    {
      q: "Cosa succede se `lock()` restituisce un errore?",
      options: ["Il mutex è libero", "Il mutex è poisoned: un altro thread è andato in panic mentre teneva il lock", "Il canale è chiuso", "Il thread pool è pieno"],
      answer: 1,
      explain: "Un mutex diventa poisoned se un thread va in panic tenendo il lock. Nel worker si fa `unwrap` (o `expect`) perché in quella situazione far andare in panic anche questo thread è la reazione corretta.",
      section: "21.2"
    },
    {
      q: "Perché il primo `impl Drop` con `for worker in &mut self.workers { worker.thread.join().unwrap(); }` non compila?",
      options: ["Perché `drop` non può stampare", "Perché `join` prende l'ownership del `JoinHandle`, ma abbiamo solo un riferimento mutabile al worker (E0507)", "Perché `workers` è privato", "Perché i thread non sono `Send`"],
      answer: 1,
      explain: "`JoinHandle::join(self)` consuma l'handle. La soluzione del libro è `self.workers.drain(..)`, che rimuove i worker dal vettore e li restituisce per valore; in alternativa un `Option` con `take()`.",
      section: "21.3"
    },
    {
      q: "Perché nel `drop` del `ThreadPool` si esegue `drop(self.sender.take())` **prima** dei `join`?",
      options: ["Per liberare memoria prima", "Perché chiudere il canale fa restituire `Err` a `recv` nei worker, che così escono dal ciclo; altrimenti `join` aspetterebbe per sempre", "Perché `take` è obbligatorio in `Drop`", "Per evitare un doppio panic"],
      answer: 1,
      explain: "I worker ciclano all'infinito aspettando job. Droppando il sender (estratto dall'`Option` con `take`) il canale si chiude, `recv` restituisce `Err`, il ramo `Err(_) => break` termina il ciclo e i `join` possono completarsi.",
      section: "21.3"
    },
    {
      q: "Cosa fa `listener.incoming().take(2)` nel `main` finale?",
      options: ["Accetta due connessioni alla volta", "Limita l'iterazione alle prime due connessioni; poi il ciclo finisce, `main` termina e il `ThreadPool` viene droppato", "Crea due thread", "Prende due byte da ogni stream"],
      answer: 1,
      explain: "`take` è un adattatore di `Iterator`. Serve solo a dimostrare lo spegnimento ordinato: dopo due richieste il pool esce dallo scope e parte il suo `drop`.",
      section: "21.3"
    },
    {
      q: "Perché un `unwrap` dentro `drop` è sconsigliato in produzione?",
      options: ["Perché è lento", "Perché `drop` può essere chiamato durante un panic, e un secondo panic (doppio panic) fa crashare subito il programma interrompendo la pulizia", "Perché `drop` non può restituire valori", "Perché il compilatore lo vieta"],
      answer: 1,
      explain: "Se il `drop` viene eseguito mentre il thread sta già facendo unwinding per un panic, un ulteriore panic termina immediatamente il processo. Per un esempio va bene, in produzione va gestito l'errore.",
      section: "21.3"
    }
  ]
});
