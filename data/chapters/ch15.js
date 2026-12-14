(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch15",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Gli **smart pointer** sono strutture dati che si comportano come puntatori ma hanno metadati e capacità in più, e spesso **possiedono** i dati a cui puntano. Il capitolo presenta `Box<T>` (dati sull'heap, tipi ricorsivi), i trait `Deref` (trattare uno smart pointer come un riferimento, deref coercion) e `Drop` (codice di pulizia), `Rc<T>` (ownership multipla tramite conteggio dei riferimenti), `RefCell<T>` (regole di borrowing verificate a runtime: *interior mutability*) e infine i cicli di riferimenti, che possono causare memory leak, e come evitarli con `Weak<T>`.",
  sections: [
    {
      id: "15.1",
      title: "Box<T>: puntare a dati sull'heap",
      blocks: [
        { type: "p", text: "Un **puntatore** è una variabile che contiene un indirizzo di memoria che \"punta\" ad altri dati. In Rust il puntatore più comune è il **riferimento** (`&`), visto nel capitolo 4: prende in prestito il valore, non ha capacità speciali oltre al riferirsi ai dati e non ha overhead." },
        { type: "p", text: "Gli **smart pointer** invece sono strutture dati che si comportano come puntatori ma hanno metadati e capacità aggiuntive (il concetto nasce in C++). In Rust c'è un'ulteriore differenza: i riferimenti **prendono in prestito**, mentre in molti casi gli smart pointer **possiedono** i dati a cui puntano." },
        { type: "p", text: "Di solito uno smart pointer è una struct che implementa due trait: **`Deref`**, che le permette di comportarsi come un riferimento (così puoi scrivere codice che funziona sia con riferimenti sia con smart pointer), e **`Drop`**, che personalizza il codice eseguito quando esce dallo scope. Il capitolo copre i più comuni della libreria standard: `Box<T>` (allocazione sull'heap), `Rc<T>` (conteggio dei riferimenti, ownership multipla), `Ref<T>` e `RefMut<T>` ottenuti tramite `RefCell<T>` (borrowing verificato a runtime)." },
        { type: "p", text: "**`Box<T>`** è lo smart pointer più semplice: memorizza il dato sull'**heap** invece che sullo stack; sullo stack resta solo il puntatore. Non ha overhead di prestazioni oltre all'allocazione sull'heap, ma non ha nemmeno molte capacità extra. Si usa soprattutto in tre situazioni:" },
        { type: "list", items: [
          "quando hai un tipo la cui **dimensione non è nota a compile time** e devi usarlo in un contesto che richiede una dimensione esatta (es. i tipi ricorsivi, sotto);",
          "quando hai **tanti dati** e vuoi trasferirne l'ownership **senza copiarli**: spostando la Box si copia solo il piccolo puntatore sullo stack, i dati restano fermi sull'heap;",
          "quando vuoi possedere un valore e ti interessa solo che implementi un certo trait, non il tipo concreto: è un **trait object** (capitolo 18)."
        ] },
        { type: "code", code: String.raw`fn main() {
    let b = Box::new(5);
    println!("b = {b}");
}`, caption: "Listing 15-1: un i32 sull'heap (stampa b = 5)", runnable: true },
        { type: "p", text: "Accedi al dato nella box come se fosse sullo stack. Come ogni valore posseduto, quando `b` esce dallo scope viene deallocato sia il puntatore (sullo stack) sia il dato (sull'heap). Mettere un singolo `i32` sull'heap non è utile: nella maggior parte dei casi va benissimo lo stack. Vediamo un caso in cui la box è indispensabile." },
        { type: "p", text: "**Tipi ricorsivi.** Un valore di un tipo ricorsivo contiene un altro valore dello stesso tipo. Rust deve conoscere a compile time quanto spazio occupa un tipo, ma l'annidamento potrebbe in teoria continuare all'infinito. Esempio: la **cons list**, struttura del Lisp fatta di coppie annidate, `(1, (2, (3, Nil)))`: ogni elemento contiene un valore e il resto della lista; l'ultimo contiene solo `Nil`, il caso base della ricorsione (che non c'entra con il \"null\" del capitolo 6). In Rust di solito si usa `Vec<T>`, ma la cons list è un ottimo esempio didattico." },
        { type: "code", code: String.raw`enum List {
    Cons(i32, List),
    Nil,
}

use crate::List::{Cons, Nil};

fn main() {
    let list = Cons(1, Cons(2, Cons(3, Nil)));
}`, compileError: true, caption: "Listing 15-2/15-3 — NON compila: error[E0072]: recursive type `List` has infinite size" },
        { type: "p", text: "Per un enum non ricorsivo come `Message { Quit, Move { x: i32, y: i32 }, Write(String), ChangeColor(i32, i32, i32) }`, Rust guarda tutte le varianti e riserva lo spazio della **più grande**, visto che se ne usa una sola alla volta. Con `List`, invece, per calcolare la dimensione di `Cons` serve la dimensione di un `i32` più quella di un `List`, che a sua volta contiene un `Cons`… all'infinito." },
        { type: "p", text: "Il compilatore suggerisce: *insert some indirection (e.g., a `Box`, `Rc`, or `&`) to break the cycle*. **Indirection** significa memorizzare il valore indirettamente, tramite un puntatore. La dimensione di un puntatore non dipende dai dati a cui punta, quindi `Box<List>` ha una dimensione nota:" },
        { type: "code", code: String.raw`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use crate::List::{Cons, Nil};

fn sum(list: &List) -> i32 {
    match list {
        Cons(value, rest) => value + sum(rest),
        Nil => 0,
    }
}

fn main() {
    let list = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Nil))))));
    println!("somma = {}", sum(&list));
    println!("dimensione di List = {} byte", std::mem::size_of::<List>());
}`, caption: "Listing 15-5 (con una funzione di prova): ora la dimensione è nota", runnable: true },
        { type: "p", text: "Ora `Cons` occupa la dimensione di un `i32` più quella del puntatore della box; `Nil` non contiene nulla. La catena infinita è spezzata: concettualmente abbiamo ancora liste dentro liste, ma in memoria gli elementi stanno **uno accanto all'altro** sull'heap invece che uno *dentro* l'altro. (Nell'esempio, `sum(rest)` funziona passando `&Box<List>` dove serve `&List` grazie alla *deref coercion*, sezione 15.2.)" },
        { type: "tip", text: "Le box forniscono **solo** indirezione e allocazione sull'heap, senza le capacità (e i costi) degli altri smart pointer: perfette quando l'indirezione è tutto ciò che serve. `Box<T>` è uno smart pointer perché implementa `Deref` (si usa come un riferimento) e `Drop` (quando esce dallo scope libera anche i dati sull'heap)." }
      ]
    },
    {
      id: "15.2",
      title: "Trattare gli smart pointer come riferimenti: Deref",
      blocks: [
        { type: "p", text: "Implementare il trait **`Deref`** permette di personalizzare il comportamento dell'**operatore di dereferenziazione** `*` (da non confondere con la moltiplicazione o con il glob `*` di `use`). Così uno smart pointer può essere trattato come un riferimento normale, e il codice scritto per i riferimenti funziona anche con gli smart pointer." },
        { type: "p", text: "**Seguire il riferimento fino al valore.** Un riferimento è come una freccia verso un valore memorizzato altrove; `*` segue la freccia:" },
        { type: "code", code: String.raw`fn main() {
    let x = 5;
    let y = &x;

    assert_eq!(5, x);
    assert_eq!(5, *y);

    let z = Box::new(x);
    assert_eq!(5, *z);
    println!("ok");
}`, caption: "Listing 15-6/15-7: * su un riferimento e su una Box", runnable: true },
        { type: "warn", text: "`assert_eq!(5, y);` non compila: `error[E0277]: can't compare `{integer}` with `&{integer}``. Un numero e un riferimento a un numero sono tipi diversi: bisogna dereferenziare." },
        { type: "p", text: "Con la `Box` funziona allo stesso modo: la differenza è che `z` punta a una **copia** di `x` sull'heap invece che a `x` stesso. Per capire cosa rende speciale `Box`, costruiamo un nostro tipo simile. (Differenza importante: il nostro `MyBox<T>` **non** metterà i dati sull'heap; ci interessa solo il comportamento da puntatore.)" },
        { type: "code", code: String.raw`struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

fn main() {
    let x = 5;
    let y = MyBox::new(x);

    assert_eq!(5, x);
    assert_eq!(5, *y);
}`, compileError: true, caption: "Listing 15-8/15-9 — NON compila: error[E0614]: type `MyBox<{integer}>` cannot be dereferenced" },
        { type: "p", text: "`Box<T>` è in fondo una tuple struct con un elemento, così come `MyBox<T>`. Per abilitare `*` implementiamo `Deref`, che richiede un solo metodo, `deref`, che prende `&self` in prestito e restituisce un **riferimento** al dato interno:" },
        { type: "code", code: String.raw`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &Self::Target {
        &self.0
    }
}

fn main() {
    let x = 5;
    let y = MyBox::new(x);

    assert_eq!(5, x);
    assert_eq!(5, *y);
    println!("*y = {}", *y);
}`, caption: "Listing 15-10: implementare Deref su MyBox<T>", runnable: true },
        { type: "list", items: [
          "`type Target = T;` definisce un **tipo associato** (capitolo 20): il tipo a cui si arriva dereferenziando.",
          "`&self.0` restituisce un riferimento al primo campo della tuple struct.",
          "Senza `Deref`, il compilatore sa dereferenziare solo i riferimenti `&`. Con `Deref`, quando scrivi `*y` Rust esegue in realtà **`*(y.deref())`**: chiama `deref` per ottenere un riferimento normale e poi lo dereferenzia."
        ] },
        { type: "p", text: "Perché `deref` restituisce un riferimento e non il valore? Per via dell'ownership: se restituisse il valore, lo **sposterebbe fuori** da `self`, e di solito non vogliamo prendere possesso del dato interno solo per leggerlo. Nota anche che la sostituzione di `*` con `*(y.deref())` avviene **una volta sola** per ogni `*` scritto, senza ricorsione infinita: qui si arriva a un `i32`, che si confronta con il `5`." },
        { type: "p", text: "**Deref coercion.** La *deref coercion* converte un riferimento a un tipo che implementa `Deref` in un riferimento a un altro tipo. Esempio classico: `&String` diventa `&str`, perché `String` implementa `Deref` con `Target = str`. Avviene **automaticamente** sugli argomenti di funzioni e metodi, quando il tipo passato non corrisponde a quello del parametro: Rust inserisce tutte le chiamate a `deref` necessarie." },
        { type: "code", code: String.raw`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn hello(name: &str) {
    println!("Hello, {name}!");
}

fn main() {
    let m = MyBox::new(String::from("Rust"));
    hello(&m);           // &MyBox<String> -> &String -> &str
    hello(&(*m)[..]);    // ciò che dovremmo scrivere senza deref coercion
}`, caption: "Listing 15-12/15-13: hello(&m) funziona grazie alla deref coercion", runnable: true },
        { type: "p", text: "`hello` vuole `&str` e noi passiamo `&MyBox<String>`. Rust chiama `deref` e ottiene `&String`; poi chiama il `deref` di `String` e ottiene `&str`, che combacia. Senza coercion dovremmo scrivere `&(*m)[..]`: `(*m)` dereferenzia a `String`, poi `&` e `[..]` prendono una slice dell'intera stringa. Molto meno leggibile." },
        { type: "tip", text: "Il numero di chiamate a `Deref::deref` da inserire si decide **a compile time**: la deref coercion non ha alcun costo a runtime." },
        { type: "p", text: "**Deref coercion e riferimenti mutabili.** Il trait **`DerefMut`** fa per `*` sui riferimenti mutabili ciò che `Deref` fa per quelli immutabili. Rust applica la deref coercion in tre casi:" },
        { type: "table", head: ["Da", "A", "Quando"], rows: [
          ["`&T`", "`&U`", "`T: Deref<Target=U>`"],
          ["`&mut T`", "`&mut U`", "`T: DerefMut<Target=U>`"],
          ["`&mut T`", "`&U`", "`T: Deref<Target=U>`"]
        ] },
        { type: "p", text: "I primi due sono uguali, a parte la mutabilità. Il terzo dice che Rust converte anche un riferimento mutabile in uno immutabile. **Il contrario non avviene mai**: un riferimento immutabile non diventa mai mutabile. Convertire l'unico `&mut` in un `&` non viola le regole di borrowing; convertire un `&` in `&mut` richiederebbe che quello fosse l'unico riferimento ai dati, cosa che le regole non garantiscono." }
      ]
    },
    {
      id: "15.3",
      title: "Eseguire codice di pulizia con il trait Drop",
      blocks: [
        { type: "p", text: "Il secondo trait fondamentale per gli smart pointer è **`Drop`**: permette di personalizzare cosa succede quando un valore sta per uscire dallo scope. Si può implementare su qualsiasi tipo, ad esempio per rilasciare file o connessioni di rete. Quando una `Box<T>` viene \"droppata\", libera lo spazio sull'heap a cui punta." },
        { type: "p", text: "In alcuni linguaggi il programmatore deve ricordarsi di liberare memoria o risorse (file, socket, lock) ogni volta; se dimentica, il sistema può sovraccaricarsi. In Rust specifichi una volta il codice da eseguire all'uscita dallo scope e il **compilatore lo inserisce automaticamente**: nessuna risorsa dimenticata." },
        { type: "code", code: String.raw`struct CustomSmartPointer {
    data: String,
}

impl Drop for CustomSmartPointer {
    fn drop(&mut self) {
        println!("Dropping CustomSmartPointer with data ` + "`{}`" + String.raw`!", self.data);
    }
}

fn main() {
    let c = CustomSmartPointer {
        data: String::from("my stuff"),
    };
    let d = CustomSmartPointer {
        data: String::from("other stuff"),
    };
    println!("CustomSmartPointers created");
}`, caption: "Listing 15-14: implementare Drop", runnable: true },
        { type: "code", code: String.raw`CustomSmartPointers created
Dropping CustomSmartPointer with data ` + "`other stuff`" + String.raw`!
Dropping CustomSmartPointer with data ` + "`my stuff`" + String.raw`!`, caption: "Output: le variabili vengono droppate in ordine inverso di creazione" },
        { type: "list", items: [
          "`Drop` è nel **prelude**: non serve importarlo.",
          "Richiede un metodo `drop(&mut self)`.",
          "Non abbiamo chiamato `drop` esplicitamente: lo fa Rust alla fine di `main`.",
          "Le variabili vengono droppate in **ordine inverso** rispetto alla creazione: `d` prima di `c`."
        ] },
        { type: "p", text: "**Droppare un valore in anticipo.** Disabilitare il drop automatico non è semplice e di solito non serve. A volte però vuoi pulire *prima* della fine dello scope: ad esempio con uno smart pointer che gestisce un **lock**, per rilasciarlo e permettere ad altro codice nello stesso scope di acquisirlo. Rust **non permette** di chiamare a mano il metodo `drop` del trait:" },
        { type: "code", code: String.raw`struct CustomSmartPointer {
    data: String,
}

impl Drop for CustomSmartPointer {
    fn drop(&mut self) {
        println!("Dropping {}", self.data);
    }
}

fn main() {
    let c = CustomSmartPointer {
        data: String::from("some data"),
    };
    c.drop();
}`, compileError: true, caption: "Listing 15-15 — NON compila: error[E0040]: explicit use of destructor method (help: consider using `drop` function: drop(c))" },
        { type: "p", text: "Il termine **destructor** (distruttore) è il nome generico di una funzione che pulisce un'istanza, l'opposto del costruttore; `drop` è un distruttore. Il divieto ha un motivo: Rust chiamerebbe comunque `drop` alla fine di `main`, causando un **double free** (lo stesso valore liberato due volte). La soluzione è la funzione **`std::mem::drop`** (anch'essa nel prelude), a cui passi il valore da eliminare: prendendone l'ownership, garantisce che non verrà più usato né droppato una seconda volta." },
        { type: "code", code: String.raw`struct CustomSmartPointer {
    data: String,
}

impl Drop for CustomSmartPointer {
    fn drop(&mut self) {
        println!("Dropping CustomSmartPointer with data ` + "`{}`" + String.raw`!", self.data);
    }
}

fn main() {
    let c = CustomSmartPointer {
        data: String::from("some data"),
    };
    println!("CustomSmartPointer created");
    drop(c);
    println!("CustomSmartPointer dropped before the end of main");
}`, caption: "Listing 15-16: std::mem::drop forza il drop anticipato", runnable: true },
        { type: "p", text: "Il messaggio di drop compare **tra** le due righe stampate da `main`, a conferma che il valore è stato pulito in quel punto. Con `Drop` e l'ownership non devi ricordarti di pulire, e non rischi di pulire valori ancora in uso: il sistema che garantisce riferimenti sempre validi garantisce anche che `drop` venga chiamato **una sola volta**, quando il valore non è più usato. Si potrebbe persino usare `Drop` per costruire un proprio allocatore di memoria." },
        { type: "warn", text: "Dopo `drop(c)` la variabile `c` è stata spostata: usarla di nuovo dà un errore di \"use of moved value\". Ed è proprio questo che rende sicura la pulizia anticipata." }
      ]
    },
    {
      id: "15.4",
      title: "Rc<T>, lo smart pointer a conteggio di riferimenti",
      blocks: [
        { type: "p", text: "Di solito l'ownership è chiara: sai esattamente quale variabile possiede un valore. Ma a volte un valore ha **più proprietari**: in un grafo, più archi possono puntare allo stesso nodo, che concettualmente appartiene a tutti; il nodo va eliminato solo quando nessun arco punta più a lui." },
        { type: "p", text: "L'ownership multipla si abilita esplicitamente con **`Rc<T>`** (*reference counting*): tiene il conto dei riferimenti a un valore e, quando arrivano a zero, il valore può essere liberato senza invalidare nessun riferimento. L'analogia del libro: una TV in soggiorno. Il primo che entra la accende, altri possono entrare e guardarla, l'ultimo che esce la spegne. Se qualcuno la spegnesse mentre altri guardano, ci sarebbe una sommossa!" },
        { type: "p", text: "Si usa `Rc<T>` quando vuoi allocare dati sull'heap che più parti del programma devono **leggere**, e non puoi sapere a compile time quale parte finirà per ultima (se lo sapessi, basterebbe renderla proprietaria con le regole normali)." },
        { type: "warn", text: "`Rc<T>` è solo per scenari **single-thread**. Per il conteggio dei riferimenti tra thread c'è un altro tipo, visto nel capitolo 16." },
        { type: "p", text: "**Condividere dati.** Vogliamo due liste `b` (che inizia con 3) e `c` (che inizia con 4) che proseguano entrambe con la stessa lista `a` (5, 10). Con `Box` non si può:" },
        { type: "code", code: String.raw`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use crate::List::{Cons, Nil};

fn main() {
    let a = Cons(5, Box::new(Cons(10, Box::new(Nil))));
    let b = Cons(3, Box::new(a));
    let c = Cons(4, Box::new(a));
}`, compileError: true, caption: "Listing 15-17 — NON compila: error[E0382]: use of moved value: `a`" },
        { type: "p", text: "Le varianti `Cons` possiedono i propri dati: creando `b`, `a` viene spostata dentro `b`, e non si può più usare per `c`. Si potrebbero usare riferimenti con lifetime, ma questo imporrebbe che ogni elemento viva almeno quanto l'intera lista, cosa non sempre vera. Usiamo `Rc<T>`:" },
        { type: "code", code: String.raw`enum List {
    Cons(i32, Rc<List>),
    Nil,
}

use crate::List::{Cons, Nil};
use std::rc::Rc;

fn main() {
    let a = Rc::new(Cons(5, Rc::new(Cons(10, Rc::new(Nil)))));
    println!("count after creating a = {}", Rc::strong_count(&a));
    let b = Cons(3, Rc::clone(&a));
    println!("count after creating b = {}", Rc::strong_count(&a));
    {
        let c = Cons(4, Rc::clone(&a));
        println!("count after creating c = {}", Rc::strong_count(&a));
    }
    println!("count after c goes out of scope = {}", Rc::strong_count(&a));
}`, caption: "Listing 15-18/15-19: stampa 1, 2, 3, 2", runnable: true },
        { type: "list", items: [
          "`Rc` **non è nel prelude**: serve `use std::rc::Rc;`.",
          "`Rc::clone(&a)` non fa una copia profonda: **incrementa solo il contatore**, un'operazione velocissima. `a` e `b` (e `c`) condividono la stessa lista.",
          "Si potrebbe scrivere `a.clone()`, ma per convenzione si usa `Rc::clone(&a)`: così si distinguono a colpo d'occhio i clone \"economici\" da quelli che copiano tutto, e cercando problemi di prestazioni si possono ignorare le chiamate a `Rc::clone`.",
          "`Rc::strong_count` restituisce il conteggio; si chiama *strong* perché esiste anche un `weak_count` (sezione 15.6).",
          "Non serve chiamare nulla per **decrementare** il conteggio: lo fa l'implementazione di `Drop` di `Rc<T>` quando un `Rc` esce dallo scope. A fine `main`, quando escono `b` e poi `a`, il conteggio arriva a 0 e la lista viene liberata."
        ] },
        { type: "warn", text: "`Rc<T>` dà accesso ai dati **solo in lettura** (tramite riferimenti immutabili). Se permettesse più riferimenti mutabili violeresti le regole di borrowing (più prestiti mutabili dello stesso dato causano data race e incoerenze). Per mutare dati condivisi si combina con `RefCell<T>` (prossima sezione)." }
      ]
    },
    {
      id: "15.5",
      title: "RefCell<T> e il pattern interior mutability",
      blocks: [
        { type: "p", text: "L'**interior mutability** (mutabilità interna) è un design pattern che permette di mutare dati **anche quando esistono riferimenti immutabili** a quei dati, cosa che le regole di borrowing normalmente vietano. Internamente usa codice `unsafe` (capitolo 20) per piegare le regole, ma lo racchiude in un'**API sicura**: il tipo esterno resta immutabile. Si usa solo quando possiamo garantire che le regole verranno rispettate a runtime, anche se il compilatore non può verificarlo." },
        { type: "p", text: "**Regole verificate a runtime.** A differenza di `Rc<T>`, `RefCell<T>` rappresenta un'ownership **singola**. Le regole di borrowing restano le stesse — in ogni momento o un riferimento mutabile *oppure* un numero qualsiasi di riferimenti immutabili; i riferimenti devono essere sempre validi — ma cambia **quando** vengono controllate:" },
        { type: "table", head: ["", "Riferimenti e `Box<T>`", "`RefCell<T>`"], rows: [
          ["Quando si controllano le regole", "A compile time", "A runtime"],
          ["Se le violi", "Errore di compilazione", "**Panic** a runtime"],
          ["Costo", "Nessuno a runtime", "Piccolo overhead per tenere i conteggi"]
        ] },
        { type: "p", text: "Il controllo a compile time è la scelta migliore nella maggior parte dei casi (errori trovati prima, nessun costo a runtime), per questo è il default. Ma l'analisi statica è per natura **conservativa**: alcune proprietà del codice non si possono determinare analizzandolo (l'esempio più famoso è il *problema della fermata*, Halting Problem). Se il compilatore non è sicuro che il codice rispetti le regole, lo **rifiuta**, anche se è corretto. Rifiutare un programma corretto è solo scomodo; accettarne uno sbagliato farebbe crollare le garanzie di Rust. `RefCell<T>` serve quando *tu* sei sicuro che il codice rispetta le regole ma il compilatore non riesce a dimostrarlo." },
        { type: "warn", text: "Come `Rc<T>`, anche `RefCell<T>` è solo **single-thread**: usarlo in un contesto multithread dà un errore di compilazione. L'equivalente thread-safe di `RefCell<T>` è `Mutex<T>` (capitolo 16)." },
        { type: "table", head: ["Tipo", "Proprietari", "Prestiti consentiti", "Controllo"], rows: [
          ["`Box<T>`", "Uno", "Immutabili o mutabili", "Compile time"],
          ["`Rc<T>`", "Più di uno", "Solo immutabili", "Compile time"],
          ["`RefCell<T>`", "Uno", "Immutabili o mutabili", "Runtime"]
        ] },
        { type: "p", text: "Poiché `RefCell<T>` permette prestiti mutabili verificati a runtime, puoi **mutare il valore dentro una `RefCell<T>` anche quando la `RefCell<T>` stessa è immutabile**: questa è l'interior mutability." },
        { type: "code", code: String.raw`fn main() {
    let x = 5;
    let y = &mut x;
}`, compileError: true, caption: "NON compila: error[E0596]: cannot borrow `x` as mutable, as it is not declared as mutable" },
        { type: "p", text: "A volte però è utile che un valore possa mutare se stesso nei suoi metodi pur apparendo immutabile al resto del codice. `RefCell<T>` lo permette, ma non aggira davvero le regole: il borrow checker accetta il codice e le regole vengono verificate a runtime; se le violi ottieni un `panic!`." },
        { type: "p", text: "**Esempio: mock object nei test.** Un *test double* è un tipo che sostituisce un altro durante i test (come la controfigura di un attore); un **mock object** è un test double che **registra** cosa succede, per verificare che siano avvenute le azioni giuste. La libreria del libro, `LimitTracker`, controlla quanto un valore è vicino a un massimo e invia messaggi tramite qualcosa che implementa il trait `Messenger`, il cui metodo `send` prende **`&self`**:" },
        { type: "code", code: String.raw`pub trait Messenger {
    fn send(&self, msg: &str);
}

pub struct LimitTracker<'a, T: Messenger> {
    messenger: &'a T,
    value: usize,
    max: usize,
}

impl<'a, T> LimitTracker<'a, T>
where
    T: Messenger,
{
    pub fn new(messenger: &'a T, max: usize) -> LimitTracker<'a, T> {
        LimitTracker { messenger, value: 0, max }
    }

    pub fn set_value(&mut self, value: usize) {
        self.value = value;

        let percentage_of_max = self.value as f64 / self.max as f64;

        if percentage_of_max >= 1.0 {
            self.messenger.send("Error: You are over your quota!");
        } else if percentage_of_max >= 0.9 {
            self.messenger
                .send("Urgent warning: You've used up over 90% of your quota!");
        } else if percentage_of_max >= 0.75 {
            self.messenger
                .send("Warning: You've used up over 75% of your quota!");
        }
    }
}`, caption: "Listing 15-20: la libreria LimitTracker (src/lib.rs)" },
        { type: "p", text: "`set_value` non restituisce nulla su cui fare asserzioni: vogliamo verificare che il messenger riceva i messaggi giusti. Il primo tentativo di mock memorizza i messaggi in un `Vec<String>` e in `send` fa `self.sent_messages.push(...)`: **non compila** (`error[E0596]: cannot borrow `self.sent_messages` as mutable, as it is behind a `&` reference`), perché `send` riceve `&self`. Il compilatore suggerisce di cambiare la firma in `&mut self` nel trait, ma non vogliamo modificare il trait solo per i test." },
        { type: "p", text: "Soluzione: mettere i messaggi in una `RefCell<Vec<String>>`. In `send` usiamo `borrow_mut()` per ottenere un riferimento mutabile al vettore, anche se `self` è immutabile; nell'asserzione usiamo `borrow()` per leggerlo. Ecco il mock (nel libro sta in un modulo `#[cfg(test)]`; qui è eseguibile con un `main`):" },
        { type: "code", code: String.raw`use std::cell::RefCell;

pub trait Messenger {
    fn send(&self, msg: &str);
}

pub struct LimitTracker<'a, T: Messenger> {
    messenger: &'a T,
    value: usize,
    max: usize,
}

impl<'a, T: Messenger> LimitTracker<'a, T> {
    pub fn new(messenger: &'a T, max: usize) -> LimitTracker<'a, T> {
        LimitTracker { messenger, value: 0, max }
    }

    pub fn set_value(&mut self, value: usize) {
        self.value = value;
        let percentage_of_max = self.value as f64 / self.max as f64;
        if percentage_of_max >= 1.0 {
            self.messenger.send("Error: You are over your quota!");
        } else if percentage_of_max >= 0.9 {
            self.messenger.send("Urgent warning: You've used up over 90% of your quota!");
        } else if percentage_of_max >= 0.75 {
            self.messenger.send("Warning: You've used up over 75% of your quota!");
        }
    }
}

struct MockMessenger {
    sent_messages: RefCell<Vec<String>>,
}

impl MockMessenger {
    fn new() -> MockMessenger {
        MockMessenger { sent_messages: RefCell::new(vec![]) }
    }
}

impl Messenger for MockMessenger {
    fn send(&self, message: &str) {
        self.sent_messages.borrow_mut().push(String::from(message));
    }
}

fn main() {
    let mock_messenger = MockMessenger::new();
    let mut limit_tracker = LimitTracker::new(&mock_messenger, 100);

    limit_tracker.set_value(80);

    assert_eq!(mock_messenger.sent_messages.borrow().len(), 1);
    println!("{:?}", mock_messenger.sent_messages.borrow());
}`, caption: "Listing 15-22 (adattato): RefCell permette al mock di registrare i messaggi", runnable: true },
        { type: "p", text: "**Come tiene traccia dei prestiti.** Con i riferimenti normali usiamo `&` e `&mut`; con `RefCell<T>` usiamo `borrow` e `borrow_mut`, parte della sua API sicura. `borrow` restituisce lo smart pointer **`Ref<T>`**, `borrow_mut` restituisce **`RefMut<T>`**; entrambi implementano `Deref`, quindi si usano come riferimenti. La `RefCell<T>` conta quanti `Ref<T>` e `RefMut<T>` sono attivi: ogni `borrow` incrementa il conteggio dei prestiti immutabili, e quando un `Ref<T>` esce dallo scope il conteggio scende. Come a compile time, sono ammessi molti prestiti immutabili **oppure** un solo prestito mutabile." },
        { type: "code", code: String.raw`use std::cell::RefCell;

fn main() {
    let sent_messages = RefCell::new(vec![String::from("ciao")]);

    {
        let r1 = sent_messages.borrow();
        let r2 = sent_messages.borrow(); // ok: più prestiti immutabili
        println!("{} {}", r1.len(), r2.len());
    } // r1 e r2 escono dallo scope: i conteggi tornano a zero

    let mut one_borrow = sent_messages.borrow_mut();
    let mut two_borrow = sent_messages.borrow_mut(); // panic!
    one_borrow.push(String::from("a"));
    two_borrow.push(String::from("b"));
}`, caption: "Come il Listing 15-23: compila, ma a runtime va in panic con \"RefCell already borrowed\"", runnable: true },
        { type: "p", text: "Nel libro il doppio `borrow_mut` è dentro `send`: il codice compila senza errori, ma il test fallisce con un panic (*already borrowed: BorrowMutError*). È così che `RefCell<T>` gestisce le violazioni a runtime." },
        { type: "warn", text: "Il prezzo di `RefCell<T>`: gli errori di borrowing emergono **più tardi** (potenzialmente solo in produzione) e c'è un piccolo costo a runtime per tenere i conteggi. Vale la pena quando serve la flessibilità, come nel mock che deve modificarsi in un contesto dove sono ammessi solo valori immutabili." },
        { type: "p", text: "**Più proprietari di dati mutabili: `Rc<RefCell<T>>`.** Un uso comune è combinare i due: `Rc<T>` dà più proprietari ma solo accesso immutabile; se l'`Rc<T>` contiene una `RefCell<T>`, ottieni un valore con **più proprietari** che **puoi mutare**." },
        { type: "code", code: String.raw`#[derive(Debug)]
enum List {
    Cons(Rc<RefCell<i32>>, Rc<List>),
    Nil,
}

use crate::List::{Cons, Nil};
use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let value = Rc::new(RefCell::new(5));

    let a = Rc::new(Cons(Rc::clone(&value), Rc::new(Nil)));

    let b = Cons(Rc::new(RefCell::new(3)), Rc::clone(&a));
    let c = Cons(Rc::new(RefCell::new(4)), Rc::clone(&a));

    *value.borrow_mut() += 10;

    println!("a after = {a:?}");
    println!("b after = {b:?}");
    println!("c after = {c:?}");
}`, caption: "Listing 15-24: Rc<RefCell<i32>> per una lista mutabile condivisa", runnable: true },
        { type: "code", code: String.raw`a after = Cons(RefCell { value: 15 }, Nil)
b after = Cons(RefCell { value: 3 }, Cons(RefCell { value: 15 }, Nil))
c after = Cons(RefCell { value: 4 }, Cons(RefCell { value: 15 }, Nil))`, caption: "Output: tutte e tre le liste vedono 15" },
        { type: "list", items: [
          "`Rc::clone(&value)` fa sì che sia `value` sia `a` possiedano il 5 interno (invece di spostarlo in `a` o farlo prendere in prestito).",
          "`a` è avvolta in un `Rc` perché `b` e `c` possano entrambe riferirsi a lei, come nel Listing 15-18.",
          "`value.borrow_mut()` usa la dereferenziazione automatica dei metodi (\"Where's the -> operator?\", capitolo 5) per arrivare dall'`Rc` alla `RefCell`; restituisce un `RefMut<i32>`, su cui `*` dà accesso al valore da modificare."
        ] },
        { type: "tip", text: "Così si ottiene una `List` esternamente immutabile ma i cui valori si possono modificare quando serve, scambiando un po' di velocità con molta flessibilità. Ricorda: `RefCell<T>` non funziona nel codice multithread; lì si usa `Mutex<T>`." }
      ]
    },
    {
      id: "15.6",
      title: "I cicli di riferimenti possono causare memory leak",
      blocks: [
        { type: "p", text: "Le garanzie di Rust rendono **difficile ma non impossibile** creare per errore memoria che non viene mai liberata (**memory leak**). Prevenire completamente i leak **non** è tra le garanzie di Rust: un memory leak è considerato *memory safe*. Con `Rc<T>` e `RefCell<T>` si possono creare riferimenti in cui gli elementi si puntano a vicenda **in un ciclo**: il conteggio di ciascuno non arriva mai a 0 e i valori non vengono mai droppati." },
        { type: "code", code: String.raw`use crate::List::{Cons, Nil};
use std::cell::RefCell;
use std::rc::Rc;

#[derive(Debug)]
enum List {
    Cons(i32, RefCell<Rc<List>>),
    Nil,
}

impl List {
    fn tail(&self) -> Option<&RefCell<Rc<List>>> {
        match self {
            Cons(_, item) => Some(item),
            Nil => None,
        }
    }
}

fn main() {
    let a = Rc::new(Cons(5, RefCell::new(Rc::new(Nil))));

    println!("a initial rc count = {}", Rc::strong_count(&a));
    println!("a next item = {:?}", a.tail());

    let b = Rc::new(Cons(10, RefCell::new(Rc::clone(&a))));

    println!("a rc count after b creation = {}", Rc::strong_count(&a));
    println!("b initial rc count = {}", Rc::strong_count(&b));
    println!("b next item = {:?}", b.tail());

    if let Some(link) = a.tail() {
        *link.borrow_mut() = Rc::clone(&b);
    }

    println!("b rc count after changing a = {}", Rc::strong_count(&b));
    println!("a rc count after changing a = {}", Rc::strong_count(&a));

    // Decommenta la riga seguente per vedere il ciclo:
    // andrà in overflow dello stack.
    // println!("a next item = {:?}", a.tail());
}`, caption: "Listing 15-25/15-26: creare un ciclo tra due liste", runnable: true },
        { type: "p", text: "Questa volta il secondo elemento di `Cons` è `RefCell<Rc<List>>`: invece di modificare l'`i32` vogliamo poter cambiare **a quale lista** punta un `Cons`. Il metodo `tail` dà comodo accesso a quel campo. Creiamo `a` (5, Nil), poi `b` (10) che punta ad `a`; infine, con `tail` e `borrow_mut`, facciamo puntare `a` a `b` invece che a `Nil`: ciclo creato." },
        { type: "code", code: String.raw`a initial rc count = 1
a next item = Some(RefCell { value: Nil })
a rc count after b creation = 2
b initial rc count = 1
b next item = Some(RefCell { value: Cons(5, RefCell { value: Nil }) })
b rc count after changing a = 2
a rc count after changing a = 2`, caption: "Output: entrambi i conteggi arrivano a 2" },
        { type: "p", text: "A fine `main` Rust droppa `b`: il conteggio del suo `Rc<List>` passa da 2 a **1**, non a 0, quindi la memoria sull'heap non viene liberata. Poi droppa `a`: anche il suo conteggio passa da 2 a 1, e l'altra istanza continua a riferirsi a lei. La memoria resta **non raccolta per sempre**. Se decommenti l'ultimo `println!`, Rust prova a stampare `a → b → a → …` finché lo stack va in overflow." },
        { type: "p", text: "In questo esempio le conseguenze sono lievi (il programma finisce subito), ma un programma complesso che alloca molta memoria in un ciclo e la tiene a lungo potrebbe esaurire la memoria disponibile." },
        { type: "warn", text: "Se hai `RefCell<T>` che contengono `Rc<T>`, o combinazioni simili di interior mutability e reference counting, devi **assicurarti tu** di non creare cicli: Rust non li rileva. Un ciclo è un bug logico, da prevenire con test automatici, code review e buone pratiche." },
        { type: "p", text: "Un'altra soluzione è **riorganizzare le strutture dati** in modo che alcuni riferimenti esprimano ownership e altri no: i cicli possono allora contenere relazioni senza ownership, e solo quelle con ownership decidono se un valore viene droppato. Nella cons list ogni `Cons` deve possedere la propria lista, quindi non è possibile; vediamo un albero." },
        { type: "p", text: "**`Weak<T>`.** `Rc::clone` incrementa lo `strong_count`, e un `Rc<T>` viene liberato solo quando `strong_count` è 0. Chiamando **`Rc::downgrade(&rc)`** si ottiene invece un **riferimento debole**, di tipo `Weak<T>`, che incrementa il **`weak_count`**. I riferimenti forti condividono l'ownership; quelli deboli **no**, e il loro conteggio non influisce sulla liberazione: il `weak_count` non deve essere 0 perché il valore venga eliminato. Un ciclo che contiene riferimenti deboli si spezza appena il conteggio forte dei valori coinvolti arriva a 0." },
        { type: "p", text: "Poiché il valore a cui punta un `Weak<T>` potrebbe essere già stato droppato, per usarlo devi chiamare **`upgrade`**, che restituisce un **`Option<Rc<T>>`**: `Some` se il valore esiste ancora, `None` se è stato liberato. Rust ti obbliga a gestire entrambi i casi, quindi non avrai mai un puntatore invalido." },
        { type: "p", text: "**Un albero con genitori e figli.** Un `Node` possiede i suoi figli, e vogliamo condividere quell'ownership con variabili per accedere direttamente ai nodi: i figli sono `Rc<Node>` in un `Vec`, dentro una `RefCell` per poter modificare quali sono i figli. Ora vogliamo che un figlio conosca il padre. Il campo `parent` non può essere un `Rc<Node>`: `leaf.parent` → `branch` e `branch.children` → `leaf` formerebbero un ciclo con conteggi mai a zero. Ragionando sulle relazioni: un padre **possiede** i figli (se il padre viene droppato, anche i figli), ma un figlio **non** deve possedere il padre (se droppi un figlio, il padre deve continuare a esistere). È il caso perfetto per `Weak<T>`:" },
        { type: "code", code: String.raw`use std::cell::RefCell;
use std::rc::{Rc, Weak};

#[derive(Debug)]
struct Node {
    value: i32,
    parent: RefCell<Weak<Node>>,
    children: RefCell<Vec<Rc<Node>>>,
}

fn main() {
    let leaf = Rc::new(Node {
        value: 3,
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(vec![]),
    });

    println!("leaf parent = {:?}", leaf.parent.borrow().upgrade());

    let branch = Rc::new(Node {
        value: 5,
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(vec![Rc::clone(&leaf)]),
    });

    *leaf.parent.borrow_mut() = Rc::downgrade(&branch);

    println!("leaf parent = {:?}", leaf.parent.borrow().upgrade());
}`, caption: "Listing 15-28: leaf ha un riferimento debole al padre branch", runnable: true },
        { type: "list", items: [
          "`leaf` nasce senza padre: `Weak::new()` crea un riferimento debole vuoto, e il primo `upgrade()` restituisce `None`.",
          "`branch` ha `leaf` tra i figli (`Rc::clone(&leaf)`: ora `leaf` ha due proprietari).",
          "`*leaf.parent.borrow_mut() = Rc::downgrade(&branch);` imposta il padre con un `Weak<Node>`.",
          "Il secondo `upgrade()` restituisce `Some(Node { value: 5, ... })`. Nella stampa i riferimenti deboli appaiono come `(Weak)`: niente output infinito, quindi niente ciclo."
        ] },
        { type: "code", code: String.raw`use std::cell::RefCell;
use std::rc::{Rc, Weak};

#[derive(Debug)]
struct Node {
    value: i32,
    parent: RefCell<Weak<Node>>,
    children: RefCell<Vec<Rc<Node>>>,
}

fn main() {
    let leaf = Rc::new(Node {
        value: 3,
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(vec![]),
    });

    println!(
        "leaf strong = {}, weak = {}",
        Rc::strong_count(&leaf),
        Rc::weak_count(&leaf),
    );

    {
        let branch = Rc::new(Node {
            value: 5,
            parent: RefCell::new(Weak::new()),
            children: RefCell::new(vec![Rc::clone(&leaf)]),
        });

        *leaf.parent.borrow_mut() = Rc::downgrade(&branch);

        println!(
            "branch strong = {}, weak = {}",
            Rc::strong_count(&branch),
            Rc::weak_count(&branch),
        );

        println!(
            "leaf strong = {}, weak = {}",
            Rc::strong_count(&leaf),
            Rc::weak_count(&leaf),
        );
    }

    println!("leaf parent = {:?}", leaf.parent.borrow().upgrade());
    println!(
        "leaf strong = {}, weak = {}",
        Rc::strong_count(&leaf),
        Rc::weak_count(&leaf),
    );
}`, caption: "Listing 15-29: osservare strong_count e weak_count", runnable: true },
        { type: "table", head: ["Momento", "Conteggi", "Perché"], rows: [
          ["Dopo la creazione di `leaf`", "leaf: strong 1, weak 0", "Solo la variabile `leaf`"],
          ["Nello scope interno, `branch`", "branch: strong 1, weak 1", "Il weak è `leaf.parent` che punta a `branch`"],
          ["Nello scope interno, `leaf`", "leaf: strong 2, weak 0", "`branch.children` contiene un clone dell'`Rc` di `leaf`"],
          ["Fine dello scope interno", "branch: strong 0 → droppato", "Il weak count di 1 non impedisce il drop: nessun leak"],
          ["Dopo lo scope", "`leaf.parent.upgrade()` = None; leaf: strong 1, weak 0", "Il padre non esiste più; `leaf` è di nuovo l'unico riferimento"]
        ] },
        { type: "tip", text: "Tutta la logica dei conteggi e del drop è dentro `Rc<T>`, `Weak<T>` e le loro implementazioni di `Drop`. Definendo come `Weak<T>` la relazione figlio → padre, nodi padre e figli possono puntarsi a vicenda senza cicli di ownership né memory leak. Regola pratica: **`Rc` nella direzione dell'ownership, `Weak` nella direzione opposta**." },
        { type: "p", text: "Riepilogo del capitolo: `Box<T>` ha dimensione nota e punta a dati sull'heap; `Rc<T>` conta i riferimenti per permettere più proprietari; `RefCell<T>` offre interior mutability verificando le regole di borrowing a runtime; `Deref` e `Drop` rendono possibili molte funzionalità degli smart pointer; `Weak<T>` evita i cicli di riferimenti. Per scrivere smart pointer propri, il riferimento è *The Rustonomicon*." }
      ]
    }
  ],
  keyPoints: [
    "Un riferimento prende in prestito senza overhead; uno smart pointer è una struct (spesso proprietaria dei dati) che implementa `Deref` e `Drop`.",
    "`Box<T>`: dato sull'heap, puntatore sullo stack; serve per tipi di dimensione ignota (ricorsivi), per spostare grandi dati senza copiarli e per i trait object.",
    "I tipi ricorsivi diretti hanno dimensione infinita (E0072): si spezza la ricorsione con un'indirezione come `Box<List>`.",
    "`Deref` (con `type Target` e `fn deref(&self) -> &Target`) fa funzionare `*`: `*y` diventa `*(y.deref())`.",
    "Deref coercion: `&T` → `&U` se `T: Deref<Target=U>` (es. `&MyBox<String>` → `&String` → `&str`), risolta a compile time; `&mut` può diventare `&`, mai il contrario.",
    "`Drop::drop(&mut self)` viene chiamato automaticamente all'uscita dallo scope, in ordine inverso di creazione; non si può chiamare a mano (E0040): si usa `std::mem::drop(valore)`.",
    "`Rc<T>` (single-thread, `use std::rc::Rc`) permette più proprietari in sola lettura; `Rc::clone(&a)` incrementa solo il contatore; `Rc::strong_count` lo legge.",
    "`RefCell<T>` verifica le regole di borrowing a runtime: `borrow()` → `Ref<T>`, `borrow_mut()` → `RefMut<T>`; una violazione causa un panic (\"already borrowed\").",
    "Interior mutability: mutare dati dietro un riferimento immutabile, con API sicura sopra codice `unsafe` (es. mock object con `RefCell<Vec<String>>`).",
    "`Rc<RefCell<T>>` = più proprietari di un dato mutabile. In multithread si usano altri tipi (`Mutex<T>` al posto di `RefCell<T>`).",
    "I cicli di `Rc` causano memory leak (che in Rust sono memory safe): i conteggi non arrivano mai a 0.",
    "`Rc::downgrade` crea un `Weak<T>` (aumenta `weak_count`, non dà ownership); `upgrade()` restituisce `Option<Rc<T>>`. Albero: figli con `Rc`, padre con `Weak`."
  ],
  exercises: [
    {
      title: "Cons list generica",
      text: "Riscrivi la cons list del Listing 15-5 in versione generica `enum List<T> { Cons(T, Box<List<T>>), Nil }`. Implementa i metodi `fn len(&self) -> usize` e `fn push_front(self, value: T) -> List<T>`, e una funzione `sum` per `List<i32>`. Poi prova a togliere la `Box` e leggi con attenzione l'errore E0072.",
      hint: "In `len`, `Cons(_, rest) => 1 + rest.len()` funziona perché il metodo si chiama attraverso la Box grazie alla dereferenziazione automatica."
    },
    {
      title: "Uno smart pointer che logga",
      text: "Crea `struct Tracciato<T> { nome: String, valore: T }` che implementa `Deref<Target = T>`, `DerefMut` e `Drop` (stampando `drop di <nome>`). Verifica che: `*t` dia il valore; una funzione `fn lunghezza(s: &str) -> usize` accetti `&Tracciato<String>` grazie alla deref coercion; `t.push_str(...)` funzioni su un `Tracciato<String>` mutabile; l'ordine dei messaggi di drop sia inverso a quello di creazione; `drop(t)` anticipi il messaggio.",
      hint: "`impl<T> DerefMut for Tracciato<T> { fn deref_mut(&mut self) -> &mut T { &mut self.valore } }` (DerefMut richiede che sia implementato anche Deref)."
    },
    {
      title: "Conti condivisi con Rc<RefCell<T>>",
      text: "Modella un conto corrente condiviso: `type Conto = Rc<RefCell<i64>>`. Crea un conto e due `struct Titolare { nome: String, conto: Conto }` che lo condividono. Implementa `fn versa(&self, importo: i64)` su `Titolare` (nota: `&self`, non `&mut self`). Stampa saldo e `Rc::strong_count` dopo alcune operazioni. Poi provoca di proposito un panic tenendo un `borrow()` attivo mentre chiami `versa`, e spiega il messaggio.",
      hint: "`*self.conto.borrow_mut() += importo;`. Per il panic: `let lettura = conto.borrow(); titolare.versa(10);`."
    },
    {
      title: "Albero senza leak",
      text: "Partendo dal `Node` del Listing 15-28, scrivi una funzione `fn aggiungi_figlio(padre: &Rc<Node>, figlio: Rc<Node>)` che inserisce il figlio e imposta il suo `parent` con `Rc::downgrade`. Costruisci un albero di tre livelli, poi scrivi `fn profondita(n: &Rc<Node>) -> usize` che risale i padri con `upgrade()`. Infine fai uscire la radice dallo scope e verifica con `upgrade()` e i conteggi che non ci siano leak. Prova anche a usare `Rc<Node>` per il padre e osserva i conteggi che non scendono più.",
      hint: "Per risalire: `while let Some(p) = corrente.parent.borrow().upgrade() { ... }` — attenzione a non tenere il `borrow()` attivo mentre riassegni `corrente`: salva prima il padre in una variabile."
    }
  ],
  quiz: [
    {
      q: "Qual è una differenza tra riferimenti e smart pointer sottolineata dal libro?",
      options: [
        "I riferimenti possiedono i dati, gli smart pointer li prendono in prestito",
        "I riferimenti prendono in prestito i dati, mentre in molti casi gli smart pointer possiedono i dati a cui puntano",
        "Gli smart pointer non possono puntare all'heap",
        "I riferimenti hanno più overhead degli smart pointer"
      ],
      answer: 1,
      explain: "I riferimenti (`&`) prendono in prestito e non hanno overhead né capacità speciali. Gli smart pointer sono struct con metadati e capacità extra, spesso proprietari dei dati (come `Box<T>`, `String`, `Vec<T>`), e implementano `Deref` e `Drop`.",
      section: "15.1"
    },
    {
      q: "Perché questo enum non compila?",
      code: String.raw`enum List {
    Cons(i32, List),
    Nil,
}`,
      options: [
        "Perché gli enum non possono contenere `i32`",
        "Perché è un tipo ricorsivo senza indirezione: Rust non può calcolarne la dimensione (E0072, infinite size)",
        "Perché manca `#[derive(Debug)]`",
        "Perché `Nil` è una parola chiave"
      ],
      answer: 1,
      explain: "Per calcolare la dimensione di `Cons` servirebbe quella di `List`, che contiene un `Cons`… all'infinito. Il compilatore suggerisce un'indirezione (`Box`, `Rc` o `&`): `Cons(i32, Box<List>)` ha dimensione nota perché un puntatore ha sempre la stessa dimensione.",
      section: "15.1"
    },
    {
      q: "Quale di queste NON è una delle situazioni d'uso tipiche di `Box<T>` elencate dal libro?",
      options: [
        "Un tipo di dimensione non nota a compile time usato dove serve una dimensione esatta",
        "Trasferire l'ownership di molti dati senza copiarli",
        "Condividere lo stesso dato tra più proprietari",
        "Possedere un valore di cui interessa solo che implementi un trait (trait object)"
      ],
      answer: 2,
      explain: "`Box<T>` ha un unico proprietario. Per l'ownership multipla serve `Rc<T>`. Le altre tre sono esattamente i casi d'uso di `Box<T>` descritti all'inizio della sezione.",
      section: "15.1"
    },
    {
      q: "Quando scrivi `*y` e `y` è un `MyBox<i32>` che implementa `Deref`, cosa esegue davvero Rust?",
      options: ["`y.deref()`", "`*(y.deref())`", "`**y`", "`y.0`"],
      answer: 1,
      explain: "Rust sostituisce `*y` con `*(y.deref())`: `deref` restituisce un riferimento normale, che poi viene dereferenziato. La sostituzione avviene una sola volta per ogni `*` scritto, senza ricorsione infinita.",
      section: "15.2"
    },
    {
      q: "Perché il metodo `deref` restituisce un riferimento (`&Self::Target`) e non il valore?",
      options: [
        "Per motivi di prestazioni soltanto",
        "Perché restituendo il valore lo sposterebbe fuori da `self`, e di solito non vogliamo prendere l'ownership del dato interno",
        "Perché i trait non possono restituire valori",
        "Perché `Target` non ha dimensione nota"
      ],
      answer: 1,
      explain: "È una questione di ownership: dereferenziare per leggere non deve spostare il valore fuori dallo smart pointer. Restituendo un riferimento, il `*` esterno in `*(y.deref())` accede al valore senza prenderne possesso.",
      section: "15.2"
    },
    {
      q: "Dato `fn hello(name: &str)` e `let m = MyBox::new(String::from(\"Rust\"));` (con `Deref` implementato), quale chiamata compila grazie alla deref coercion?",
      options: ["`hello(m)`", "`hello(&m)`", "`hello(*m)`", "`hello(m.0)`"],
      answer: 1,
      explain: "`&m` è un `&MyBox<String>`: Rust chiama `deref` e ottiene `&String`, poi il `deref` di `String` e ottiene `&str`. Senza coercion bisognerebbe scrivere `hello(&(*m)[..])`. Il numero di chiamate è deciso a compile time, senza costi a runtime.",
      section: "15.2"
    },
    {
      q: "Quale di queste deref coercion Rust **non** esegue mai?",
      options: [
        "Da `&T` a `&U` quando `T: Deref<Target=U>`",
        "Da `&mut T` a `&mut U` quando `T: DerefMut<Target=U>`",
        "Da `&mut T` a `&U` quando `T: Deref<Target=U>`",
        "Da `&T` a `&mut U`"
      ],
      answer: 3,
      explain: "Un riferimento immutabile non diventa mai mutabile: richiederebbe che fosse l'unico riferimento ai dati, cosa che le regole di borrowing non garantiscono. Il contrario (`&mut` → `&`) è sicuro, perché l'unico riferimento mutabile diventa un riferimento immutabile.",
      section: "15.2"
    },
    {
      q: "Cosa stampa questo programma?",
      code: String.raw`struct Rumoroso(&'static str);

impl Drop for Rumoroso {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}

fn main() {
    let _a = Rumoroso("a");
    let _b = Rumoroso("b");
    println!("fine main");
}`,
      options: [
        "drop a, drop b, fine main",
        "fine main, drop a, drop b",
        "fine main, drop b, drop a",
        "fine main (nient'altro)"
      ],
      answer: 2,
      explain: "`drop` viene chiamato automaticamente all'uscita dallo scope, dopo il `println!`, e le variabili vengono droppate in ordine **inverso** di creazione: prima `_b`, poi `_a`. (Attenzione: con `let _ = Rumoroso(\"a\");`, senza nome, il valore verrebbe droppato subito.)",
      section: "15.3"
    },
    {
      q: "Perché `c.drop();` (chiamata esplicita del metodo del trait `Drop`) non compila?",
      options: [
        "Perché `drop` è privato",
        "Perché Rust chiamerebbe comunque `drop` a fine scope, causando un double free; si usa `std::mem::drop(c)`",
        "Perché `drop` richiede `&mut c`",
        "Perché `Drop` non è nel prelude"
      ],
      answer: 1,
      explain: "L'errore è E0040 *explicit use of destructor method*. Il drop automatico non si può disattivare, quindi una chiamata manuale porterebbe a liberare due volte lo stesso valore. `std::mem::drop(c)` (nel prelude) prende l'ownership di `c`, quindi non ci sarà un secondo drop.",
      section: "15.3"
    },
    {
      q: "In quale situazione il libro suggerisce che può servire droppare un valore prima della fine del suo scope?",
      options: [
        "Per liberare memoria dello stack",
        "Con uno smart pointer che gestisce un lock, per rilasciarlo e permettere ad altro codice nello stesso scope di acquisirlo",
        "Per evitare errori di compilazione con i lifetime",
        "Mai: Rust lo vieta"
      ],
      answer: 1,
      explain: "Il caso tipico è il rilascio anticipato di un lock. Si fa con `std::mem::drop`, che consuma il valore ed esegue subito il suo `Drop`.",
      section: "15.3"
    },
    {
      q: "Cosa stampa questo programma?",
      code: String.raw`use std::rc::Rc;

fn main() {
    let a = Rc::new(String::from("ciao"));
    let b = Rc::clone(&a);
    {
        let c = Rc::clone(&a);
        println!("{}", Rc::strong_count(&c));
    }
    drop(b);
    println!("{}", Rc::strong_count(&a));
}`,
      options: ["3 e 1", "3 e 2", "2 e 1", "1 e 1"],
      answer: 0,
      explain: "`a`, `b`, `c` condividono lo stesso dato: dentro lo scope il conteggio è 3. Quando `c` esce dallo scope scende a 2, `drop(b)` lo porta a 1. Il decremento lo fa automaticamente l'implementazione di `Drop` di `Rc<T>`.",
      section: "15.4"
    },
    {
      q: "Perché per convenzione si scrive `Rc::clone(&a)` invece di `a.clone()`?",
      options: [
        "Perché `a.clone()` fa una copia profonda dei dati",
        "Perché `a.clone()` non compila con `Rc`",
        "Per distinguere visivamente i clone che incrementano solo il contatore da quelli che copiano tutti i dati",
        "Perché `Rc::clone` è thread-safe"
      ],
      answer: 2,
      explain: "Fanno la stessa cosa (incrementano il contatore, nessuna copia profonda). La convenzione rende evidente che si tratta di un'operazione economica: cercando problemi di prestazioni si possono ignorare le chiamate a `Rc::clone`.",
      section: "15.4"
    },
    {
      q: "Quale affermazione su `Rc<T>` è corretta?",
      options: [
        "Permette più proprietari con accesso mutabile",
        "Si può usare liberamente tra thread",
        "Permette più proprietari, ma dà accesso solo in lettura ed è solo per un singolo thread",
        "È nel prelude e non va importato"
      ],
      answer: 2,
      explain: "`Rc<T>` condivide dati in sola lettura (permettere più riferimenti mutabili violerebbe le regole di borrowing), è single-thread (per i thread c'è un tipo apposito, capitolo 16) e va importato con `use std::rc::Rc;`.",
      section: "15.4"
    },
    {
      q: "Con `RefCell<T>`, cosa succede se violi le regole di borrowing (es. due `borrow_mut()` attivi insieme)?",
      options: [
        "Errore di compilazione",
        "Il programma compila e va in panic a runtime",
        "Il secondo `borrow_mut()` restituisce `None`",
        "Comportamento indefinito"
      ],
      answer: 1,
      explain: "`RefCell<T>` sposta il controllo delle regole a runtime: il codice compila, ma la violazione causa un panic (\"RefCell already borrowed\" / *already borrowed: BorrowMutError*). Niente comportamento indefinito: l'API resta sicura.",
      section: "15.5"
    },
    {
      q: "Cosa restituiscono `borrow()` e `borrow_mut()` di una `RefCell<T>`?",
      options: [
        "`&T` e `&mut T`",
        "`Ref<T>` e `RefMut<T>`, smart pointer che implementano `Deref`",
        "`Option<&T>` e `Option<&mut T>`",
        "`Rc<T>` e `Weak<T>`"
      ],
      answer: 1,
      explain: "`Ref<T>` e `RefMut<T>` si usano come riferimenti (implementano `Deref`) e tengono aggiornati i conteggi dei prestiti attivi: quando escono dallo scope, il conteggio della `RefCell` scende.",
      section: "15.5"
    },
    {
      q: "Nell'esempio `LimitTracker`, perché il `MockMessenger` usa `RefCell<Vec<String>>` invece di `Vec<String>`?",
      options: [
        "Perché `Vec` non si può usare nei test",
        "Perché `send` riceve `&self` (come richiede il trait) e serve comunque mutare il vettore per registrare i messaggi",
        "Perché così il mock è thread-safe",
        "Perché `RefCell` è più veloce di `Vec`"
      ],
      answer: 1,
      explain: "Con `Vec<String>` il push dentro `send(&self, ...)` dà E0596 (*cannot borrow as mutable, as it is behind a `&` reference*). Non volendo cambiare il trait in `&mut self` solo per i test, si usa l'interior mutability: `self.sent_messages.borrow_mut().push(...)`.",
      section: "15.5"
    },
    {
      q: "Quale riga riassume correttamente le differenze tra `Box<T>`, `Rc<T>` e `RefCell<T>`?",
      options: [
        "Tutti e tre hanno più proprietari",
        "`Box<T>` e `RefCell<T>` hanno un solo proprietario; `Rc<T>` più di uno. `Box<T>` e `RefCell<T>` permettono prestiti mutabili (verificati a compile time per `Box`, a runtime per `RefCell`); `Rc<T>` solo immutabili",
        "`RefCell<T>` ha più proprietari e controlli a compile time",
        "`Rc<T>` permette prestiti mutabili verificati a runtime"
      ],
      answer: 1,
      explain: "È la tabella riassuntiva del libro: proprietari (uno / più di uno / uno) e tipo di controllo (compile time per `Box` e `Rc`, runtime per `RefCell`). Per avere più proprietari *e* mutabilità si combinano: `Rc<RefCell<T>>`.",
      section: "15.5"
    },
    {
      q: "Perché l'analisi statica del compilatore a volte rifiuta programmi corretti, rendendo utile `RefCell<T>`?",
      options: [
        "Perché il compilatore ha dei bug",
        "Perché è conservativa: alcune proprietà del codice sono impossibili da determinare (es. il problema della fermata), e nel dubbio rifiutare è più sicuro che accettare",
        "Perché i controlli a compile time sono disattivati in debug",
        "Perché `RefCell` è più veloce dei riferimenti"
      ],
      answer: 1,
      explain: "Se Rust accettasse un programma scorretto, le sue garanzie non varrebbero più; rifiutarne uno corretto è solo scomodo. `RefCell<T>` serve quando sei sicuro che il codice rispetta le regole ma il compilatore non può dimostrarlo.",
      section: "15.5"
    },
    {
      q: "Cosa stampa questo programma?",
      code: String.raw`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let valore = Rc::new(RefCell::new(5));
    let altro = Rc::clone(&valore);
    *altro.borrow_mut() += 10;
    println!("{}", valore.borrow());
}`,
      options: ["5", "10", "15", "Non compila: `valore` non è `mut`"],
      answer: 2,
      explain: "`valore` e `altro` sono due proprietari della stessa `RefCell<i32>`. `borrow_mut()` (raggiunto tramite l'`Rc` con la dereferenziazione automatica) dà un `RefMut` su cui `*... += 10` modifica il valore condiviso. Non serve `mut` sulle variabili: è interior mutability.",
      section: "15.5"
    },
    {
      q: "Qual è l'equivalente thread-safe di `RefCell<T>` citato dal libro?",
      options: ["`Rc<T>`", "`Box<T>`", "`Mutex<T>`", "`Weak<T>`"],
      answer: 2,
      explain: "`RefCell<T>` (come `Rc<T>`) è solo per codice single-thread e usarlo tra thread dà un errore di compilazione. Nel capitolo 16 si vede `Mutex<T>`, la versione thread-safe dell'interior mutability.",
      section: "15.5"
    },
    {
      q: "Secondo il libro, un memory leak in Rust è…",
      options: [
        "impossibile, grazie al borrow checker",
        "un comportamento indefinito",
        "memory safe: prevenire i leak non è tra le garanzie di Rust, ed è possibile crearne con cicli di `Rc<T>` e `RefCell<T>`",
        "rilevato automaticamente a runtime"
      ],
      answer: 2,
      explain: "Rust rende difficile ma non impossibile creare leak. Un ciclo di `Rc` mantiene i conteggi sopra lo zero e i valori non vengono mai droppati. È un bug logico che Rust non rileva: va prevenuto con test, review e strutture dati adeguate.",
      section: "15.6"
    },
    {
      q: "Nel Listing 15-26, dopo aver fatto puntare `a` a `b`, entrambi gli `strong_count` valgono 2. Cosa succede a fine `main`?",
      options: [
        "Entrambi scendono a 0 e la memoria viene liberata",
        "Scendono a 1: la memoria delle due liste non viene mai liberata",
        "Il programma va in panic",
        "Rust rileva il ciclo e lo rompe"
      ],
      answer: 1,
      explain: "Il drop di `b` porta il suo conteggio da 2 a 1 (lo tiene in vita `a`), il drop di `a` porta il suo da 2 a 1 (lo tiene in vita `b`). Nessuno arriva a 0: leak. Stampare `a.tail()` dopo il ciclo provocherebbe un overflow dello stack.",
      section: "15.6"
    },
    {
      q: "Cosa restituisce `upgrade()` chiamato su un `Weak<T>`?",
      options: ["`Rc<T>`", "`&T`", "`Option<Rc<T>>`", "`Result<Rc<T>, Weak<T>>`"],
      answer: 2,
      explain: "Il valore potrebbe essere già stato droppato, quindi `upgrade` restituisce `Some(Rc<T>)` se esiste ancora e `None` altrimenti. Così Rust obbliga a gestire entrambi i casi e non esistono puntatori invalidi.",
      section: "15.6"
    },
    {
      q: "Nel Listing 15-29, alla fine dello scope interno `branch` viene droppato anche se il suo `weak_count` è 1. Perché?",
      options: [
        "Perché `Weak` incrementa lo strong_count",
        "Perché un `Rc<T>` viene liberato quando lo `strong_count` arriva a 0, indipendentemente dal `weak_count`",
        "Perché `leaf` viene droppato prima",
        "Non è vero: `branch` resta in memoria (leak)"
      ],
      answer: 1,
      explain: "I riferimenti deboli non esprimono ownership: il `weak_count` non deve essere 0 perché il valore venga eliminato. Dopo lo scope, `leaf.parent.borrow().upgrade()` restituisce `None` e `leaf` torna a strong 1, weak 0.",
      section: "15.6"
    },
    {
      q: "In un albero con riferimenti padre ↔ figlio, quale scelta di tipi evita i cicli secondo il libro?",
      options: [
        "`parent: Rc<Node>` e `children: Vec<Weak<Node>>`",
        "`parent: RefCell<Weak<Node>>` e `children: RefCell<Vec<Rc<Node>>>`",
        "`parent: Box<Node>` e `children: Vec<Box<Node>>`",
        "`parent: RefCell<Rc<Node>>` e `children: RefCell<Vec<Rc<Node>>>`"
      ],
      answer: 1,
      explain: "Un padre deve possedere i figli (se il padre sparisce, spariscono i figli): `Rc` verso il basso. Un figlio non deve possedere il padre: `Weak` verso l'alto. Con `Rc` in entrambe le direzioni (ultima opzione) si creerebbe un ciclo con conteggi mai a zero.",
      section: "15.6"
    }
  ]
});
