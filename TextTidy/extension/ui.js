const $ = id => document.getElementById(id);
const inp = $('in'), out = $('out'), optEmpty = $('optEmpty'), optDash = $('optDash'), optDot = $('optDot'), optDrew = $('optDrew'), optMouse = $('optMouse');
const opts = [optEmpty, optDash, optDot, optDrew];
const isExt = typeof chrome !== 'undefined' && !!(chrome.storage && chrome.storage.local);

const tidy = () => process(inp.value, optEmpty.checked, optDash.checked, optDot.checked, optDrew.checked);

function run() {
  const md = tidy();
  out.value = toPlain(md);
  const n = out.value === '' ? 0 : out.value.split('\n').length;
  const links = [...md.matchAll(LINK_RE)].length;
  const words = out.value.split(/\s+/).filter(w => w && w !== '-').length;
  const pl = (c, w) => c + ' ' + w + (c === 1 ? '' : 's');
  $('outHint').textContent = [pl(n, 'line'), pl(words, 'word'), pl(out.value.length, 'char')].concat(links ? [pl(links, 'link')] : []).join(' · ');
}

const timers = {};
function flash(btn, msg, cls) {
  btn.dataset.label ??= btn.textContent;
  clearTimeout(timers[btn.id]);
  btn.textContent = msg;
  btn.classList.remove('ok', 'warn');
  if (cls) btn.classList.add(cls);
  timers[btn.id] = setTimeout(() => { btn.textContent = btn.dataset.label; btn.classList.remove('ok', 'warn'); }, 1500);
}

// Plain copy = text only. Rich copy = HTML with clickable links, plus the plain text as fallback.
async function copy(rich) {
  const btn = $(rich ? 'copyRich' : 'copy');
  run();
  if (!out.value) return flash(btn, 'Empty', 'warn');
  const md = tidy();
  const plain = toPlain(md), html = rich ? toHtml(md) : null;
  try {
    if (html) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([plain], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
    else await navigator.clipboard.writeText(plain);
    return flash(btn, 'Copied', 'ok');
  } catch (e) {}
  const ok = copyViaEvent(document, plain, html);
  flash(btn, ok ? 'Copied' : 'Failed', ok ? 'ok' : 'warn');
}

const saveInput = () => { try { localStorage.setItem('textTidyInput', inp.value); } catch (e) {} };

async function paste() {
  const btn = $('paste');
  try {
    let text = null;
    if (navigator.clipboard.read) {
      try {
        for (const item of await navigator.clipboard.read()) {
          if (item.types.includes('text/html')) {
            const html = await (await item.getType('text/html')).text();
            if (hasLink(html)) { text = htmlToText(html); break; }
          }
        }
      } catch (e) {}
    }
    inp.value = text ?? await navigator.clipboard.readText();
    run(); saveInput(); flash(btn, 'Pasted', 'ok');
  } catch (e) { inp.focus(); flash(btn, 'Ctrl+V', 'warn'); }
}

// Ctrl+V: if the clipboard HTML contains links, insert text with [text](url) links; otherwise normal paste.
// Ctrl+Shift+V always pastes plain.
inp.addEventListener('paste', e => {
  const html = e.clipboardData && e.clipboardData.getData('text/html');
  if (!html || !hasLink(html)) return;
  e.preventDefault();
  const text = htmlToText(html);
  if (!document.execCommand('insertText', false, text)) inp.setRangeText(text, inp.selectionStart, inp.selectionEnd, 'end');
  run(); saveInput();
});

// Settings: chrome.storage in the extension (shared with the mouse-button script), localStorage standalone.
function readOpts() { return { e: optEmpty.checked, d: optDash.checked, p: optDot.checked, w: optDrew.checked, m: optMouse ? optMouse.value : 'off' }; }
function applyOpts(s) {
  s = Object.assign({}, DEFAULT_OPTS, s || {});
  optEmpty.checked = !!s.e; optDash.checked = !!s.d; optDot.checked = !!s.p; optDrew.checked = !!s.w;
  if (optMouse) optMouse.value = s.m;
  run();
}
function saveOpts() {
  const o = readOpts();
  if (isExt) chrome.storage.local.set({ [OPTS_KEY]: o });
  else try { localStorage.setItem('textTidyOpts4', JSON.stringify(o)); } catch (e) {}
}
if (isExt) chrome.storage.local.get(OPTS_KEY, r => applyOpts(r && r[OPTS_KEY]));
else { let s = null; try { s = JSON.parse(localStorage.getItem('textTidyOpts4')); } catch (e) {} applyOpts(s); }
if (!isExt && optMouse) optMouse.closest('.mouse').remove();

try { inp.value = localStorage.getItem('textTidyInput') || ''; } catch (e) {}
inp.addEventListener('input', () => { run(); saveInput(); });
opts.forEach(o => o.addEventListener('change', () => { saveOpts(); run(); }));
if (optMouse) optMouse.addEventListener('change', saveOpts);
$('copy').addEventListener('click', () => copy(false));
$('copyRich').addEventListener('click', () => copy(true));
$('paste').addEventListener('click', paste);
$('clear').addEventListener('click', () => { inp.value = ''; run(); saveInput(); inp.focus(); });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); copy(e.shiftKey); } });
run();
inp.focus();
