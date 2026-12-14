// Collegamento capitoli del Rust Book <-> esercizi Rustlings, eseguibili nel browser su Weblings
// (https://weblings.forest-anderson.ca/#rustlings — sito non ufficiale: Rustlings + toolchain Rust compilato in WASM).
// Weblings non ha link diretti al singolo esercizio: si apre la lista e si sceglie il gruppo indicato.
// Gruppi verificati sul sito il 2026-12-09 (94 esercizi, da 00_intro a 23_conversions + 3 quiz).
window.RUSTLINGS = {
  url: "https://weblings.forest-anderson.ca/#rustlings",
  checkedAt: "2026-12-09",
  byChapter: {
    ch01: ["00_intro"],
    ch03: ["01_variables", "02_functions", "03_if", "04_primitive_types", "quizzes/quiz1"],
    ch04: ["06_move_semantics"],
    ch05: ["07_structs"],
    ch06: ["08_enums", "12_options"],
    ch07: ["10_modules"],
    ch08: ["05_vecs", "09_strings", "11_hashmaps", "quizzes/quiz2"],
    ch09: ["13_error_handling"],
    ch10: ["14_generics", "15_traits", "16_lifetimes", "quizzes/quiz3"],
    ch11: ["17_tests"],
    ch13: ["18_iterators"],
    ch15: ["19_smart_pointers"],
    ch16: ["20_threads"],
    ch20: ["21_macros", "23_conversions"],
    appendix: ["22_clippy"]
  }
};
