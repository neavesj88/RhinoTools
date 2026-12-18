// Text Tidy mouse binding: select text on a page, press the bound mouse button,
// and the tidied text goes to the clipboard. Hold Shift for a rich copy (links kept).
// With nothing selected the button behaves normally.
(() => {
  if (window.__textTidyMouse) return;
  window.__textTidyMouse = true;
  let opts = Object.assign({}, DEFAULT_OPTS);
  chrome.storage.local.get(OPTS_KEY, r => { if (r && r[OPTS_KEY]) Object.assign(opts, r[OPTS_KEY]); });
  chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c[OPTS_KEY]) opts = Object.assign({}, DEFAULT_OPTS, c[OPTS_KEY].newValue || {}); });
  const BTN = { back: 3, forward: 4, middle: 1 };

  function selectedText() {
    const a = document.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /^(text|search|url|email|tel)$/i.test(a.type)))) {
      return a.selectionEnd > a.selectionStart ? a.value.slice(a.selectionStart, a.selectionEnd) : null;
    }
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const div = document.createElement('div');
    for (let i = 0; i < sel.rangeCount; i++) div.append(sel.getRangeAt(i).cloneContents());
    return hasLink(div.innerHTML) ? htmlToText(div.innerHTML) : sel.toString();
  }

  function toast(msg, bad) {
    const host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;right:16px;bottom:16px;pointer-events:none';
    const box = document.createElement('div');
    box.textContent = msg;
    box.style.cssText = 'font:600 13px system-ui,sans-serif;color:#fff;background:' + (bad ? '#9b2c2c' : '#276749') + ';padding:8px 12px;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.4);transition:opacity .3s';
    host.attachShadow({ mode: 'open' }).append(box);
    (document.body || document.documentElement).append(host);
    setTimeout(() => { box.style.opacity = '0'; }, 1200);
    setTimeout(() => host.remove(), 1600);
  }

  let pending = null, swallowAux = false;
  const bound = e => opts.m && opts.m !== 'off' && e.button === BTN[opts.m];
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };

  addEventListener('mousedown', e => {
    if (!bound(e)) return;
    const t = selectedText();
    if (!t || !t.trim()) { pending = null; return; }
    pending = t; stop(e);
  }, true);

  addEventListener('mouseup', e => {
    if (!pending || !bound(e)) return;
    stop(e);
    const md = process(pending, opts.e, opts.d, opts.p, opts.w);
    pending = null; swallowAux = true;
    const plain = toPlain(md), html = e.shiftKey ? toHtml(md) : null;
    if (!plain.trim()) return toast('Text Tidy: nothing left after tidy', true);
    let ok = copyViaEvent(document, plain, html);
    const n = plain.split('\n').length, msg = 'Text Tidy: copied ' + n + ' line' + (n === 1 ? '' : 's') + (html ? ' (rich)' : '');
    if (ok) return toast(msg);
    if (navigator.clipboard) navigator.clipboard.writeText(plain).then(() => toast(msg), () => toast('Text Tidy: copy blocked', true));
    else toast('Text Tidy: copy blocked', true);
  }, true);

  addEventListener('auxclick', e => { if (swallowAux && bound(e)) { swallowAux = false; stop(e); } }, true);
})();
