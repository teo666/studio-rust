(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch18",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Rust è orientato agli oggetti? Dipende dalla definizione. Il capitolo confronta le caratteristiche classiche della OOP (oggetti, incapsulamento, ereditarietà) con gli strumenti di Rust, introduce i trait object (`Box<dyn Trait>`) per il polimorfismo a runtime con dynamic dispatch, e implementa il design pattern State prima in stile OOP tradizionale e poi codificando gli stati nel sistema dei tipi.",
  sections: [
    {
      id: "18.1",
      title: "Caratteristiche dei linguaggi orientati agli oggetti",
      blocks: [
        { type: "p", text: "La programmazione orientata agli oggetti (**OOP**) è un modo di modellare i programmi. Gli oggetti nascono con il linguaggio Simula negli anni '60 e hanno influenzato Alan Kay, che coniò il termine nel 1967 per un'architettura in cui gli oggetti si scambiano messaggi. Non c'è consenso su quali caratteristiche rendano un linguaggio «orientato agli oggetti»: secondo alcune definizioni Rust lo è, secondo altre no. Rust è influenzato da molti paradigmi (ad es. quello funzionale, visto nel capitolo 13). Le caratteristiche comunemente associate alla OOP sono tre: **oggetti**, **incapsulamento**, **ereditarietà**." },
        { type: "p", text: "**Oggetti che contengono dati e comportamento.** Il libro *Design Patterns* della «Gang of Four» definisce un oggetto come qualcosa che impacchetta dati e le procedure (metodi) che operano su di essi. Con questa definizione Rust è orientato agli oggetti: struct ed enum hanno dati, e i blocchi `impl` forniscono metodi. Anche se non si chiamano «oggetti», offrono la stessa funzionalità." },
        { type: "p", text: "**Incapsulamento che nasconde i dettagli di implementazione.** L'idea è che il codice che usa un oggetto possa interagire solo tramite la sua API pubblica, senza toccarne gli interni: così si possono cambiare e rifattorizzare gli interni senza modificare chi li usa. In Rust si controlla con `pub` (capitolo 7): di default tutto è privato. Esempio: `AveragedCollection` mantiene una lista di interi e **mette in cache** la loro media." },
        { type: "code", code: `mod collezione {
    pub struct AveragedCollection {
        list: Vec<i32>,
        average: f64,
    }

    impl AveragedCollection {
        pub fn new() -> AveragedCollection {
            AveragedCollection { list: vec![], average: 0.0 }
        }

        pub fn add(&mut self, value: i32) {
            self.list.push(value);
            self.update_average();
        }

        pub fn remove(&mut self) -> Option<i32> {
            let result = self.list.pop();
            match result {
                Some(value) => {
                    self.update_average();
                    Some(value)
                }
                None => None,
            }
        }

        pub fn average(&self) -> f64 {
            self.average
        }

        fn update_average(&mut self) {
            let total: i32 = self.list.iter().sum();
            self.average = total as f64 / self.list.len() as f64;
        }
    }
}

use collezione::AveragedCollection;

fn main() {
    let mut c = AveragedCollection::new();
    c.add(10);
    c.add(20);
    c.add(60);
    println!("media = {}", c.average()); // 30
    c.remove();
    println!("media = {}", c.average()); // 15
    // c.list.push(5);   // errore: il campo list è privato
}`, caption: "Listings 18-1/18-2 in un unico file (con un costruttore new aggiunto): campi privati, metodi pubblici", runnable: true },
        { type: "p", text: "La struct è `pub`, ma i campi `list` e `average` sono **privati**. Gli unici modi per modificare i dati sono `add` e `remove`, che chiamano il metodo privato `update_average`: così la media non può mai andare fuori sincrono con la lista. `average` permette di leggere la media ma non di modificarla. Poiché i dettagli sono incapsulati, potremmo sostituire `Vec<i32>` con un `HashSet<i32>` senza cambiare il codice esterno, purché le firme di `add`, `remove` e `average` restino uguali. Se `list` fosse pubblico, il codice esterno che lo modifica direttamente dovrebbe probabilmente cambiare, perché i due tipi hanno metodi diversi." },
        { type: "tip", text: "Il modulo `collezione` nell'esempio serve proprio a rendere visibile la privacy: dentro lo stesso modulo i campi privati sarebbero accessibili, mentre da `main` (fuori dal modulo) no." },
        { type: "p", text: "**Ereditarietà.** È il meccanismo con cui un oggetto eredita dati e comportamento dalla definizione di un altro. Se l'ereditarietà è un requisito, **Rust non è orientato agli oggetti**: non c'è modo di definire una struct che erediti campi e implementazioni dei metodi di una struct «genitore» (senza usare una macro). Ma dipende dal motivo per cui si cerca l'ereditarietà:" },
        { type: "list", items: [
          "**Riuso del codice**: in Rust si ottiene in modo limitato con le **implementazioni di default dei metodi dei trait** (come `summarize` del trait `Summary`, Listing 10-14). Ogni tipo che implementa il trait ottiene il metodo; e può fare **override** dell'implementazione di default, come una sottoclasse che ridefinisce un metodo ereditato.",
          "**Sistema dei tipi / polimorfismo**: poter usare un tipo figlio dove è atteso il tipo genitore. Il **polimorfismo** in realtà è un concetto più generale: codice che funziona con dati di più tipi. Rust usa i **generics** per astrarre sui tipi e i **trait bound** per vincolare ciò che devono offrire (*bounded parametric polymorphism*)."
        ] },
        { type: "p", text: "Rust ha scelto di non offrire l'ereditarietà perché spesso rischia di **condividere più codice del necessario**: le sottoclassi non dovrebbero sempre ereditare tutte le caratteristiche del genitore, il che rende il design meno flessibile e può introdurre metodi chiamabili sulle sottoclassi che non hanno senso o causano errori. Inoltre alcuni linguaggi permettono solo l'ereditarietà singola. Per il polimorfismo a runtime Rust usa invece i **trait object**." }
      ]
    },
    {
      id: "18.2",
      title: "Usare i trait object per astrarre su un comportamento comune",
      blocks: [
        { type: "p", text: "Nel capitolo 8 abbiamo messo tipi diversi in un vettore usando un enum (`SpreadsheetCell`): ottimo quando l'insieme dei tipi è **fisso e noto a compile time**. Ma a volte vogliamo che l'utente della libreria possa **estendere** l'insieme dei tipi. Esempio: una libreria GUI `gui` che scorre una lista di componenti chiamando `draw` su ciascuno. La libreria offre `Button` e `TextField`, ma un utente vorrà aggiungere `Image`, un altro `SelectBox`. In un linguaggio con ereditarietà si creerebbe una classe `Component` con un metodo `draw` da cui le altre ereditano; in Rust serve un'altra strada." },
        { type: "p", text: "Si definisce un trait `Draw` con un metodo `draw`, e si usa un **trait object**: punta sia a un'istanza di un tipo che implementa il trait sia a una **tabella** usata per trovare i metodi del trait su quel tipo a runtime. Un trait object si crea con un qualche puntatore (un riferimento `&` o uno smart pointer come `Box<T>`), la parola chiave **`dyn`** e il nome del trait: ad es. `Box<dyn Draw>`. (Perché serve un puntatore lo spiega il capitolo 20, «Dynamically Sized Types and the Sized Trait».) Il type system verifica a **compile time** che ogni valore usato in quel contesto implementi il trait." },
        { type: "tip", text: "I trait object differiscono dagli «oggetti» di altri linguaggi: **non si possono aggiungere dati** a un trait object. Il loro scopo specifico è permettere l'astrazione su un comportamento comune. In Rust dati (campi) e comportamento (blocchi `impl`) restano separati, per questo struct ed enum non si chiamano «oggetti»." },
        { type: "code", code: `mod gui {
    pub trait Draw {
        fn draw(&self);
    }

    pub struct Screen {
        pub components: Vec<Box<dyn Draw>>,
    }

    impl Screen {
        pub fn run(&self) {
            for component in self.components.iter() {
                component.draw();
            }
        }
    }

    pub struct Button {
        pub width: u32,
        pub height: u32,
        pub label: String,
    }

    impl Draw for Button {
        fn draw(&self) {
            println!("Button {}x{} '{}'", self.width, self.height, self.label);
        }
    }
}

use gui::{Button, Draw, Screen};

// Un tipo definito dall'utente della libreria, che la libreria non conosceva
struct SelectBox {
    width: u32,
    height: u32,
    options: Vec<String>,
}

impl Draw for SelectBox {
    fn draw(&self) {
        println!("SelectBox {}x{} {:?}", self.width, self.height, self.options);
    }
}

fn main() {
    let screen = Screen {
        components: vec![
            Box::new(SelectBox {
                width: 75,
                height: 10,
                options: vec![
                    String::from("Yes"),
                    String::from("Maybe"),
                    String::from("No"),
                ],
            }),
            Box::new(Button {
                width: 50,
                height: 10,
                label: String::from("OK"),
            }),
        ],
    };

    screen.run();
}`, caption: "Listings 18-3…18-9 riuniti in un file: Screen contiene Vec<Box<dyn Draw>> con tipi concreti diversi", runnable: true },
        { type: "p", text: "**Trait object vs generics.** Si potrebbe scrivere `pub struct Screen<T: Draw> { pub components: Vec<T> }` con `impl<T> Screen<T> where T: Draw`. Ma un parametro generico può essere sostituito con **un solo tipo concreto alla volta**: una `Screen` conterrebbe solo `Button` o solo `TextField`. Con i trait object, invece, una sola `Screen` può contenere un `Box<Button>` e un `Box<TextField>` insieme." },
        { type: "code", code: `pub trait Draw {
    fn draw(&self);
}

pub struct Screen<T: Draw> {
    pub components: Vec<T>,
}

impl<T> Screen<T>
where
    T: Draw,
{
    pub fn run(&self) {
        for component in self.components.iter() {
            component.draw();
        }
    }
}`, caption: "Listing 18-6: alternativa con generics e trait bound — solo collezioni omogenee, ma monomorfizzata" },
        { type: "tip", text: "Se avrai sempre e solo collezioni **omogenee**, generics e trait bound sono preferibili: le definizioni vengono **monomorfizzate** a compile time per i tipi concreti." },
        { type: "p", text: "Questo approccio somiglia al **duck typing** dei linguaggi dinamici («se cammina come un'anatra e starnazza come un'anatra, allora è un'anatra»): `run` non controlla se un componente è un `Button` o un `SelectBox`, chiama semplicemente `draw`. Il vantaggio rispetto al duck typing: non dobbiamo mai verificare a runtime se un valore implementa un metodo, né rischiare errori se non lo fa. **Rust non compila** il codice se i valori non implementano il trait richiesto:" },
        { type: "code", code: `use gui::Screen;

fn main() {
    let screen = Screen {
        components: vec![Box::new(String::from("Hi"))],
    };

    screen.run();
}`, compileError: true, caption: "Listing 18-10 — NON compila: error[E0277]: the trait bound `String: Draw` is not satisfied (required for the cast from Box<String> to Box<dyn Draw>)" },
        { type: "p", text: "**Dynamic dispatch.** Con i generics, la monomorfizzazione genera implementazioni non generiche per ogni tipo concreto: è **static dispatch**, il compilatore sa a compile time quale metodo chiamare. Con i trait object Rust deve usare il **dynamic dispatch**: il compilatore non conosce tutti i tipi che verranno usati, quindi emette codice che a runtime usa i puntatori dentro il trait object per sapere quale metodo chiamare." },
        { type: "table", head: ["", "Static dispatch (generics)", "Dynamic dispatch (trait object)"], rows: [
          ["Quando si sa quale metodo chiamare", "A compile time", "A runtime, tramite i puntatori del trait object"],
          ["Costo a runtime", "Nessuna ricerca", "Una ricerca (lookup) a ogni chiamata"],
          ["Inlining", "Possibile", "Impedito, con meno ottimizzazioni"],
          ["Tipi diversi nella stessa collezione", "No", "Sì"]
        ] },
        { type: "p", text: "Inoltre Rust ha delle regole su dove si può e non si può usare il dynamic dispatch, chiamate **dyn compatibility** (compatibilità con `dyn`). Il libro le considera fuori dallo scopo del capitolo e rimanda alla Reference; ne incontreremo una conseguenza concreta nella sezione 18.3." },
        { type: "code", code: `trait Clonabile {
    fn duplica(&self) -> Self;
}

impl Clonabile for i32 {
    fn duplica(&self) -> Self {
        *self
    }
}

fn main() {
    let v: Vec<Box<dyn Clonabile>> = vec![Box::new(5)];
}`, compileError: true, caption: "Approfondimento dalla Reference — NON compila: error[E0038]: the trait Clonabile is not dyn compatible. Un metodo che restituisce Self non è utilizzabile tramite dyn, perché il tipo concreto non è noto a compile time." },
        { type: "warn", text: "Il trade-off è reale: i trait object danno flessibilità (tipi aggiunti da altri, collezioni eterogenee) al prezzo di un piccolo costo a runtime e di meno ottimizzazioni. Non usare `Box<dyn Trait>` per abitudine quando un generico basterebbe." }
      ]
    },
    {
      id: "18.3",
      title: "Implementare un design pattern orientato agli oggetti",
      blocks: [
        { type: "p", text: "Il **pattern State** definisce un insieme di stati che un valore può avere internamente, rappresentati da **oggetti stato**; il comportamento del valore cambia in base allo stato. Ogni oggetto stato è responsabile del proprio comportamento e di decidere quando passare a un altro stato; il valore che contiene lo stato non sa nulla di questi comportamenti. Il vantaggio: quando cambiano i requisiti, non bisogna toccare il codice del valore né quello di chi lo usa, ma solo il codice dentro uno stato (o aggiungere stati)." },
        { type: "p", text: "L'esempio è il flusso di un post di un blog:" },
        { type: "list", items: [
          "Un post nasce come **bozza** vuota (draft).",
          "Quando la bozza è pronta, si chiede una **revisione** (review).",
          "Quando il post viene **approvato**, viene pubblicato.",
          "Solo i post pubblicati restituiscono contenuto da stampare, così un post non approvato non può essere pubblicato per sbaglio.",
          "Qualsiasi altra modifica non ha effetto: approvare una bozza prima di chiedere la revisione la lascia una bozza."
        ] },
        { type: "p", text: "**Versione OOP tradizionale.** `Post` contiene un campo privato `state: Option<Box<dyn State>>` (un trait object dentro un `Option`) e il `content`. `Post::new` parte sempre da `Draft`: poiché `state` è privato, non c'è modo di creare un `Post` in un altro stato. `add_text` non dipende dallo stato, quindi non fa parte del pattern." },
        { type: "code", code: `mod blog {
    pub struct Post {
        state: Option<Box<dyn State>>,
        content: String,
    }

    impl Post {
        pub fn new() -> Post {
            Post {
                state: Some(Box::new(Draft {})),
                content: String::new(),
            }
        }

        pub fn add_text(&mut self, text: &str) {
            self.content.push_str(text);
        }

        pub fn content(&self) -> &str {
            self.state.as_ref().unwrap().content(self)
        }

        pub fn request_review(&mut self) {
            if let Some(s) = self.state.take() {
                self.state = Some(s.request_review())
            }
        }

        pub fn approve(&mut self) {
            if let Some(s) = self.state.take() {
                self.state = Some(s.approve())
            }
        }
    }

    trait State {
        fn request_review(self: Box<Self>) -> Box<dyn State>;
        fn approve(self: Box<Self>) -> Box<dyn State>;
        fn content<'a>(&self, post: &'a Post) -> &'a str {
            ""
        }
    }

    struct Draft {}

    impl State for Draft {
        fn request_review(self: Box<Self>) -> Box<dyn State> {
            Box::new(PendingReview {})
        }

        fn approve(self: Box<Self>) -> Box<dyn State> {
            self
        }
    }

    struct PendingReview {}

    impl State for PendingReview {
        fn request_review(self: Box<Self>) -> Box<dyn State> {
            self
        }

        fn approve(self: Box<Self>) -> Box<dyn State> {
            Box::new(Published {})
        }
    }

    struct Published {}

    impl State for Published {
        fn request_review(self: Box<Self>) -> Box<dyn State> {
            self
        }

        fn approve(self: Box<Self>) -> Box<dyn State> {
            self
        }

        fn content<'a>(&self, post: &'a Post) -> &'a str {
            &post.content
        }
    }
}

use blog::Post;

fn main() {
    let mut post = Post::new();

    post.add_text("I ate a salad for lunch today");
    assert_eq!("", post.content());

    post.request_review();
    assert_eq!("", post.content());

    post.approve();
    assert_eq!("I ate a salad for lunch today", post.content());
    println!("Pubblicato: {}", post.content());
}`, caption: "Listings 18-11…18-18 in un unico file: il pattern State con trait object", runnable: true },
        { type: "p", text: "Dettagli importanti da capire:" },
        { type: "list", items: [
          "**`self: Box<Self>`**: invece di `self`, `&self` o `&mut self`, il metodo è valido solo se chiamato su un `Box` che contiene il tipo. Prende ownership del `Box<Self>`, **invalidando il vecchio stato** in modo che possa trasformarsi in uno nuovo.",
          "**Perché `Option`**: per consumare il vecchio stato serve ownership. `take()` estrae il valore `Some` dal campo e lascia `None` al suo posto (Rust non permette campi non popolati in una struct). Non si può scrivere `self.state = self.state.request_review();`: serve possedere il valore, e così `Post` non può usare il vecchio stato dopo la trasformazione.",
          "`PendingReview::request_review` e `Draft::approve` restituiscono `self`: la richiesta non ha effetto in quello stato.",
          "**`content` delega allo stato**: `self.state.as_ref().unwrap().content(self)`. `as_ref()` dà un `Option<&Box<dyn State>>` (senza, si tenterebbe di spostare `state` fuori da `&self`). L'`unwrap` non andrà mai in panic perché i metodi di `Post` garantiscono che alla loro fine `state` sia sempre `Some`: un caso in cui sappiamo più del compilatore (capitolo 9). Poi la **deref coercion** su `&` e `Box` fa chiamare `content` sul tipo concreto.",
          "Il trait ha un'**implementazione di default** di `content` che restituisce `\"\"`; solo `Published` fa override. Servono le **lifetime**: si riceve un riferimento al post e se ne restituisce una parte, quindi il risultato vive quanto `post`."
        ] },
        { type: "warn", text: "La delega di `content` allo stato è comoda ma **sfuma il confine** tra la responsabilità di `State` e quella di `Post`. Il libro lo fa notare esplicitamente." },
        { type: "p", text: "**Perché non un enum?** È una soluzione possibile (il libro invita a provarla e confrontare). Uno svantaggio: ogni punto che controlla lo stato dovrà avere un `match` (o simile) su tutte le varianti, il che può diventare più ripetitivo della soluzione con trait object." },
        { type: "p", text: "**Valutazione del pattern.** Pro: i metodi di `Post` non sanno nulla dei comportamenti; per capire come si comporta un post pubblicato basta guardare `impl State for Published`; per aggiungere uno stato basta una nuova struct con le implementazioni del trait. Contro:" },
        { type: "list", items: [
          "**Stati accoppiati**: gli stati implementano le transizioni, quindi aggiungere `Scheduled` tra `PendingReview` e `Published` obbliga a modificare `PendingReview`.",
          "**Logica duplicata**: verrebbe voglia di dare a `request_review` e `approve` un'implementazione di default nel trait che restituisce `self`, ma **non funziona**: usando `State` come trait object, il trait non sa quale sarà esattamente il `self` concreto, quindi il tipo di ritorno non è noto a compile time. È una delle regole di **dyn compatibility**.",
          "Anche `request_review` e `approve` su `Post` sono quasi identiche (`take` + delega): con molti metodi così si potrebbe pensare a una macro (capitolo 20)."
        ] },
        { type: "tip", text: "Esercizi proposti dal libro sulla versione OOP: aggiungere un metodo `reject` che riporta il post da `PendingReview` a `Draft`; richiedere **due** chiamate ad `approve` prima della pubblicazione; permettere di aggiungere testo solo in stato `Draft` (suggerimento: l'oggetto stato è responsabile di cosa può cambiare nel contenuto, ma non di modificare il `Post`)." },
        { type: "p", text: "**Codificare stati e comportamento come tipi.** Implementare il pattern esattamente come nei linguaggi OOP non sfrutta appieno Rust. Ripensiamolo: invece di incapsulare completamente stati e transizioni, codifichiamo ogni stato come un **tipo diverso**. Così il type checker impedisce di usare un post in bozza dove serve un post pubblicato. Una bozza **non ha proprio** il metodo `content`: tentare di leggerne il contenuto è un errore di compilazione." },
        { type: "code", code: `mod blog {
    pub struct Post {
        content: String,
    }

    pub struct DraftPost {
        content: String,
    }

    impl Post {
        pub fn new() -> DraftPost {
            DraftPost {
                content: String::new(),
            }
        }

        pub fn content(&self) -> &str {
            &self.content
        }
    }

    impl DraftPost {
        pub fn add_text(&mut self, text: &str) {
            self.content.push_str(text);
        }

        pub fn request_review(self) -> PendingReviewPost {
            PendingReviewPost {
                content: self.content,
            }
        }
    }

    pub struct PendingReviewPost {
        content: String,
    }

    impl PendingReviewPost {
        pub fn approve(self) -> Post {
            Post {
                content: self.content,
            }
        }
    }
}

use blog::Post;

fn main() {
    let mut post = Post::new();

    post.add_text("I ate a salad for lunch today");

    let post = post.request_review();

    let post = post.approve();

    assert_eq!("I ate a salad for lunch today", post.content());
    println!("{}", post.content());
}`, caption: "Listings 18-19…18-21: ogni stato è un tipo; le transizioni consumano self e restituiscono un nuovo tipo", runnable: true },
        { type: "list", items: [
          "`Post::new()` restituisce un `DraftPost`, non un `Post`. Poiché `content` è privato e nessuna funzione restituisce `Post` se non `approve`, non si può creare un `Post` pubblicato in altro modo.",
          "`request_review(self)` e `approve(self)` prendono **ownership** di `self`: consumano l'istanza e la trasformano. Non restano `DraftPost` «vecchi» in giro.",
          "`DraftPost` e `PendingReviewPost` non hanno `content`: leggerlo non compila. Il flusso è codificato nel sistema dei tipi.",
          "In `main` servono assegnazioni con **shadowing** (`let post = post.request_review();`), e le asserzioni sul contenuto vuoto spariscono: non servono, perché quel codice non compilerebbe più."
        ] },
        { type: "code", code: `use blog::Post;

fn main() {
    let mut post = Post::new();
    post.add_text("bozza segreta");
    println!("{}", post.content());
}`, compileError: true, caption: "Con la versione a tipi NON compila: error[E0599]: no method named content found for struct DraftPost" },
        { type: "p", text: "Il prezzo: questa implementazione non segue più esattamente il pattern State OOP, perché le trasformazioni non sono più incapsulate interamente in `Post` (il chiamante riassegna `post`). Il guadagno: gli **stati invalidi sono impossibili** grazie al type checking a compile time, e bug come mostrare il contenuto di un post non pubblicato vengono scoperti prima di arrivare in produzione." },
        { type: "tip", text: "Morale del capitolo: con i trait object ottieni alcune caratteristiche OOP, e il dynamic dispatch dà flessibilità in cambio di un po' di prestazioni. Ma Rust ha caratteristiche, come l'ownership, che i linguaggi OOP non hanno: un pattern OOP non è sempre il modo migliore per sfruttarle. Prova a rifare gli esercizi del pattern sulla versione a tipi: alcuni risultano già risolti dal design." }
      ]
    }
  ],
  keyPoints: [
    "Non c'è una definizione condivisa di OOP: per alcune Rust è orientato agli oggetti, per altre no.",
    "Struct/enum con blocchi `impl` offrono dati + comportamento come gli oggetti (definizione Gang of Four).",
    "L'incapsulamento si ottiene con `pub`: campi privati + metodi pubblici permettono di cambiare gli interni senza toccare il codice esterno.",
    "Rust non ha ereditarietà: per il riuso si usano i metodi di default dei trait (con override), per il polimorfismo generics + trait bound o i trait object.",
    "Un trait object (`Box<dyn Trait>`, `&dyn Trait`) punta a un valore e a una tabella di metodi; permette collezioni eterogenee estendibili da altri crate.",
    "I generics sono monomorfizzati (static dispatch, inlining possibile); i trait object usano dynamic dispatch, con un costo a runtime.",
    "Il compilatore verifica a compile time che i valori messi in un trait object implementino il trait (niente errori a runtime come nel duck typing).",
    "Non tutti i trait si possono usare con `dyn`: valgono le regole di dyn compatibility (es. metodi che restituiscono `Self`).",
    "Il pattern State in stile OOP usa `Option<Box<dyn State>>`, `take()` e metodi `self: Box<Self>` che consumano lo stato vecchio.",
    "Codificare gli stati come tipi diversi (`DraftPost`, `PendingReviewPost`, `Post`) rende gli stati invalidi errori di compilazione, a costo di un'incapsulazione meno completa."
  ],
  exercises: [
    { title: "Shapes con trait object", text: "Definisci un trait `Forma` con i metodi `area(&self) -> f64` e `nome(&self) -> String`, implementalo per `Cerchio`, `Rettangolo` e `Triangolo`, e crea un `Vec<Box<dyn Forma>>` con forme miste. Stampa nome e area di ciascuna e la somma totale. Poi riscrivi una funzione con un parametro generico `T: Forma` e spiega perché non puoi usarla per il vettore misto.", hint: "Un parametro generico è sostituito da un solo tipo concreto alla volta." },
    { title: "Estendere il pattern State", text: "Sulla versione OOP del blog (trait object), implementa i tre esercizi del libro: un metodo `reject` che riporta un post da `PendingReview` a `Draft`; due chiamate ad `approve` necessarie per pubblicare; `add_text` che ha effetto solo in stato `Draft`.", hint: "Per la doppia approvazione `PendingReview` può contenere un contatore. Per `add_text` aggiungi al trait un metodo che restituisce il testo da aggiungere (o una stringa vuota) invece di modificare `Post`." },
    { title: "Stati come tipi", text: "Applica gli stessi tre requisiti dell'esercizio precedente alla versione in cui gli stati sono tipi (`DraftPost`, `PendingReviewPost`, `Post`). Quali requisiti risultano già soddisfatti dal design? Come rappresenti la doppia approvazione?", hint: "`add_text` esiste solo su `DraftPost`. Per la doppia approvazione puoi introdurre un tipo intermedio restituito dalla prima `approve`." },
    { title: "Incapsulamento in pratica", text: "Modifica `AveragedCollection` per usare internamente un `HashSet<i32>` invece di un `Vec<i32>` senza cambiare le firme pubbliche, e verifica che il `main` di prova compili identico. Correggi anche il caso della collezione vuota (la media diventa NaN).", hint: "`HashSet` non ha `pop`: dovrai decidere quale elemento rimuovere (ad es. il primo restituito da `iter()`)." }
  ],
  quiz: [
    {
      q: "Secondo la definizione della «Gang of Four» (un oggetto impacchetta dati e procedure che operano su di essi), Rust è orientato agli oggetti?",
      options: [
        "No, perché Rust non ha la parola chiave `class`",
        "Sì: struct ed enum hanno dati e i blocchi `impl` forniscono metodi",
        "Solo se si usano i trait object",
        "No, perché i metodi in Rust sono funzioni libere"
      ],
      answer: 1,
      explain: "Con questa definizione Rust lo è: anche se struct ed enum con metodi non si chiamano «oggetti», offrono la stessa funzionalità. Con altre definizioni (che richiedono ereditarietà) invece no.",
      section: "18.1"
    },
    {
      q: "Perché in `AveragedCollection` i campi `list` e `average` sono privati?",
      options: [
        "Per migliorare le prestazioni",
        "Perché i campi delle struct `pub` sono sempre privati e non si possono rendere pubblici",
        "Per impedire al codice esterno di modificare `list` direttamente lasciando `average` non sincronizzata, e per poter cambiare l'implementazione interna",
        "Perché `f64` non può essere un campo pubblico"
      ],
      answer: 2,
      explain: "L'unico modo di modificare i dati è tramite `add` e `remove`, che aggiornano la media. Inoltre, grazie all'incapsulamento, si potrebbe passare da `Vec<i32>` a `HashSet<i32>` senza cambiare il codice esterno. I campi di una struct `pub` sono privati di default ma possono essere resi `pub` singolarmente.",
      section: "18.1"
    },
    {
      q: "Come si ottiene in Rust qualcosa di simile al riuso del codice dato dall'ereditarietà?",
      options: [
        "Con `struct Figlio: Padre`",
        "Con le implementazioni di default dei metodi dei trait, che i tipi possono anche sovrascrivere (override)",
        "Con la parola chiave `extends`",
        "Non è possibile in alcun modo"
      ],
      answer: 1,
      explain: "Un trait con un metodo di default (come `summarize` di `Summary`) dà quel metodo a tutti i tipi che lo implementano, come una classe genitore; un tipo può fornire la propria implementazione, come una sottoclasse che fa override. Rust non permette a una struct di ereditare campi e metodi di un'altra (se non tramite macro).",
      section: "18.1"
    },
    {
      q: "Quale motivazione dà il libro per la scelta di Rust di non avere ereditarietà?",
      options: [
        "L'ereditarietà è impossibile da implementare con il borrow checker",
        "L'ereditarietà rischia di condividere più codice del necessario, rendendo il design meno flessibile e permettendo metodi che non hanno senso sulle sottoclassi",
        "L'ereditarietà è più lenta del dynamic dispatch",
        "L'ereditarietà richiede un garbage collector"
      ],
      answer: 1,
      explain: "Le sottoclassi non dovrebbero sempre ereditare tutto dal genitore; inoltre alcuni linguaggi permettono solo ereditarietà singola. Rust usa generics con trait bound (bounded parametric polymorphism) e trait object per il polimorfismo.",
      section: "18.1"
    },
    {
      q: "Cosa contiene un trait object come `Box<dyn Draw>`?",
      options: [
        "Una copia del valore e del codice di tutti i metodi",
        "Un puntatore all'istanza di un tipo che implementa il trait e a una tabella usata per trovare i metodi del trait a runtime",
        "Solo il nome del tipo concreto",
        "Una enum con una variante per ogni tipo che implementa `Draw`"
      ],
      answer: 1,
      explain: "Il trait object punta sia al valore sia alla tabella dei metodi del trait per quel tipo; a runtime Rust usa questi puntatori per sapere quale `draw` chiamare (dynamic dispatch). Si crea con un puntatore (`&` o `Box`), `dyn` e il nome del trait.",
      section: "18.2"
    },
    {
      q: "Qual è la differenza principale tra `Screen<T: Draw>` con `Vec<T>` e `Screen` con `Vec<Box<dyn Draw>>`?",
      options: [
        "Nessuna, sono equivalenti",
        "La versione generica permette un solo tipo concreto per istanza (collezioni omogenee); quella con trait object permette tipi diversi nella stessa collezione",
        "La versione con trait object non compila senza `unsafe`",
        "La versione generica usa dynamic dispatch"
      ],
      answer: 1,
      explain: "Un parametro generico viene sostituito da un solo tipo alla volta: tutti `Button` o tutti `TextField`. Con i trait object la stessa `Screen` può contenere `Box<Button>` e `Box<SelectBox>`. Per collezioni omogenee i generics sono preferibili (monomorfizzazione).",
      section: "18.2"
    },
    {
      q: "Cosa succede con questo codice?",
      code: "let screen = Screen {\n    components: vec![Box::new(String::from(\"Hi\"))],\n};\nscreen.run();",
      options: [
        "Compila, ma va in panic a runtime perché `String` non ha `draw`",
        "Compila e non disegna nulla",
        "Non compila: error[E0277], the trait bound `String: Draw` is not satisfied",
        "Compila solo se `String` implementa `Display`"
      ],
      answer: 2,
      explain: "A differenza del duck typing dinamico, Rust verifica a compile time che ogni valore convertito in `Box<dyn Draw>` implementi `Draw`. L'errore suggerisce: o passi il tipo giusto, o implementi `Draw` per `String`.",
      section: "18.2"
    },
    {
      q: "Quali sono i costi del dynamic dispatch rispetto allo static dispatch? (più risposte)",
      options: [
        "Una ricerca a runtime per sapere quale metodo chiamare",
        "Il compilatore non può fare inlining del metodo, con meno ottimizzazioni",
        "Il codice non è più verificato a compile time",
        "Esistono regole (dyn compatibility) che limitano quali trait si possono usare con `dyn`"
      ],
      answer: [0, 1, 3],
      multi: true,
      explain: "Il dynamic dispatch comporta un lookup a runtime e impedisce l'inlining; inoltre non tutti i trait sono dyn compatible. Il type checking però resta a compile time: Rust verifica comunque che i valori implementino il trait.",
      section: "18.2"
    },
    {
      q: "Perché il libro paragona i trait object al duck typing, e quale vantaggio hanno?",
      options: [
        "Perché come nel duck typing ci interessa solo a quali messaggi risponde un valore; il vantaggio è che Rust non compila se il valore non implementa il trait, quindi nessun errore a runtime",
        "Perché come nel duck typing i tipi vengono controllati solo a runtime",
        "Perché i trait object possono contenere dati aggiuntivi come gli oggetti dinamici",
        "Perché `run` controlla con `is` se il componente è un `Button`"
      ],
      answer: 0,
      explain: "`run` non sa né controlla il tipo concreto, chiama solo `draw`. Ma a differenza dei linguaggi dinamici non serve verificare a runtime se il metodo esiste: il compilatore lo garantisce. I trait object non possono contenere dati aggiunti.",
      section: "18.2"
    },
    {
      q: "Nel pattern State del blog, perché `state` è di tipo `Option<Box<dyn State>>` e non semplicemente `Box<dyn State>`?",
      options: [
        "Perché un post potrebbe non avere stato",
        "Per poter usare `take()`: estrarre il vecchio stato prendendone ownership (lasciando `None`), dato che i metodi del trait consumano `self: Box<Self>`",
        "Perché `Box<dyn State>` non è dyn compatible",
        "Per evitare la deref coercion"
      ],
      answer: 1,
      explain: "Per trasformare lo stato serve ownership, ma da `&mut self` non si può spostare un campo lasciandolo vuoto. `Option::take` sposta il valore fuori e mette `None` temporaneamente; poi si assegna il nuovo stato. Così `Post` non può più usare lo stato vecchio.",
      section: "18.3"
    },
    {
      q: "Cosa significa `fn request_review(self: Box<Self>) -> Box<dyn State>` nel trait `State`?",
      options: [
        "Che il metodo prende in prestito lo stato in modo mutabile",
        "Che il metodo è valido solo se chiamato su un `Box` che contiene il tipo, e ne prende ownership, invalidando il vecchio stato",
        "Che il metodo è statico e non ha `self`",
        "Che il metodo crea una copia del `Box`"
      ],
      answer: 1,
      explain: "È un'annotazione di tipo su `self`: il metodo consuma il `Box<Self>`. Così il vecchio stato viene «usato» e si può restituire un nuovo stato (o lo stesso `self`, se la transizione non ha effetto).",
      section: "18.3"
    },
    {
      q: "Perché nel metodo `content` di `Post` si chiama `as_ref()` prima di `unwrap()`?",
      code: "pub fn content(&self) -> &str {\n    self.state.as_ref().unwrap().content(self)\n}",
      options: [
        "Per convertire `Box<dyn State>` in `String`",
        "Perché serve un riferimento al valore nell'`Option` (`Option<&Box<dyn State>>`): senza, si tenterebbe di spostare `state` fuori da `&self`",
        "Perché `unwrap` non esiste su `Option<Box<T>>`",
        "Per evitare che `unwrap` vada in panic"
      ],
      answer: 1,
      explain: "`unwrap` su `Option<Box<...>>` consumerebbe l'`Option`, ma abbiamo solo `&self`. `as_ref` dà `Option<&Box<dyn State>>`. L'`unwrap` è sicuro perché i metodi di `Post` lasciano sempre `Some`; la deref coercion porta poi la chiamata al tipo concreto.",
      section: "18.3"
    },
    {
      q: "Perché non si possono dare a `request_review` e `approve` implementazioni di default nel trait `State` che restituiscono `self` (per eliminare la duplicazione)?",
      options: [
        "Perché i trait non possono avere implementazioni di default",
        "Perché, usando `State` come trait object, il trait non conosce il `self` concreto e quindi il tipo di ritorno non è noto a compile time: è una regola di dyn compatibility",
        "Perché `self` non può essere restituito da un metodo",
        "Perché creerebbe un ciclo di riferimenti"
      ],
      answer: 1,
      explain: "Il libro cita questo caso come esempio delle regole di dyn compatibility. Resta quindi della logica duplicata, così come in `request_review` e `approve` di `Post` (che si potrebbero ridurre con una macro).",
      section: "18.3"
    },
    {
      q: "Nella versione in cui gli stati sono tipi (`DraftPost`, `PendingReviewPost`, `Post`), cosa succede chiamando `content()` su un `DraftPost`?",
      options: [
        "Restituisce una stringa vuota",
        "Va in panic",
        "Errore di compilazione: `DraftPost` non ha un metodo `content`",
        "Restituisce il testo della bozza"
      ],
      answer: 2,
      explain: "Le bozze non hanno proprio il metodo `content`: mostrare per sbaglio il contenuto di un post non pubblicato diventa impossibile, perché il codice non compila. L'unico modo di ottenere un `Post` è `approve` su un `PendingReviewPost`.",
      section: "18.3"
    },
    {
      q: "Qual è il principale trade-off della versione «stati come tipi» rispetto al pattern State OOP?",
      options: [
        "È più lenta per via del dynamic dispatch",
        "Le transizioni non sono più completamente incapsulate in `Post` (il chiamante deve riassegnare con `let post = ...`), ma gli stati invalidi diventano errori di compilazione",
        "Non permette più di aggiungere testo ai post",
        "Richiede codice `unsafe`"
      ],
      answer: 1,
      explain: "`request_review(self)` e `approve(self)` consumano il valore e ne restituiscono uno di tipo diverso, quindi `main` usa lo shadowing. Si perde un po' di incapsulamento rispetto al pattern originale, ma si guadagna la garanzia a compile time.",
      section: "18.3"
    },
    {
      q: "Quale svantaggio del pattern State (versione con trait object) cita il libro riguardo all'aggiunta di un nuovo stato `Scheduled` tra `PendingReview` e `Published`?",
      options: [
        "Bisogna riscrivere tutti i metodi di `Post`",
        "Gli stati sono accoppiati: bisogna modificare `PendingReview` perché transiti verso `Scheduled`",
        "Non è possibile aggiungere stati dopo la compilazione della libreria",
        "Bisogna aggiungere un `match` in ogni metodo"
      ],
      answer: 1,
      explain: "Poiché sono gli stati a implementare le transizioni, alcuni stati dipendono da altri. Il vantaggio rimane che `Post` non cambia; aggiungere `match` ovunque sarebbe invece lo svantaggio della soluzione con enum.",
      section: "18.3"
    }
  ]
});
