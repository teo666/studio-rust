// Evidenziatore di sintassi Rust minimale (nessuna dipendenza esterna).
window.highlightRust = (function () {
  const KW = new Set(('as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type union unsafe use where while yield').split(' '));
  const TY = new Set(('i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Some None Result Ok Err Box Rc Arc RefCell Cell Mutex HashMap HashSet Weak').split(' '));
  const RE = /(\/\/[^\n]*)|(\/\*[\s\S]*?\*\/)|(b?"(?:\\.|[^"\\])*")|('(?:\\.|[^'\\])'(?!\w))|('[a-zA-Z_]\w*)|(\b\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?(?:[iu](?:8|16|32|64|128|size)|f32|f64)?\b)|(\b[a-z_]\w*!)|(#!?\[[^\]]*\])|(\b[A-Za-z_]\w*\b)/g;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return function (code) {
    let out = '', last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(code))) {
      out += esc(code.slice(last, m.index));
      const t = esc(m[0]);
      let cls = null;
      if (m[1] || m[2]) cls = 'c';
      else if (m[3] || m[4]) cls = 's';
      else if (m[5]) cls = 'l';
      else if (m[6]) cls = 'n';
      else if (m[7]) cls = 'm';
      else if (m[8]) cls = 'a';
      else if (m[9]) cls = KW.has(m[9]) ? 'k' : TY.has(m[9]) || /^[A-Z]/.test(m[9]) ? 't' : null;
      out += cls ? `<span class="hl-${cls}">${t}</span>` : t;
      last = RE.lastIndex;
    }
    return out + esc(code.slice(last));
  };
})();
