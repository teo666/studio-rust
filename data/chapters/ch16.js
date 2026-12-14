(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch16",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Rust usa ownership e sistema dei tipi per trasformare molti bug di concorrenza in errori di compilazione: è la cosiddetta «fearless concurrency». Il capitolo mostra come creare thread con `thread::spawn`, come farli comunicare con i channel (message passing), come condividere stato con `Mutex<T>` e `Arc<T>`, e come i marker trait `Send` e `Sync` estendono queste garanzie a qualsiasi tipo.",
  sections: [
    {
      id: "16.1",
      title: "Usare i thread per eseguire codice in contemporanea",
      blocks: [
        { type: "p", text: "Prima di entrare nei thread, il capitolo chiarisce l'obiettivo: gestire la programmazione **concorrente** (parti del programma che avanzano in modo indipendente) e **parallela** (parti che girano nello stesso istante) in modo sicuro ed efficiente. Il team di Rust ha scoperto che ownership e type checking, nati per la sicurezza della memoria, risolvono anche molti problemi di concorrenza: tanti errori che in altri linguaggi emergono a runtime (magari solo in produzione e difficili da riprodurre) in Rust diventano **errori di compilazione**. Questo è il significato di *fearless concurrency*: codice senza bug sottili e facile da rifattorizzare. In questo capitolo, per semplicità, «concorrente» va letto come «concorrente e/o parallelo»; la distinzione diventa importante nel capitolo 17." },
        { type: "p", text: "Molti linguaggi impongono un solo modello (Erlang, ad esempio, punta tutto sul message passing). Rust, essendo un linguaggio di basso livello che deve offrire la soluzione più performante in ogni situazione, mette a disposizione più strumenti: thread, channel, stato condiviso con mutex, e i trait `Send`/`Sync`." },
        { type: "p", text: "Un programma in esecuzione vive in un **processo** gestito dal sistema operativo; all'interno del programma, le parti indipendenti che girano simultaneamente si chiamano **thread**. Dividere il lavoro in più thread può migliorare le prestazioni, ma aggiunge complessità perché non c'è alcuna garanzia sull'ordine in cui il codice dei diversi thread viene eseguito. Questo porta a problemi tipici:" },
        { type: "list", items: [
          "**Race condition**: thread che accedono a dati o risorse in un ordine incoerente.",
          "**Deadlock**: due thread che si aspettano a vicenda, così nessuno dei due può proseguire.",
          "Bug che si manifestano solo in certe situazioni, difficili da riprodurre e correggere."
        ] },
        { type: "p", text: "La libreria standard di Rust usa un modello **1:1**: ogni thread del linguaggio corrisponde a un thread del sistema operativo. Esistono crate che implementano altri modelli con trade-off diversi, e il sistema async (capitolo 17) offre un ulteriore approccio alla concorrenza." },
        { type: "p", text: "**Creare un thread con `spawn`.** Si chiama `thread::spawn` passandogli una closure con il codice da eseguire nel nuovo thread:" },
        { type: "code", code: `use std::thread;
use std::time::Duration;

fn main() {
    thread::spawn(|| {
        for i in 1..10 {
            println!("hi number {i} from the spawned thread!");
            thread::sleep(Duration::from_millis(1));
        }
    });

    for i in 1..5 {
        println!("hi number {i} from the main thread!");
        thread::sleep(Duration::from_millis(1));
    }
}`, caption: "Listing 16-1: il thread principale e un thread «spawned» stampano a turno", runnable: true },
        { type: "p", text: "`thread::sleep` sospende il thread corrente per un breve periodo, dando ad altri thread la possibilità di girare. I thread *probabilmente* si alterneranno, ma non è garantito: dipende dallo scheduler del sistema operativo. Soprattutto: **quando il thread principale termina, tutti i thread creati vengono chiusi**, che abbiano finito o no. Per questo il thread spawned di solito si ferma intorno a 5 anziché arrivare a 9 — e, in teoria, potrebbe non partire affatto." },
        { type: "p", text: "**Aspettare la fine dei thread con `join`.** `thread::spawn` restituisce un `JoinHandle<T>`, un valore *owned*. Chiamando `join()` sull'handle, il thread corrente si **blocca** (non può lavorare né terminare) finché il thread rappresentato dall'handle non è finito:" },
        { type: "code", code: `use std::thread;
use std::time::Duration;

fn main() {
    let handle = thread::spawn(|| {
        for i in 1..10 {
            println!("hi number {i} from the spawned thread!");
            thread::sleep(Duration::from_millis(1));
        }
    });

    for i in 1..5 {
        println!("hi number {i} from the main thread!");
        thread::sleep(Duration::from_millis(1));
    }

    handle.join().unwrap();
}`, caption: "Listing 16-2: join dopo il ciclo del main — i thread si alternano e il main aspetta la fine dello spawned", runnable: true },
        { type: "warn", text: "La posizione di `join` conta! Se sposti `handle.join().unwrap();` **prima** del `for` del main, il main aspetta che il thread spawned finisca tutto il suo lavoro e solo dopo esegue il proprio ciclo: l'output non è più intrecciato e hai perso la concorrenza." },
        { type: "p", text: "**Closure `move` con i thread.** Se il thread deve usare dati del thread principale, la closure deve catturarli. Rust inferisce il modo di cattura: siccome `println!` ha bisogno solo di un riferimento, la closure proverebbe a prendere in prestito `v`. Ma Rust non può sapere per quanto girerà il thread, quindi non può garantire che il riferimento resti valido:" },
        { type: "code", code: `use std::thread;

fn main() {
    let v = vec![1, 2, 3];

    let handle = thread::spawn(|| {
        println!("Here's a vector: {v:?}");
    });

    handle.join().unwrap();
}`, compileError: true, caption: "Listing 16-3 — NON compila: error[E0373]: closure may outlive the current function, but it borrows `v`" },
        { type: "p", text: "L'errore spiega che `spawn` richiede che la closure «sopravviva» come `'static`. Il caso pericoloso è chiaro se immaginiamo che il main faccia `drop(v)` subito dopo lo spawn: il thread avrebbe un riferimento a memoria già liberata. La soluzione, suggerita dal compilatore stesso, è la parola chiave `move`, che costringe la closure a prendere **ownership** dei valori che usa:" },
        { type: "code", code: `use std::thread;

fn main() {
    let v = vec![1, 2, 3];

    let handle = thread::spawn(move || {
        println!("Here's a vector: {v:?}");
    });

    handle.join().unwrap();
}`, caption: "Listing 16-5: move trasferisce v al thread", runnable: true },
        { type: "warn", text: "`move` non è un modo per aggirare le regole di ownership. Se dopo `thread::spawn(move || ...)` provi a fare `drop(v)` nel main ottieni `error[E0382]: use of moved value: v`: il vettore ora appartiene al thread. `move` sostituisce il comportamento prudente di default (prendere in prestito) con il trasferimento di ownership; non ti permette di usare il valore in due posti." },
        { type: "tip", text: "Se ti serve il dato sia nel main sia nel thread, clona prima dello spawn (`let copia = v.clone();`) e sposta la copia nella closure: è esattamente il suggerimento che dà il compilatore." }
      ]
    },
    {
      id: "16.2",
      title: "Trasferire dati tra thread con il message passing",
      blocks: [
        { type: "p", text: "Un approccio sempre più diffuso alla concorrenza sicura è il **message passing**: thread (o attori) comunicano inviandosi messaggi che contengono dati. Lo slogan, preso dalla documentazione di Go, è: «Non comunicare condividendo la memoria; condividi la memoria comunicando». La libreria standard di Rust offre i **channel**." },
        { type: "p", text: "Un channel è come un corso d'acqua: metti una paperella di gomma a monte e arriva a valle. Ha due metà: il **transmitter** (trasmettitore, a monte) e il **receiver** (ricevitore, a valle). Un channel si dice **chiuso** quando una delle due metà viene droppata." },
        { type: "p", text: "Si crea con `mpsc::channel()`. **mpsc** significa *multiple producer, single consumer*: un channel può avere più estremità che inviano, ma una sola che riceve. La funzione restituisce una tupla `(trasmettitore, ricevitore)`, tradizionalmente chiamati `tx` e `rx`. Da solo, `let (tx, rx) = mpsc::channel();` non compila: Rust non sa quale tipo di valori vuoi inviare finché non usi il channel." },
        { type: "code", code: `use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let val = String::from("hi");
        tx.send(val).unwrap();
    });

    let received = rx.recv().unwrap();
    println!("Got: {received}");
}`, caption: "Listing 16-8: il thread spawned invia \"hi\", il main lo riceve. Stampa: Got: hi", runnable: true },
        { type: "p", text: "Il thread spawned deve possedere `tx` per poter inviare, quindi usiamo `move`. Il metodo `send` restituisce un `Result<T, E>`: se il ricevitore è già stato droppato e non c'è nessuno a cui consegnare il valore, restituisce un errore. Qui usiamo `unwrap`, ma in un'applicazione reale andrebbe gestito." },
        { type: "table", head: ["Metodo del receiver", "Comportamento"], rows: [
          ["`recv()`", "**Blocca** il thread finché arriva un valore; restituisce `Result<T, E>`. Quando il trasmettitore si chiude, restituisce un errore per segnalare che non arriveranno altri valori."],
          ["`try_recv()`", "**Non blocca**: restituisce subito `Ok(messaggio)` se ce n'è uno, altrimenti `Err`. Utile se il thread ha altro lavoro da fare: si può chiamare in un ciclo ogni tanto."]
        ] },
        { type: "p", text: "**Ownership attraverso i channel.** `send` prende ownership del suo argomento; quando il valore viene spostato, è il ricevitore a diventarne proprietario. Questo impedisce di usare per sbaglio un valore già inviato, che l'altro thread potrebbe modificare o droppare:" },
        { type: "code", code: `use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let val = String::from("hi");
        tx.send(val).unwrap();
        println!("val is {val}");
    });

    let received = rx.recv().unwrap();
    println!("Got: {received}");
}`, compileError: true, caption: "Listing 16-9 — NON compila: error[E0382]: borrow of moved value: `val`" },
        { type: "p", text: "**Inviare più valori e iterare sul receiver.** Invece di chiamare `recv` esplicitamente, possiamo trattare `rx` come un **iteratore**: il ciclo `for` riceve ogni valore man mano che arriva e termina quando il channel viene chiuso." },
        { type: "code", code: `use std::sync::mpsc;
use std::thread;
use std::time::Duration;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let vals = vec![
            String::from("hi"),
            String::from("from"),
            String::from("the"),
            String::from("thread"),
        ];

        for val in vals {
            tx.send(val).unwrap();
            thread::sleep(Duration::from_secs(1));
        }
    });

    for received in rx {
        println!("Got: {received}");
    }
}`, caption: "Listing 16-10: un messaggio al secondo; il main resta in attesa nel for", runnable: true },
        { type: "p", text: "**Più produttori.** Per avere più thread che inviano allo stesso ricevitore si **clona il trasmettitore** con `tx.clone()` e si sposta ogni copia in un thread diverso:" },
        { type: "code", code: `use std::sync::mpsc;
use std::thread;
use std::time::Duration;

fn main() {
    let (tx, rx) = mpsc::channel();

    let tx1 = tx.clone();
    thread::spawn(move || {
        for val in ["hi", "from", "the", "thread"] {
            tx1.send(String::from(val)).unwrap();
            thread::sleep(Duration::from_secs(1));
        }
    });

    thread::spawn(move || {
        for val in ["more", "messages", "for", "you"] {
            tx.send(String::from(val)).unwrap();
            thread::sleep(Duration::from_secs(1));
        }
    });

    for received in rx {
        println!("Got: {received}");
    }
}`, caption: "Variante compatta del Listing 16-11: due produttori, un consumatore. L'ordine dei messaggi può cambiare a ogni esecuzione.", runnable: true },
        { type: "tip", text: "Il `for received in rx` termina solo quando **tutti** i trasmettitori (l'originale e i cloni) sono stati droppati. Qui succede da solo, perché ogni thread possiede il suo `tx` e lo droppa quando finisce. Se tenessi un `tx` vivo nel main, il ciclo non finirebbe mai." }
      ]
    },
    {
      id: "16.3",
      title: "Concorrenza a stato condiviso",
      blocks: [
        { type: "p", text: "Il message passing non è l'unico modo: si può anche far accedere più thread agli stessi dati. I channel somigliano all'**ownership singola** (dopo aver inviato un valore non lo usi più); la memoria condivisa somiglia all'**ownership multipla**: più thread accedono contemporaneamente alla stessa locazione. Come visto nel capitolo 15, l'ownership multipla aggiunge complessità, ma il sistema dei tipi di Rust aiuta molto a gestirla correttamente." },
        { type: "p", text: "**Mutex** sta per *mutual exclusion*: permette a un solo thread alla volta di accedere ai dati. Per accedere, il thread deve prima acquisire il **lock**, la struttura che tiene traccia di chi ha l'accesso esclusivo. I mutex hanno fama di essere difficili perché bisogna ricordare due regole: acquisire il lock prima di usare i dati, e rilasciarlo quando si ha finito. La metafora del libro: un panel con un solo microfono; se un relatore si dimentica di passarlo, nessun altro può parlare. In Rust, grazie a tipi e ownership, **non puoi sbagliare lock e unlock**." },
        { type: "code", code: `use std::sync::Mutex;

fn main() {
    let m = Mutex::new(5);

    {
        let mut num = m.lock().unwrap();
        *num = 6;
    }

    println!("m = {m:?}");
}`, caption: "Listing 16-12: l'API di Mutex<T> in un contesto single-thread", runnable: true },
        { type: "list", items: [
          "`Mutex::new(5)` crea un `Mutex<i32>`: il tipo **non** è `i32`, quindi il type system ti obbliga a chiamare `lock` per arrivare al dato. Non puoi dimenticartelo.",
          "`lock()` blocca il thread corrente finché non è il suo turno di avere il lock.",
          "`lock()` fallirebbe se un altro thread che teneva il lock fosse andato in panic: per questo restituisce un `LockResult`, che qui gestiamo con `unwrap`.",
          "Il valore ottenuto è un **`MutexGuard`**: implementa `Deref` verso il dato interno e ha un'implementazione di `Drop` che **rilascia il lock automaticamente** quando esce dallo scope (qui alla fine del blocco interno)."
        ] },
        { type: "p", text: "**Condividere un `Mutex<T>` tra thread.** Proviamo con 10 thread che incrementano un contatore. Il primo tentativo sposta `counter` in ogni closure con `move`, ma un valore si può spostare una volta sola:" },
        { type: "code", code: `use std::sync::Mutex;
use std::thread;

fn main() {
    let counter = Mutex::new(0);
    let mut handles = vec![];

    for _ in 0..10 {
        let handle = thread::spawn(move || {
            let mut num = counter.lock().unwrap();
            *num += 1;
        });
        handles.push(handle);
    }

    for handle in handles {
        handle.join().unwrap();
    }

    println!("Result: {}", *counter.lock().unwrap());
}`, compileError: true, caption: "Listing 16-13 — NON compila: error[E0382]: borrow of moved value: `counter` (value moved into closure here, in previous iteration of loop)" },
        { type: "p", text: "Serve ownership multipla. Il primo istinto è usare `Rc<T>` come nel capitolo 15, clonandolo prima di ogni spawn. Ma il compilatore rifiuta di nuovo: `error[E0277]: Rc<Mutex<i32>> cannot be sent between threads safely` — *the trait `Send` is not implemented for `Rc<Mutex<i32>>`*. Il motivo: `Rc<T>` aggiorna il conteggio dei riferimenti senza primitive di concorrenza, quindi due thread potrebbero modificarlo insieme producendo conteggi sbagliati, con possibili memory leak o valori droppati troppo presto." },
        { type: "p", text: "**`Arc<T>`: reference counting atomico.** `Arc<T>` è come `Rc<T>` ma sicuro in contesti concorrenti: la *a* sta per **atomic**. Gli atomici (modulo `std::sync::atomic`) funzionano come tipi primitivi ma sono sicuri da condividere tra thread. Perché allora non è tutto atomico di default? Perché la thread safety ha un **costo in prestazioni** che conviene pagare solo quando serve davvero. `Arc<T>` e `Rc<T>` hanno la stessa API, quindi basta cambiare `use`, `new` e `clone`:" },
        { type: "code", code: `use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = vec![];

    for _ in 0..10 {
        let counter = Arc::clone(&counter);
        let handle = thread::spawn(move || {
            let mut num = counter.lock().unwrap();
            *num += 1;
        });
        handles.push(handle);
    }

    for handle in handles {
        handle.join().unwrap();
    }

    println!("Result: {}", *counter.lock().unwrap());
}`, caption: "Listing 16-15: Arc<Mutex<T>> — stampa Result: 10", runnable: true },
        { type: "tip", text: "Per semplici operazioni numeriche (come un contatore) la libreria standard offre tipi più semplici di `Mutex<T>` nel modulo `std::sync::atomic`, che danno accesso atomico e sicuro ai tipi primitivi. Il libro usa `Mutex<i32>` solo per concentrarsi su come funziona il mutex." },
        { type: "table", head: ["Single-thread", "Multi-thread", "Ruolo"], rows: [
          ["`Rc<T>`", "`Arc<T>`", "Ownership multipla (conteggio dei riferimenti)"],
          ["`RefCell<T>`", "`Mutex<T>`", "Interior mutability: mutare il contenuto anche se il contenitore è immutabile"]
        ] },
        { type: "p", text: "Nota che `counter` è immutabile, eppure otteniamo un riferimento mutabile al valore interno: `Mutex<T>` fornisce **interior mutability**, come la famiglia `Cell`. Come usavamo `RefCell<T>` per mutare il contenuto di un `Rc<T>`, usiamo `Mutex<T>` per mutare il contenuto di un `Arc<T>`." },
        { type: "warn", text: "Rust non ti protegge da tutti gli errori logici. Come `Rc<T>` comporta il rischio di cicli di riferimenti (memory leak), `Mutex<T>` comporta il rischio di **deadlock**: un'operazione deve bloccare due risorse e due thread ne hanno acquisita una ciascuno, aspettandosi a vicenda per sempre. Il compilatore non li rileva." }
      ]
    },
    {
      id: "16.4",
      title: "Concorrenza estensibile con Send e Sync",
      blocks: [
        { type: "p", text: "Curiosamente, quasi tutto ciò che abbiamo visto (thread, channel, `Mutex`, `Arc`) fa parte della **libreria standard**, non del linguaggio: puoi scrivere le tue primitive di concorrenza o usare quelle di altri. Ciò che invece è incorporato nel linguaggio sono i due **marker trait** di `std::marker`: `Send` e `Sync`." },
        { type: "p", text: "**`Send`: trasferire l'ownership tra thread.** Un tipo che implementa `Send` può avere i propri valori spostati in un altro thread. Quasi tutti i tipi sono `Send`; un'eccezione importante è `Rc<T>`: se cloni un `Rc` e mandi il clone a un altro thread, entrambi potrebbero aggiornare il conteggio contemporaneamente. `Rc<T>` è pensato per l'uso single-thread, dove non vuoi pagare il costo della thread safety. È proprio questo il motivo dell'errore visto con `Rc<Mutex<i32>>`; con `Arc<T>`, che è `Send`, il codice compila." },
        { type: "p", text: "Un tipo composto interamente da tipi `Send` è automaticamente `Send`. Quasi tutti i tipi primitivi sono `Send`, a eccezione dei **raw pointer** (capitolo 20)." },
        { type: "p", text: "**`Sync`: accesso da più thread.** Un tipo che implementa `Sync` può essere referenziato da più thread in sicurezza. Formalmente: `T` è `Sync` se `&T` (un riferimento immutabile a `T`) è `Send`, cioè se il riferimento può essere inviato in sicurezza a un altro thread. Anche qui: i primitivi sono `Sync`, e i tipi composti solo da tipi `Sync` sono `Sync`." },
        { type: "table", head: ["Tipo", "Send", "Sync", "Perché"], rows: [
          ["`Rc<T>`", "no", "no", "Conteggio dei riferimenti non thread-safe"],
          ["`RefCell<T>` / famiglia `Cell<T>`", "sì (se `T` è `Send`)", "no", "Il borrow checking a runtime di `RefCell` non è thread-safe"],
          ["`Arc<T>`", "sì (se `T` lo consente)", "sì (se `T` lo consente)", "Conteggio atomico"],
          ["`Mutex<T>`", "sì", "sì", "Può essere usato per condividere l'accesso tra thread"],
          ["raw pointer", "no", "no", "Vedi capitolo 20"]
        ] },
        { type: "code", code: `use std::cell::RefCell;
use std::sync::{Arc, Mutex};

fn richiede_send<T: Send>() {}
fn richiede_sync<T: Sync>() {}

fn main() {
    richiede_send::<Arc<Mutex<i32>>>();
    richiede_sync::<Arc<Mutex<i32>>>();
    richiede_sync::<Mutex<i32>>();
    richiede_send::<Vec<String>>();

    // Le righe seguenti NON compilerebbero:
    // richiede_send::<std::rc::Rc<i32>>();   // Rc non è Send
    // richiede_sync::<RefCell<i32>>();       // RefCell non è Sync
    let _ = RefCell::new(0);
    println!("Tutti i vincoli sono soddisfatti");
}`, caption: "Esempio extra: verificare a compile time se un tipo è Send o Sync con funzioni generiche vuote", runnable: true },
        { type: "p", text: "**Implementarli a mano è `unsafe`.** Poiché i tipi composti da parti `Send`/`Sync` lo diventano automaticamente, di solito non serve implementarli. Essendo marker trait, non hanno nemmeno metodi: servono solo a far rispettare invarianti di concorrenza. Implementarli manualmente richiede codice `unsafe` (capitolo 20) e molta attenzione; «The Rustonomicon» approfondisce queste garanzie." },
        { type: "tip", text: "Il messaggio di chiusura del capitolo: poiché pochissimo della concorrenza è parte del linguaggio, molte soluzioni sono crate che evolvono più velocemente della libreria standard. Cerca online i crate più aggiornati per i contesti multithread. La libreria standard fornisce channel e smart pointer come `Mutex<T>` e `Arc<T>`; type system e borrow checker garantiscono che il codice che li usa non abbia **data race** né riferimenti invalidi." }
      ]
    }
  ],
  keyPoints: [
    "Fearless concurrency: ownership e type checking trasformano molti bug di concorrenza in errori di compilazione.",
    "La libreria standard usa il modello 1:1 (un thread OS per ogni thread Rust); quando il main termina, tutti i thread spawned vengono chiusi.",
    "`thread::spawn` restituisce un `JoinHandle<T>`; `join()` blocca finché il thread non termina, e la sua posizione cambia il comportamento.",
    "Le closure passate a `thread::spawn` di solito sono `move`: il thread deve possedere i dati, perché potrebbe sopravvivere allo scope corrente (`'static`).",
    "`mpsc::channel()` crea (tx, rx): più produttori (clona `tx`), un solo consumatore; `send` prende ownership, `recv` blocca, `try_recv` no, `rx` si può usare come iteratore.",
    "Il channel si chiude quando trasmettitore o ricevitore vengono droppati; il `for` su `rx` termina quando tutti i `tx` sono droppati.",
    "`Mutex<T>` garantisce accesso esclusivo; `lock()` restituisce un `MutexGuard` che rilascia il lock nel suo `Drop`.",
    "Per condividere tra thread si usa `Arc<Mutex<T>>`: `Rc<T>` non è `Send`; `Arc` usa conteggio atomico, che ha un costo.",
    "`Mutex<T>`/`Arc<T>` sono l'equivalente multithread di `RefCell<T>`/`Rc<T>`; i mutex possono causare deadlock.",
    "`Send`: l'ownership può passare tra thread. `Sync`: `&T` è `Send`. Sono derivati automaticamente; implementarli a mano è `unsafe`."
  ],
  exercises: [
    { title: "Somma parallela", text: "Crea con cargo un programma che divide un `Vec<u64>` di 1..=1_000_000 in 4 parti, lancia un thread per parte con `thread::spawn(move || ...)` e fa restituire a ogni thread la somma parziale. Raccogli i `JoinHandle<u64>` in un vettore e somma i risultati di `join()`.", hint: "Il valore restituito dalla closure diventa il `T` di `JoinHandle<T>`: `handle.join().unwrap()` te lo restituisce. Usa `chunks` e `to_vec()` per dare a ogni thread i suoi dati owned." },
    { title: "Pipeline con channel", text: "Scrivi due thread produttori che inviano numeri su un channel `mpsc` (uno i pari, uno i dispari da 0 a 20) e fai sì che il main li riceva con un `for` sul receiver e li stampi. Poi aggiungi un `tx` che resta vivo nel main e osserva che il programma non termina più: spiega perché.", hint: "Il ciclo `for received in rx` finisce solo quando tutti i trasmettitori sono stati droppati. Prova `drop(tx)` esplicito." },
    { title: "Contatore condiviso e deadlock", text: "Parti dal Listing 16-15 (Arc<Mutex<i32>>) e fallo funzionare con 100 thread. Poi crea due `Arc<Mutex<i32>>` A e B e due thread: il primo blocca A poi B, il secondo B poi A, con una `thread::sleep` in mezzo. Osserva il deadlock e risolvilo imponendo lo stesso ordine di locking.", hint: "Tieni vivi entrambi i `MutexGuard` contemporaneamente (salvali in variabili) per provocare il deadlock." },
    { title: "Rc vs Arc", text: "Scrivi un programma che prova a passare un `Rc<String>` a un thread e leggi attentamente l'errore E0277. Poi correggilo con `Arc` e aggiungi una funzione `fn richiede_send<T: Send>() {}` per verificare quali tipi (Rc, Arc, RefCell, Mutex) soddisfano `Send` e `Sync`." }
  ],
  quiz: [
    {
      q: "Che cosa si intende con «fearless concurrency» in Rust?",
      options: [
        "Che Rust impedisce qualsiasi tipo di bug nei programmi concorrenti, deadlock inclusi",
        "Che molti errori di concorrenza diventano errori di compilazione grazie a ownership e sistema dei tipi",
        "Che Rust usa solo il message passing, eliminando lo stato condiviso",
        "Che i thread di Rust sono green thread gestiti dal runtime"
      ],
      answer: 1,
      explain: "Ownership e type checking fanno sì che molti bug di concorrenza vengano rifiutati dal compilatore invece di emergere a runtime. Non tutti però: i deadlock con `Mutex` restano possibili. Rust offre sia message passing sia stato condiviso, e la libreria standard usa thread 1:1 del sistema operativo.",
      section: "16.1"
    },
    {
      q: "Quale modello di threading usa la libreria standard di Rust?",
      options: ["N:1 (tutti i thread su un thread OS)", "M:N (green thread)", "1:1 (un thread OS per ogni thread del linguaggio)", "Nessuno: Rust non ha thread nella libreria standard"],
      answer: 2,
      explain: "La libreria standard usa il modello 1:1. Altri modelli sono disponibili tramite crate esterni, e l'async (capitolo 17) offre un approccio alternativo alla concorrenza.",
      section: "16.1"
    },
    {
      q: "Nel Listing 16-1 (senza `join`), il thread spawned dovrebbe stampare da 1 a 9, ma spesso si ferma prima. Perché?",
      options: [
        "Perché `thread::sleep` interrompe definitivamente il thread",
        "Perché quando il thread principale termina, tutti i thread spawned vengono chiusi",
        "Perché il range `1..10` è troppo grande per un thread",
        "Perché i thread spawned hanno priorità più bassa e vengono sospesi"
      ],
      answer: 1,
      explain: "Quando il main finisce, il programma termina e con lui tutti i thread creati, che abbiano finito o no. Senza `join` non c'è nemmeno garanzia che il thread spawned parta.",
      section: "16.1"
    },
    {
      q: "Cosa succede spostando `handle.join().unwrap();` prima del ciclo `for` del thread principale?",
      code: "let handle = thread::spawn(|| { /* stampa 1..10 */ });\nhandle.join().unwrap();\nfor i in 1..5 { /* stampa dal main */ }",
      options: [
        "Non compila",
        "L'output resta intrecciato come prima",
        "Il main aspetta che il thread spawned finisca, poi esegue il suo ciclo: niente più alternanza",
        "Il thread spawned non viene mai eseguito"
      ],
      answer: 2,
      explain: "`join` blocca il thread corrente finché il thread dell'handle termina. Chiamato prima del ciclo, il main resta fermo finché lo spawned non ha stampato tutto: l'esecuzione diventa sequenziale. Piccoli dettagli come la posizione di `join` cambiano la concorrenza.",
      section: "16.1"
    },
    {
      q: "Questo codice compila?",
      code: "use std::thread;\n\nfn main() {\n    let v = vec![1, 2, 3];\n    let handle = thread::spawn(|| {\n        println!(\"{v:?}\");\n    });\n    handle.join().unwrap();\n}",
      options: [
        "Sì, perché `join` garantisce che `v` sia ancora valido",
        "No: error[E0373], la closure potrebbe sopravvivere alla funzione ma prende in prestito `v`",
        "No: error[E0382], use of moved value",
        "Sì, ma stampa un vettore vuoto"
      ],
      answer: 1,
      explain: "La closure prende in prestito `v` (a `println!` basta un riferimento), ma `thread::spawn` richiede che la closure sia `'static`: Rust non può sapere quanto durerà il thread. Il compilatore non «vede» il `join`. La soluzione è `move ||`.",
      section: "16.1"
    },
    {
      q: "Dopo `thread::spawn(move || println!(\"{v:?}\"))`, il main chiama `drop(v)`. Cosa succede?",
      options: [
        "Compila: `move` crea una copia di `v`",
        "Errore E0382: use of moved value `v`, perché `v` è stato spostato nella closure",
        "Compila, ma il thread va in panic a runtime",
        "Errore E0373: la closure prende in prestito `v`"
      ],
      answer: 1,
      explain: "`move` trasferisce l'ownership di `v` alla closure: il main non può più usarlo. `move` sostituisce il comportamento di default (prestito) ma non permette di violare le regole di ownership. Se ti serve in entrambi i posti, clona prima.",
      section: "16.1"
    },
    {
      q: "Cosa significa `mpsc` in `std::sync::mpsc`?",
      options: ["multiple producer, single consumer", "message passing, synchronous channel", "multi-processor shared cache", "mutable pointer, shared counter"],
      answer: 0,
      explain: "Un channel `mpsc` può avere più trasmettitori (si ottengono con `tx.clone()`) ma un solo ricevitore. Come più ruscelli che confluiscono in un unico fiume.",
      section: "16.2"
    },
    {
      q: "Qual è la differenza tra `recv` e `try_recv` sul receiver?",
      options: [
        "`recv` restituisce `Option`, `try_recv` restituisce `Result`",
        "`recv` blocca finché arriva un valore; `try_recv` restituisce subito `Ok` se c'è un messaggio o `Err` se non c'è",
        "`try_recv` funziona solo con più produttori",
        "Sono identici, `try_recv` è solo deprecato"
      ],
      answer: 1,
      explain: "`recv` blocca il thread e restituisce `Result<T, E>` (errore quando il trasmettitore si chiude). `try_recv` non blocca: è utile in un ciclo quando il thread ha altro lavoro da fare tra un controllo e l'altro.",
      section: "16.2"
    },
    {
      q: "Perché questo codice non compila?",
      code: "thread::spawn(move || {\n    let val = String::from(\"hi\");\n    tx.send(val).unwrap();\n    println!(\"val is {val}\");\n});",
      options: [
        "Perché `send` restituisce un `Result` non gestito",
        "Perché `send` prende ownership di `val`: dopo l'invio non si può più usare (E0382)",
        "Perché `tx` non è stato clonato",
        "Perché `println!` non è permesso nei thread"
      ],
      answer: 1,
      explain: "`send` prende ownership del parametro e il ricevitore ne diventa proprietario. Usare `val` dopo l'invio è un borrow di un valore spostato: l'altro thread potrebbe averlo già modificato o droppato. Il compilatore lo impedisce.",
      section: "16.2"
    },
    {
      q: "Nel main si scrive `for received in rx { ... }`. Quando termina il ciclo?",
      options: [
        "Dopo aver ricevuto il primo messaggio",
        "Mai: bisogna usare `break`",
        "Quando il channel viene chiuso, cioè quando tutti i trasmettitori sono stati droppati",
        "Quando `try_recv` restituisce `Err`"
      ],
      answer: 2,
      explain: "Il receiver si può usare come iteratore: ogni iterazione aspetta un valore; quando il channel si chiude l'iterazione finisce. Con più produttori, devono essere droppati tutti i `tx`, cloni compresi.",
      section: "16.2"
    },
    {
      q: "Come si ottengono più produttori sullo stesso channel?",
      options: ["Chiamando `mpsc::channel()` più volte", "Clonando il trasmettitore con `tx.clone()`", "Clonando il receiver con `rx.clone()`", "Avvolgendo `tx` in un `Rc`"],
      answer: 1,
      explain: "Si clona il trasmettitore e si sposta ogni copia in un thread diverso. Il receiver invece è unico (single consumer). Chiamare `channel()` più volte creerebbe channel separati.",
      section: "16.2"
    },
    {
      q: "Che tipo restituisce `m.lock().unwrap()` su un `Mutex<i32>`, e cosa lo rende sicuro?",
      options: [
        "Un `&mut i32`; il lock va rilasciato con `m.unlock()`",
        "Un `MutexGuard<i32>`, che implementa `Deref` verso il dato e rilascia il lock nel suo `Drop`",
        "Un `i32` copiato dal mutex",
        "Un `Arc<i32>` con conteggio atomico"
      ],
      answer: 1,
      explain: "`lock` restituisce un `MutexGuard` avvolto in un `LockResult`. Il guard si comporta come un riferimento mutabile grazie a `Deref`/`DerefMut`, e quando esce dallo scope il suo `Drop` rilascia il lock: impossibile dimenticarsene.",
      section: "16.3"
    },
    {
      q: "Quando può fallire la chiamata a `lock()` su un mutex?",
      options: [
        "Quando il mutex contiene un tipo non `Copy`",
        "Quando un altro thread che teneva il lock è andato in panic",
        "Quando il lock è già stato acquisito da un altro thread",
        "Mai: restituisce sempre il guard"
      ],
      answer: 1,
      explain: "Se un thread va in panic mentre tiene il lock, nessuno potrebbe più ottenerlo correttamente: `lock` restituisce un errore. Se il lock è semplicemente occupato, `lock` *blocca* finché non è il proprio turno, non fallisce.",
      section: "16.3"
    },
    {
      q: "Usando `Rc<Mutex<i32>>` con `thread::spawn`, quale errore si ottiene?",
      options: [
        "E0382: borrow of moved value",
        "E0277: `Rc<Mutex<i32>>` cannot be sent between threads safely (Send non implementato)",
        "E0373: closure may outlive the current function",
        "Nessun errore, ma il risultato è sbagliato a runtime"
      ],
      answer: 1,
      explain: "`Rc<T>` non implementa `Send` perché aggiorna il conteggio dei riferimenti senza operazioni atomiche: due thread potrebbero corromperlo. Il compilatore lo rifiuta; la soluzione è `Arc<T>`.",
      section: "16.3"
    },
    {
      q: "Perché non tutti i tipi della libreria standard usano `Arc<T>` e atomici di default?",
      options: [
        "Perché gli atomici non funzionano con i tipi generici",
        "Perché la thread safety ha un costo in prestazioni che conviene pagare solo quando serve",
        "Perché `Arc<T>` non supporta `clone`",
        "Perché gli atomici sono disponibili solo con codice `unsafe`"
      ],
      answer: 1,
      explain: "Le operazioni atomiche costano. In un singolo thread il codice è più veloce senza quelle garanzie, per questo esistono sia `Rc<T>` sia `Arc<T>`, con la stessa API.",
      section: "16.3"
    },
    {
      q: "Quale coppia completa correttamente l'analogia? `RefCell<T>` / `Rc<T>` sta a single-thread come ___ sta a multi-thread.",
      options: ["`Cell<T>` / `Box<T>`", "`Mutex<T>` / `Arc<T>`", "`Arc<T>` / `Rc<T>`", "`MutexGuard<T>` / `JoinHandle<T>`"],
      answer: 1,
      explain: "`Mutex<T>` fornisce interior mutability come `RefCell<T>` (si muta il contenuto anche se `counter` è immutabile) e `Arc<T>` fornisce ownership multipla come `Rc<T>`, ma in modo thread-safe.",
      section: "16.3"
    },
    {
      q: "Quale rischio NON viene eliminato dal compilatore quando si usano i `Mutex<T>`?",
      options: ["Data race", "Accesso ai dati senza acquisire il lock", "Deadlock", "Dimenticare di rilasciare il lock"],
      answer: 2,
      explain: "Il type system impedisce data race, accessi senza lock e lock non rilasciati (grazie a `MutexGuard`). Ma due thread che acquisiscono due lock in ordine opposto possono bloccarsi a vicenda per sempre: il deadlock è un errore logico che Rust non rileva.",
      section: "16.3"
    },
    {
      q: "Quali affermazioni su `Send` e `Sync` sono corrette? (più risposte)",
      options: [
        "Un tipo è `Sync` se `&T` è `Send`",
        "Un tipo composto interamente da tipi `Send` è automaticamente `Send`",
        "`RefCell<T>` implementa `Sync`",
        "Implementare `Send` e `Sync` manualmente richiede codice `unsafe`"
      ],
      answer: [0, 1, 3],
      multi: true,
      explain: "`Sync` significa che il tipo può essere referenziato da più thread, cioè `&T: Send`. Entrambi i trait sono derivati automaticamente per composizione. `RefCell<T>` NON è `Sync` perché il suo borrow checking a runtime non è thread-safe. Implementarli a mano è `unsafe`.",
      section: "16.4"
    },
    {
      q: "Quale di questi tipi primitivi NON è `Send`?",
      options: ["`i32`", "`bool`", "I raw pointer", "`char`"],
      answer: 2,
      explain: "Quasi tutti i tipi primitivi sono `Send`; l'eccezione citata dal libro sono i raw pointer, trattati nel capitolo 20.",
      section: "16.4"
    },
    {
      q: "`Send` e `Sync` sono definiti in quale parte di Rust, e quanti metodi richiedono?",
      options: [
        "Nella libreria standard (`std::thread`), con un metodo `send()`",
        "Sono marker trait di `std::marker`, integrati nel linguaggio, senza metodi da implementare",
        "Nel crate esterno `crossbeam`",
        "In `std::sync`, con i metodi `lock` e `unlock`"
      ],
      answer: 1,
      explain: "Thread, channel, Mutex e Arc sono libreria standard; `Send` e `Sync` invece sono concetti integrati nel linguaggio (`std::marker`). Sono marker trait: nessun metodo, servono solo a far rispettare invarianti di concorrenza.",
      section: "16.4"
    }
  ]
});
