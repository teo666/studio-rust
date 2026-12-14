(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch08",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Le **collezioni** della libreria standard contengono più valori e, a differenza di array e tuple, memorizzano i dati nello **heap**: la quantità non deve essere nota a compile time e può crescere o diminuire durante l'esecuzione. Il capitolo approfondisce le tre più usate: `Vec<T>` (lista di valori dello stesso tipo, contigui in memoria), `String` (testo UTF-8, con tutte le sue complicazioni) e `HashMap<K, V>` (associa valori a chiavi). Ogni collezione ha capacità e costi diversi: scegliere quella giusta è un'abilità che si sviluppa col tempo.",
  sections: [
    {
      id: "8.1",
      title: "Memorizzare liste di valori con i vettori",
      blocks: [
        { type: "p", text: "`Vec<T>`, il **vettore**, memorizza più valori in un'unica struttura che li mette **uno accanto all'altro in memoria**. Può contenere solo valori **dello stesso tipo**. È utile per liste di elementi: le righe di un file, i prezzi in un carrello." },
        { type: "p", text: "**Creare un vettore.** `Vec::new()` crea un vettore vuoto. Poiché non contiene valori, Rust non sa che tipo di elementi vuoi memorizzare: serve un'annotazione. `Vec<T>` è implementato con i **generics** (capitolo 10) e può contenere qualunque tipo, specificato tra parentesi angolari. Più spesso si parte da valori iniziali con la macro **`vec!`**, e Rust deduce il tipo da solo." },
        { type: "code", code: `fn main() {
    let v: Vec<i32> = Vec::new(); // annotazione necessaria: nessun valore da cui dedurre il tipo
    let w = vec![1, 2, 3];        // Vec<i32>: i32 è il tipo intero di default

    let mut u = Vec::new();       // il tipo verrà dedotto dai push
    u.push(5);
    u.push(6);
    u.push(7);
    u.push(8);

    println!("{v:?} {w:?} {u:?}");
}`, caption: "Vec::new, vec! e push", runnable: true },
        { type: "tip", text: "Per aggiungere elementi con `push` il vettore deve essere `mut`, come per qualunque variabile che cambia valore. Nell'ultimo caso Rust deduce `Vec<i32>` dai numeri inseriti, quindi l'annotazione non serve." },
        { type: "p", text: "**Leggere gli elementi.** Ci sono due modi: l'**indicizzazione** con `&v[indice]`, che restituisce un riferimento all'elemento, e il metodo **`get`**, che restituisce un `Option<&T>` da gestire ad esempio con `match`. Gli indici partono da zero." },
        { type: "code", code: `fn main() {
    let v = vec![1, 2, 3, 4, 5];

    let third: &i32 = &v[2];
    println!("The third element is {third}");

    let third: Option<&i32> = v.get(2);
    match third {
        Some(third) => println!("The third element is {third}"),
        None => println!("There is no third element."),
    }
}`, caption: "Indicizzazione e get", runnable: true },
        { type: "p", text: "Perché due modi? Per scegliere cosa succede con un **indice fuori dai limiti**. Con `&v[100]` su un vettore di 5 elementi il programma va in **panic**: è la scelta giusta quando un accesso oltre la fine deve far terminare il programma. Con `v.get(100)` ottieni `None` senza panic: è la scelta giusta quando un indice non valido può capitare normalmente, per esempio se l'indice viene da un utente che può sbagliare a digitare; puoi dirgli quanti elementi ci sono e fargli riprovare." },
        { type: "code", code: `fn main() {
    let v = vec![1, 2, 3, 4, 5];

    let does_not_exist = v.get(100); // None
    let does_not_exist = &v[100];    // panic a runtime!
}`, caption: "Compila, ma va in panic alla seconda riga" },
        { type: "p", text: "**Riferimenti e borrow checker.** Quando hai un riferimento valido a un elemento, il borrow checker applica le regole del capitolo 4: non si possono avere riferimenti mutabili e immutabili nello stesso scope." },
        { type: "code", code: `fn main() {
    let mut v = vec![1, 2, 3, 4, 5];

    let first = &v[0];

    v.push(6);

    println!("The first element is: {first}");
}`, compileError: true, caption: "NON compila: error[E0502]: cannot borrow `v` as mutable because it is also borrowed as immutable" },
        { type: "warn", text: "Sembra strano: perché un riferimento al primo elemento dovrebbe preoccuparsi di un'aggiunta in fondo? Perché i vettori tengono i valori **contigui**: se non c'è spazio, `push` può **allocare nuova memoria e copiare** lì gli elementi, e il riferimento `first` punterebbe a memoria deallocata. Le regole di borrowing impediscono questa situazione." },
        { type: "p", text: "**Iterare sui valori.** Per scorrere tutti gli elementi si usa un ciclo `for` invece degli indici. Con `&v` si ottengono riferimenti immutabili; con `&mut v` riferimenti mutabili, e per modificare il valore puntato bisogna **dereferenziarlo** con `*` prima di usare `+=` (il dereferenziamento è approfondito nel capitolo 15)." },
        { type: "code", code: `fn main() {
    let v = vec![100, 32, 57];
    for i in &v {
        println!("{i}");
    }

    let mut w = vec![100, 32, 57];
    for i in &mut w {
        *i += 50;
    }
    println!("{w:?}"); // [150, 82, 107]
}`, caption: "Iterazione immutabile e mutabile", runnable: true },
        { type: "tip", text: "Iterare è sicuro grazie al borrow checker: se nel corpo del `for` provassi a inserire o rimuovere elementi dal vettore, otterresti un errore simile a quello di prima, perché il riferimento tenuto dal ciclo impedisce la modifica simultanea dell'intero vettore." },
        { type: "p", text: "**Usare un enum per memorizzare più tipi.** Un vettore contiene un solo tipo, ma le varianti di un enum sono tutte dello stesso tipo (l'enum). Quindi, per una riga di foglio di calcolo con interi, float e stringhe, si definisce un enum e si crea un vettore di quell'enum:" },
        { type: "code", code: `enum SpreadsheetCell {
    Int(i32),
    Float(f64),
    Text(String),
}

fn main() {
    let row = vec![
        SpreadsheetCell::Int(3),
        SpreadsheetCell::Text(String::from("blue")),
        SpreadsheetCell::Float(10.12),
    ];

    for cell in &row {
        match cell {
            SpreadsheetCell::Int(i) => println!("intero: {i}"),
            SpreadsheetCell::Float(f) => println!("float: {f}"),
            SpreadsheetCell::Text(s) => println!("testo: {s}"),
        }
    }
}`, caption: "Un Vec di enum per tipi diversi", runnable: true },
        { type: "p", text: "Rust deve conoscere a compile time i tipi nel vettore per sapere quanta memoria heap serve per ogni elemento, e bisogna essere espliciti su quali tipi sono ammessi: altrimenti alcune operazioni sugli elementi potrebbero fallire. Con enum + `match` Rust garantisce a compile time che ogni caso sia gestito. Se l'insieme dei tipi non è noto in anticipo, l'enum non basta: si usa un **trait object** (capitolo 18)." },
        { type: "tip", text: "`Vec<T>` ha moltissimi metodi utili: consulta la documentazione API. Ad esempio, oltre a `push`, `pop` rimuove e restituisce l'ultimo elemento (come `Option<T>`)." },
        { type: "p", text: "**Eliminare un vettore elimina i suoi elementi.** Come ogni struct, un vettore viene liberato quando esce dallo scope, e insieme a lui viene eliminato tutto il suo contenuto. Il borrow checker garantisce che i riferimenti agli elementi siano usati solo finché il vettore è valido." },
        { type: "code", code: `fn main() {
    {
        let v = vec![1, 2, 3, 4];
        // lavoro con v
    } // <- v esce dallo scope e viene liberato qui, insieme ai suoi elementi
}`, caption: "Drop di un vettore", runnable: true }
      ]
    },
    {
      id: "8.2",
      title: "Memorizzare testo UTF-8 con le String",
      blocks: [
        { type: "p", text: "Chi è nuovo a Rust si blocca spesso sulle stringhe per tre motivi insieme: Rust tende a esporre i possibili errori, le stringhe sono strutture dati più complicate di quanto si pensi, e c'è **UTF-8**. Se ne parla tra le collezioni perché una stringa è implementata come **una collezione di byte** più alcuni metodi utili quando quei byte vengono interpretati come testo." },
        { type: "p", text: "**Cos'è una «stringa».** Nel linguaggio core c'è un solo tipo stringa: la string slice `str`, di solito vista nella forma presa in prestito `&str` (riferimento a dati UTF-8 memorizzati altrove; i letterali stringa stanno nel binario del programma e sono slice). Il tipo `String` è fornito dalla **libreria standard**: una stringa **espandibile, mutabile, posseduta, codificata in UTF-8**. Quando si dice «stringhe» in Rust si può intendere sia `String` sia `&str`; entrambe sono UTF-8." },
        { type: "p", text: "**Creare una String.** `String` è in realtà un **wrapper attorno a un vettore di byte** con garanzie, restrizioni e capacità extra, quindi molte operazioni di `Vec<T>` esistono anche qui, come `new`. Per partire da un contenuto iniziale si usa `to_string` (disponibile su ogni tipo che implementa il trait `Display`, come i letterali) oppure `String::from`: fanno la stessa cosa, la scelta è di stile." },
        { type: "code", code: `fn main() {
    let mut s = String::new();
    s.push_str("vuota all'inizio");

    let data = "initial contents";
    let s1 = data.to_string();
    let s2 = "initial contents".to_string(); // funziona anche direttamente sul letterale
    let s3 = String::from("initial contents");

    // Qualsiasi testo UTF-8 valido va bene
    let hello = String::from("Здравствуйте");
    let hello2 = String::from("こんにちは");

    println!("{s} | {s1} | {s2} | {s3} | {hello} | {hello2}");
}`, caption: "String::new, to_string, String::from", runnable: true },
        { type: "p", text: "**Aggiornare una String: push_str e push.** Una `String` può crescere come un `Vec<T>`. `push_str` aggiunge una **string slice** e prende un `&str` proprio per **non** prendere l'ownership del parametro: dopo averlo aggiunto puoi ancora usarlo. `push` aggiunge **un singolo carattere** (`char`)." },
        { type: "code", code: `fn main() {
    let mut s1 = String::from("foo");
    let s2 = "bar";
    s1.push_str(s2);
    println!("s1 is {s1}, s2 is {s2}"); // s2 è ancora valido

    let mut s = String::from("lo");
    s.push('l');
    println!("{s}"); // lol
}`, caption: "push_str con un &str, push con un char", runnable: true },
        { type: "p", text: "**Concatenare con + o format!.** L'operatore `+` usa il metodo `add`, la cui firma (con i tipi concreti) è all'incirca `fn add(self, s: &str) -> String`. Da qui derivano due conseguenze importanti:" },
        { type: "list", items: [
          "Il secondo operando è un **`&str`**: si può aggiungere solo una slice a una `String`, non due `String`. Si scrive `&s2`, che è un `&String`, ma il compilatore lo **converte** in `&str` con la **deref coercion** (`&s2` diventa `&s2[..]`, capitolo 15). `s2` resta valido.",
          "`add` prende **`self` per valore**: `s1` viene **spostato** nella chiamata e non è più utilizzabile. `let s3 = s1 + &s2;` non copia entrambe le stringhe: prende l'ownership di `s1`, vi aggiunge una copia del contenuto di `s2` e restituisce l'ownership del risultato, che è più efficiente."
        ] },
        { type: "code", code: `fn main() {
    let s1 = String::from("Hello, ");
    let s2 = String::from("world!");
    let s3 = s1 + &s2; // s1 è stato spostato qui e non si può più usare
    println!("{s3} {s2}");

    let t1 = String::from("tic");
    let t2 = String::from("tac");
    let t3 = String::from("toe");
    let s = t1 + "-" + &t2 + "-" + &t3; // poco leggibile
    println!("{s}");

    let u1 = String::from("tic");
    let u2 = String::from("tac");
    let u3 = String::from("toe");
    let s = format!("{u1}-{u2}-{u3}"); // molto più chiaro, e non prende ownership
    println!("{s} (u1 è ancora valido: {u1})");
}`, caption: "+ sposta l'operando sinistro; format! usa riferimenti", runnable: true },
        { type: "tip", text: "`format!` funziona come `println!` ma invece di stampare **restituisce una `String`**. È più leggibile per combinazioni complesse e, usando riferimenti, non prende l'ownership di nessun parametro." },
        { type: "p", text: "**Indicizzare le String.** In molti linguaggi `s[0]` restituisce un carattere. In Rust non compila:" },
        { type: "code", code: `fn main() {
    let s1 = String::from("hi");
    let h = s1[0];
}`, compileError: true, caption: "NON compila: error[E0277]: the type `str` cannot be indexed by `{integer}`" },
        { type: "p", text: "**Rappresentazione interna.** Una `String` è un wrapper su un `Vec<u8>`. `String::from(\"Hola\")` ha `len` 4: ogni lettera occupa 1 byte in UTF-8. Ma `String::from(\"Здравствуйте\")` (che inizia con la Ze cirillica maiuscola, non col numero 3) ha lunghezza **24**, non 12: ogni valore scalare Unicode di quella stringa occupa 2 byte. Quindi un indice nei byte non corrisponde sempre a un valore scalare Unicode valido: il primo byte di `З` è 208 e il secondo 151, e 208 da solo non è un carattere. Anche con lettere latine, `&\"hi\"[0]` restituirebbe 104, non `h`. Per evitare di restituire valori inattesi e causare bug non immediatamente visibili, Rust **non compila** questo codice." },
        { type: "code", code: `fn main() {
    println!("{}", String::from("Hola").len());         // 4
    println!("{}", String::from("Здравствуйте").len()); // 24
    println!("{}", "Здравствуйте".chars().count());     // 12
}`, caption: "len() conta i byte, non i caratteri", runnable: true },
        { type: "p", text: "**Byte, valori scalari e grapheme cluster.** Dal punto di vista di Rust ci sono tre modi rilevanti di guardare una stringa. La parola hindi «नमस्ते» (scrittura devanagari) è:" },
        { type: "table", head: ["Vista", "Risultato per «नमस्ते»"], rows: [
          ["Byte (`u8`)", "18 byte: `[224, 164, 168, 224, 164, 174, …]`"],
          ["Valori scalari Unicode (`char`)", "6 char: `['न', 'म', 'स', '्', 'त', 'े']`; il 4° e il 6° sono segni diacritici, non lettere"],
          ["Grapheme cluster", "4 «lettere» come le intende una persona: `[\"न\", \"म\", \"स्\", \"ते\"]`"]
        ] },
        { type: "p", text: "Rust offre modi diversi di interpretare i dati grezzi, così ogni programma sceglie quello che gli serve qualunque sia la lingua. C'è anche un ultimo motivo per cui non si può indicizzare una `String`: ci si aspetta che l'indicizzazione richieda **tempo costante (O(1))**, ma con una `String` Rust dovrebbe scorrere il contenuto dall'inizio per contare i caratteri validi." },
        { type: "p", text: "**Slicing delle stringhe.** Non è chiaro cosa dovrebbe restituire `s[i]` (un byte? un char? un grapheme? una slice?), quindi Rust chiede di essere più specifici: con un **range** tra `[]` ottieni una `&str` con quei **byte**." },
        { type: "code", code: `fn main() {
    let hello = "Здравствуйте";
    let s = &hello[0..4]; // i primi 4 byte = 2 caratteri da 2 byte ciascuno
    println!("{s}");      // Зд
}`, caption: "Slice con un range di byte", runnable: true },
        { type: "warn", text: "Se il range taglia un carattere a metà, ad esempio `&hello[0..1]`, il programma va in **panic a runtime**: `end byte index 1 is not a char boundary; it is inside 'З' (bytes 0..2 of string)`. Crea slice di stringhe con i range solo con molta cautela." },
        { type: "p", text: "**Iterare sulle stringhe.** Il modo migliore è essere espliciti: `chars()` per i valori scalari Unicode, `bytes()` per i byte grezzi. Ottenere i grapheme cluster è complesso e la libreria standard non lo offre: esistono crate su crates.io." },
        { type: "code", code: `fn main() {
    for c in "Зд".chars() {
        println!("{c}"); // З poi д
    }
    for b in "Зд".bytes() {
        println!("{b}"); // 208, 151, 208, 180
    }
}`, caption: "chars() e bytes()", runnable: true },
        { type: "tip", text: "Le stringhe sono complicate, e Rust ha scelto di rendere la gestione corretta dei dati `String` il comportamento di default: più ragionamento all'inizio, ma niente bug con caratteri non ASCII più avanti. La libreria standard offre molti metodi su `String` e `&str`, ad esempio `contains` per cercare e `replace` per sostituire parti di una stringa." }
      ]
    },
    {
      id: "8.3",
      title: "Memorizzare chiavi con valori associati nelle hash map",
      blocks: [
        { type: "p", text: "`HashMap<K, V>` memorizza un'associazione da chiavi di tipo `K` a valori di tipo `V` tramite una **funzione di hash**, che decide come disporre chiavi e valori in memoria. In altri linguaggi si chiama hash, map, object, hash table, dizionario, array associativo… Serve quando vuoi cercare i dati non con un indice ma con una **chiave di qualunque tipo**: ad esempio il punteggio di ogni squadra a partire dal suo nome." },
        { type: "code", code: `use std::collections::HashMap;

fn main() {
    let mut scores = HashMap::new();

    scores.insert(String::from("Blue"), 10);
    scores.insert(String::from("Yellow"), 50);

    let team_name = String::from("Blue");
    let score = scores.get(&team_name).copied().unwrap_or(0);
    println!("Blue: {score}"); // 10

    let missing = scores.get("Red").copied().unwrap_or(0);
    println!("Red: {missing}"); // 0

    for (key, value) in &scores {
        println!("{key}: {value}"); // ordine arbitrario!
    }
}`, caption: "Creare, leggere e iterare una HashMap", runnable: true },
        { type: "list", items: [
          "`HashMap` va importata con `use std::collections::HashMap;`: delle tre collezioni è la meno usata, quindi **non è nel prelude**. Ha anche meno supporto: ad esempio non c'è una macro integrata per costruirla (come `vec!`).",
          "Come i vettori, salva i dati nello **heap**, ed è **omogenea**: tutte le chiavi hanno lo stesso tipo e tutti i valori lo stesso tipo.",
          "`get` restituisce un **`Option<&V>`** (`None` se la chiave non c'è). Nell'esempio `copied()` trasforma `Option<&i32>` in `Option<i32>` e `unwrap_or(0)` dà 0 se manca la chiave.",
          "Iterando con `for (key, value) in &scores` le coppie arrivano in **ordine arbitrario**."
        ] },
        { type: "p", text: "**Ownership nelle hash map.** Per i tipi che implementano `Copy`, come `i32`, i valori vengono copiati nella mappa. Per i valori posseduti, come `String`, vengono **spostati** e la mappa ne diventa proprietaria." },
        { type: "code", code: `use std::collections::HashMap;

fn main() {
    let field_name = String::from("Favorite color");
    let field_value = String::from("Blue");

    let mut map = HashMap::new();
    map.insert(field_name, field_value);
    // field_name e field_value qui non sono più validi
    println!("{field_name}");
}`, compileError: true, caption: "NON compila: error[E0382]: borrow of moved value: `field_name`" },
        { type: "tip", text: "Se inserisci dei **riferimenti** nella mappa, i valori non vengono spostati, ma devono restare validi almeno quanto la mappa: è un tema di lifetime (capitolo 10)." },
        { type: "p", text: "**Aggiornare una hash map.** Il numero di coppie può crescere, ma **ogni chiave ha un solo valore alla volta** (non il viceversa: Blue e Yellow possono avere entrambe 10). Quando la chiave ha già un valore devi decidere cosa fare: sostituirlo, tenere il vecchio e ignorare il nuovo, oppure combinarli." },
        { type: "code", code: `use std::collections::HashMap;

fn main() {
    // 1) Sovrascrivere: un secondo insert sulla stessa chiave sostituisce il valore
    let mut scores = HashMap::new();
    scores.insert(String::from("Blue"), 10);
    scores.insert(String::from("Blue"), 25);
    println!("{scores:?}"); // {"Blue": 25}

    // 2) Inserire solo se la chiave non c'è: entry + or_insert
    let mut scores = HashMap::new();
    scores.insert(String::from("Blue"), 10);
    scores.entry(String::from("Yellow")).or_insert(50);
    scores.entry(String::from("Blue")).or_insert(50);
    println!("{scores:?}"); // {"Yellow": 50, "Blue": 10} (in un ordine qualsiasi)
}`, caption: "Sovrascrivere vs inserire solo se assente", runnable: true },
        { type: "p", text: "Il metodo **`entry`** prende la chiave da controllare e restituisce un enum **`Entry`**, che rappresenta un valore che potrebbe esistere o no. **`or_insert`** su `Entry` restituisce un **riferimento mutabile** al valore se la chiave esiste; altrimenti inserisce il parametro come nuovo valore e restituisce un riferimento mutabile a quello. È più pulito che scrivere la logica a mano e va più d'accordo con il borrow checker." },
        { type: "code", code: `use std::collections::HashMap;

fn main() {
    let text = "hello world wonderful world";

    let mut map = HashMap::new();

    for word in text.split_whitespace() {
        let count = map.entry(word).or_insert(0);
        *count += 1;
    }

    println!("{map:?}"); // {"world": 2, "hello": 1, "wonderful": 1} (ordine variabile)
}`, caption: "3) Aggiornare in base al valore precedente: contare le parole", runnable: true },
        { type: "p", text: "`split_whitespace` restituisce un iteratore sulle sottoslice di `text` separate da spazi. `or_insert` restituisce un `&mut V`, salvato in `count`; per assegnare al valore bisogna prima **dereferenziarlo** con `*`. Il riferimento mutabile esce dallo scope alla fine di ogni iterazione del `for`, quindi tutte le modifiche rispettano le regole di borrowing." },
        { type: "warn", text: "Errore tipico: scrivere `count += 1` invece di `*count += 1`. `count` è un `&mut i32`, non un `i32`: senza `*` si tenta di sommare un intero a un riferimento e il codice non compila." },
        { type: "p", text: "**Funzioni di hash.** Per default `HashMap` usa **SipHash**, che offre resistenza ad attacchi denial-of-service (DoS) basati sulle hash table. Non è l'algoritmo più veloce, ma il compromesso a favore della sicurezza ne vale la pena. Se il profiling mostra che è troppo lento, puoi specificare un altro **hasher**: un tipo che implementa il trait `BuildHasher` (i trait sono nel capitolo 10). Non serve scriverlo da zero: su crates.io ci sono librerie con hasher per molti algoritmi comuni." }
      ]
    }
  ],
  keyPoints: [
    "Le collezioni salvano i dati nello heap: la dimensione può cambiare a runtime.",
    "`Vec<T>` contiene valori dello stesso tipo contigui in memoria; si crea con `Vec::new()` (spesso con annotazione) o `vec![...]`, e serve `mut` per `push`.",
    "`&v[i]` va in panic se l'indice è fuori dai limiti; `v.get(i)` restituisce `Option<&T>`.",
    "Non si può fare `push` mentre si tiene un riferimento a un elemento: la riallocazione renderebbe il riferimento non valido (E0502).",
    "`for x in &v` per leggere, `for x in &mut v { *x += 1 }` per modificare; per più tipi in un Vec si usa un enum.",
    "`String` è un wrapper su `Vec<u8>` UTF-8, posseduto e mutabile; `&str` è una slice presa in prestito. `String::from` e `to_string` sono equivalenti.",
    "`push_str(&str)` non prende ownership; `push(char)` aggiunge un carattere.",
    "`s1 + &s2` sposta `s1` (add prende `self`) e usa la deref coercion per `&String` → `&str`; `format!` è più leggibile e non prende ownership.",
    "Le `String` non si indicizzano con un intero: `len()` conta byte, un carattere può occupare più byte, e l'indicizzazione non sarebbe O(1).",
    "Lo slicing `&s[a..b]` lavora sui byte e va in panic se taglia un carattere; per iterare usa `chars()` o `bytes()`.",
    "`HashMap` va importata da `std::collections`, è omogenea, `get` restituisce `Option<&V>` e l'iterazione ha ordine arbitrario.",
    "`insert` sposta le `String` nella mappa e sovrascrive i valori esistenti; `entry(k).or_insert(v)` inserisce solo se assente e restituisce `&mut V`.",
    "La funzione di hash di default è SipHash (sicura contro DoS); si può cambiare con un altro hasher (`BuildHasher`)."
  ],
  exercises: [
    {
      title: "Mediana e moda",
      text: "Data una lista di interi, usa un vettore e restituisci la **mediana** (dopo averla ordinata, il valore in posizione centrale) e la **moda** (il valore che compare più spesso; una hash map aiuta). Scrivi due funzioni `fn median(v: &[i32]) -> Option<f64>` e `fn mode(v: &[i32]) -> Option<i32>` e gestisci il caso di lista vuota.",
      hint: "Clona e ordina con `sort()`; per la moda conta le occorrenze con `*map.entry(x).or_insert(0) += 1` e poi cerca la coppia con il conteggio massimo."
    },
    {
      title: "Pig Latin",
      text: "Converti delle stringhe in Pig Latin: la prima consonante di ogni parola viene spostata in fondo e si aggiunge «ay», quindi `first` diventa `irst-fay`. Le parole che iniziano con una vocale ricevono invece «hay» in fondo (`apple` → `apple-hay`). Tieni conto dei dettagli della codifica UTF-8!",
      hint: "Usa `chars()` per prendere il primo carattere invece di indicizzare con `[0]`, e `format!` per costruire il risultato."
    },
    {
      title: "Dipendenti per reparto",
      text: "Con una hash map e dei vettori crea un'interfaccia testuale che permetta di aggiungere dipendenti a un reparto, con comandi come «Add Sally to Engineering» o «Add Amir to Sales». Poi permetti di ottenere l'elenco delle persone di un reparto, oppure di tutta l'azienda per reparto, in ordine alfabetico.",
      hint: "Un tipo comodo è `HashMap<String, Vec<String>>`; per aggiungere usa `map.entry(reparto).or_insert_with(Vec::new).push(nome)` o `or_insert(Vec::new())`. Per leggere i comandi riusa `std::io::stdin().read_line` come nel capitolo 2."
    },
    {
      title: "Esplora i byte",
      text: "Scrivi un programma che, data una parola (prova «Hola», «Здравствуйте», «नमस्ते», «café»), stampa `len()`, il numero di `chars()`, l'elenco dei byte e l'elenco dei char. Poi prova `&parola[0..1]` su ciascuna e osserva quali vanno in panic.",
      hint: "Il panic arriva quando il range non termina su un confine di carattere."
    }
  ],
  quiz: [
    {
      q: "Dove memorizzano i loro dati le collezioni come `Vec`, `String` e `HashMap`?",
      options: [
        "Sullo stack, come array e tuple",
        "Nello heap, quindi la quantità di dati non deve essere nota a compile time",
        "Nel binario del programma",
        "In un file temporaneo"
      ],
      answer: 1,
      explain: "A differenza di array e tuple, i dati a cui puntano le collezioni stanno nello heap e possono crescere o diminuire durante l'esecuzione.",
      section: "8.1"
    },
    {
      q: "Perché `let v = Vec::new();` da solo (senza altri usi di `v`) dà errore, mentre `let v = vec![1, 2, 3];` no?",
      options: [
        "Perché `Vec::new` è deprecato",
        "Perché senza valori Rust non può dedurre il tipo degli elementi: serve un'annotazione come `Vec<i32>`",
        "Perché `vec!` crea un array, non un vettore",
        "Perché manca `mut`"
      ],
      answer: 1,
      explain: "`Vec<T>` è generico: con dei valori iniziali (o dei `push` successivi) Rust deduce `T`, ma da un vettore vuoto mai usato non può. `vec!` crea un vero `Vec<i32>` (i32 è il tipo intero di default).",
      section: "8.1"
    },
    {
      q: "Cosa succede con `v.get(100)` e `&v[100]` su un vettore di 5 elementi?",
      options: [
        "Entrambi vanno in panic",
        "Entrambi restituiscono `None`",
        "`get` restituisce `None`; l'indicizzazione con `[]` va in panic",
        "`get` va in panic; `[]` restituisce `None`"
      ],
      answer: 2,
      explain: "`get` restituisce un `Option<&T>`, utile quando un indice non valido può capitare normalmente (es. input utente). `[]` va in panic: utile quando un accesso oltre la fine deve terminare il programma.",
      section: "8.1"
    },
    {
      q: "Perché questo codice non compila?",
      code: "let mut v = vec![1, 2, 3, 4, 5];\nlet first = &v[0];\nv.push(6);\nprintln!(\"The first element is: {first}\");",
      options: [
        "Perché `push` non esiste sui vettori",
        "Perché `push` richiede un prestito mutabile mentre `first` (prestito immutabile) è ancora usato: il vettore potrebbe riallocarsi e `first` punterebbe a memoria liberata",
        "Perché gli indici partono da 1",
        "Perché `first` dovrebbe essere `mut`"
      ],
      answer: 1,
      explain: "È l'errore E0502. I vettori tengono gli elementi contigui: se non c'è spazio, `push` alloca nuova memoria e copia gli elementi, invalidando i riferimenti esistenti. Le regole di borrowing lo impediscono a compile time.",
      section: "8.1"
    },
    {
      q: "Cosa contiene `v` alla fine?",
      code: "let mut v = vec![100, 32, 57];\nfor i in &mut v {\n    *i += 50;\n}",
      options: ["`[100, 32, 57]`", "`[150, 82, 107]`", "Non compila: manca `*`", "Non compila: non si può modificare durante l'iterazione"],
      answer: 1,
      explain: "Con `&mut v` si ottengono riferimenti mutabili a ciascun elemento; `*i` dereferenzia il riferimento per modificare il valore. Modificare gli elementi è lecito; vietato sarebbe aggiungere o rimuovere elementi dal vettore nel ciclo.",
      section: "8.1"
    },
    {
      q: "Come si memorizzano in un unico `Vec` valori di tipi diversi (intero, float, stringa) noti in anticipo?",
      options: [
        "Non si può in nessun modo",
        "Si usa `Vec<any>`",
        "Si definisce un enum con una variante per tipo e si crea un `Vec` di quell'enum",
        "Si usano tre vettori annidati"
      ],
      answer: 2,
      explain: "Le varianti di un enum sono tutte dello stesso tipo, quindi un `Vec<SpreadsheetCell>` può contenere `Int`, `Float` e `Text`, e con `match` Rust verifica che ogni caso sia gestito. Se i tipi non sono noti in anticipo si usano i trait object (capitolo 18).",
      section: "8.1"
    },
    {
      q: "Cosa succede quando un `Vec<String>` esce dallo scope?",
      options: [
        "Viene liberato il vettore ma le String restano in memoria",
        "Viene liberato il vettore e vengono eliminati anche tutti i suoi elementi",
        "Niente: bisogna chiamare `free`",
        "Le String vengono spostate nello scope esterno"
      ],
      answer: 1,
      explain: "Come ogni struct, il vettore viene liberato all'uscita dallo scope, e con lui tutto il suo contenuto. Il borrow checker assicura che nessun riferimento agli elementi sopravviva al vettore.",
      section: "8.1"
    },
    {
      q: "Quale descrizione del tipo `String` è corretta?",
      options: [
        "È il tipo stringa del linguaggio core, immutabile",
        "È fornito dalla libreria standard: espandibile, mutabile, posseduto, codificato UTF-8 (un wrapper su un `Vec<u8>`)",
        "È un alias di `&str`",
        "Memorizza ogni carattere in 4 byte"
      ],
      answer: 1,
      explain: "Nel core c'è solo `str` (di solito come `&str`, presa in prestito). `String` viene dalla libreria standard, possiede i suoi dati e li memorizza come byte UTF-8 in un vettore.",
      section: "8.2"
    },
    {
      q: "Dopo questo codice, quali variabili sono ancora utilizzabili?",
      code: "let s1 = String::from(\"Hello, \");\nlet s2 = String::from(\"world!\");\nlet s3 = s1 + &s2;",
      options: [
        "Tutte e tre",
        "Solo `s3`",
        "`s2` e `s3`; `s1` è stato spostato",
        "`s1` e `s3`; `s2` è stato spostato"
      ],
      answer: 2,
      explain: "`+` chiama `add(self, s: &str)`: prende `s1` per valore (lo sposta) e `s2` per riferimento. `&s2` è un `&String` che viene convertito in `&str` dalla deref coercion.",
      section: "8.2"
    },
    {
      q: "Perché `s1 + &s2` compila anche se `add` vuole un `&str` e `&s2` è un `&String`?",
      options: [
        "Perché `String` e `&str` sono lo stesso tipo",
        "Grazie alla deref coercion: il compilatore trasforma `&s2` in `&s2[..]`",
        "Perché `+` clona automaticamente `s2`",
        "Non compila: bisogna scrivere `s2.as_str()`"
      ],
      answer: 1,
      explain: "Il compilatore può forzare (coerce) un `&String` in un `&str` tramite la deref coercion, approfondita nel capitolo 15. Per questo il secondo operando si scrive con `&`.",
      section: "8.2"
    },
    {
      q: "Perché per concatenare molte stringhe conviene `format!(\"{s1}-{s2}-{s3}\")` invece di `s1 + \"-\" + &s2 + \"-\" + &s3`?",
      options: [
        "Perché `+` non può concatenare più di due stringhe",
        "Perché è più leggibile e non prende l'ownership di nessun parametro",
        "Perché `format!` stampa direttamente a schermo",
        "Perché `+` funziona solo con `&str`"
      ],
      answer: 1,
      explain: "`format!` è come `println!` ma restituisce una `String`; usa riferimenti, quindi `s1`, `s2` e `s3` restano validi. Con la catena di `+` invece `s1` viene spostato e il codice è più difficile da leggere.",
      section: "8.2"
    },
    {
      q: "Quale differenza c'è tra `push_str` e `push` su una `String`?",
      options: [
        "`push_str` aggiunge una string slice (`&str`) senza prenderne l'ownership; `push` aggiunge un singolo `char`",
        "`push_str` prende l'ownership di una `String`; `push` di un `&str`",
        "Sono identici",
        "`push` aggiunge all'inizio, `push_str` alla fine"
      ],
      answer: 0,
      explain: "`push_str` accetta `&str` proprio per non prendere l'ownership: dopo `s1.push_str(s2)` si può ancora usare `s2`. `push('l')` aggiunge un carattere.",
      section: "8.2"
    },
    {
      q: "Quanto vale `String::from(\"Здравствуйте\").len()`?",
      options: ["12", "24", "48", "Non compila"],
      answer: 1,
      explain: "`len()` restituisce il numero di byte. Ognuno dei 12 caratteri cirillici occupa 2 byte in UTF-8, quindi 24. Per contare i valori scalari Unicode si userebbe `.chars().count()`.",
      section: "8.2"
    },
    {
      q: "Per quali motivi Rust non permette `s[0]` su una `String`? (più risposte)",
      options: [
        "Un indice nei byte non corrisponde sempre a un carattere valido (un carattere può occupare più byte)",
        "Non è chiaro se restituire un byte, un char, un grapheme cluster o una slice",
        "L'indicizzazione dovrebbe essere O(1), ma con UTF-8 bisognerebbe scorrere la stringa dall'inizio",
        "Perché le String sono immutabili"
      ],
      answer: [0, 1, 2],
      multi: true,
      explain: "Tutti e tre sono motivi citati dal libro: evitare di restituire valori inattesi (es. 208 invece di `З`, o 104 invece di `h`), ambiguità del tipo restituito, e garanzia di tempo costante. Le `String` invece sono mutabili.",
      section: "8.2"
    },
    {
      q: "Cosa succede eseguendo questo codice?",
      code: "let hello = \"Здравствуйте\";\nlet s = &hello[0..1];",
      options: [
        "`s` vale `З`",
        "`s` vale il byte 208",
        "Panic a runtime: il byte 1 non è un confine di carattere",
        "Errore di compilazione"
      ],
      answer: 2,
      explain: "Lo slicing con range lavora sui byte; `З` occupa i byte 0..2, quindi `0..1` lo taglia a metà. Compila, ma a runtime va in panic con «byte index 1 is not a char boundary». Con `&hello[0..4]` si otterrebbe `Зд`.",
      section: "8.2"
    },
    {
      q: "Cosa stampa `for c in \"Зд\".bytes() { println!(\"{c}\"); }`?",
      options: [
        "`З` e `д`",
        "Quattro numeri: 208, 151, 208, 180",
        "Due numeri",
        "Non compila"
      ],
      answer: 1,
      explain: "`bytes()` restituisce i byte grezzi: 2 per ciascun carattere cirillico. Per ottenere `З` e `д` si usa `chars()`. I grapheme cluster non sono forniti dalla libreria standard.",
      section: "8.2"
    },
    {
      q: "Perché serve `use std::collections::HashMap;` mentre `Vec` e `String` sono disponibili subito?",
      options: [
        "Perché HashMap è un crate esterno da aggiungere al Cargo.toml",
        "Perché HashMap è la meno usata delle tre e non è inclusa nel prelude",
        "Perché HashMap è sperimentale",
        "Non serve: HashMap è nel prelude"
      ],
      answer: 1,
      explain: "HashMap fa parte della libreria standard ma non del prelude, quindi va portata nello scope. Ha anche meno supporto: per esempio non esiste una macro integrata come `vec!` per costruirla.",
      section: "8.3"
    },
    {
      q: "Che tipo restituisce `scores.get(&team_name)` su una `HashMap<String, i32>`?",
      options: ["`i32`", "`&i32`", "`Option<&i32>`", "`Result<i32, String>`"],
      answer: 2,
      explain: "`get` restituisce `Option<&V>`: `None` se la chiave non c'è. Nel libro `.copied()` lo trasforma in `Option<i32>` e `.unwrap_or(0)` fornisce 0 come default.",
      section: "8.3"
    },
    {
      q: "Dopo `map.insert(field_name, field_value);` con due `String`, si può ancora usare `field_name`?",
      options: [
        "Sì, insert copia i valori",
        "No: le String sono state spostate nella mappa, che ora ne è proprietaria",
        "Sì, ma solo in lettura",
        "Dipende dalla funzione di hash"
      ],
      answer: 1,
      explain: "I tipi `Copy` come `i32` vengono copiati, ma i valori posseduti come `String` vengono spostati. Usare `field_name` dopo dà l'errore «borrow of moved value». Inserendo riferimenti non ci sarebbe spostamento, ma servirebbero lifetime adeguati.",
      section: "8.3"
    },
    {
      q: "Cosa stampa questo codice?",
      code: "let mut scores = HashMap::new();\nscores.insert(String::from(\"Blue\"), 10);\nscores.entry(String::from(\"Yellow\")).or_insert(50);\nscores.entry(String::from(\"Blue\")).or_insert(50);\nprintln!(\"{:?}\", scores.get(\"Blue\"));",
      options: ["`Some(50)`", "`Some(10)`", "`Some(60)`", "`None`"],
      answer: 1,
      explain: "`entry(k).or_insert(v)` inserisce `v` solo se la chiave non ha già un valore. Blue aveva già 10, quindi resta 10; Yellow invece viene inserita con 50. Un secondo `insert` invece avrebbe sovrascritto.",
      section: "8.3"
    },
    {
      q: "Nel conteggio delle parole, perché si scrive `*count += 1`?",
      code: "for word in text.split_whitespace() {\n    let count = map.entry(word).or_insert(0);\n    *count += 1;\n}",
      options: [
        "Perché `*` moltiplica il valore",
        "Perché `or_insert` restituisce un `&mut V`, e per modificare il valore bisogna dereferenziarlo",
        "Perché `count` è un puntatore raw",
        "Non serve: `count += 1` funziona uguale"
      ],
      answer: 1,
      explain: "`or_insert` restituisce un riferimento mutabile al valore (esistente o appena inserito). Con `*` si accede al valore puntato. Il riferimento esce dallo scope a fine iterazione, quindi le regole di borrowing sono rispettate.",
      section: "8.3"
    },
    {
      q: "Quale funzione di hash usa `HashMap` per default, e perché?",
      options: [
        "MD5, perché è la più veloce",
        "SipHash, che resiste agli attacchi DoS sulle hash table anche se non è la più veloce",
        "Nessuna: le chiavi sono confrontate in ordine",
        "SHA-256, per la crittografia"
      ],
      answer: 1,
      explain: "SipHash è un compromesso a favore della sicurezza. Se il profiling mostra che è troppo lenta si può specificare un altro hasher, cioè un tipo che implementa `BuildHasher`, spesso preso da un crate su crates.io.",
      section: "8.3"
    }
  ]
});
