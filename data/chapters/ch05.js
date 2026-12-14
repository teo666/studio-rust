(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch05",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Una **struct** è un tipo di dato personalizzato che raggruppa e dà un nome a più valori collegati. Il capitolo mostra come definire e istanziare struct (anche tuple struct e unit-like struct), come le struct migliorano la chiarezza rispetto alle tuple in un programma reale, e come aggiungere comportamento con i **metodi** e le **funzioni associate** nei blocchi `impl`. Struct ed enum sono i mattoni con cui si creano nuovi tipi per il dominio del proprio programma, sfruttando il controllo dei tipi a compile time.",
  sections: [
    {
      id: "5.1",
      title: "Definire e istanziare le struct",
      blocks: [
        { type: "p", text: "Le struct somigliano alle tuple: entrambe contengono più valori collegati, anche di tipi diversi. La differenza è che in una struct **ogni pezzo ha un nome**, quindi non devi più affidarti all'ordine dei dati per sapere cosa significano o per accedervi. Se vieni da un linguaggio a oggetti, una struct è come l'insieme degli attributi (i dati) di un oggetto." },
        { type: "p", text: "Si definisce con la parola chiave `struct`, un nome che descriva il significato del gruppo di dati, e tra parentesi graffe l'elenco di nomi e tipi dei pezzi, che si chiamano **campi** (fields)." },
        { type: "code", code: `struct User {
    active: bool,
    username: String,
    email: String,
    sign_in_count: u64,
}

fn main() {
    // Istanza: nome della struct + coppie chiave: valore tra graffe.
    // L'ordine dei campi NON deve rispettare quello della definizione.
    let mut user1 = User {
        active: true,
        username: String::from("someusername123"),
        email: String::from("someone@example.com"),
        sign_in_count: 1,
    };

    // Accesso con la dot notation
    println!("email: {}", user1.email);

    // Modifica di un campo: serve che l'INTERA istanza sia mut
    user1.email = String::from("anotheremail@example.com");
    println!("nuova email: {}", user1.email);
    println!("attivo: {}, login: {}, utente: {}", user1.active, user1.sign_in_count, user1.username);
}`, caption: "Definizione, istanziazione, lettura e modifica di una struct", runnable: true },
        { type: "p", text: "La definizione della struct è come un **modello generale** del tipo; un'**istanza** riempie il modello con dati concreti. Per creare un'istanza devi fornire un valore per *ogni* campo." },
        { type: "warn", text: "Rust non permette di rendere mutabili solo alcuni campi: la mutabilità riguarda l'intera istanza (`let mut user1 = ...`). Se dichiari `let user1` senza `mut`, l'assegnamento `user1.email = ...` non compila." },
        { type: "p", text: "Come ogni espressione, un'istanza di struct può essere l'ultima espressione del corpo di una funzione, e viene restituita implicitamente. Quando i parametri della funzione hanno **lo stesso nome dei campi**, si può usare la **field init shorthand**: scrivi solo `email` invece di `email: email`." },
        { type: "code", code: `struct User {
    active: bool,
    username: String,
    email: String,
    sign_in_count: u64,
}

fn build_user(email: String, username: String) -> User {
    User {
        active: true,
        username,          // equivale a username: username
        email,             // equivale a email: email
        sign_in_count: 1,
    }
}

fn main() {
    let user1 = build_user(
        String::from("someone@example.com"),
        String::from("someusername123"),
    );
    println!("{} <{}>", user1.username, user1.email);
}`, caption: "Field init shorthand", runnable: true },
        { type: "p", text: "**Struct update syntax.** Spesso vuoi creare una nuova istanza che riusa quasi tutti i valori di un'altra dello stesso tipo, cambiandone solo alcuni. La **struct update syntax** `..altra_istanza` dice: «tutti i campi che non ho indicato esplicitamente prendili da quell'istanza». Il `..user1` deve stare **in fondo**, mentre i campi espliciti possono essere in qualunque ordine." },
        { type: "code", code: `struct User {
    active: bool,
    username: String,
    email: String,
    sign_in_count: u64,
}

fn main() {
    let user1 = User {
        email: String::from("someone@example.com"),
        username: String::from("someusername123"),
        active: true,
        sign_in_count: 1,
    };

    let user2 = User {
        email: String::from("another@example.com"),
        ..user1
    };

    println!("{} {}", user2.username, user2.email);
    // user1.email è ancora utilizzabile: non è stato spostato
    println!("{}", user1.email);
    // println!("{}", user1.username); // ERRORE: username è stato spostato in user2
}`, caption: "Struct update syntax: attenzione alle move", runnable: true },
        { type: "warn", text: "La struct update syntax si comporta come un assegnamento `=`: **sposta (move)** i dati. Nell'esempio, la `String` del campo `username` passa a `user2`, quindi `user1` nel suo insieme non è più usabile (si può ancora usare `user1.email`, che non è stato spostato). Se avessi dato a `user2` nuovi valori sia per `email` sia per `username`, prendendo da `user1` solo `active` e `sign_in_count` (tipi `Copy`), `user1` sarebbe rimasto completamente valido." },
        { type: "p", text: "**Tuple struct.** Le **tuple struct** hanno il nome del tipo ma non i nomi dei campi, solo i loro tipi. Sono utili quando vuoi dare un nome a tutta la tupla e renderla un **tipo distinto** dalle altre tuple, e quando dare un nome a ogni campo sarebbe prolisso." },
        { type: "code", code: `struct Color(i32, i32, i32);
struct Point(i32, i32, i32);

fn main() {
    let black = Color(0, 0, 0);
    let origin = Point(0, 0, 0);

    // Accesso con . e indice, come per le tuple
    println!("rosso = {}", black.0);

    // Destrutturazione: bisogna nominare il tipo
    let Point(x, y, z) = origin;
    println!("origine: ({x}, {y}, {z})");
}`, caption: "Tuple struct", runnable: true },
        { type: "tip", text: "`Color` e `Point` sono **tipi diversi** anche se entrambi contengono tre `i32`: una funzione che accetta un `Color` non accetta un `Point`. Ogni struct che definisci è un tipo a sé. È un modo economico per evitare di confondere valori con la stessa forma ma significato diverso." },
        { type: "p", text: "**Unit-like struct.** Si possono definire struct **senza alcun campo**: si chiamano unit-like struct perché si comportano in modo simile a `()`, il tipo unit. Servono quando vuoi implementare un trait (capitolo 10) su un tipo ma non hai dati da memorizzarci. Si definiscono con `struct Nome;` e si istanziano scrivendo solo il nome, senza graffe né parentesi." },
        { type: "code", code: `struct AlwaysEqual;

fn main() {
    let subject = AlwaysEqual;
    let _ = subject;
}`, caption: "Unit-like struct", runnable: true },
        { type: "p", text: "**Ownership dei dati di una struct.** Nella struct `User` abbiamo usato `String` (posseduta) e non `&str` (slice presa in prestito). È una scelta voluta: vogliamo che ogni istanza **possieda tutti i suoi dati**, validi finché lo è la struct. Una struct può contenere riferimenti a dati posseduti da altri, ma per farlo servono i **lifetime** (capitolo 10), che garantiscono che i dati riferiti vivano almeno quanto la struct." },
        { type: "code", code: `struct User {
    active: bool,
    username: &str,
    email: &str,
    sign_in_count: u64,
}

fn main() {
    let user1 = User {
        active: true,
        username: "someusername123",
        email: "someone@example.com",
        sign_in_count: 1,
    };
}`, compileError: true, caption: "NON compila: error[E0106]: missing lifetime specifier (expected named lifetime parameter)" },
        { type: "tip", text: "Per ora la regola pratica è: nei campi delle struct usa tipi posseduti come `String` invece di riferimenti come `&str`. Nel capitolo 10 vedrai come aggiungere il parametro di lifetime (`struct User<'a>`) che il compilatore suggerisce." }
      ]
    },
    {
      id: "5.2",
      title: "Un programma d'esempio con le struct",
      blocks: [
        { type: "p", text: "Per capire *quando* conviene una struct, il libro scrive un programma che calcola l'area di un rettangolo e lo rifattorizza in tre passi: variabili separate, tupla, struct." },
        { type: "code", code: `fn main() {
    let width1 = 30;
    let height1 = 50;

    println!(
        "The area of the rectangle is {} square pixels.",
        area(width1, height1)
    );
}

fn area(width: u32, height: u32) -> u32 {
    width * height
}`, caption: "Versione 1: due parametri scollegati", runnable: true },
        { type: "p", text: "Funziona (stampa 1500), ma la firma `area(width: u32, height: u32)` non dice da nessuna parte che i due parametri sono legati: la funzione dovrebbe calcolare l'area di *un* rettangolo, eppure riceve due valori indipendenti." },
        { type: "code", code: `fn main() {
    let rect1 = (30, 50);

    println!(
        "The area of the rectangle is {} square pixels.",
        area(rect1)
    );
}

fn area(dimensions: (u32, u32)) -> u32 {
    dimensions.0 * dimensions.1
}`, caption: "Versione 2: una tupla", runnable: true },
        { type: "p", text: "Con la tupla passiamo un solo argomento, ma il codice è **meno chiaro**: gli elementi non hanno nome e bisogna ricordarsi che la larghezza è l'indice `0` e l'altezza l'indice `1`. Per l'area non importa, ma se dovessimo disegnare il rettangolo sì. Il significato dei dati non è espresso nel codice, quindi è più facile introdurre errori." },
        { type: "code", code: `struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };

    println!(
        "The area of the rectangle is {} square pixels.",
        area(&rect1)
    );
}

fn area(rectangle: &Rectangle) -> u32 {
    rectangle.width * rectangle.height
}`, caption: "Versione 3: una struct presa in prestito", runnable: true },
        { type: "p", text: "Ora la firma dice esattamente cosa intendiamo: calcola l'area di un `Rectangle` usando i suoi campi `width` e `height`. La funzione riceve un **prestito immutabile** (`&Rectangle`): `main` mantiene l'ownership e può continuare a usare `rect1`. Nota che accedere ai campi di un'istanza presa in prestito **non sposta** i valori dei campi: per questo si vedono spesso struct passate per riferimento." },
        { type: "p", text: "**Stampare una struct: i trait derivati.** Provare a stampare `rect1` con `println!(\"rect1 is {rect1}\")` non compila: `error[E0277]: Rectangle doesn't implement std::fmt::Display`. Le graffe `{}` usano il formato **Display**, pensato per l'utente finale. I tipi primitivi lo implementano perché c'è un solo modo sensato di mostrare un `1`, ma per una struct le possibilità sono tante (virgole? graffe? tutti i campi?), quindi Rust non tenta di indovinare." },
        { type: "p", text: "Il messaggio suggerisce di usare `{:?}` (o `{rect1:?}`), che richiede il formato **Debug**, pensato per gli sviluppatori. Ma anche così si ottiene `error[E0277]: Rectangle doesn't implement Debug`: Rust ha la funzionalità, ma bisogna **attivarla esplicitamente** con l'attributo esterno `#[derive(Debug)]` prima della definizione." },
        { type: "code", code: `#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };

    println!("rect1 is {rect1:?}");
    // rect1 is Rectangle { width: 30, height: 50 }

    println!("rect1 is {rect1:#?}");
    // rect1 is Rectangle {
    //     width: 30,
    //     height: 50,
    // }
}`, caption: "#[derive(Debug)] con {:?} e la versione «pretty» {:#?}", runnable: true },
        { type: "p", text: "**La macro `dbg!`.** Un altro modo di stampare in formato Debug è la macro `dbg!`. A differenza di `println!` (che prende un riferimento), `dbg!` **prende l'ownership** dell'espressione, stampa **file e riga** della chiamata insieme al valore risultante, e poi **restituisce l'ownership** del valore. Quindi puoi avvolgere un'espressione con `dbg!` senza cambiare il comportamento del programma." },
        { type: "code", code: `#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let scale = 2;
    let rect1 = Rectangle {
        width: dbg!(30 * scale), // stampa [src/main.rs:10:16] 30 * scale = 60 e restituisce 60
        height: 50,
    };

    dbg!(&rect1); // passiamo un riferimento: non vogliamo cedere rect1
}`, caption: "dbg! restituisce il valore che riceve", runnable: true },
        { type: "warn", text: "`dbg!` scrive su **stderr** (standard error), non su stdout come `println!`. E se gli passi `rect1` senza `&`, l'ownership finisce dentro la macro e viene restituita come valore di ritorno: se non la raccogli, `rect1` non è più utilizzabile dopo. Per ispezionare una variabile che userai ancora, passa `&variabile`." },
        { type: "tip", text: "Oltre a `Debug`, l'attributo `derive` può aggiungere molti altri trait utili ai tuoi tipi (elencati nell'Appendice C del libro). Nel capitolo 10 vedrai come implementare trait con comportamento personalizzato." }
      ]
    },
    {
      id: "5.3",
      title: "I metodi",
      blocks: [
        { type: "p", text: "I **metodi** sono simili alle funzioni (si dichiarano con `fn`, hanno parametri e valore di ritorno), ma sono definiti **nel contesto di un tipo** (una struct, un enum o un trait object) e il loro primo parametro è sempre `self`, che rappresenta l'istanza su cui il metodo viene chiamato." },
        { type: "code", code: `#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };

    println!(
        "The area of the rectangle is {} square pixels.",
        rect1.area()
    );
}`, caption: "Un metodo area in un blocco impl", runnable: true },
        { type: "p", text: "Tutto ciò che sta dentro il blocco `impl Rectangle` è associato al tipo `Rectangle`. Nella firma, `&self` è un'abbreviazione di `self: &Self`, dove **`Self`** dentro un `impl` è un alias del tipo per cui stai scrivendo l'implementazione. Il `&` serve ancora: indica che il metodo *prende in prestito* l'istanza." },
        { type: "table", head: ["Primo parametro", "Significato", "Quando usarlo"], rows: [
          ["`&self`", "prestito immutabile", "devi solo leggere i dati (il caso più comune)"],
          ["`&mut self`", "prestito mutabile", "il metodo modifica l'istanza"],
          ["`self`", "prende l'ownership", "raro: il metodo trasforma `self` in qualcos'altro e vuoi impedire di riusare l'originale"]
        ] },
        { type: "p", text: "Perché usare metodi invece di funzioni? Oltre alla sintassi comoda e al non dover ripetere il tipo di `self`, il motivo principale è l'**organizzazione**: tutto ciò che si può fare con un'istanza di un tipo sta in un unico posto, il blocco `impl`, invece che sparso nella libreria." },
        { type: "p", text: "**Metodi con lo stesso nome di un campo.** Un metodo può chiamarsi come un campo. Con le parentesi (`rect1.width()`) Rust capisce che intendi il metodo; senza (`rect1.width`) il campo. Spesso un metodo omonimo restituisce solo il valore del campo: si chiama **getter**. Rust non genera getter automaticamente; sono utili per rendere un campo privato ma leggibile tramite un metodo pubblico (privacy: capitolo 7)." },
        { type: "code", code: `struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn width(&self) -> bool {
        self.width > 0
    }
}

fn main() {
    let rect1 = Rectangle { width: 30, height: 50 };

    if rect1.width() {
        println!("The rectangle has a nonzero width; it is {}", rect1.width);
    }
    println!("height = {}", rect1.height);
}`, caption: "Metodo e campo omonimi", runnable: true },
        { type: "p", text: "**Dov'è l'operatore `->`?** In C e C++ si usa `.` per chiamare un metodo su un oggetto e `->` per chiamarlo su un puntatore (`p->f()` equivale a `(*p).f()`). Rust **non ha `->`**: ha il **referenziamento e dereferenziamento automatico**. Quando scrivi `oggetto.metodo()`, Rust aggiunge da solo `&`, `&mut` o `*` affinché `oggetto` corrisponda alla firma del metodo. Funziona perché il metodo ha un *receiver* chiaro (il tipo di `self`): Rust sa se il metodo legge (`&self`), modifica (`&mut self`) o consuma (`self`)." },
        { type: "code", code: `#[derive(Debug, Copy, Clone)]
struct Point {
    x: f64,
    y: f64,
}

impl Point {
    fn distance(&self, other: &Point) -> f64 {
        let x_squared = f64::powi(other.x - self.x, 2);
        let y_squared = f64::powi(other.y - self.y, 2);
        f64::sqrt(x_squared + y_squared)
    }
}

fn main() {
    let p1 = Point { x: 0.0, y: 0.0 };
    let p2 = Point { x: 5.0, y: 6.5 };
    // Queste due chiamate sono equivalenti:
    println!("{}", p1.distance(&p2));
    println!("{}", (&p1).distance(&p2));
}`, caption: "Referenziamento automatico del receiver", runnable: true },
        { type: "p", text: "**Metodi con più parametri.** I parametri aggiuntivi vanno dopo `self` e funzionano come quelli delle normali funzioni. Ecco `can_hold`, che dice se un altro rettangolo sta interamente dentro `self`: riceve `&Rectangle` perché deve solo leggere l'altro rettangolo e `main` deve poterlo riusare." },
        { type: "code", code: `#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}

fn main() {
    let rect1 = Rectangle { width: 30, height: 50 };
    let rect2 = Rectangle { width: 10, height: 40 };
    let rect3 = Rectangle { width: 60, height: 45 };

    println!("Area di rect1: {}", rect1.area());
    println!("Can rect1 hold rect2? {}", rect1.can_hold(&rect2)); // true
    println!("Can rect1 hold rect3? {}", rect1.can_hold(&rect3)); // false
}`, caption: "can_hold: un metodo con un secondo parametro", runnable: true },
        { type: "p", text: "**Funzioni associate.** Tutte le funzioni definite in un blocco `impl` si chiamano **funzioni associate** (associated functions), perché sono associate al tipo. Quelle che **non** hanno `self` come primo parametro non sono metodi: non serve un'istanza per usarle. Ne hai già usata una: `String::from`. Si usano spesso come **costruttori**; il nome `new` è comune ma *non* è speciale né integrato nel linguaggio." },
        { type: "code", code: `#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn square(size: u32) -> Self {
        Self {
            width: size,
            height: size,
        }
    }
}

fn main() {
    let sq = Rectangle::square(3); // sintassi :: con il nome del tipo
    println!("{sq:?}");
}`, caption: "Una funzione associata usata come costruttore", runnable: true },
        { type: "p", text: "Le funzioni associate si chiamano con `::` dopo il nome del tipo: la funzione è nel *namespace* della struct. La stessa sintassi `::` si usa per i namespace creati dai moduli (capitolo 7)." },
        { type: "p", text: "**Più blocchi impl.** Una struct può avere **più blocchi `impl`**: mettere `area` e `can_hold` in due blocchi separati è sintassi valida ed equivalente a un blocco solo. Qui non serve, ma nel capitolo 10 (generics e trait) vedrai casi in cui è utile." },
        { type: "warn", text: "Errore comune: chiamare una funzione associata senza `self` con la sintassi a punto (`rect.square(3)`) o un metodo con `::` senza passare l'istanza. Ricorda: `Tipo::funzione(...)` per le funzioni associate, `istanza.metodo(...)` per i metodi (anche se `Rectangle::area(&rect1)` è comunque valido: è la forma esplicita)." }
      ]
    }
  ],
  keyPoints: [
    "Una struct raggruppa dati collegati dando un nome a ogni campo: più chiara di una tupla perché non dipende dall'ordine.",
    "Per modificare un campo l'intera istanza deve essere `mut`; non si può rendere mutabile un solo campo.",
    "Field init shorthand: `User { email, username, .. }` quando variabile e campo hanno lo stesso nome.",
    "La struct update syntax `..altra` va in fondo e SPOSTA i campi non-Copy: l'istanza di origine può diventare inutilizzabile.",
    "Tuple struct (`struct Color(i32, i32, i32);`) creano tipi distinti anche con la stessa forma; le unit-like struct (`struct X;`) non hanno campi.",
    "Nei campi conviene usare tipi posseduti (`String`); per i riferimenti servono i lifetime (cap. 10), altrimenti E0106.",
    "`{}` richiede `Display`; `{:?}` / `{:#?}` richiedono `Debug`, che si ottiene con `#[derive(Debug)]`.",
    "`dbg!` prende l'ownership, stampa file:riga e valore su stderr, e restituisce il valore.",
    "I metodi stanno in blocchi `impl`; `&self` è `self: &Self`, e `Self` è alias del tipo implementato.",
    "Rust non ha `->`: il receiver dei metodi viene referenziato/dereferenziato automaticamente.",
    "Le funzioni associate senza `self` (es. costruttori come `new`) si chiamano con `Tipo::funzione()`; un tipo può avere più blocchi `impl`."
  ],
  exercises: [
    {
      title: "Rettangolo completo",
      text: "Crea un progetto `cargo new rettangoli`. Definisci `Rectangle` con `#[derive(Debug)]` e implementa: `area(&self)`, `perimeter(&self)`, `can_hold(&self, other: &Rectangle)`, la funzione associata `square(size: u32) -> Self` e `is_square(&self) -> bool`. In `main` crea tre rettangoli, stampali con `{:#?}` e prova tutti i metodi.",
      hint: "Ricorda che dentro `impl Rectangle` puoi scrivere `Self { width: size, height: size }` come valore di ritorno di `square`."
    },
    {
      title: "Metodo che modifica",
      text: "Aggiungi a `Rectangle` un metodo `scale(&mut self, factor: u32)` che moltiplica larghezza e altezza. Chiamalo su un'istanza: cosa succede se la variabile non è dichiarata `mut`? Leggi l'errore del compilatore. Poi aggiungi un metodo `into_square(self) -> Rectangle` che consuma il rettangolo e prova a usare l'originale dopo la chiamata.",
      hint: "Con `self` (senza &) l'istanza viene spostata nel metodo: l'errore che ottieni dopo è «borrow of moved value»."
    },
    {
      title: "Struct update e move",
      text: "Definisci una struct `Config { name: String, verbose: bool, level: u8 }`. Crea `base` e poi `derived` con `Config { level: 3, ..base }`. Prova a stampare `base.name` e poi `base.verbose`: quale compila e quale no? Modifica `derived` in modo che `base` resti interamente utilizzabile.",
      hint: "Solo `name` è una `String` (non Copy). Se in `derived` assegni esplicitamente anche `name`, nessun campo non-Copy viene spostato da `base`."
    },
    {
      title: "Tipi distinti con tuple struct",
      text: "Definisci `struct Meters(f64);` e `struct Feet(f64);`. Scrivi una funzione `fn to_feet(m: Meters) -> Feet` e verifica che passarle un `Feet` sia un errore di compilazione. Usa la destrutturazione `let Meters(valore) = m;` dentro la funzione.",
      hint: "Ricorda che 1 metro ≈ 3.28084 piedi; l'interesse dell'esercizio è vedere che il compilatore distingue i due tipi."
    }
  ],
  quiz: [
    {
      q: "Qual è il vantaggio principale di una struct rispetto a una tupla?",
      options: [
        "Le struct occupano sempre meno memoria",
        "I campi hanno un nome, quindi non si dipende dall'ordine dei dati per capirne il significato o accedervi",
        "Le struct possono contenere solo valori dello stesso tipo",
        "Le tuple non possono essere passate alle funzioni"
      ],
      answer: 1,
      explain: "Sia tuple sia struct raggruppano valori anche di tipi diversi; la struct però dà un nome a ogni pezzo, rendendo il codice auto-documentante e indipendente dall'ordine. La memoria non c'entra, e le tuple si passano tranquillamente alle funzioni.",
      section: "5.1"
    },
    {
      q: "Questo codice compila?",
      code: "struct User {\n    active: bool,\n    email: String,\n}\n\nfn main() {\n    let user1 = User { active: true, email: String::from(\"a@b.c\") };\n    user1.email = String::from(\"x@y.z\");\n}",
      options: [
        "Sì",
        "No: `user1` non è mutabile, e la mutabilità riguarda l'intera istanza",
        "No: bisogna dichiarare `mut email` nella struct",
        "No: i campi vanno inizializzati nell'ordine di dichiarazione"
      ],
      answer: 1,
      explain: "Per assegnare un campo serve `let mut user1`. Rust non permette di marcare come mutabili singoli campi nella definizione (`mut email` non è sintassi valida). L'ordine dei campi nell'istanziazione invece è libero.",
      section: "5.1"
    },
    {
      q: "Cosa fa la field init shorthand?",
      code: "fn build_user(email: String, username: String) -> User {\n    User { active: true, username, email, sign_in_count: 1 }\n}",
      options: [
        "Inizializza `username` ed `email` con stringhe vuote",
        "Permette di scrivere `email` invece di `email: email` quando variabile e campo hanno lo stesso nome",
        "Copia i campi da un'altra istanza",
        "Rende i campi opzionali"
      ],
      answer: 1,
      explain: "È solo zucchero sintattico: se un parametro o una variabile ha esattamente il nome del campo, puoi omettere `: valore`. Copiare i campi da un'altra istanza è invece compito della struct update syntax `..istanza`.",
      section: "5.1"
    },
    {
      q: "Dopo questo codice, quale riga compila?",
      code: "let user2 = User {\n    email: String::from(\"another@example.com\"),\n    ..user1\n};\n// user1: { active: bool, username: String, email: String, sign_in_count: u64 }",
      options: [
        "`println!(\"{}\", user1.username);`",
        "`println!(\"{}\", user1.email);`",
        "Nessuna: user1 è stato interamente distrutto",
        "Entrambe"
      ],
      answer: 1,
      explain: "La struct update syntax sposta i campi presi da `user1`: `username` (una String) è stato spostato in `user2`, quindi non si può più usare. `email` invece è stato fornito esplicitamente e non viene toccato in `user1`, quindi `user1.email` resta valido. `active` e `sign_in_count` sono Copy e vengono copiati.",
      section: "5.1"
    },
    {
      q: "Dove deve trovarsi `..user1` nella struct update syntax?",
      options: [
        "All'inizio, prima dei campi espliciti",
        "In qualunque posizione",
        "In fondo, dopo tutti i campi indicati esplicitamente",
        "Va scritto fuori dalle graffe"
      ],
      answer: 2,
      explain: "`..user1` deve venire per ultimo: significa «tutti i campi rimanenti prendili da user1». I campi espliciti invece possono essere scritti in qualunque ordine.",
      section: "5.1"
    },
    {
      q: "Dati `struct Color(i32, i32, i32);` e `struct Point(i32, i32, i32);`, una funzione `fn f(c: Color)` accetta un `Point`?",
      options: [
        "Sì, perché hanno gli stessi tipi di campi",
        "Sì, ma solo con un cast `as Color`",
        "No: ogni struct definita è un tipo distinto, anche se i campi hanno gli stessi tipi",
        "Dipende dai valori contenuti"
      ],
      answer: 2,
      explain: "Le tuple struct servono proprio a creare tipi diversi con la stessa forma. Il compilatore rifiuta di passare un `Point` dove serve un `Color`. Per destrutturarle bisogna nominare il tipo: `let Point(x, y, z) = origin;`.",
      section: "5.1"
    },
    {
      q: "Perché questa struct NON compila?",
      code: "struct User {\n    username: &str,\n    email: &str,\n}",
      options: [
        "`&str` non può stare in una struct",
        "Mancano gli specificatori di lifetime: error[E0106] missing lifetime specifier",
        "Manca `#[derive(Debug)]`",
        "I campi stringa devono essere `mut`"
      ],
      answer: 1,
      explain: "Una struct può contenere riferimenti, ma il compilatore deve sapere per quanto sono validi: servono i lifetime (`struct User<'a> { username: &'a str, ... }`), trattati nel capitolo 10. Finché non li conosci, usa tipi posseduti come `String`.",
      section: "5.1"
    },
    {
      q: "Cos'è `struct AlwaysEqual;`?",
      options: [
        "Un errore di sintassi: mancano le graffe",
        "Una unit-like struct: una struct senza campi, utile per implementare trait senza dati",
        "Una dichiarazione anticipata da completare più avanti",
        "Un alias del tipo `bool`"
      ],
      answer: 1,
      explain: "Le unit-like struct non hanno campi e si comportano in modo simile al tipo unit `()`. Si istanziano con `let s = AlwaysEqual;`. Sono utili quando devi implementare un trait su un tipo ma non hai dati da memorizzare.",
      section: "5.1"
    },
    {
      q: "Nell'esempio del rettangolo, perché la funzione è `fn area(rectangle: &Rectangle)` e non `fn area(rectangle: Rectangle)`?",
      options: [
        "Perché le struct non possono essere passate per valore",
        "Per prendere in prestito l'istanza: `main` mantiene l'ownership e può continuare a usare `rect1`",
        "Perché `&` rende il calcolo più veloce in ogni caso",
        "Perché altrimenti i campi diventerebbero mutabili"
      ],
      answer: 1,
      explain: "Con `&Rectangle` la funzione legge i dati senza prenderne l'ownership. Inoltre accedere ai campi di una struct presa in prestito non sposta i valori dei campi. Passarla per valore sarebbe lecito, ma `rect1` verrebbe spostato.",
      section: "5.2"
    },
    {
      q: "Che errore si ottiene con questo codice, dove `Rectangle` non ha attributi derive?",
      code: "println!(\"rect1 is {rect1:?}\");",
      options: [
        "Rectangle doesn't implement std::fmt::Display",
        "Rectangle doesn't implement Debug",
        "Nessun errore: `{:?}` funziona su ogni tipo",
        "cannot borrow rect1 as mutable"
      ],
      answer: 1,
      explain: "`:?` richiede il trait `Debug`, che le struct non implementano automaticamente: bisogna attivarlo con `#[derive(Debug)]`. L'errore su `Display` è quello che si ottiene con `{}` semplice.",
      section: "5.2"
    },
    {
      q: "Quali affermazioni su `dbg!` sono vere? (più risposte)",
      options: [
        "Stampa su stderr",
        "Stampa il file e la riga della chiamata insieme al valore",
        "Prende un riferimento all'espressione, come `println!`",
        "Restituisce il valore dell'espressione (ne restituisce l'ownership)"
      ],
      answer: [0, 1, 3],
      multi: true,
      explain: "`dbg!` prende l'ownership dell'espressione (a differenza di `println!`, che prende un riferimento), stampa `[file:riga:colonna] espressione = valore` su stderr e restituisce il valore. Per questo si può scrivere `width: dbg!(30 * scale)`, e si passa `&rect1` quando non si vuole cedere la variabile.",
      section: "5.2"
    },
    {
      q: "A cosa equivale `&self` nella firma di un metodo dentro `impl Rectangle`?",
      options: [
        "`self: Rectangle`",
        "`self: &Self`, dove `Self` è alias di `Rectangle`",
        "`self: &mut Self`",
        "`this: &Rectangle`"
      ],
      answer: 1,
      explain: "`&self` è l'abbreviazione di `self: &Self`, e dentro un blocco `impl` `Self` è un alias del tipo per cui si implementa. Il `&` indica un prestito immutabile; `&mut self` sarebbe un prestito mutabile e `self` prenderebbe l'ownership.",
      section: "5.3"
    },
    {
      q: "Quando ha senso un metodo che prende `self` (senza `&`) come primo parametro?",
      options: [
        "Sempre: è la forma più efficiente",
        "Quando il metodo deve solo leggere i campi",
        "Raramente: quando il metodo trasforma `self` in qualcos'altro e si vuole impedire di usare l'originale dopo",
        "Mai, non è sintassi valida"
      ],
      answer: 2,
      explain: "Prendere l'ownership di `self` è raro e si usa per trasformazioni che consumano l'istanza. Per leggere si usa `&self`, per modificare `&mut self`.",
      section: "5.3"
    },
    {
      q: "Perché Rust non ha un operatore `->` per chiamare metodi tramite riferimenti?",
      options: [
        "Perché Rust non ha puntatori",
        "Grazie al referenziamento/dereferenziamento automatico: in `obj.metodo()` Rust aggiunge `&`, `&mut` o `*` per far combaciare la firma",
        "Perché i metodi si chiamano solo con `::`",
        "Perché bisogna sempre scrivere `(*obj).metodo()`"
      ],
      answer: 1,
      explain: "Poiché ogni metodo ha un receiver chiaro (`&self`, `&mut self` o `self`), Rust sa come adattare l'oggetto. Così `p1.distance(&p2)` e `(&p1).distance(&p2)` sono equivalenti. È una delle poche situazioni in cui Rust referenzia automaticamente.",
      section: "5.3"
    },
    {
      q: "Come si chiama questa funzione e cosa la rende speciale?",
      code: "impl Rectangle {\n    fn square(size: u32) -> Self {\n        Self { width: size, height: size }\n    }\n}",
      options: [
        "`rect.square(3)`; è un metodo",
        "`Rectangle::square(3)`; è una funzione associata che non è un metodo perché non ha `self`",
        "`square(3)`; è una funzione libera",
        "`Rectangle.square(3)`; è un costruttore riservato del linguaggio"
      ],
      answer: 1,
      explain: "Le funzioni nel blocco `impl` senza `self` sono funzioni associate ma non metodi: si chiamano con `Tipo::funzione`. Sono spesso usate come costruttori; il nome (`new`, `square`…) è una convenzione, non una parola riservata.",
      section: "5.3"
    },
    {
      q: "Cosa stampa questo programma?",
      code: "struct Rectangle { width: u32, height: u32 }\n\nimpl Rectangle {\n    fn width(&self) -> bool { self.width > 0 }\n}\n\nfn main() {\n    let r = Rectangle { width: 0, height: 5 };\n    println!(\"{} {}\", r.width(), r.width);\n}",
      options: [
        "`0 0`",
        "`false 0`",
        "Non compila: metodo e campo non possono avere lo stesso nome",
        "`true 0`"
      ],
      answer: 1,
      explain: "Un metodo può avere lo stesso nome di un campo: con le parentesi `r.width()` si chiama il metodo (che restituisce `false` perché width è 0), senza parentesi `r.width` si legge il campo (0).",
      section: "5.3"
    },
    {
      q: "Una struct può avere più blocchi `impl`?",
      options: [
        "No, il compilatore dà errore di definizione duplicata",
        "Sì, è sintassi valida; i metodi sono equivalenti a quelli in un unico blocco",
        "Sì, ma solo se ogni blocco contiene un solo metodo",
        "Solo per le tuple struct"
      ],
      answer: 1,
      explain: "Si possono avere quanti blocchi `impl` si vuole per lo stesso tipo. Nel caso semplice non serve, ma diventa utile con generics e trait (capitolo 10).",
      section: "5.3"
    }
  ]
});
