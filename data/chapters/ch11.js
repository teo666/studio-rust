(window.RUST_CHAPTERS = window.RUST_CHAPTERS || []).push({
  id: "ch11",
  verifiedAgainst: { rust: "1.98.0", edition: "2024", date: "2026-12-09" },
  summary: "Il sistema dei tipi e il borrow checker non possono verificare che il codice faccia **ciò che intendi** (che `add_two` aggiunga 2 e non 10). Per questo Rust integra il supporto ai test automatici: funzioni annotate con `#[test]`, macro di asserzione, `#[should_panic]`, test che restituiscono `Result`, opzioni di `cargo test` per filtrare, ignorare o serializzare i test, e una distinzione chiara tra test di unità (in `src`, con `#[cfg(test)]`) e test di integrazione (nella cartella `tests`).",
  sections: [
    {
      id: "11.1",
      title: "Come scrivere i test",
      blocks: [
        { type: "p", text: "La **correttezza** di un programma è quanto il codice fa ciò che intendiamo. Il sistema dei tipi di Rust se ne fa carico in gran parte, ma non può cogliere tutto: se scrivi `add_two`, il compilatore verifica che tu non passi una `String` o un riferimento non valido, ma non può sapere che il risultato deve essere il parametro **più 2**. Dijkstra osservava che i test possono mostrare la presenza dei bug, non la loro assenza: non è un buon motivo per non testare il più possibile." },
        { type: "p", text: "I test sono funzioni Rust che verificano che il codice non di test funzioni come previsto. Il loro corpo di solito fa tre cose:" },
        { type: "list", items: [
          "**prepara** i dati o lo stato necessari;",
          "**esegue** il codice da testare;",
          "**verifica** (asserisce) che i risultati siano quelli attesi."
        ] },
        { type: "p", text: "**Anatomia di una funzione di test.** Un test è una funzione annotata con l'attributo `#[test]`. Gli **attributi** sono metadati su pezzi di codice Rust (come `derive`, visto nel cap. 5). Con `cargo test`, Rust compila un binario **test runner** che esegue le funzioni annotate e riporta se ognuna passa o fallisce. Creando una libreria con `cargo new adder --lib`, Cargo genera già un modulo di test di esempio:" },
        { type: "code", code: `pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() {
        let result = add(2, 2);
        assert_eq!(result, 4);
    }
}`, caption: "Listing 11-1: src/lib.rs generato da cargo new --lib" },
        { type: "p", text: "L'annotazione `#[test]` è necessaria perché nel modulo `tests` possono esserci anche funzioni di supporto **non** di test (per preparare scenari comuni): bisogna dire esplicitamente quali sono test. `assert_eq!` verifica che `result` sia uguale a 4. Lanciando `cargo test`:" },
        { type: "code", code: `$ cargo test
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished \`test\` profile [unoptimized + debuginfo] target(s) in 0.57s
     Running unittests src/lib.rs (target/debug/deps/adder-01ad14159ff659ab)

running 1 test
test tests::it_works ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

   Doc-tests adder

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s`, caption: "Listing 11-2: output di cargo test" },
        { type: "table", head: ["Voce del riepilogo", "Significato"], rows: [
          ["`passed` / `failed`", "Quanti test sono passati o falliti"],
          ["`ignored`", "Test marcati con `#[ignore]` e quindi non eseguiti (sezione 11.2)"],
          ["`measured`", "Test di benchmark che misurano le prestazioni: al momento disponibili solo in Rust nightly"],
          ["`filtered out`", "Test esclusi perché non corrispondono al filtro passato a `cargo test`"],
          ["`Doc-tests`", "Esempi di codice nella documentazione, compilati ed eseguiti come test (cap. 14)"]
        ] },
        { type: "p", text: "**Quando un test fallisce.** Un test fallisce quando qualcosa nella funzione va in **panic**. Ogni test gira in un **nuovo thread**: quando il thread principale vede che il thread di un test è morto, segna il test come fallito. Aggiungiamo un test che fallisce di proposito:" },
        { type: "code", code: `pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exploration() {
        let result = add(2, 2);
        assert_eq!(result, 4);
    }

    #[test]
    fn another() {
        panic!("Make this test fail");
    }
}`, caption: "Listing 11-3: il secondo test fallisce perché chiama panic!" },
        { type: "code", code: `running 2 tests
test tests::another ... FAILED
test tests::exploration ... ok

failures:

---- tests::another stdout ----
thread 'tests::another' (6019162) panicked at src/lib.rs:17:9:
Make this test fail

failures:
    tests::another

test result: FAILED. 1 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s`, caption: "Listing 11-4 (estratto): dettagli del fallimento ed elenco dei test falliti" },
        { type: "p", text: "Compaiono due nuove sezioni: i **dettagli** di ogni fallimento (messaggio di panic, file e riga) e l'**elenco** dei nomi dei test falliti, utile per rilanciare solo quelli. Il riepilogo finale è `FAILED`." },
        { type: "p", text: "**`assert!`** riceve un'espressione booleana: se è `true` non succede nulla, se è `false` chiama `panic!` e il test fallisce. È perfetto per metodi che restituiscono `bool`, come `can_hold` del capitolo 5:" },
        { type: "code", code: `#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn larger_can_hold_smaller() {
        let larger = Rectangle { width: 8, height: 7 };
        let smaller = Rectangle { width: 5, height: 1 };

        assert!(larger.can_hold(&smaller));
    }

    #[test]
    fn smaller_cannot_hold_larger() {
        let larger = Rectangle { width: 8, height: 7 };
        let smaller = Rectangle { width: 5, height: 1 };

        assert!(!smaller.can_hold(&larger)); // negazione: ci aspettiamo false
    }
}`, caption: "Listing 11-6 e seguente: due test con assert!" },
        { type: "tip", text: "`use super::*;` serve perché `tests` è un modulo **interno** come gli altri, soggetto alle normali regole di visibilità (cap. 7): il glob porta nello scope del modulo di test tutto ciò che è definito nel modulo esterno." },
        { type: "p", text: "Se introduciamo un bug (per esempio `self.width < other.width`), il test `larger_can_hold_smaller` fallisce con `assertion failed: larger.can_hold(&smaller)`: i test hanno catturato il bug. Nota però che `assert!` dice solo che la condizione era falsa, **senza mostrare i valori** che l'hanno resa falsa." },
        { type: "p", text: "**`assert_eq!` e `assert_ne!`.** Confrontano due argomenti per uguaglianza o disuguaglianza e, se l'asserzione fallisce, **stampano entrambi i valori**:" },
        { type: "code", code: `pub fn add_two(a: u64) -> u64 {
    a + 3 // bug: dovrebbe essere a + 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_adds_two() {
        let result = add_two(2);
        assert_eq!(result, 4);
    }
}`, caption: "Listing 11-7 con un bug introdotto" },
        { type: "code", code: `thread 'tests::it_adds_two' (6020955) panicked at src/lib.rs:12:9:
assertion \`left == right\` failed
  left: 5
 right: 4`, caption: "Il messaggio mostra i due valori confrontati" },
        { type: "p", text: "In altri framework i parametri si chiamano `expected` e `actual` e l'ordine conta. In Rust si chiamano **`left` e `right`** e l'ordine tra valore atteso e valore prodotto **non importa**: `assert_eq!(4, result)` darebbe lo stesso identico messaggio di fallimento (assertion `left == right` failed)." },
        { type: "p", text: "`assert_ne!` passa se i valori sono **diversi** e fallisce se sono uguali. È utile quando non sai esattamente quale sarà il valore, ma sai cosa sicuramente **non** deve essere (per esempio una funzione che modifica sempre l'input in un modo che dipende dal giorno della settimana)." },
        { type: "warn", text: "Sotto il cofano `assert_eq!` e `assert_ne!` usano `==` e `!=`, e in caso di fallimento stampano gli argomenti con il formato di debug. Quindi i valori devono implementare **`PartialEq` e `Debug`**. I tipi primitivi e quasi tutti quelli della libreria standard lo fanno; per le tue struct ed enum aggiungi di solito `#[derive(PartialEq, Debug)]`." },
        { type: "p", text: "Le stesse macro funzionano anche fuori dai test, per esempio in `main`:" },
        { type: "code", code: `#[derive(PartialEq, Debug)]
struct Punto {
    x: i32,
    y: i32,
}

fn main() {
    let a = Punto { x: 1, y: 2 };
    let b = Punto { x: 1, y: 2 };
    assert_eq!(a, b); // richiede PartialEq (confronto) e Debug (stampa in caso di errore)
    assert_ne!(a, Punto { x: 0, y: 0 });
    assert!(a.x < a.y, "x dovrebbe essere minore di y, invece x = {} e y = {}", a.x, a.y);
    println!("Tutte le asserzioni sono passate");
}`, caption: "assert!, assert_eq! e assert_ne! con un tipo personalizzato", runnable: true },
        { type: "p", text: "**Messaggi di errore personalizzati.** Tutti e tre (`assert!`, `assert_eq!`, `assert_ne!`) accettano argomenti opzionali dopo quelli obbligatori, che vengono passati a `format!`: puoi scrivere una stringa di formato con segnaposto `{}`. Servono a documentare il significato dell'asserzione e a capire meglio il problema quando fallisce." },
        { type: "code", code: `pub fn greeting(name: &str) -> String {
    String::from("Hello!") // bug: il nome non viene incluso
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greeting_contains_name() {
        let result = greeting("Carol");
        assert!(
            result.contains("Carol"),
            "Greeting did not contain name, value was \`{result}\`"
        );
    }
}`, caption: "Invece di «assertion failed: result.contains(\"Carol\")» vedremo: Greeting did not contain name, value was `Hello!`" },
        { type: "tip", text: "Qui il test controlla solo che l'output **contenga** il nome invece di confrontarlo esattamente: i requisiti del testo di saluto non sono ancora definiti, così il test non va riscritto se «Hello» cambia." },
        { type: "p", text: "**Verificare i panic con `should_panic`.** Oltre ai valori restituiti, è importante verificare che il codice gestisca le condizioni d'errore come previsto. Il tipo `Guess` del capitolo 9 deve andare in panic con valori fuori da 1..=100. L'attributo `#[should_panic]`, messo dopo `#[test]`, fa **passare** il test se il codice va in panic e **fallire** se non ci va:" },
        { type: "code", code: `pub struct Guess {
    value: i32,
}

impl Guess {
    pub fn new(value: i32) -> Guess {
        if value < 1 || value > 100 {
            panic!("Guess value must be between 1 and 100, got {value}.");
        }

        Guess { value }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic]
    fn greater_than_100() {
        Guess::new(200);
    }
}`, caption: "Listing 11-8: l'output mostra test tests::greater_than_100 - should panic ... ok" },
        { type: "p", text: "Se togliamo il controllo `value > 100`, il test fallisce con `note: test did not panic as expected`. Ma attenzione: un test `should_panic` è **impreciso**, perché passerebbe anche se il codice andasse in panic per un motivo **diverso** da quello atteso. Per renderlo preciso si aggiunge il parametro `expected`: il test harness verifica che il messaggio di panic **contenga** quel testo." },
        { type: "code", code: `pub struct Guess {
    value: i32,
}

impl Guess {
    pub fn new(value: i32) -> Guess {
        if value < 1 {
            panic!("Guess value must be greater than or equal to 1, got {value}.");
        } else if value > 100 {
            panic!("Guess value must be less than or equal to 100, got {value}.");
        }

        Guess { value }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic(expected = "less than or equal to 100")]
    fn greater_than_100() {
        Guess::new(200);
    }
}`, caption: "Listing 11-9: expected è una sottostringa del messaggio di panic" },
        { type: "p", text: "Potevi indicare anche l'intero messaggio: quanto specificare dipende da quanto del messaggio è unico o dinamico e da quanto vuoi essere preciso. Se per errore si scambiano i due rami, il test fallisce mostrando sia il messaggio ricevuto sia la sottostringa attesa:" },
        { type: "code", code: `note: panic did not contain expected string
      panic message: "Guess value must be greater than or equal to 1, got 200."
 expected substring: "less than or equal to 100"`, caption: "Output quando il panic avviene ma con il messaggio sbagliato" },
        { type: "p", text: "**Usare `Result<T, E>` nei test.** Un test può anche restituire un `Result` invece di andare in panic: passa se restituisce `Ok(())`, fallisce se restituisce `Err`." },
        { type: "code", code: `pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() -> Result<(), String> {
        let result = add(2, 2);

        if result == 4 {
            Ok(())
        } else {
            Err(String::from("two plus two does not equal four"))
        }
    }
}`, caption: "Un test che restituisce Result<(), String>" },
        { type: "p", text: "Il vantaggio principale: dentro il test puoi usare l'operatore **`?`**, comodo per test che devono fallire se una qualunque operazione intermedia restituisce `Err`." },
        { type: "warn", text: "Non puoi usare `#[should_panic]` su test che restituiscono `Result<T, E>`. Per verificare che un'operazione restituisca `Err`, **non** usare `?` su quel valore (farebbe fallire il test): scrivi invece `assert!(value.is_err())`." }
      ]
    },
    {
      id: "11.2",
      title: "Controllare come vengono eseguiti i test",
      blocks: [
        { type: "p", text: "Come `cargo run` compila ed esegue il binario, `cargo test` compila il codice **in modalità test** ed esegue il binario di test risultante. Per default esegue **tutti** i test **in parallelo** e **cattura l'output** prodotto durante l'esecuzione, così il resoconto dei risultati è più leggibile. Con le opzioni da riga di comando puoi cambiare questo comportamento." },
        { type: "p", text: "Alcune opzioni vanno a `cargo test`, altre al binario di test. Per separarle si usa **`--`**: prima gli argomenti per `cargo test`, poi `--`, poi quelli per il binario. `cargo test --help` mostra le opzioni di Cargo, `cargo test -- --help` quelle utilizzabili dopo il separatore (documentate anche nella sezione «Tests» del rustc Book)." },
        { type: "code", code: `cargo test --help        # opzioni di cargo test
cargo test -- --help     # opzioni del binario di test (dopo il separatore)`, caption: "Il separatore -- divide i due gruppi di argomenti" },
        { type: "p", text: "**Esecuzione in parallelo o in sequenza.** I test girano in parallelo su più thread: finiscono prima e hai feedback più rapido. Ma allora i test **non devono dipendere l'uno dall'altro** né da uno stato condiviso, incluso l'ambiente condiviso come la directory di lavoro corrente o le variabili d'ambiente." },
        { type: "p", text: "Esempio: ogni test scrive dati diversi in un file `test-output.txt` e poi lo rilegge verificandone il contenuto. In parallelo, un test può sovrascrivere il file tra la scrittura e la lettura di un altro, che fallirà **non perché il codice sia sbagliato** ma perché i test si sono pestati i piedi. Soluzioni: far scrivere ogni test su un file diverso, oppure eseguire i test uno alla volta:" },
        { type: "code", code: `$ cargo test -- --test-threads=1`, caption: "Un solo thread: niente parallelismo, più lento ma senza interferenze" },
        { type: "p", text: "**Mostrare l'output delle funzioni.** Se un test passa, tutto ciò che stampa su standard output viene **catturato** e non lo vedi. Se fallisce, l'output stampato compare insieme al messaggio di errore:" },
        { type: "code", code: `fn prints_and_returns_10(a: i32) -> i32 {
    println!("I got the value {a}");
    10
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn this_test_will_pass() {
        let value = prints_and_returns_10(4);
        assert_eq!(value, 10);
    }

    #[test]
    fn this_test_will_fail() {
        let value = prints_and_returns_10(8);
        assert_eq!(value, 5);
    }
}`, caption: "Listing 11-10: «I got the value 8» appare nella sezione failures, «I got the value 4» no" },
        { type: "p", text: "Per vedere anche l'output dei test che passano usa `--show-output`: comparirà una sezione `successes:` con lo stdout di ciascun test riuscito." },
        { type: "code", code: `$ cargo test -- --show-output`, caption: "Mostra l'output anche dei test superati" },
        { type: "p", text: "**Eseguire un sottoinsieme di test per nome.** Con una suite lunga puoi eseguire solo i test che riguardano il codice su cui stai lavorando, passando un nome a `cargo test`. Con tre test `add_two_and_two`, `add_three_and_two` e `one_hundred`:" },
        { type: "code", code: `$ cargo test one_hundred
running 1 test
test tests::one_hundred ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 2 filtered out; finished in 0.00s`, caption: "Un singolo test: gli altri due risultano filtered out" },
        { type: "warn", text: "Non puoi specificare **più nomi** in questo modo: `cargo test one_hundred add_two_and_two` usa solo il primo valore. Per eseguire più test usa un **filtro** su una parte del nome." },
        { type: "code", code: `$ cargo test add
running 2 tests
test tests::add_three_and_two ... ok
test tests::add_two_and_two ... ok

test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 1 filtered out; finished in 0.00s`, caption: "Filtro: esegue tutti i test il cui nome contiene «add»" },
        { type: "tip", text: "Il **modulo** in cui si trova un test fa parte del suo nome (`tests::add_two_and_two`), quindi filtrando sul nome del modulo puoi eseguire tutti i test di quel modulo." },
        { type: "p", text: "**Ignorare test salvo richiesta esplicita.** Alcuni test sono molto lenti e vuoi escluderli dalla maggior parte delle esecuzioni. Invece di elencare tutti quelli da eseguire, annota quelli lenti con `#[ignore]` (dopo `#[test]`):" },
        { type: "code", code: `pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() {
        let result = add(2, 2);
        assert_eq!(result, 4);
    }

    #[test]
    #[ignore]
    fn expensive_test() {
        // codice che impiega un'ora a girare
    }
}`, caption: "Con cargo test: test tests::expensive_test ... ignored" },
        { type: "table", head: ["Comando", "Cosa esegue"], rows: [
          ["`cargo test`", "Tutti i test tranne quelli con `#[ignore]`"],
          ["`cargo test -- --ignored`", "**Solo** i test ignorati"],
          ["`cargo test -- --include-ignored`", "Tutti i test, ignorati compresi"],
          ["`cargo test nome`", "I test il cui nome contiene `nome`"],
          ["`cargo test -- --test-threads=1`", "Tutti i test, uno alla volta"],
          ["`cargo test -- --show-output`", "Tutti i test, mostrando anche l'output di quelli che passano"]
        ] }
      ]
    },
    {
      id: "11.3",
      title: "Organizzazione dei test",
      blocks: [
        { type: "p", text: "La comunità Rust divide i test in due categorie principali. I **test di unità** (unit test) sono piccoli e mirati: testano un modulo alla volta, in isolamento, e possono testare anche le **interfacce private**. I **test di integrazione** sono completamente **esterni** alla libreria e la usano come farebbe qualunque altro codice: solo tramite l'**interfaccia pubblica**, magari esercitando più moduli in un singolo test. Entrambi sono importanti per verificare che i pezzi funzionino da soli e insieme." },
        { type: "p", text: "**Test di unità.** Servono a individuare rapidamente dove il codice funziona e dove no. Si mettono nella cartella `src`, **nello stesso file** del codice che testano. La convenzione è creare in ogni file un modulo `tests` annotato con `cfg(test)`." },
        { type: "p", text: "**Il modulo `tests` e `#[cfg(test)]`.** `cfg` sta per *configuration*: dice a Rust di includere l'elemento seguente solo con una certa opzione di configurazione, qui `test`, fornita da Rust quando compila ed esegue i test. Così il codice di test viene compilato **solo con `cargo test`**, non con `cargo build`: si risparmia tempo di compilazione e spazio nell'artefatto finale. Vale anche per le funzioni di supporto dentro il modulo, non solo per quelle con `#[test]`." },
        { type: "tip", text: "I test di integrazione stanno in un'altra cartella, quindi **non** hanno bisogno di `#[cfg(test)]`. I test di unità invece condividono il file con il codice di produzione, ed è `#[cfg(test)]` a escluderli dal risultato compilato." },
        { type: "p", text: "**Testare funzioni private.** Nella comunità si discute se testare direttamente le funzioni private; altri linguaggi lo rendono difficile o impossibile. Le regole di privacy di Rust invece lo **permettono**:" },
        { type: "code", code: `pub fn add_two(a: u64) -> u64 {
    internal_adder(a, 2)
}

fn internal_adder(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn internal() {
        let result = internal_adder(2, 2);
        assert_eq!(result, 4);
    }
}`, caption: "Listing 11-12: internal_adder non è pub, ma il test può chiamarla" },
        { type: "p", text: "I test sono normale codice Rust e `tests` è un modulo come gli altri: gli elementi di un modulo figlio possono usare quelli dei moduli antenati. Con `use super::*` portiamo in scope tutto il genitore, compresa `internal_adder`. Se non credi che vadano testate le funzioni private, niente in Rust ti obbliga a farlo." },
        { type: "p", text: "**Test di integrazione e la cartella `tests`.** Il loro scopo è verificare che molte parti della libreria funzionino correttamente **insieme**: unità che funzionano da sole possono avere problemi una volta integrate. Si crea una cartella `tests` al livello più alto del progetto, accanto a `src`. Cargo sa che deve cercarvi i test di integrazione e compila **ogni file come un crate separato**." },
        { type: "code", code: `adder
├── Cargo.lock
├── Cargo.toml
├── src
│   └── lib.rs
└── tests
    └── integration_test.rs`, caption: "Struttura del progetto con un test di integrazione" },
        { type: "code", code: `use adder::add_two;

#[test]
fn it_adds_two() {
    let result = add_two(2);
    assert_eq!(result, 4);
}`, caption: "Listing 11-13: tests/integration_test.rs" },
        { type: "p", text: "Essendo un crate separato, il file deve portare in scope la libreria con `use adder::add_two;` (nei test di unità non serviva). Non serve `#[cfg(test)]`: Cargo tratta la cartella `tests` in modo speciale e la compila solo con `cargo test`. L'output ora ha **tre sezioni**: test di unità, test di integrazione (`Running tests/integration_test.rs`, una sezione per ogni file) e doc test." },
        { type: "warn", text: "Se un test di una sezione fallisce, le sezioni **successive non vengono eseguite**. Per esempio, se fallisce un test di unità non vedrai output dei test di integrazione e dei doc test, che girano solo se tutti i test di unità passano." },
        { type: "p", text: "Puoi sempre eseguire una singola funzione di test di integrazione passandone il nome a `cargo test`. Per eseguire tutti i test di **un file** di integrazione usa `--test` seguito dal nome del file:" },
        { type: "code", code: `$ cargo test --test integration_test`, caption: "Esegue solo i test di tests/integration_test.rs" },
        { type: "p", text: "**Sottomoduli nei test di integrazione.** Man mano che i test crescono, vorrai più file in `tests`, magari raggruppati per funzionalità. Poiché ogni file è un crate separato, i file in `tests` non si comportano come quelli in `src`. Il problema emerge con le **funzioni di supporto condivise**: se crei `tests/common.rs` con una funzione `setup`, Cargo lo tratta come un file di test e nell'output compare una sezione `Running tests/common.rs` con `running 0 tests`, anche se non contiene test." },
        { type: "p", text: "La soluzione è usare la **vecchia convenzione** di nomi che Rust capisce ancora: `tests/common/mod.rs`. I file nelle **sottocartelle** di `tests` non vengono compilati come crate separati e non generano sezioni nell'output." },
        { type: "code", code: `├── Cargo.lock
├── Cargo.toml
├── src
│   └── lib.rs
└── tests
    ├── common
    │   └── mod.rs
    └── integration_test.rs`, caption: "Il modulo condiviso in tests/common/mod.rs" },
        { type: "code", code: `use adder::add_two;

mod common;

#[test]
fn it_adds_two() {
    common::setup();

    let result = add_two(2);
    assert_eq!(result, 4);
}`, caption: "tests/integration_test.rs usa il modulo condiviso con mod common;" },
        { type: "p", text: "**Test di integrazione per crate binari.** Se il progetto è un crate binario con solo `src/main.rs` e nessun `src/lib.rs`, **non puoi** creare test di integrazione che importino con `use` le funzioni di `main.rs`: solo i crate di libreria espongono funzioni utilizzabili da altri crate; i binari sono fatti per essere eseguiti." },
        { type: "tip", text: "È uno dei motivi per cui i progetti Rust con un binario hanno un `src/main.rs` minimale che chiama la logica contenuta in `src/lib.rs`. I test di integrazione testano la libreria; se la funzionalità importante funziona, anche le poche righe di `main.rs` funzioneranno, e non serve testarle." },
        { type: "table", head: ["", "Test di unità", "Test di integrazione"], rows: [
          ["Dove", "In `src`, nello stesso file del codice, in `mod tests`", "Nella cartella `tests/`, accanto a `src`"],
          ["Annotazione modulo", "`#[cfg(test)]`", "Non serve"],
          ["Accesso", "Anche a funzioni private (`use super::*`)", "Solo API pubblica (`use nome_crate::...`)"],
          ["Compilazione", "Parte del crate stesso", "Ogni file in `tests/` è un crate separato"],
          ["Codice condiviso", "Funzioni di supporto nel modulo `tests`", "`tests/common/mod.rs` + `mod common;`"]
        ] }
      ]
    }
  ],
  keyPoints: [
    "Un test è una funzione annotata con `#[test]`; fallisce quando va in panic (ogni test gira in un thread separato).",
    "`assert!(cond)` verifica un booleano; `assert_eq!`/`assert_ne!` confrontano due valori e li stampano se l'asserzione fallisce.",
    "In Rust gli argomenti di `assert_eq!` si chiamano `left` e `right`: l'ordine tra atteso e ottenuto non conta.",
    "I valori confrontati con `assert_eq!`/`assert_ne!` devono implementare `PartialEq` e `Debug` (di solito con `#[derive(PartialEq, Debug)]`).",
    "Argomenti extra alle macro di asserzione diventano un messaggio personalizzato formattato con `format!`.",
    "`#[should_panic]` fa passare il test se il codice va in panic; `expected = \"...\"` richiede che il messaggio contenga quella sottostringa.",
    "Un test può restituire `Result<(), E>` e usare `?`; non si può combinare con `#[should_panic]` (usa `assert!(x.is_err())`).",
    "Gli argomenti dopo `--` vanno al binario di test: `--test-threads=1`, `--show-output`, `--ignored`, `--include-ignored`.",
    "I test girano in parallelo e l'output dei test riusciti è catturato; i test non devono condividere stato (file, directory corrente, variabili d'ambiente).",
    "`cargo test nome` filtra per sottostringa del nome (modulo incluso); si può passare un solo filtro.",
    "Test di unità: in `src` con `#[cfg(test)] mod tests`, possono testare funzioni private.",
    "Test di integrazione: in `tests/`, ogni file è un crate separato che usa solo l'API pubblica; codice condiviso in `tests/common/mod.rs`.",
    "I crate solo binari non si possono testare con test di integrazione: metti la logica in `src/lib.rs` e lascia `main.rs` sottile."
  ],
  exercises: [
    {
      title: "Testa il Rectangle",
      text: "Crea una libreria con `cargo new rettangoli --lib`, copia `Rectangle` e `can_hold`, e scrivi i test `larger_can_hold_smaller` e `smaller_cannot_hold_larger`. Poi introduci di proposito un bug (`<` al posto di `>`) e osserva quale test fallisce. Aggiungi un metodo `area` e un test con `assert_eq!` che usi un messaggio personalizzato.",
      hint: "Ricorda `use super::*;` nel modulo `tests` e `#[derive(Debug, PartialEq)]` se confronti interi `Rectangle` con `assert_eq!`."
    },
    {
      title: "Panic precisi e test con Result",
      text: "Copia il `Guess` del Listing 11-9 e scrivi due test `should_panic` con `expected`, uno per valori troppo piccoli e uno per valori troppo grandi. Verifica che scambiando i messaggi nei due rami i test falliscano. Poi scrivi una funzione `fn parse_eta(s: &str) -> Result<u8, std::num::ParseIntError>` e due test che restituiscono `Result`: uno che usa `?` su un input valido, uno che verifica con `assert!(...is_err())` un input non valido.",
      hint: "Un test che restituisce `Result` può avere firma `fn t() -> Result<(), Box<dyn std::error::Error>>`."
    },
    {
      title: "Gioca con cargo test",
      text: "In un progetto con almeno cinque test in due moduli diversi (`tests::matematica` e `tests::stringhe`), prova: eseguire un singolo test, tutti i test di un modulo filtrando per nome, marcare un test lento con `#[ignore]` ed eseguirlo con `--ignored`, mostrare l'output di un test che passa con `--show-output`, e forzare l'esecuzione sequenziale con `--test-threads=1`. Annota cosa cambia nella riga di riepilogo (`ignored`, `filtered out`).",
      hint: "Le opzioni del binario vanno dopo `--`: `cargo test -- --show-output`."
    },
    {
      title: "Test di integrazione con modulo condiviso",
      text: "Aggiungi a un progetto libreria una cartella `tests` con due file di test di integrazione e una funzione `setup` condivisa. Mettila prima in `tests/common.rs` e osserva la sezione vuota nell'output; poi spostala in `tests/common/mod.rs` e verifica che sparisca. Infine esegui solo uno dei due file con `cargo test --test <nome>`.",
      hint: "In ogni file di integrazione servono `use nome_crate::...;` e `mod common;`."
    }
  ],
  quiz: [
    {
      q: "Cosa trasforma una normale funzione in un test eseguito da `cargo test`?",
      options: [
        "Chiamarla con un nome che inizia per `test_`",
        "L'attributo `#[test]` sulla riga prima di `fn`",
        "Metterla dentro `fn main`",
        "Farle restituire `bool`"
      ],
      answer: 1,
      explain: "`cargo test` costruisce un test runner che esegue le funzioni annotate con `#[test]`. L'annotazione è necessaria perché nel modulo `tests` possono esserci anche funzioni di supporto che non sono test.",
      section: "11.1"
    },
    {
      q: "Quando un test viene considerato fallito?",
      options: [
        "Quando stampa qualcosa su standard error",
        "Quando qualcosa nella funzione di test va in panic (o, per un test che restituisce `Result`, quando restituisce `Err`)",
        "Quando impiega più di un secondo",
        "Solo quando fallisce un `assert_eq!`"
      ],
      answer: 1,
      explain: "Ogni test gira in un nuovo thread; quando il thread principale vede che il thread del test è morto per un panic, segna il test come fallito. Le macro di asserzione falliscono proprio chiamando `panic!`. I test con `Result` falliscono restituendo `Err`.",
      section: "11.1"
    },
    {
      q: "Cosa mostra l'output se fallisce `assert_eq!(add_two(2), 4)` e `add_two(2)` restituisce 5?",
      options: [
        "Solo `assertion failed`",
        "Il messaggio assertion `left == right` failed, seguito da `left: 5` e `right: 4`",
        "`expected: 4, actual: 5`",
        "Niente, il test viene ignorato"
      ],
      answer: 1,
      explain: "`assert_eq!` stampa entrambi i valori con il formato di debug, chiamandoli `left` e `right`. A differenza di altri framework (expected/actual), in Rust l'ordine degli argomenti non conta.",
      section: "11.1"
    },
    {
      q: "Quali trait deve implementare una tua struct per poter essere confrontata con `assert_eq!`? (scegli tutte le risposte giuste)",
      options: ["`PartialEq`", "`Debug`", "`Clone`", "`Display`"],
      answer: [0, 1],
      multi: true,
      explain: "`assert_eq!` usa `==` (quindi `PartialEq`) e, in caso di fallimento, stampa i valori con il formato di debug (quindi `Debug`). Di solito basta `#[derive(PartialEq, Debug)]`.",
      section: "11.1"
    },
    {
      q: "Perché nel modulo `tests` si scrive `use super::*;`?",
      options: [
        "Per abilitare le macro di asserzione",
        "Perché `tests` è un modulo interno soggetto alle normali regole di visibilità: il glob porta in scope gli elementi del modulo genitore",
        "Per rendere pubbliche tutte le funzioni",
        "È obbligatorio per ogni attributo `#[test]`"
      ],
      answer: 1,
      explain: "Il modulo `tests` è un modulo come gli altri. Per usare il codice da testare, definito nel modulo esterno, bisogna portarlo in scope; `super::*` importa tutto ciò che c'è nel genitore, funzioni private comprese.",
      section: "11.1"
    },
    {
      q: "Un test ha `#[should_panic(expected = \"less than or equal to 100\")]` e il codice va in panic con il messaggio `\"Guess value must be greater than or equal to 1, got 200.\"`. Qual è l'esito?",
      options: [
        "Il test passa, perché c'è stato un panic",
        "Il test fallisce: il panic è avvenuto, ma il messaggio non contiene la sottostringa attesa",
        "Il test viene ignorato",
        "Errore di compilazione"
      ],
      answer: 1,
      explain: "`expected` rende `should_panic` più preciso: il test harness verifica che il messaggio di panic contenga il testo indicato. L'output riporta `panic did not contain expected string` con il messaggio effettivo e la sottostringa attesa.",
      section: "11.1"
    },
    {
      q: "Quale affermazione sui test che restituiscono `Result<T, E>` è corretta?",
      options: [
        "Si possono combinare con `#[should_panic]`",
        "Permettono di usare `?` nel corpo; per verificare che un'operazione restituisca `Err` si usa `assert!(value.is_err())`",
        "Non possono usare `assert_eq!`",
        "Falliscono quando restituiscono `Ok(())`"
      ],
      answer: 1,
      explain: "Un test che restituisce `Result` passa con `Ok(())` e fallisce con `Err`. Così si può usare `?`. `#[should_panic]` non è utilizzabile su questi test, e per verificare un errore atteso non si usa `?` (farebbe fallire il test) ma `assert!(value.is_err())`.",
      section: "11.1"
    },
    {
      q: "A cosa serve il separatore `--` in `cargo test -- --test-threads=1`?",
      options: [
        "A commentare il resto della riga",
        "A separare gli argomenti destinati a `cargo test` da quelli destinati al binario di test",
        "A eseguire i test in modalità release",
        "A disabilitare tutti i test"
      ],
      answer: 1,
      explain: "Prima di `--` ci sono le opzioni di Cargo (es. il filtro sul nome, `--test`), dopo quelle del binario di test (`--test-threads`, `--show-output`, `--ignored`...). `cargo test -- --help` elenca queste ultime.",
      section: "11.2"
    },
    {
      q: "Due test scrivono e rileggono lo stesso file `test-output.txt` e a volte falliscono in modo casuale. Qual è la causa più probabile e una soluzione?",
      options: [
        "Un bug nel compilatore; aggiornare Rust",
        "I test girano in parallelo e interferiscono sullo stato condiviso; far usare file diversi a ogni test o eseguire con `--test-threads=1`",
        "Manca `#[cfg(test)]`; aggiungerlo",
        "L'output è catturato; usare `--show-output`"
      ],
      answer: 1,
      explain: "Per default i test girano in parallelo su più thread, quindi non devono condividere stato (file, directory corrente, variabili d'ambiente). Un test può sovrascrivere il file tra scrittura e lettura di un altro: fallisce non per un bug del codice ma per interferenza.",
      section: "11.2"
    },
    {
      q: "Un test che passa chiama `println!(\"I got the value 4\")`. Lanciando `cargo test` senza opzioni, vedi quella riga?",
      options: [
        "Sì, sempre",
        "No: l'output dei test che passano viene catturato; per vederlo serve `cargo test -- --show-output`",
        "No, `println!` è disabilitato nei test",
        "Solo con `--release`"
      ],
      answer: 1,
      explain: "Rust cattura lo standard output dei test: viene mostrato solo per i test falliti, nella sezione failures. Con `--show-output` compare anche una sezione `successes` con l'output dei test riusciti.",
      section: "11.2"
    },
    {
      q: "Hai i test `add_two_and_two`, `add_three_and_two` e `one_hundred` nel modulo `tests`. Cosa esegue `cargo test add`?",
      options: [
        "Nessun test: `add` non è il nome esatto di un test",
        "I due test il cui nome contiene `add`; il riepilogo riporta `1 filtered out`",
        "Tutti e tre i test",
        "Solo il primo test in ordine alfabetico"
      ],
      answer: 1,
      explain: "L'argomento è un filtro per sottostringa sul nome completo del test (modulo incluso, es. `tests::add_two_and_two`). Filtrando sul nome di un modulo si eseguono tutti i suoi test. Si può passare un solo filtro: eventuali altri nomi vengono ignorati.",
      section: "11.2"
    },
    {
      q: "Quale comando esegue **solo** i test annotati con `#[ignore]`?",
      options: [
        "`cargo test --ignore`",
        "`cargo test -- --ignored`",
        "`cargo test -- --include-ignored`",
        "`cargo test ignored`"
      ],
      answer: 1,
      explain: "`cargo test -- --ignored` esegue solo i test ignorati; `cargo test -- --include-ignored` li esegue tutti, ignorati compresi. Un normale `cargo test` li salta e li conta nella voce `ignored` del riepilogo.",
      section: "11.2"
    },
    {
      q: "Cosa fa l'annotazione `#[cfg(test)]` sul modulo `tests`?",
      options: [
        "Rende il modulo pubblico",
        "Fa compilare ed eseguire il codice del modulo solo con `cargo test`, non con `cargo build`",
        "Esegue i test in parallelo",
        "Permette di testare le funzioni private"
      ],
      answer: 1,
      explain: "`cfg` (configuration) include l'elemento solo con l'opzione di configurazione `test`. Così si risparmia tempo di compilazione e spazio nel binario finale, e lo stesso vale per le funzioni di supporto del modulo. Il test delle funzioni private è possibile per le regole di visibilità, non per `cfg`.",
      section: "11.3"
    },
    {
      q: "Quale affermazione sui test di integrazione è **falsa**?",
      options: [
        "Si mettono nella cartella `tests` accanto a `src`",
        "Ogni file in `tests` è compilato come un crate separato",
        "Possono chiamare le funzioni private della libreria con `use super::*`",
        "Non serve annotarli con `#[cfg(test)]`"
      ],
      answer: 2,
      explain: "I test di integrazione sono esterni alla libreria e la usano come qualunque altro codice: solo tramite l'API pubblica, importata con `use nome_crate::...`. Sono i test di unità, nello stesso file del codice, a poter accedere alle funzioni private.",
      section: "11.3"
    },
    {
      q: "Hai funzioni di supporto da condividere tra più file di test di integrazione. Dove conviene metterle?",
      options: [
        "In `tests/common.rs`",
        "In `tests/common/mod.rs`, dichiarando `mod common;` nei file di test",
        "In `src/main.rs`",
        "In un modulo `#[cfg(test)]` dentro ogni file di `tests`"
      ],
      answer: 1,
      explain: "`tests/common.rs` verrebbe trattato come un file di test di integrazione e comparirebbe nell'output con `running 0 tests`. I file nelle sottocartelle di `tests` non sono compilati come crate separati, quindi `tests/common/mod.rs` funziona come modulo condiviso.",
      section: "11.3"
    },
    {
      q: "Perché un progetto con solo `src/main.rs` non può avere test di integrazione che chiamino le sue funzioni?",
      options: [
        "Perché `cargo test` non funziona sui binari",
        "Perché solo i crate di libreria espongono funzioni utilizzabili da altri crate: conviene spostare la logica in `src/lib.rs`",
        "Perché `main.rs` non può contenere funzioni oltre a `main`",
        "Perché i test di integrazione richiedono `--release`"
      ],
      answer: 1,
      explain: "I file in `tests` sono crate separati che importano la libreria con `use`. Un crate binario non espone nulla. Per questo i progetti tengono `main.rs` minimale e mettono la logica in `lib.rs`, testabile con test di integrazione.",
      section: "11.3"
    },
    {
      q: "Lanci `cargo test` e un test di unità fallisce. Cosa succede ai test di integrazione e ai doc test?",
      options: [
        "Vengono eseguiti comunque",
        "Non vengono eseguiti: le sezioni successive girano solo se tutti i test della sezione precedente passano",
        "Vengono eseguiti solo i doc test",
        "Vengono segnati come falliti"
      ],
      answer: 1,
      explain: "L'output ha una sezione per i test di unità, una per ogni file di integrazione e una per i doc test. Se un test di una sezione fallisce, le sezioni successive non vengono eseguite.",
      section: "11.3"
    }
  ]
});
