(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch17",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "La programmazione asincrona permette di esprimere il codice in termini di punti in cui può fermarsi e risultati che arriveranno in futuro, lasciando a un runtime il coordinamento. Il capitolo introduce future, `async`/`await`, runtime (tramite il crate didattico `trpl`, basato su `tokio` e `futures`), concorrenza tra future, cessione del controllo, stream, i trait `Future`/`Stream` con `Pin`/`Unpin` e il confronto tra future, task e thread.",
  sections: [
    {
      id: "17.1",
      title: "I future e la sintassi async",
      blocks: [
        { type: "p", text: "Molte operazioni richiedono tempo e sarebbe utile fare altro nel frattempo. Il libro distingue due tipi di lavoro: un'operazione **CPU-bound** (o *compute-bound*), come esportare un video, è limitata dalla velocità di calcolo; un'operazione **I/O-bound**, come scaricare un video, è limitata dalla velocità di input/output (la rete). Molte API del sistema operativo sono **bloccanti**: fermano il programma finché i dati non sono pronti. Potremmo dedicare un thread a ogni download, ma l'overhead di risorse diventerebbe un problema. L'astrazione **async** permette invece di definire dei task e lasciare al runtime la scelta dell'ordine e del modo migliore per eseguirli." },
        { type: "p", text: "**Concorrenza vs parallelismo.** Una persona che lavora su più compiti alternandoli prima di completarli fa **concorrenza**: avanza su un compito alla volta, passando dall'uno all'altro. Un team in cui ognuno lavora su un compito diverso nello stesso istante fa **parallelismo**. In entrambi i casi alcune parti possono diventare **seriali**, perché un compito dipende dal risultato di un altro. Una CPU single-core può comunque lavorare in modo concorrente (mettendo in pausa un'attività per passare a un'altra); con più core può anche lavorare in parallelo. Il codice async in Rust di solito gira in modo **concorrente**; a seconda di hardware, sistema operativo e runtime, quella concorrenza può usare anche il parallelismo sotto il cofano." },
        { type: "p", text: "Un **future** è un valore che potrebbe non essere pronto ora ma lo sarà in futuro (in altri linguaggi: *task*, *promise*). In Rust i future sono tipi che implementano il trait **`Future`**; ognuno tiene traccia del proprio progresso e di cosa significhi «pronto». La parola chiave `async` si applica a blocchi e funzioni per indicare che possono essere interrotti e ripresi; dentro di essi `await` attende un future. Ogni punto di `await` è un possibile punto di pausa e ripresa. Controllare se il valore di un future è disponibile si chiama **polling**. Rust compila `async`/`await` in codice equivalente che usa il trait `Future`, come compila i `for` in codice che usa `Iterator`." },
        { type: "p", text: "**Il crate `trpl`.** Per concentrarsi sull'async senza destreggiarsi tra i pezzi dell'ecosistema, il libro usa il crate **`trpl`** (*The Rust Programming Language*), che riesporta tipi, trait e funzioni presi soprattutto dai crate **`futures`** (la «casa» ufficiale della sperimentazione async, dove è nato il trait `Future`) e **`tokio`** (il runtime async più usato, soprattutto per applicazioni web). A volte `trpl` rinomina o avvolge le API originali. Si aggiunge con `cargo add trpl`." },
        { type: "warn", text: "Gli esempi con `trpl` di questo capitolo richiedono il crate esterno: non girano sul Playground né con `rustc` da solo. Crea un progetto con `cargo new hello-async` e poi `cargo add trpl`." },
        { type: "code", code: `use trpl::Html;

async fn page_title(url: &str) -> Option<String> {
    let response_text = trpl::get(url).await.text().await;
    Html::parse(&response_text)
        .select_first("title")
        .map(|title| title.inner_html())
}`, caption: "Listing 17-2: una funzione async che scarica una pagina e ne estrae il <title> (await concatenati)" },
        { type: "p", text: "`trpl::get(url)` e `.text()` sono entrambe asincrone: prima si aspetta l'inizio della risposta (header, cookie…), poi l'intero corpo. Notare che `await` è una parola chiave **postfissa**: va *dopo* l'espressione (`fut.await`), il che rende molto comode le catene di metodi. `select_first` restituisce un `Option<ElementRef>` e `Option::map` estrae il contenuto con `inner_html`." },
        { type: "p", text: "**I future sono pigri (*lazy*).** Non fanno nulla finché non li si attende con `await` (Rust dà anche un warning se crei un future e non lo usi). È lo stesso comportamento degli iteratori, che non fanno nulla senza `next`. È diverso da `thread::spawn`, dove la closure parte subito, e da molti altri linguaggi; serve a Rust per offrire le sue garanzie di prestazioni." },
        { type: "code", code: `fn main() {
    let fut = async {
        println!("dentro il blocco async");
        42
    };
    println!("future creato, ma il suo corpo non è ancora stato eseguito");
    drop(fut);
    println!("future scartato: \\"dentro il blocco async\\" non verrà mai stampato");
}`, caption: "Esempio extra (solo std): un blocco async non esegue nulla finché nessuno lo attende/interroga", runnable: true },
        { type: "p", text: "**Cosa genera il compilatore.** Un blocco `async` viene compilato in un tipo di dato **unico e anonimo** che implementa `Future`. Una `async fn` viene compilata in una funzione non async il cui corpo è un blocco async: scrivere `async fn` equivale a scrivere una funzione che restituisce un future del tipo di ritorno." },
        { type: "code", code: `use std::future::Future;
use trpl::Html;

fn page_title(url: &str) -> impl Future<Output = Option<String>> {
    async move {
        let text = trpl::get(url).await.text().await;
        Html::parse(&text)
            .select_first("title")
            .map(|title| title.inner_html())
    }
}`, caption: "L'equivalente approssimativo di async fn page_title: impl Future<Output = ...> + blocco async move" },
        { type: "p", text: "**Serve un runtime.** `await` si può usare solo in funzioni o blocchi async, e Rust non permette di marcare `main` come `async`: `error[E0752]: main function is not allowed to be async`. Il codice async ha bisogno di un **runtime**, un crate che gestisce l'esecuzione del codice asincrono; `main` può inizializzarne uno ma non è un runtime. A differenza della maggior parte dei linguaggi, Rust **non include un runtime**: ne esistono molti con trade-off diversi (un server web con molti core e tanta RAM ha esigenze diverse da un microcontrollore single-core senza heap). Il libro usa `trpl::block_on`, che prende un future e **blocca il thread corrente** finché quel future non è completato (dietro le quinte crea un runtime `tokio`), restituendo il valore prodotto." },
        { type: "code", code: `use trpl::Html;

fn main() {
    let args: Vec<String> = std::env::args().collect();

    trpl::block_on(async {
        let url = &args[1];
        match page_title(url).await {
            Some(title) => println!("The title for {url} was {title}"),
            None => println!("{url} had no title"),
        }
    })
}

async fn page_title(url: &str) -> Option<String> {
    let response_text = trpl::get(url).await.text().await;
    Html::parse(&response_text)
        .select_first("title")
        .map(|title| title.inner_html())
}`, caption: "Listing 17-4: un blocco async eseguito con trpl::block_on" },
        { type: "p", text: "**Una macchina a stati invisibile.** Ogni punto di `await` è un punto in cui il controllo torna al runtime. Per questo Rust deve salvare lo stato del blocco async a ogni `await`, come se avessi scritto a mano un `enum` con una variante per ogni punto di attesa (ad es. `Initial { url }`, `GetAwaitPoint { url }`, `TextAwaitPoint { response }`). Il compilatore genera e gestisce automaticamente queste strutture, e applica a esse le normali regole di ownership e borrowing. Qualcuno però deve *eseguire* la macchina a stati: è il runtime, in particolare il suo **executor**. Ecco perché `main` non può essere async: è il punto di partenza del programma, non c'è nessuno «sopra» di lui a gestire il suo future." },
        { type: "tip", text: "Alcuni runtime offrono macro che permettono di scrivere `async fn main()`: in realtà riscrivono il codice in un `fn main` normale che chiama una funzione tipo `block_on`, esattamente come abbiamo fatto a mano." },
        { type: "p", text: "**Gara tra due URL.** Con `trpl::select` si passano due future e si ottiene quello che finisce per primo. Poiché entrambi possono legittimamente «vincere», non restituisce un `Result` ma un **`trpl::Either`**: `Left` con l'output del primo argomento, `Right` con quello del secondo. Ricorda: creare `title_fut_1` e `title_fut_2` non avvia nulla, partono solo quando `select` viene atteso." },
        { type: "code", code: `use trpl::{Either, Html};

fn main() {
    let args: Vec<String> = std::env::args().collect();

    trpl::block_on(async {
        let title_fut_1 = page_title(&args[1]);
        let title_fut_2 = page_title(&args[2]);

        let (url, maybe_title) =
            match trpl::select(title_fut_1, title_fut_2).await {
                Either::Left(left) => left,
                Either::Right(right) => right,
            };

        println!("{url} returned first");
        match maybe_title {
            Some(title) => println!("Its page title was: '{title}'"),
            None => println!("It had no title."),
        }
    })
}

async fn page_title(url: &str) -> (&str, Option<String>) {
    let response_text = trpl::get(url).await.text().await;
    let title = Html::parse(&response_text)
        .select_first("title")
        .map(|title| title.inner_html());
    (url, title)
}`, caption: "Listing 17-5: select tra due future; Either non ha un concetto di successo/fallimento" }
      ]
    },
    {
      id: "17.2",
      title: "Applicare la concorrenza con async",
      blocks: [
        { type: "p", text: "Le API per la concorrenza async spesso somigliano a quelle dei thread, ma hanno comportamenti e prestazioni diversi. `trpl::spawn_task` è l'analogo di `thread::spawn` e `trpl::sleep` è la versione async di `thread::sleep`. Nota: d'ora in poi il libro omette spesso il `fn main` con `trpl::block_on`, ma va sempre incluso." },
        { type: "code", code: `use std::time::Duration;

fn main() {
    trpl::block_on(async {
        let handle = trpl::spawn_task(async {
            for i in 1..10 {
                println!("hi number {i} from the first task!");
                trpl::sleep(Duration::from_millis(500)).await;
            }
        });

        for i in 1..5 {
            println!("hi number {i} from the second task!");
            trpl::sleep(Duration::from_millis(500)).await;
        }

        handle.await.unwrap();
    });
}`, caption: "Listing 17-7: l'handle del task è esso stesso un future; il suo Output è un Result" },
        { type: "p", text: "Senza `handle.await`, come con i thread, il task creato viene chiuso quando finisce il blocco principale. Con i thread si chiamava `join`; qui basta fare `await` sull'handle, che è un future con `Output` di tipo `Result` (da cui l'`unwrap`)." },
        { type: "p", text: "**Non serve nemmeno un task.** Siccome i blocchi async diventano future anonimi, possiamo mettere ogni ciclo in un blocco async e farli completare entrambi con **`trpl::join`**: dati due future, produce un nuovo future il cui output è una tupla con gli output di entrambi, quando sono entrambi completati. Si attende il future di `join`, non i singoli." },
        { type: "code", code: `use std::time::Duration;

fn main() {
    trpl::block_on(async {
        let fut1 = async {
            for i in 1..10 {
                println!("hi number {i} from the first task!");
                trpl::sleep(Duration::from_millis(500)).await;
            }
        };

        let fut2 = async {
            for i in 1..5 {
                println!("hi number {i} from the second task!");
                trpl::sleep(Duration::from_millis(500)).await;
            }
        };

        trpl::join(fut1, fut2).await;
    });
}`, caption: "Listing 17-8: trpl::join su due future anonimi — l'ordine dell'output è sempre lo stesso" },
        { type: "p", text: "Qui l'ordine è **identico a ogni esecuzione**, a differenza dei thread o di `spawn_task`: `trpl::join` è **fair** (equo), controlla ogni future con la stessa frequenza alternandoli e non lascia che uno vada avanti se l'altro è pronto. Con i thread decide il sistema operativo; con l'async decide il runtime. I runtime non sono obbligati a garantire equità e spesso offrono API diverse per sceglierla." },
        { type: "p", text: "**Message passing tra future.** `trpl::channel` è la versione async del channel mpsc. Differenze rispetto alla versione a thread: il receiver `rx` deve essere **mutabile**, e `rx.recv()` produce un **future** da attendere invece di bloccare il thread. `send` invece **non** si attende: non blocca, perché il channel è *unbounded* (senza limite di capacità). `recv().await` restituisce `Some(messaggio)` o `None` quando il channel si chiude." },
        { type: "tip", text: "`trpl::block_on` serve proprio a scegliere **dove** bloccare: tutto ciò che sta dentro il blocco async può evitare di bloccare, mentre il codice fuori si blocca finché `block_on` non ritorna. È il confine tra mondo sincrono e asincrono." },
        { type: "p", text: "Rust non ha (ancora) un modo per usare `for` su una serie di elementi prodotti in modo asincrono, quindi si usa **`while let`**: `while let Some(value) = rx.recv().await { ... }` continua finché il pattern corrisponde." },
        { type: "warn", text: "**Dentro un singolo blocco async il codice è lineare.** Se in un solo blocco metti prima il ciclo che invia (con `sleep` tra un messaggio e l'altro) e poi il `while let` che riceve, non c'è concorrenza: tutti gli invii e le attese avvengono prima, e i messaggi arrivano tutti insieme dopo 2 secondi. L'ordine degli `await` nel codice è l'ordine di esecuzione. Per la concorrenza bisogna separare invio e ricezione in **blocchi async distinti** e combinarli con `trpl::join`." },
        { type: "p", text: "Anche separando i blocchi, il programma **non termina mai**. La catena: il future di `join` finisce solo quando finiscono entrambi; `rx_fut` finisce solo quando `rx.recv()` restituisce `None`; questo succede solo quando il channel si chiude, cioè con `rx.close()` o quando `tx` viene droppato; ma il blocco di invio si limita a **prendere in prestito** `tx`, che quindi vive fino alla fine del blocco esterno, il quale aspetta `join`… Soluzione: **`async move`**, come per le closure. Il blocco di invio prende ownership di `tx` e lo droppa quando termina." },
        { type: "code", code: `use std::time::Duration;

fn main() {
    trpl::block_on(async {
        let (tx, mut rx) = trpl::channel();

        let tx1 = tx.clone();
        let tx1_fut = async move {
            let vals = vec![
                String::from("hi"),
                String::from("from"),
                String::from("the"),
                String::from("future"),
            ];
            for val in vals {
                tx1.send(val).unwrap();
                trpl::sleep(Duration::from_millis(500)).await;
            }
        };

        let rx_fut = async {
            while let Some(value) = rx.recv().await {
                println!("received '{value}'");
            }
        };

        let tx_fut = async move {
            let vals = vec![
                String::from("more"),
                String::from("messages"),
                String::from("for"),
                String::from("you"),
            ];
            for val in vals {
                tx.send(val).unwrap();
                trpl::sleep(Duration::from_millis(1500)).await;
            }
        };

        trpl::join!(tx1_fut, tx_fut, rx_fut);
    });
}`, caption: "Listing 17-13: più produttori (tx clonato), blocchi async move e la macro join!" },
        { type: "list", items: [
          "Entrambi i blocchi di invio devono essere `async move`, così sia `tx` sia `tx1` vengono droppati quando finiscono; altrimenti si torna al ciclo infinito.",
          "Conta l'ordine in cui i future vengono **attesi**, non quello in cui vengono **creati**: `tx_fut` può stare dopo `rx_fut`.",
          "La macro **`trpl::join!`** attende un numero arbitrario di future, purché il numero sia noto a **compile time**. Per una collezione di dimensione nota solo a runtime serve altro (vedi 17.5)."
        ] }
      ]
    },
    {
      id: "17.3",
      title: "Lavorare con qualsiasi numero di future",
      blocks: [
        { type: "p", text: "**Cedere il controllo al runtime.** A ogni `await` il runtime può mettere in pausa il task e passare a un altro se il future atteso non è pronto. Vale anche l'inverso: Rust mette in pausa i blocchi async e restituisce il controllo al runtime **solo** a un punto di `await`. Tutto ciò che sta tra due `await` è **sincrono**. Se un blocco async fa molto lavoro senza `await`, impedisce agli altri future di avanzare: si dice che un future **affama** (*starving*) gli altri." },
        { type: "code", code: `use std::{thread, time::Duration};

fn main() {
    trpl::block_on(async {
        let a = async {
            println!("'a' started.");
            slow("a", 30);
            slow("a", 10);
            slow("a", 20);
            trpl::sleep(Duration::from_millis(50)).await;
            println!("'a' finished.");
        };

        let b = async {
            println!("'b' started.");
            slow("b", 75);
            slow("b", 10);
            slow("b", 15);
            slow("b", 350);
            trpl::sleep(Duration::from_millis(50)).await;
            println!("'b' finished.");
        };

        trpl::select(a, b).await;
    });
}

fn slow(name: &str, ms: u64) {
    thread::sleep(Duration::from_millis(ms));
    println!("'{name}' ran for {ms}ms");
}`, caption: "Listing 17-15: slow usa thread::sleep (bloccante) per simulare lavoro CPU-bound — nessun intreccio tra a e b" },
        { type: "p", text: "L'output mostra tutto il lavoro di `a`, poi tutto quello di `b`, e infine `'a' finished.`: nessun intreccio. `select` termina appena `a` è completato. Se togliessimo il `trpl::sleep` finale di `a`, `a` completerebbe senza che `b` venga mai eseguito. Per far avanzare entrambi servono punti di `await` tra un'operazione lenta e l'altra." },
        { type: "p", text: "Inserire `trpl::sleep(one_ms).await` dopo ogni `slow` funziona (le chiamate si alternano), ma non vogliamo davvero *dormire*: vogliamo solo restituire il controllo. La funzione giusta è **`trpl::yield_now()`**: rende l'intento esplicito ed è più veloce, perché i timer come quello di `sleep` hanno una granularità limitata (quello usato dormirà **almeno un millisecondo** anche se gli passi un nanosecondo)." },
        { type: "code", code: `let a = async {
    println!("'a' started.");
    slow("a", 30);
    trpl::yield_now().await;
    slow("a", 10);
    trpl::yield_now().await;
    slow("a", 20);
    trpl::yield_now().await;
    println!("'a' finished.");
};`, caption: "Listing 17-17 (estratto): yield_now cede il controllo senza aspettare un timer" },
        { type: "p", text: "Questo è **multitasking cooperativo**: ogni future decide quando cedere il controllo con i propri `await`, e quindi ha anche la responsabilità di non bloccare troppo a lungo. In alcuni sistemi operativi embedded scritti in Rust è l'unica forma di multitasking. L'async può quindi essere utile anche per lavoro CPU-bound, per strutturare le relazioni tra parti del programma (al costo dell'overhead della macchina a stati)." },
        { type: "warn", text: "Cedere il controllo costa poco ma non è gratis: spezzare un task CPU-bound può renderlo molto più lento. A volte è meglio lasciare che un'operazione blocchi brevemente. **Misura sempre** dove sono i veri colli di bottiglia. Tieni però a mente la dinamica se vedi lavoro eseguito in serie che ti aspettavi concorrente." },
        { type: "p", text: "**Costruire le proprie astrazioni async.** I future si compongono. Il libro costruisce una funzione `timeout`: è async, accetta un future generico e una `Duration`, e restituisce `Result<F::Output, Duration>` (`Ok` con il valore del future, `Err` con la durata se il tempo scade). L'implementazione fa «gareggiare» il future con un timer creato da `trpl::sleep`, usando `trpl::select`:" },
        { type: "code", code: `use std::time::Duration;
use trpl::Either;

fn main() {
    trpl::block_on(async {
        let slow = async {
            trpl::sleep(Duration::from_secs(5)).await;
            "Finally finished"
        };

        match timeout(slow, Duration::from_secs(2)).await {
            Ok(message) => println!("Succeeded with '{message}'"),
            Err(duration) => {
                println!("Failed after {} seconds", duration.as_secs())
            }
        }
    });
}

async fn timeout<F: Future>(
    future_to_try: F,
    max_time: Duration,
) -> Result<F::Output, Duration> {
    match trpl::select(future_to_try, trpl::sleep(max_time)).await {
        Either::Left(output) => Ok(output),
        Either::Right(_) => Err(max_time),
    }
}`, caption: "Listing 17-20: timeout costruito con select e sleep — stampa Failed after 2 seconds" },
        { type: "tip", text: "`trpl::select` **non è fair**: interroga sempre gli argomenti nell'ordine in cui sono passati (altre implementazioni scelgono a caso). Per questo `future_to_try` va passato per primo: così ha la possibilità di completare anche se `max_time` è brevissimo. Se vince il timer, il suo output è `()`, che ignoriamo con `_`." },
        { type: "p", text: "Con lo stesso approccio si possono combinare timeout e retry, e usarli con le chiamate di rete. In pratica si lavora soprattutto con `async` e `await`, e in secondo luogo con funzioni come `select` e macro come `join!` per controllare come vengono eseguiti i future più esterni." }
      ]
    },
    {
      id: "17.4",
      title: "Stream: future in sequenza",
      blocks: [
        { type: "p", text: "Il metodo async `recv` del receiver produce una **sequenza di elementi nel tempo**: è un esempio di un pattern più generale, lo **stream**. Molte cose si modellano naturalmente come stream: elementi che arrivano in una coda, blocchi di un file letti a pezzi perché troppo grande per la memoria, dati che arrivano dalla rete. Poiché gli stream sono future, si possono combinare con altri future: raggruppare eventi per evitare troppe chiamate di rete, mettere timeout su sequenze di operazioni lunghe, limitare (*throttle*) gli eventi dell'interfaccia." },
        { type: "p", text: "Rispetto agli iteratori del capitolo 13 ci sono due differenze: il **tempo** (gli iteratori sono sincroni, il receiver è asincrono) e l'**API** (`Iterator` ha un `next` sincrono, `trpl::Receiver` un `recv` asincrono). Uno stream è come una **forma asincrona di iterazione**: l'API generale fornisce il prossimo elemento come fa `Iterator`, ma in modo asincrono. La somiglianza permette di creare uno stream da qualsiasi iteratore:" },
        { type: "code", code: `use trpl::StreamExt;

fn main() {
    trpl::block_on(async {
        let values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        let iter = values.iter().map(|n| n * 2);
        let mut stream = trpl::stream_from_iter(iter);

        while let Some(value) = stream.next().await {
            println!("The value was: {value}");
        }
    });
}`, caption: "Listing 17-22: uno stream creato da un iteratore con trpl::stream_from_iter" },
        { type: "warn", text: "Senza `use trpl::StreamExt;` il codice non compila: `error[E0599]: no method named next found for struct tokio_stream::iter::Iter`. Il metodo `next` non viene dal trait `Stream` ma da **`StreamExt`** (*Ext* = *extension*, un pattern comune per estendere un trait con un altro), e i metodi di un trait si possono usare solo se il trait è in scope." },
        { type: "p", text: "Il trait **`Stream`** definisce un'interfaccia di basso livello che di fatto combina `Iterator` e `Future`. **`StreamExt`** fornisce sopra di esso un insieme di API di livello più alto, tra cui `next` e altri metodi di utilità simili a quelli di `Iterator`. `Stream` e `StreamExt` **non fanno ancora parte della libreria standard**, ma la maggior parte dei crate dell'ecosistema usa definizioni simili. Una volta importato `StreamExt`, si possono usare tutti i suoi metodi di utilità, proprio come con gli iteratori." }
      ]
    },
    {
      id: "17.5",
      title: "Uno sguardo più da vicino ai trait dell'async",
      blocks: [
        { type: "p", text: "**Il trait `Future`.** Ecco come Rust lo definisce:" },
        { type: "code", code: `use std::pin::Pin;
use std::task::{Context, Poll};

pub trait Future {
    type Output;

    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}`, caption: "La definizione del trait Future" },
        { type: "list", items: [
          "Il tipo associato `Output` dice in cosa si risolve il future (analogo a `Item` di `Iterator`).",
          "Il metodo `poll` prende un riferimento speciale `Pin<&mut Self>` come `self` e un `&mut Context`, e restituisce un `Poll<Self::Output>`.",
          "`Poll<T>` è un enum con due varianti: `Ready(T)` (il future ha finito e il valore è disponibile) e `Pending` (c'è ancora lavoro da fare, il chiamante deve riprovare più tardi). Somiglia a `Option`, ma ha un significato molto diverso."
        ] },
        { type: "warn", text: "È raro chiamare `poll` direttamente, ma se lo fai: con la maggior parte dei future **non** si deve chiamare `poll` di nuovo dopo che ha restituito `Ready`. Molti future vanno in panic se interrogati di nuovo dopo essere diventati pronti; quelli che lo permettono lo dicono esplicitamente nella documentazione (comportamento simile a `Iterator::next`)." },
        { type: "p", text: "Quando scrivi `await`, Rust lo compila in codice che chiama `poll`, in un ciclo che si ripete finché il future è pronto. Ma se fosse un ciclo che riprova continuamente, ogni `await` sarebbe **bloccante**! Rust invece fa in modo che il ciclo possa cedere il controllo a qualcosa che mette in pausa questo future, lavora su altri e lo ricontrolla più tardi: il **runtime**. Il runtime sa che un future non è pronto quando `poll` restituisce `Poll::Pending`, e lo fa avanzare quando restituisce `Poll::Ready(...)` (per `recv`: `Ready(Some(message))` o `Ready(None)`). Il parametro `cx: Context` è la chiave con cui il runtime sa *quando* ricontrollare un future restando pigro; ci si pensa solo scrivendo un `Future` a mano." },
        { type: "code", code: `use std::future::Future;
use std::pin::{Pin, pin};
use std::task::{Context, Poll, Waker};

struct ContoAllaRovescia(u32);

impl Future for ContoAllaRovescia {
    type Output = &'static str;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output> {
        if self.0 == 0 {
            Poll::Ready("decollo!")
        } else {
            println!("poll: mancano {}", self.0);
            self.0 -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let mut fut = pin!(ContoAllaRovescia(3));
    let mut cx = Context::from_waker(Waker::noop());

    // Un "executor" giocattolo: riprova finché il future non è Ready.
    // Un vero runtime nel frattempo lavorerebbe su altri future.
    loop {
        match fut.as_mut().poll(&mut cx) {
            Poll::Ready(msg) => {
                println!("{msg}");
                break;
            }
            Poll::Pending => println!("Pending: un runtime farebbe altro..."),
        }
    }
}`, caption: "Esempio extra (solo std, non dal libro): un Future scritto a mano e interrogato con poll in un ciclo", runnable: true },
        { type: "p", text: "**`Pin` e `Unpin`.** Il libro parte da un problema concreto: con `join!` il numero di future è fisso, ma spesso si ha una collezione (ad es. un `Vec`) di dimensione nota solo a runtime, da passare a `trpl::join_all`. Ogni blocco async ha un tipo anonimo **unico**, anche se l'`Output` è lo stesso: come non puoi mettere due struct diverse scritte a mano nello stesso `Vec`, non puoi mescolare gli enum generati dal compilatore. Si usano allora i **trait object** (capitolo 18): `Vec<Box<dyn Future<Output = ()>>>`. Ma il codice non compila ancora:" },
        { type: "code", code: `let futures: Vec<Box<dyn Future<Output = ()>>> =
    vec![Box::new(tx1_fut), Box::new(rx_fut), Box::new(tx_fut)];

trpl::join_all(futures).await;`, compileError: true, caption: "Listing 17-23 (estratto) — NON compila: error[E0277]: dyn Future<Output = ()> cannot be unpinned (the trait Unpin is not implemented)" },
        { type: "p", text: "Perché? Fare `await` direttamente su un future lo **pinna implicitamente**, ed è per questo che di solito non ci pensiamo. Qui però non attendiamo direttamente i future: costruiamo un nuovo future, `JoinAll`, che richiede che ogni elemento implementi `Future`, e `Box<T>` implementa `Future` **solo se** il `T` che avvolge è un future che implementa `Unpin`." },
        { type: "p", text: "Guardiamo `self: Pin<&mut Self>` in `poll`: è un'annotazione di tipo su `self`. Funziona come per gli altri parametri, con due differenze: dice a Rust di che tipo deve essere `self` per poter chiamare il metodo, e non può essere un tipo qualsiasi — solo il tipo su cui il metodo è implementato, un riferimento o smart pointer a quel tipo, o un `Pin` che avvolge un riferimento a quel tipo. Quindi per interrogare un future serve un riferimento mutabile avvolto in `Pin`." },
        { type: "p", text: "**`Pin`** avvolge tipi simili a puntatori come `&`, `&mut`, `Box` e `Rc` (tecnicamente tipi che implementano `Deref`/`DerefMut`). Non è un puntatore e non ha comportamento proprio: è uno strumento che il compilatore usa per imporre vincoli sull'uso dei puntatori. Il motivo: la macchina a stati di un blocco async può contenere **riferimenti a se stessa** (*self-referential*). Spostare in memoria una struttura del genere lascerebbe quei riferimenti interni puntati alla vecchia posizione, ormai non valida e magari riutilizzata per altro. Invece di aggiornare tutti i riferimenti a ogni spostamento (costoso), si garantisce che il dato **non si sposti**. Pinnando un valore tramite `Pin`, il valore non può più muoversi: con `Pin<Box<SomeType>>` è il `SomeType` a essere pinnato, **non il puntatore `Box`**, che può essere spostato liberamente." },
        { type: "p", text: "La maggior parte dei tipi però è perfettamente sicura da spostare anche dietro un `Pin`: numeri, booleani, `Vec`, `String` non hanno riferimenti interni. Per dirlo al compilatore esiste **`Unpin`**, un **marker trait** come `Send` e `Sync` (nessuna funzionalità propria): indica che il tipo non deve rispettare alcuna garanzia sul fatto di poter essere spostato. Il compilatore lo implementa automaticamente quando può provarne la sicurezza. Il caso speciale, in cui un tipo *non* implementa `Unpin`, si scrive `impl !Unpin for SomeType`." },
        { type: "list", items: [
          "`Unpin` è il caso **normale**; `!Unpin` è il caso speciale.",
          "Che un tipo sia `Unpin` o `!Unpin` conta **solo** quando usi un puntatore pinnato a quel tipo, come `Pin<&mut SomeType>`.",
          "Una `String` pinnata implementa `Unpin`: si può persino sostituire con un'altra stringa nella stessa posizione senza violare il contratto di `Pin`.",
          "I future dei blocchi async possono avere riferimenti interni, quindi non implementano automaticamente `Unpin`."
        ] },
        { type: "code", code: `use std::pin::{Pin, pin};
use std::time::Duration;

fn main() {
    trpl::block_on(async {
        let (tx, mut rx) = trpl::channel();
        let tx1 = tx.clone();

        let tx1_fut = pin!(async move {
            for val in ["hi", "from", "the", "future"] {
                tx1.send(String::from(val)).unwrap();
                trpl::sleep(Duration::from_secs(1)).await;
            }
        });

        let rx_fut = pin!(async {
            while let Some(value) = rx.recv().await {
                println!("received '{value}'");
            }
        });

        let tx_fut = pin!(async move {
            for val in ["more", "messages", "for", "you"] {
                tx.send(String::from(val)).unwrap();
                trpl::sleep(Duration::from_secs(1)).await;
            }
        });

        let futures: Vec<Pin<&mut dyn Future<Output = ()>>> =
            vec![tx1_fut, rx_fut, tx_fut];

        trpl::join_all(futures).await;
    });
}`, caption: "Listing 17-24 (versione compatta): pin! su ogni future e Vec<Pin<&mut dyn Future<Output = ()>>>" },
        { type: "tip", text: "Il messaggio d'errore suggerisce due strade: la macro `pin!` (pinna sul posto, nello scope corrente) oppure `Box::pin` se ti serve accedere al valore pinnato fuori dallo scope corrente. `Pin` e `Unpin` contano soprattutto per chi scrive librerie di basso livello o runtime; nel codice quotidiano li incontri negli errori, e ora sai come risolverli." },
        { type: "p", text: "**Il trait `Stream`.** A differenza di `Iterator` e `Future`, `Stream` non ha una definizione nella libreria standard (al momento in cui il libro è scritto), ma esiste una definizione molto comune nel crate `futures`. Unisce la sequenza di `Iterator` (`Option<Self::Item>`) e la prontezza nel tempo di `Future` (`Poll<...>`):" },
        { type: "code", code: `use std::pin::Pin;
use std::task::{Context, Poll};

trait Stream {
    type Item;

    fn poll_next(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
    ) -> Poll<Option<Self::Item>>;
}

trait StreamExt: Stream {
    async fn next(&mut self) -> Option<Self::Item>
    where
        Self: Unpin;

    // altri metodi...
}`, caption: "Una definizione di Stream e (in forma semplificata) di StreamExt" },
        { type: "list", items: [
          "`Item` è il tipo degli elementi: come in `Iterator` possono essere da zero a molti, mentre un `Future` ha sempre un solo `Output` (anche se è `()`).",
          "`poll_next` interroga come `Future::poll` e produce una sequenza come `Iterator::next`. Il tipo esterno è `Poll` (bisogna verificare la prontezza), quello interno è `Option` (ci sono altri elementi?).",
          "`StreamExt` è implementato automaticamente per ogni tipo che implementa `Stream`; i due trait sono separati perché la community possa evolvere le API di comodo senza toccare il trait fondamentale.",
          "Nel `StreamExt` usato da `trpl`, `next` ha un'implementazione di default che gestisce correttamente `poll_next`: se scrivi un tuo tipo stream, basta implementare `Stream`."
        ] },
        { type: "tip", text: "La definizione reale di `next` è leggermente diversa perché supporta versioni di Rust senza funzioni async nei trait: `fn next(&mut self) -> Next<'_, Self> where Self: Unpin;`, dove `Next` è una struct che implementa `Future` e permette di nominare la lifetime del riferimento a `self`." }
      ]
    },
    {
      id: "17.6",
      title: "Mettere tutto insieme: future, task e thread",
      blocks: [
        { type: "p", text: "Thread o async? Dipende, e spesso la risposta è **thread *e* async**. I modelli a thread esistono da decenni, ma usano parecchia memoria per thread e sono disponibili solo se sistema operativo e hardware li supportano: alcuni sistemi embedded non hanno nemmeno un OS. Nel modello async le operazioni concorrenti non richiedono un thread ciascuna: girano su **task**. Un task è simile a un thread, ma invece di essere gestito dal sistema operativo è gestito da codice a livello di libreria: il **runtime**." },
        { type: "table", head: ["Unità", "Chi la gestisce", "Concorrenza"], rows: [
          ["Thread", "Sistema operativo", "Confine per insiemi di operazioni **sincrone**; concorrenza possibile *tra* thread"],
          ["Task", "Runtime (il suo executor)", "Confine per insiemi di operazioni **asincrone**; concorrenza possibile *tra* e *dentro* i task, perché un task può passare da un future all'altro"],
          ["Future", "Il task che lo contiene", "L'unità di concorrenza **più granulare** di Rust; ogni future può rappresentare un albero di altri future"]
        ] },
        { type: "p", text: "In sintesi: l'executor del runtime gestisce i task, e i task gestiscono i future. I task sono come thread leggeri gestiti dal runtime, con capacità in più. Non significa che i task siano sempre migliori: la concorrenza con i thread è per certi versi un modello **più semplice**. I thread sono un po' «spara e dimentica»: non hanno un equivalente nativo del future e girano fino alla fine, interrotti solo dal sistema operativo." },
        { type: "p", text: "Thread e task funzionano bene insieme, perché i task possono (almeno in alcuni runtime) essere spostati tra thread. Il runtime usato da `trpl`, incluse `spawn_blocking` e `spawn_task`, è **multithread di default**. Molti runtime usano il **work stealing**: spostano in modo trasparente i task tra i thread in base a quanto è occupato ciascuno, per migliorare le prestazioni complessive. Un approccio che richiede thread *e* task, e quindi future." },
        { type: "list", items: [
          "Lavoro molto **parallelizzabile** (CPU-bound), come elaborare tanti dati in parti indipendenti → meglio i **thread**.",
          "Lavoro molto **concorrente** (I/O-bound), come gestire messaggi da tante fonti con tempi diversi → meglio l'**async**.",
          "Se servono entrambi, si possono usare insieme liberamente, ognuno per ciò che sa fare meglio."
        ] },
        { type: "code", code: `use std::{thread, time::Duration};

fn main() {
    let (tx, mut rx) = trpl::channel();

    thread::spawn(move || {
        for i in 1..11 {
            tx.send(i).unwrap();
            thread::sleep(Duration::from_secs(1));
        }
    });

    trpl::block_on(async {
        while let Some(message) = rx.recv().await {
            println!("{message}");
        }
    });
}`, caption: "Listing 17-25: codice bloccante in un thread che invia su un channel async, e un blocco async che attende i messaggi" },
        { type: "p", text: "Il thread prende ownership del lato di invio con `move`, invia i numeri da 1 a 10 dormendo un secondo tra l'uno e l'altro; il blocco async passato a `block_on` attende i messaggi. Tornando all'esempio iniziale: si può codificare video su un thread dedicato (lavoro compute-bound) e notificare la UI della fine delle operazioni con un channel async." },
        { type: "tip", text: "Il capitolo 21 riprenderà questi concetti in un progetto più realistico, confrontando direttamente le soluzioni a thread e quelle con task e future." }
      ]
    }
  ],
  keyPoints: [
    "Concorrenza = avanzare su più compiti alternandoli; parallelismo = eseguirli nello stesso istante. L'async in Rust è di solito concorrente, e può usare parallelismo sotto il cofano.",
    "Un future implementa il trait `Future`; `async` su blocchi/funzioni crea future, `await` (postfisso) li attende. Ogni `await` è un possibile punto di pausa.",
    "I future sono pigri: non fanno nulla finché non vengono attesi (a differenza di `thread::spawn`).",
    "`async fn f() -> T` equivale circa a `fn f() -> impl Future<Output = T>` con un blocco `async move`; il compilatore genera una macchina a stati.",
    "Rust non include un runtime e `main` non può essere async (E0752): il libro usa `trpl::block_on` (crate `trpl`, basato su `tokio` e `futures`).",
    "`trpl::join` (fair) e la macro `join!` attendono tutti i future; `trpl::select` restituisce il primo che finisce come `Either::Left/Right` (e non è fair).",
    "Dentro un blocco async il codice è lineare; per la concorrenza servono blocchi separati combinati con `join`. `async move` serve a far droppare `tx` e chiudere il channel.",
    "Il controllo torna al runtime solo agli `await`: il lavoro lungo senza `await` affama gli altri future; `yield_now` cede il controllo (multitasking cooperativo).",
    "Gli stream sono iteratori asincroni; `next` arriva da `StreamExt`, che va importato. `Stream`/`StreamExt` non sono (ancora) nella libreria standard.",
    "`Future::poll(self: Pin<&mut Self>, cx) -> Poll<Output>`; `Poll` è `Ready(T)` o `Pending`.",
    "`Pin` impedisce che il valore puntato si sposti (serve per i future auto-referenziali); `Unpin` è un marker trait, il caso normale; `!Unpin` è l'eccezione. `pin!` o `Box::pin` risolvono gli errori «cannot be unpinned».",
    "Thread gestiti dal SO, task gestiti dal runtime, future come unità più granulare: thread per lavoro CPU-bound, async per lavoro I/O-bound, spesso entrambi insieme."
  ],
  exercises: [
    { title: "Gara di URL", text: "Crea un progetto con `cargo new hello-async` e `cargo add trpl`. Implementa il programma del Listing 17-5 che scarica due pagine e stampa il titolo di quella che arriva prima. Poi estendilo usando la funzione `timeout` del Listing 17-20 per arrendersi dopo 3 secondi.", hint: "`timeout` accetta qualsiasi `F: Future`, quindi puoi passargli direttamente il future restituito da `trpl::select(...)`." },
    { title: "Prevedere l'output", text: "Partendo dal Listing 17-8, prova le varianti suggerite dal libro: (1) togli il blocco async da uno o entrambi i cicli; (2) attendi ogni blocco async subito dopo averlo definito; (3) metti solo il primo ciclo in un blocco async e attendilo dopo il secondo ciclo. Prima di eseguire, scrivi quale output ti aspetti.", hint: "Ricorda: dentro un unico blocco async l'ordine degli `await` è l'ordine di esecuzione, e i future non partono finché non vengono attesi." },
    { title: "Channel che non si chiude", text: "Riscrivi il Listing 17-11 (due blocchi async combinati con `trpl::join`, senza `move`) e osserva che il programma non termina. Correggilo in due modi: con `async move` sul blocco di invio, e in alternativa chiamando `drop(tx)` alla fine del blocco di invio. Spiega con le tue parole la catena di attese che causa il blocco." },
    { title: "Un Future a mano (solo std)", text: "Partendo dall'esempio `ContoAllaRovescia` della sezione 17.5, scrivi un future `Somma` che a ogni `poll` aggiunge un numero da un `Vec<i32>` a un accumulatore e restituisce `Poll::Ready(totale)` quando il vettore è vuoto. Eseguilo con lo stesso executor giocattolo basato su `Waker::noop()` e `pin!`.", hint: "Se tutti i campi sono `Unpin` (come `Vec<i32>` e `i32`), puoi mutare `self` tramite `Pin<&mut Self>` senza `unsafe`." }
  ],
  quiz: [
    {
      q: "Secondo il libro, qual è la differenza tra concorrenza e parallelismo?",
      options: [
        "Sono sinonimi in Rust",
        "Concorrenza: avanzare su più compiti alternandoli; parallelismo: lavorare su più compiti nello stesso istante",
        "Concorrenza richiede più core, parallelismo no",
        "Il parallelismo esiste solo con async, la concorrenza solo con i thread"
      ],
      answer: 1,
      explain: "Una persona che passa da un progetto all'altro fa concorrenza; un team in cui ognuno lavora su un compito diverso fa parallelismo. Una CPU single-core può essere concorrente ma non parallela. L'async in Rust è di solito concorrente, e può anche usare parallelismo.",
      section: "17.1"
    },
    {
      q: "Cosa stampa questo programma?",
      code: "fn main() {\n    let fut = async {\n        println!(\"A\");\n    };\n    println!(\"B\");\n    drop(fut);\n}",
      options: ["A poi B", "B poi A", "Solo B", "Non compila: main non è async"],
      answer: 2,
      explain: "I future sono pigri: il corpo del blocco async viene eseguito solo quando il future viene atteso/interrogato. Qui viene creato e poi scartato, quindi \"A\" non viene mai stampato. Il codice compila perché nessun `await` compare fuori da un contesto async.",
      section: "17.1"
    },
    {
      q: "A cosa equivale, approssimativamente, `async fn page_title(url: &str) -> Option<String>`?",
      options: [
        "`fn page_title(url: &str) -> Option<String>` eseguita su un nuovo thread",
        "`fn page_title(url: &str) -> impl Future<Output = Option<String>>` con il corpo in un blocco `async move`",
        "`fn page_title(url: &str) -> Box<dyn Future>`",
        "`fn page_title(url: &str) -> Poll<Option<String>>`"
      ],
      answer: 1,
      explain: "Il compilatore trasforma una `async fn` in una funzione non async che restituisce un tipo anonimo che implementa `Future` con `Output` uguale al tipo di ritorno dichiarato; il corpo diventa un blocco `async move` (move per via del parametro `url`).",
      section: "17.1"
    },
    {
      q: "Perché `async fn main()` produce `error[E0752]`?",
      options: [
        "Perché `main` deve restituire sempre `()`",
        "Perché il codice async ha bisogno di un runtime che gestisca la macchina a stati, e `main` è il punto di partenza: non c'è nessuno sopra di lui",
        "Perché `await` è vietato nelle funzioni senza parametri",
        "Perché Rust include già un runtime che parte prima di `main`"
      ],
      answer: 1,
      explain: "Qualcosa deve eseguire il future restituito da un'async fn, e `main` è l'inizio del programma. Rust non include un runtime: si usa una funzione come `trpl::block_on` dentro un `main` normale (alcune macro dei runtime fanno questa riscrittura per te).",
      section: "17.1"
    },
    {
      q: "Quale crate usa il libro per gli esempi async, e su cosa si basa?",
      options: [
        "`async-std`, basato su `smol`",
        "`trpl`, che riesporta API soprattutto da `futures` e `tokio`",
        "Nessuno: tutto è nella libreria standard",
        "`tokio` direttamente, con `#[tokio::main]`"
      ],
      answer: 1,
      explain: "`trpl` (The Rust Programming Language) riesporta (e talvolta rinomina o avvolge) tipi e funzioni di `futures` e `tokio`, così il capitolo resta concentrato sull'async. `trpl::block_on` crea un runtime tokio dietro le quinte.",
      section: "17.1"
    },
    {
      q: "Cosa restituisce `trpl::select(fut_a, fut_b).await`?",
      options: [
        "Una tupla con gli output di entrambi",
        "Un `Result`: `Ok` se vince il primo, `Err` se vince il secondo",
        "Un `Either`: `Left` con l'output del primo argomento se finisce prima, `Right` con quello del secondo",
        "Un `Option` con l'output del future più veloce"
      ],
      answer: 2,
      explain: "Entrambi possono legittimamente vincere, quindi non ha senso un `Result`. `Either` ha due varianti senza concetto di successo/fallimento; l'ordine Left/Right segue l'ordine degli argomenti.",
      section: "17.1"
    },
    {
      q: "Perché l'output del Listing 17-8 (due blocchi async uniti da `trpl::join`) è identico a ogni esecuzione, mentre con i thread cambia?",
      options: [
        "Perché `trpl::join` esegue i future su un solo core in parallelo",
        "Perché `trpl::join` è fair: controlla ogni future con la stessa frequenza, alternandoli",
        "Perché `trpl::sleep` è deterministico mentre `thread::sleep` no",
        "Perché i future vengono eseguiti uno dopo l'altro, prima tutto il primo"
      ],
      answer: 1,
      explain: "`trpl::join` alterna i future in modo equo e non lascia che uno vada avanti se l'altro è pronto. Con i thread è il sistema operativo a decidere; con l'async decide il runtime, e i runtime non sono obbligati a garantire equità.",
      section: "17.2"
    },
    {
      q: "Rispetto a `std::sync::mpsc`, cosa cambia con `trpl::channel`?",
      options: [
        "Il receiver dev'essere `mut` e `recv()` restituisce un future da attendere; `send` non si attende perché il channel è unbounded",
        "Sia `send` sia `recv` vanno attesi con `.await`",
        "Il channel async ha un solo produttore",
        "`recv` blocca il thread come nella versione sincrona"
      ],
      answer: 0,
      explain: "La versione async usa un `rx` mutabile e `rx.recv().await` cede il controllo al runtime invece di bloccare. `send` non blocca (channel senza limite), quindi non va atteso. Anche questo channel è multiple-producer: si può clonare `tx`.",
      section: "17.2"
    },
    {
      q: "In un unico blocco async si inviano 4 messaggi con `trpl::sleep(500ms).await` tra l'uno e l'altro, e poi si riceve con `while let Some(v) = rx.recv().await`. Cosa succede?",
      options: [
        "I messaggi vengono stampati ogni 500 ms",
        "I messaggi arrivano tutti insieme dopo circa 2 secondi, e il programma non termina",
        "Non compila perché `rx` non è `mut`",
        "Il programma stampa il primo messaggio e termina"
      ],
      answer: 1,
      explain: "Dentro un singolo blocco async il codice è lineare: prima tutti gli invii con le attese, poi la ricezione. Inoltre il programma resta in attesa per sempre, perché `tx` non viene droppato e il channel non si chiude. Servono blocchi separati con `join` e `async move`.",
      section: "17.2"
    },
    {
      q: "Perché il blocco che invia deve essere `async move` per far terminare il programma (Listing 17-12)?",
      options: [
        "Perché senza `move` `tx` non può chiamare `send`",
        "Perché con `move` il blocco possiede `tx` e lo droppa quando finisce, chiudendo il channel così `recv` restituisce `None`",
        "Perché `async move` esegue il blocco su un altro thread",
        "Perché `trpl::join` accetta solo blocchi `async move`"
      ],
      answer: 1,
      explain: "Senza `move` il blocco prende solo in prestito `tx`, che resta vivo fino alla fine del blocco esterno, il quale aspetta `join`, che aspetta `rx_fut`, che aspetta `None`… un ciclo. Con `move`, alla fine del blocco `tx` viene droppato e il channel si chiude.",
      section: "17.2"
    },
    {
      q: "Quando si usa la macro `trpl::join!` invece di `trpl::join`?",
      options: [
        "Quando i future restituiscono `Result`",
        "Quando si vogliono attendere più di due future, in numero noto a compile time",
        "Quando il numero di future è noto solo a runtime",
        "Quando si vuole il primo future che termina"
      ],
      answer: 1,
      explain: "`trpl::join` accetta esattamente due future; `join!` ne accetta un numero arbitrario, purché noto a compile time. Per una collezione di dimensione nota solo a runtime si usa `join_all`; per il primo che finisce, `select`.",
      section: "17.2"
    },
    {
      q: "Nel Listing 17-15 i blocchi `a` e `b` chiamano più volte `slow` (che usa `thread::sleep`) e solo alla fine `trpl::sleep(...).await`. Perché le chiamate non si intrecciano?",
      options: [
        "Perché `select` esegue i future su thread diversi",
        "Perché Rust restituisce il controllo al runtime solo agli `await`: tra due `await` il codice è sincrono",
        "Perché `thread::sleep` non funziona dentro un blocco async",
        "Perché `select` è fair"
      ],
      answer: 1,
      explain: "Senza punti di `await` tra le chiamate lente, ogni future monopolizza il thread fino al suo primo `await`, affamando l'altro (starvation). Servono `await` intermedi, ad esempio `trpl::yield_now().await`.",
      section: "17.3"
    },
    {
      q: "Perché `trpl::yield_now()` è preferibile a `trpl::sleep(Duration::from_millis(1))` per cedere il controllo?",
      options: [
        "Perché `sleep` non cede il controllo al runtime",
        "Perché rende esplicito l'intento e può essere molto più veloce: i timer hanno granularità limitata (almeno 1 ms)",
        "Perché `yield_now` esegue i future in parallelo",
        "Perché `sleep` blocca l'intero thread"
      ],
      answer: 1,
      explain: "Non vogliamo dormire, solo restituire il controllo. Il `sleep` usato dorme almeno un millisecondo anche con un nanosecondo, e in un millisecondo una CPU moderna fa moltissimo. `yield_now` cede il controllo e basta.",
      section: "17.3"
    },
    {
      q: "Nell'implementazione di `timeout`, perché `future_to_try` è passato come primo argomento di `trpl::select`?",
      code: "match trpl::select(future_to_try, trpl::sleep(max_time)).await {\n    Either::Left(output) => Ok(output),\n    Either::Right(_) => Err(max_time),\n}",
      options: [
        "Perché `select` richiede che il future più lento sia il primo",
        "Perché `trpl::select` non è fair e interroga sempre gli argomenti in ordine: così il future ha la possibilità di completare anche con un timeout brevissimo",
        "Perché altrimenti `Either::Left` conterrebbe `()`",
        "È indifferente: `select` sceglie a caso"
      ],
      answer: 1,
      explain: "`trpl::select` interroga gli argomenti nell'ordine in cui sono passati (altre implementazioni scelgono a caso). Mettendo per primo il future da provare, se è già pronto vince anche contro un timer molto breve.",
      section: "17.3"
    },
    {
      q: "Cosa si intende con multitasking cooperativo nel contesto dell'async?",
      options: [
        "Il sistema operativo interrompe i task a intervalli regolari",
        "Ogni future decide quando cedere il controllo tramite gli `await`, e ha la responsabilità di non bloccare troppo a lungo",
        "I thread si coordinano tramite `Mutex`",
        "Il runtime sposta i task tra i thread (work stealing)"
      ],
      answer: 1,
      explain: "Nel multitasking cooperativo è il codice stesso a cedere il controllo nei punti di `await`. In alcuni OS embedded scritti in Rust è l'unica forma di multitasking. Il work stealing è un'altra cosa (spostamento di task tra thread).",
      section: "17.3"
    },
    {
      q: "Questo codice dà `error[E0599]: no method named next found`. Come si corregge?",
      code: "trpl::block_on(async {\n    let mut stream = trpl::stream_from_iter([1, 2, 3].iter());\n    while let Some(v) = stream.next().await {\n        println!(\"{v}\");\n    }\n});",
      options: [
        "Aggiungendo `use trpl::Stream;`",
        "Aggiungendo `use trpl::StreamExt;`",
        "Usando un ciclo `for` al posto di `while let`",
        "Aggiungendo `use std::iter::Iterator;`"
      ],
      answer: 1,
      explain: "Il metodo `next` non è definito in `Stream` (che offre solo `poll_next`, di basso livello) ma in `StreamExt`, il trait di estensione con i metodi di comodo. I metodi di un trait sono disponibili solo se il trait è in scope.",
      section: "17.4"
    },
    {
      q: "Quali affermazioni sugli stream sono corrette secondo il libro? (più risposte)",
      options: [
        "Uno stream è come una forma asincrona di iterazione",
        "Si può creare uno stream da qualsiasi iteratore",
        "`Stream` e `StreamExt` fanno parte della libreria standard stabile",
        "Il receiver di un channel async è un esempio di sequenza di elementi nel tempo"
      ],
      answer: [0, 1, 3],
      multi: true,
      explain: "Gli stream combinano l'idea di sequenza (iteratori) con quella di prontezza nel tempo (future); `trpl::stream_from_iter` crea uno stream da un iteratore; `rx.recv()` produce elementi nel tempo. `Stream` e `StreamExt` invece NON sono ancora nella libreria standard: vengono dall'ecosistema (crate `futures`).",
      section: "17.4"
    },
    {
      q: "Cosa indica `Poll::Pending` restituito da `Future::poll`?",
      options: [
        "Che il future è fallito",
        "Che il future ha ancora lavoro da fare e il chiamante dovrà ricontrollare più tardi",
        "Che il future è pronto ma il valore è vuoto",
        "Che il future va droppato"
      ],
      answer: 1,
      explain: "`Poll<T>` ha due varianti: `Ready(T)` (lavoro finito, valore disponibile) e `Pending` (non ancora pronto). Il runtime, ricevendo `Pending`, mette in pausa il future e lavora su altro. Attenzione: dopo `Ready` di solito non si deve interrogare di nuovo il future.",
      section: "17.5"
    },
    {
      q: "Perché `Vec<Box<dyn Future<Output = ()>>>` passato a `trpl::join_all` dà l'errore «`dyn Future<Output = ()>` cannot be unpinned»?",
      options: [
        "Perché i future dei blocchi async non implementano `Future`",
        "Perché `Box<T>` implementa `Future` solo se `T` è un future che implementa `Unpin`, e i future dei blocchi async possono essere auto-referenziali (non `Unpin`)",
        "Perché `join_all` accetta solo array, non vettori",
        "Perché `Box` non può contenere trait object"
      ],
      answer: 1,
      explain: "Attendere direttamente un future lo pinna implicitamente, ma qui costruiamo `JoinAll`, che richiede elementi che implementino `Future`. `Box<dyn Future>` lo fa solo se il contenuto è `Unpin`. La soluzione è pinnare: `pin!` con `Vec<Pin<&mut dyn Future<Output = ()>>>` (o `Box::pin`).",
      section: "17.5"
    },
    {
      q: "Con `Pin<Box<SomeType>>`, che cosa viene effettivamente pinnato?",
      options: ["Il puntatore `Box`", "Il valore `SomeType` a cui il `Box` punta", "Entrambi", "Nessuno dei due, se `SomeType` è `!Unpin`"],
      answer: 1,
      explain: "Pin garantisce che il dato referenziato resti al suo posto. Il `Box` (il puntatore) può spostarsi liberamente: ciò che conta è che il valore auto-referenziale a cui punta non si muova.",
      section: "17.5"
    },
    {
      q: "Quale affermazione su `Unpin` è corretta?",
      options: [
        "`Unpin` va implementato manualmente su ogni tipo che si vuole spostare",
        "`Unpin` è un marker trait implementato automaticamente quando è sicuro; `!Unpin` è il caso speciale, e conta solo quando si usa un puntatore pinnato al tipo",
        "`String` non implementa `Unpin`, quindi non si può pinnare",
        "`Unpin` è un metodo di `Pin` che sblocca il valore"
      ],
      answer: 1,
      explain: "Come `Send` e `Sync`, `Unpin` è un marker trait senza funzionalità, derivato automaticamente dal compilatore. La maggior parte dei tipi (numeri, `Vec`, `String`) è `Unpin`; i future dei blocchi async possono non esserlo. La distinzione conta solo con puntatori pinnati come `Pin<&mut T>`.",
      section: "17.5"
    },
    {
      q: "Qual è il tipo di ritorno di `Stream::poll_next` e perché?",
      options: [
        "`Option<Poll<Self::Item>>`: prima si controlla se ci sono elementi, poi la prontezza",
        "`Poll<Option<Self::Item>>`: esternamente bisogna verificare la prontezza come per un future, internamente se ci sono altri elementi come per un iteratore",
        "`Poll<Self::Item>`, come un Future",
        "`Option<Self::Item>`, come un Iterator"
      ],
      answer: 1,
      explain: "`poll_next` combina le due idee: `Poll` esterno (pronto o no?) e `Option` interno (c'è un elemento o la sequenza è finita?). `StreamExt::next` costruisce sopra un'API comoda da usare con `await`.",
      section: "17.5"
    },
    {
      q: "Quale descrizione della gerarchia future/task/thread è corretta?",
      options: [
        "I future gestiscono i task, e i task gestiscono i thread",
        "Il sistema operativo gestisce i thread; l'executor del runtime gestisce i task; i task gestiscono i future, che sono l'unità di concorrenza più granulare",
        "Task e thread sono la stessa cosa in Rust",
        "I future sono gestiti direttamente dal sistema operativo"
      ],
      answer: 1,
      explain: "Un task è come un thread leggero gestito dal runtime anziché dal sistema operativo. La concorrenza è possibile tra task e anche dentro un task, perché può passare da un future all'altro. Ogni future può rappresentare un albero di altri future.",
      section: "17.6"
    },
    {
      q: "Secondo le regole pratiche del libro, quale approccio scegliere?",
      options: [
        "Sempre async, perché i task sono più leggeri",
        "Thread per lavoro molto parallelizzabile (CPU-bound), async per lavoro molto concorrente (I/O-bound), entrambi insieme se servono parallelismo e concorrenza",
        "Sempre thread, perché il modello è più semplice",
        "Async per lavoro CPU-bound, thread per I/O-bound"
      ],
      answer: 1,
      explain: "Non c'è un vincitore assoluto: i thread sono un modello più semplice e adatto al calcolo parallelo, l'async è adatto a gestire tante fonti di I/O. Spesso si combinano, come nel Listing 17-25 (thread bloccante che invia su un channel async).",
      section: "17.6"
    },
    {
      q: "Cos'è il work stealing?",
      options: [
        "Un future che ruba il controllo agli altri senza `await`",
        "Una tecnica con cui molti runtime spostano in modo trasparente i task tra i thread in base al loro carico",
        "Un errore del borrow checker con i task",
        "Il meccanismo con cui `select` cancella il future perdente"
      ],
      answer: 1,
      explain: "Molti runtime (incluso quello usato da `trpl`, multithread di default) spostano i task tra thread meno occupati per migliorare le prestazioni. Questo richiede thread e task, e quindi future: per questo thread e async sono complementari.",
      section: "17.6"
    }
  ]
});
