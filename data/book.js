// Registro dei capitoli del Rust Book ufficiale e della versione di riferimento.
// Fonte: https://doc.rust-lang.org/book/ (title page + indice). Aggiornalo con: node tools/check-book-updates.mjs --update
window.BOOK_META = {
  "bookUrl": "https://doc.rust-lang.org/book/",
  "rustVersion": "1.98.0",
  "rustReleaseDate": "2026-08-20",
  "edition": "2024",
  "checkedAt": "2026-12-09"
};

window.BOOK_TOC = [
  {
    "id": "ch01",
    "number": 1,
    "title": "Per iniziare",
    "titleEn": "Getting Started",
    "week": 1,
    "url": "https://doc.rust-lang.org/book/ch01-00-getting-started.html",
    "sections": [
      {
        "id": "1.1",
        "titleEn": "Installation",
        "url": "https://doc.rust-lang.org/book/ch01-01-installation.html"
      },
      {
        "id": "1.2",
        "titleEn": "Hello, World!",
        "url": "https://doc.rust-lang.org/book/ch01-02-hello-world.html"
      },
      {
        "id": "1.3",
        "titleEn": "Hello, Cargo!",
        "url": "https://doc.rust-lang.org/book/ch01-03-hello-cargo.html"
      }
    ]
  },
  {
    "id": "ch02",
    "number": 2,
    "title": "Il gioco dell'indovinello",
    "titleEn": "Programming a Guessing Game",
    "week": 1,
    "url": "https://doc.rust-lang.org/book/ch02-00-guessing-game-tutorial.html",
    "sections": []
  },
  {
    "id": "ch03",
    "number": 3,
    "title": "Concetti comuni di programmazione",
    "titleEn": "Common Programming Concepts",
    "week": 1,
    "url": "https://doc.rust-lang.org/book/ch03-00-common-programming-concepts.html",
    "sections": [
      {
        "id": "3.1",
        "titleEn": "Variables and Mutability",
        "url": "https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html"
      },
      {
        "id": "3.2",
        "titleEn": "Data Types",
        "url": "https://doc.rust-lang.org/book/ch03-02-data-types.html"
      },
      {
        "id": "3.3",
        "titleEn": "Functions",
        "url": "https://doc.rust-lang.org/book/ch03-03-how-functions-work.html"
      },
      {
        "id": "3.4",
        "titleEn": "Comments",
        "url": "https://doc.rust-lang.org/book/ch03-04-comments.html"
      },
      {
        "id": "3.5",
        "titleEn": "Control Flow",
        "url": "https://doc.rust-lang.org/book/ch03-05-control-flow.html"
      }
    ]
  },
  {
    "id": "ch04",
    "number": 4,
    "title": "Ownership",
    "titleEn": "Understanding Ownership",
    "week": 2,
    "url": "https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html",
    "sections": [
      {
        "id": "4.1",
        "titleEn": "What is Ownership?",
        "url": "https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html"
      },
      {
        "id": "4.2",
        "titleEn": "References and Borrowing",
        "url": "https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html"
      },
      {
        "id": "4.3",
        "titleEn": "The Slice Type",
        "url": "https://doc.rust-lang.org/book/ch04-03-slices.html"
      }
    ]
  },
  {
    "id": "ch05",
    "number": 5,
    "title": "Struct",
    "titleEn": "Using Structs to Structure Related Data",
    "week": 2,
    "url": "https://doc.rust-lang.org/book/ch05-00-structs.html",
    "sections": [
      {
        "id": "5.1",
        "titleEn": "Defining and Instantiating Structs",
        "url": "https://doc.rust-lang.org/book/ch05-01-defining-structs.html"
      },
      {
        "id": "5.2",
        "titleEn": "An Example Program Using Structs",
        "url": "https://doc.rust-lang.org/book/ch05-02-example-structs.html"
      },
      {
        "id": "5.3",
        "titleEn": "Methods",
        "url": "https://doc.rust-lang.org/book/ch05-03-method-syntax.html"
      }
    ]
  },
  {
    "id": "ch06",
    "number": 6,
    "title": "Enum e pattern matching",
    "titleEn": "Enums and Pattern Matching",
    "week": 3,
    "url": "https://doc.rust-lang.org/book/ch06-00-enums.html",
    "sections": [
      {
        "id": "6.1",
        "titleEn": "Defining an Enum",
        "url": "https://doc.rust-lang.org/book/ch06-01-defining-an-enum.html"
      },
      {
        "id": "6.2",
        "titleEn": "The match Control Flow Construct",
        "url": "https://doc.rust-lang.org/book/ch06-02-match.html"
      },
      {
        "id": "6.3",
        "titleEn": "Concise Control Flow with if let and let...else",
        "url": "https://doc.rust-lang.org/book/ch06-03-if-let.html"
      }
    ]
  },
  {
    "id": "ch07",
    "number": 7,
    "title": "Package, crate e moduli",
    "titleEn": "Packages, Crates, and Modules",
    "week": 3,
    "url": "https://doc.rust-lang.org/book/ch07-00-managing-growing-projects-with-packages-crates-and-modules.html",
    "sections": [
      {
        "id": "7.1",
        "titleEn": "Packages and Crates",
        "url": "https://doc.rust-lang.org/book/ch07-01-packages-and-crates.html"
      },
      {
        "id": "7.2",
        "titleEn": "Control Scope and Privacy with Modules",
        "url": "https://doc.rust-lang.org/book/ch07-02-defining-modules-to-control-scope-and-privacy.html"
      },
      {
        "id": "7.3",
        "titleEn": "Paths for Referring to an Item in the Module Tree",
        "url": "https://doc.rust-lang.org/book/ch07-03-paths-for-referring-to-an-item-in-the-module-tree.html"
      },
      {
        "id": "7.4",
        "titleEn": "Bringing Paths Into Scope with the use Keyword",
        "url": "https://doc.rust-lang.org/book/ch07-04-bringing-paths-into-scope-with-the-use-keyword.html"
      },
      {
        "id": "7.5",
        "titleEn": "Separating Modules into Different Files",
        "url": "https://doc.rust-lang.org/book/ch07-05-separating-modules-into-different-files.html"
      }
    ]
  },
  {
    "id": "ch08",
    "number": 8,
    "title": "Collezioni comuni",
    "titleEn": "Common Collections",
    "week": 4,
    "url": "https://doc.rust-lang.org/book/ch08-00-common-collections.html",
    "sections": [
      {
        "id": "8.1",
        "titleEn": "Storing Lists of Values with Vectors",
        "url": "https://doc.rust-lang.org/book/ch08-01-vectors.html"
      },
      {
        "id": "8.2",
        "titleEn": "Storing UTF-8 Encoded Text with Strings",
        "url": "https://doc.rust-lang.org/book/ch08-02-strings.html"
      },
      {
        "id": "8.3",
        "titleEn": "Storing Keys with Associated Values in Hash Maps",
        "url": "https://doc.rust-lang.org/book/ch08-03-hash-maps.html"
      }
    ]
  },
  {
    "id": "ch09",
    "number": 9,
    "title": "Gestione degli errori",
    "titleEn": "Error Handling",
    "week": 4,
    "url": "https://doc.rust-lang.org/book/ch09-00-error-handling.html",
    "sections": [
      {
        "id": "9.1",
        "titleEn": "Unrecoverable Errors with panic!",
        "url": "https://doc.rust-lang.org/book/ch09-01-unrecoverable-errors-with-panic.html"
      },
      {
        "id": "9.2",
        "titleEn": "Recoverable Errors with Result",
        "url": "https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html"
      },
      {
        "id": "9.3",
        "titleEn": "To panic! or Not to panic!",
        "url": "https://doc.rust-lang.org/book/ch09-03-to-panic-or-not-to-panic.html"
      }
    ]
  },
  {
    "id": "ch10",
    "number": 10,
    "title": "Generics, trait e lifetime",
    "titleEn": "Generic Types, Traits, and Lifetimes",
    "week": 5,
    "url": "https://doc.rust-lang.org/book/ch10-00-generics.html",
    "sections": [
      {
        "id": "10.1",
        "titleEn": "Generic Data Types",
        "url": "https://doc.rust-lang.org/book/ch10-01-syntax.html"
      },
      {
        "id": "10.2",
        "titleEn": "Defining Shared Behavior with Traits",
        "url": "https://doc.rust-lang.org/book/ch10-02-traits.html"
      },
      {
        "id": "10.3",
        "titleEn": "Validating References with Lifetimes",
        "url": "https://doc.rust-lang.org/book/ch10-03-lifetime-syntax.html"
      }
    ]
  },
  {
    "id": "ch11",
    "number": 11,
    "title": "Test automatici",
    "titleEn": "Writing Automated Tests",
    "week": 6,
    "url": "https://doc.rust-lang.org/book/ch11-00-testing.html",
    "sections": [
      {
        "id": "11.1",
        "titleEn": "How to Write Tests",
        "url": "https://doc.rust-lang.org/book/ch11-01-writing-tests.html"
      },
      {
        "id": "11.2",
        "titleEn": "Controlling How Tests Are Run",
        "url": "https://doc.rust-lang.org/book/ch11-02-running-tests.html"
      },
      {
        "id": "11.3",
        "titleEn": "Test Organization",
        "url": "https://doc.rust-lang.org/book/ch11-03-test-organization.html"
      }
    ]
  },
  {
    "id": "ch12",
    "number": 12,
    "title": "Progetto I/O: un programma da riga di comando",
    "titleEn": "An I/O Project: Building a Command Line Program",
    "week": 6,
    "url": "https://doc.rust-lang.org/book/ch12-00-an-io-project.html",
    "sections": [
      {
        "id": "12.1",
        "titleEn": "Accepting Command Line Arguments",
        "url": "https://doc.rust-lang.org/book/ch12-01-accepting-command-line-arguments.html"
      },
      {
        "id": "12.2",
        "titleEn": "Reading a File",
        "url": "https://doc.rust-lang.org/book/ch12-02-reading-a-file.html"
      },
      {
        "id": "12.3",
        "titleEn": "Refactoring to Improve Modularity and Error Handling",
        "url": "https://doc.rust-lang.org/book/ch12-03-improving-error-handling-and-modularity.html"
      },
      {
        "id": "12.4",
        "titleEn": "Adding Functionality with Test Driven Development",
        "url": "https://doc.rust-lang.org/book/ch12-04-testing-the-librarys-functionality.html"
      },
      {
        "id": "12.5",
        "titleEn": "Working with Environment Variables",
        "url": "https://doc.rust-lang.org/book/ch12-05-working-with-environment-variables.html"
      },
      {
        "id": "12.6",
        "titleEn": "Redirecting Errors to Standard Error",
        "url": "https://doc.rust-lang.org/book/ch12-06-writing-to-stderr-instead-of-stdout.html"
      }
    ]
  },
  {
    "id": "ch13",
    "number": 13,
    "title": "Closure e iteratori",
    "titleEn": "Functional Language Features: Iterators and Closures",
    "week": 7,
    "url": "https://doc.rust-lang.org/book/ch13-00-functional-features.html",
    "sections": [
      {
        "id": "13.1",
        "titleEn": "Closures",
        "url": "https://doc.rust-lang.org/book/ch13-01-closures.html"
      },
      {
        "id": "13.2",
        "titleEn": "Processing a Series of Items with Iterators",
        "url": "https://doc.rust-lang.org/book/ch13-02-iterators.html"
      },
      {
        "id": "13.3",
        "titleEn": "Improving Our I/O Project",
        "url": "https://doc.rust-lang.org/book/ch13-03-improving-our-io-project.html"
      },
      {
        "id": "13.4",
        "titleEn": "Performance in Loops vs. Iterators",
        "url": "https://doc.rust-lang.org/book/ch13-04-performance.html"
      }
    ]
  },
  {
    "id": "ch14",
    "number": 14,
    "title": "Cargo e crates.io",
    "titleEn": "More about Cargo and Crates.io",
    "week": 7,
    "url": "https://doc.rust-lang.org/book/ch14-00-more-about-cargo.html",
    "sections": [
      {
        "id": "14.1",
        "titleEn": "Customizing Builds with Release Profiles",
        "url": "https://doc.rust-lang.org/book/ch14-01-release-profiles.html"
      },
      {
        "id": "14.2",
        "titleEn": "Publishing a Crate to Crates.io",
        "url": "https://doc.rust-lang.org/book/ch14-02-publishing-to-crates-io.html"
      },
      {
        "id": "14.3",
        "titleEn": "Cargo Workspaces",
        "url": "https://doc.rust-lang.org/book/ch14-03-cargo-workspaces.html"
      },
      {
        "id": "14.4",
        "titleEn": "Installing Binaries with cargo install",
        "url": "https://doc.rust-lang.org/book/ch14-04-installing-binaries.html"
      },
      {
        "id": "14.5",
        "titleEn": "Extending Cargo with Custom Commands",
        "url": "https://doc.rust-lang.org/book/ch14-05-extending-cargo.html"
      }
    ]
  },
  {
    "id": "ch15",
    "number": 15,
    "title": "Smart pointer",
    "titleEn": "Smart Pointers",
    "week": 8,
    "url": "https://doc.rust-lang.org/book/ch15-00-smart-pointers.html",
    "sections": [
      {
        "id": "15.1",
        "titleEn": "Using Box<T> to Point to Data on the Heap",
        "url": "https://doc.rust-lang.org/book/ch15-01-box.html"
      },
      {
        "id": "15.2",
        "titleEn": "Treating Smart Pointers Like Regular References",
        "url": "https://doc.rust-lang.org/book/ch15-02-deref.html"
      },
      {
        "id": "15.3",
        "titleEn": "Running Code on Cleanup with the Drop Trait",
        "url": "https://doc.rust-lang.org/book/ch15-03-drop.html"
      },
      {
        "id": "15.4",
        "titleEn": "Rc<T>, the Reference Counted Smart Pointer",
        "url": "https://doc.rust-lang.org/book/ch15-04-rc.html"
      },
      {
        "id": "15.5",
        "titleEn": "RefCell<T> and the Interior Mutability Pattern",
        "url": "https://doc.rust-lang.org/book/ch15-05-interior-mutability.html"
      },
      {
        "id": "15.6",
        "titleEn": "Reference Cycles Can Leak Memory",
        "url": "https://doc.rust-lang.org/book/ch15-06-reference-cycles.html"
      }
    ]
  },
  {
    "id": "ch16",
    "number": 16,
    "title": "Concorrenza senza paura",
    "titleEn": "Fearless Concurrency",
    "week": 8,
    "url": "https://doc.rust-lang.org/book/ch16-00-concurrency.html",
    "sections": [
      {
        "id": "16.1",
        "titleEn": "Using Threads to Run Code Simultaneously",
        "url": "https://doc.rust-lang.org/book/ch16-01-threads.html"
      },
      {
        "id": "16.2",
        "titleEn": "Transfer Data Between Threads with Message Passing",
        "url": "https://doc.rust-lang.org/book/ch16-02-message-passing.html"
      },
      {
        "id": "16.3",
        "titleEn": "Shared-State Concurrency",
        "url": "https://doc.rust-lang.org/book/ch16-03-shared-state.html"
      },
      {
        "id": "16.4",
        "titleEn": "Extensible Concurrency with Send and Sync",
        "url": "https://doc.rust-lang.org/book/ch16-04-extensible-concurrency-sync-and-send.html"
      }
    ]
  },
  {
    "id": "ch17",
    "number": 17,
    "title": "Programmazione asincrona: async, await, future e stream",
    "titleEn": "Fundamentals of Asynchronous Programming: Async, Await, Futures, and Streams",
    "week": 9,
    "url": "https://doc.rust-lang.org/book/ch17-00-async-await.html",
    "sections": [
      {
        "id": "17.1",
        "titleEn": "Futures and the Async Syntax",
        "url": "https://doc.rust-lang.org/book/ch17-01-futures-and-syntax.html"
      },
      {
        "id": "17.2",
        "titleEn": "Applying Concurrency with Async",
        "url": "https://doc.rust-lang.org/book/ch17-02-concurrency-with-async.html"
      },
      {
        "id": "17.3",
        "titleEn": "Working With Any Number of Futures",
        "url": "https://doc.rust-lang.org/book/ch17-03-more-futures.html"
      },
      {
        "id": "17.4",
        "titleEn": "Streams: Futures in Sequence",
        "url": "https://doc.rust-lang.org/book/ch17-04-streams.html"
      },
      {
        "id": "17.5",
        "titleEn": "A Closer Look at the Traits for Async",
        "url": "https://doc.rust-lang.org/book/ch17-05-traits-for-async.html"
      },
      {
        "id": "17.6",
        "titleEn": "Futures, Tasks, and Threads",
        "url": "https://doc.rust-lang.org/book/ch17-06-futures-tasks-threads.html"
      }
    ]
  },
  {
    "id": "ch18",
    "number": 18,
    "title": "Programmazione orientata agli oggetti",
    "titleEn": "Object Oriented Programming Features",
    "week": 9,
    "url": "https://doc.rust-lang.org/book/ch18-00-oop.html",
    "sections": [
      {
        "id": "18.1",
        "titleEn": "Characteristics of Object-Oriented Languages",
        "url": "https://doc.rust-lang.org/book/ch18-01-what-is-oo.html"
      },
      {
        "id": "18.2",
        "titleEn": "Using Trait Objects to Abstract over Shared Behavior",
        "url": "https://doc.rust-lang.org/book/ch18-02-trait-objects.html"
      },
      {
        "id": "18.3",
        "titleEn": "Implementing an Object-Oriented Design Pattern",
        "url": "https://doc.rust-lang.org/book/ch18-03-oo-design-patterns.html"
      }
    ]
  },
  {
    "id": "ch19",
    "number": 19,
    "title": "Pattern e matching",
    "titleEn": "Patterns and Matching",
    "week": 10,
    "url": "https://doc.rust-lang.org/book/ch19-00-patterns.html",
    "sections": [
      {
        "id": "19.1",
        "titleEn": "All the Places Patterns Can Be Used",
        "url": "https://doc.rust-lang.org/book/ch19-01-all-the-places-for-patterns.html"
      },
      {
        "id": "19.2",
        "titleEn": "Refutability: Whether a Pattern Might Fail to Match",
        "url": "https://doc.rust-lang.org/book/ch19-02-refutability.html"
      },
      {
        "id": "19.3",
        "titleEn": "Pattern Syntax",
        "url": "https://doc.rust-lang.org/book/ch19-03-pattern-syntax.html"
      }
    ]
  },
  {
    "id": "ch20",
    "number": 20,
    "title": "Funzionalità avanzate",
    "titleEn": "Advanced Features",
    "week": 10,
    "url": "https://doc.rust-lang.org/book/ch20-00-advanced-features.html",
    "sections": [
      {
        "id": "20.1",
        "titleEn": "Unsafe Rust",
        "url": "https://doc.rust-lang.org/book/ch20-01-unsafe-rust.html"
      },
      {
        "id": "20.2",
        "titleEn": "Advanced Traits",
        "url": "https://doc.rust-lang.org/book/ch20-02-advanced-traits.html"
      },
      {
        "id": "20.3",
        "titleEn": "Advanced Types",
        "url": "https://doc.rust-lang.org/book/ch20-03-advanced-types.html"
      },
      {
        "id": "20.4",
        "titleEn": "Advanced Functions and Closures",
        "url": "https://doc.rust-lang.org/book/ch20-04-advanced-functions-and-closures.html"
      },
      {
        "id": "20.5",
        "titleEn": "Macros",
        "url": "https://doc.rust-lang.org/book/ch20-05-macros.html"
      }
    ]
  },
  {
    "id": "ch21",
    "number": 21,
    "title": "Progetto finale: web server multithread",
    "titleEn": "Final Project: Building a Multithreaded Web Server",
    "week": 11,
    "url": "https://doc.rust-lang.org/book/ch21-00-final-project-a-web-server.html",
    "sections": [
      {
        "id": "21.1",
        "titleEn": "Building a Single-Threaded Web Server",
        "url": "https://doc.rust-lang.org/book/ch21-01-single-threaded.html"
      },
      {
        "id": "21.2",
        "titleEn": "From Single-Threaded to Multithreaded Server",
        "url": "https://doc.rust-lang.org/book/ch21-02-multithreaded.html"
      },
      {
        "id": "21.3",
        "titleEn": "Graceful Shutdown and Cleanup",
        "url": "https://doc.rust-lang.org/book/ch21-03-graceful-shutdown-and-cleanup.html"
      }
    ]
  },
  {
    "id": "appendix",
    "number": 22,
    "title": "Appendici",
    "titleEn": "Appendix",
    "week": 11,
    "url": "https://doc.rust-lang.org/book/appendix-00.html",
    "sections": [
      {
        "id": "22.1",
        "titleEn": "A - Keywords",
        "url": "https://doc.rust-lang.org/book/appendix-01-keywords.html"
      },
      {
        "id": "22.2",
        "titleEn": "B - Operators and Symbols",
        "url": "https://doc.rust-lang.org/book/appendix-02-operators.html"
      },
      {
        "id": "22.3",
        "titleEn": "C - Derivable Traits",
        "url": "https://doc.rust-lang.org/book/appendix-03-derivable-traits.html"
      },
      {
        "id": "22.4",
        "titleEn": "D - Useful Development Tools",
        "url": "https://doc.rust-lang.org/book/appendix-04-useful-development-tools.html"
      },
      {
        "id": "22.5",
        "titleEn": "E - Editions",
        "url": "https://doc.rust-lang.org/book/appendix-05-editions.html"
      },
      {
        "id": "22.6",
        "titleEn": "F - Translations of the Book",
        "url": "https://doc.rust-lang.org/book/appendix-06-translation.html"
      },
      {
        "id": "22.7",
        "titleEn": "G - How Rust is Made and “Nightly Rust”",
        "url": "https://doc.rust-lang.org/book/appendix-07-nightly-rust.html"
      }
    ]
  }
];
