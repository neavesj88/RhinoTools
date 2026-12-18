// Text Tidy core: shared by the page UI and the in-page mouse-button content script.
// Links are held in the text as [text](url). URL brackets/spaces are percent-encoded, text brackets backslash-escaped.
const LINK_RE = /\[((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)/g;
const escText = t => t.replace(/[\[\]\\]/g, '\\$&');
const unescText = t => t.replace(/\\(.)/g, '$1');
const encUrl = u => u.replace(/[()\s]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
const escHtml = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DEFAULT_OPTS = { e: true, d: true, p: true, w: true, m: 'forward' };
const OPTS_KEY = 'ttOpts2';

// Drew: drop everything before the first "real" character. Real = letter, number, ( ) [ ],
// $ directly before a number, or a minus sign before a number or $number (so "$50", "-5", "-$5" survive).
function stripLead(l) {
  let i = 0;
  while (i < l.length) {
    const ch = String.fromCodePoint(l.codePointAt(i));
    if (/[\p{L}\p{N}()\[\]]/u.test(ch)) break;
    const rest = l.slice(i + 1);
    if (ch === '$' && /^\p{N}/u.test(rest)) break;
    if ((ch === '-' || ch === '−') && /^\$?\p{N}/u.test(rest)) break;
    i += ch.length;
  }
  return l.slice(i);
}

// Leading whitespace is always stripped. "- " format: a hyphen followed by whitespace, or a lone hyphen.
function process(text, removeEmpty, addDash, removeDot, drew) {
  let lines = text.replace(/\r\n?/g, '\n').split('\n').map(l => l.trimStart());
  // Strips one trailing full stop (and any trailing whitespace before it); leaves "..." alone.
  if (removeDot) lines = lines.map(l => /[^.]\.\s*$|^\.\s*$/.test(l) ? l.replace(/\.\s*$/, '') : l);
  if (drew) lines = lines.map(stripLead);
  // Empty = blank, whitespace-only, or a bare "-" bullet with no text.
  if (removeEmpty) lines = lines.filter(l => !/^-?\s*$/.test(l));
  if (addDash || drew) lines = lines.map(l => {
    if (l.trim() === '') return l;
    if (/^-(\s|$)/.test(l)) return l.replace(/^-\s*/, '- ');
    return '- ' + l;
  });
  return lines.join('\n');
}

const toPlain = md => md.replace(LINK_RE, (m, t) => unescText(t));

function linkifyBare(t) {
  return escHtml(t).replace(/https?:\/\/[^\s<"]+/g, u => {
    const tail = (u.match(/[.,;:!?)\]]+$/) || [''])[0];
    const url = tail ? u.slice(0, -tail.length) : u;
    return '<a href="' + url + '">' + url + '</a>' + tail;
  });
}

function toHtml(md) {
  return md.split('\n').map(line => {
    let html = '', last = 0;
    for (const m of line.matchAll(LINK_RE)) {
      html += linkifyBare(line.slice(last, m.index)) + '<a href="' + escHtml(m[2]) + '">' + escHtml(unescText(m[1])) + '</a>';
      last = m.index + m[0].length;
    }
    return html + linkifyBare(line.slice(last));
  }).join('<br>\n');
}

// Converts HTML to lines of text, keeping http(s)/mailto links as [text](url).
function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, head, title, meta, template').forEach(n => n.remove());
  const BLOCK = /^(P|DIV|LI|TR|H[1-6]|UL|OL|TABLE|BLOCKQUOTE|PRE|SECTION|ARTICLE|HEADER|FOOTER|DL|DT|DD|HR)$/;
  let res = '';
  (function walk(n) {
    if (n.nodeType === 3) { res += n.nodeValue.replace(/\s+/g, ' '); return; }
    if (n.nodeType !== 1) return;
    const t = n.tagName;
    if (t === 'BR') { res += '\n'; return; }
    const block = BLOCK.test(t);
    if (block) res += '\n';
    if (t === 'TD' || t === 'TH') res += ' ';
    const href = t === 'A' ? n.getAttribute('href') || '' : '';
    if (/^(https?:|mailto:)/i.test(href)) {
      const label = n.textContent.replace(/\s+/g, ' ').trim();
      if (label) res += '[' + escText(label) + '](' + encUrl(href.trim()) + ')';
      return;
    }
    for (const c of n.childNodes) walk(c);
    if (block) res += '\n';
  })(doc.body);
  return res.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

const hasLink = html => /<a\s[^>]*href\s*=\s*["']?(https?:|mailto:)/i.test(html);

// Writes plain (and optionally HTML) to the clipboard through a copy event.
function copyViaEvent(doc, plain, html) {
  const h = e => { e.clipboardData.setData('text/plain', plain); if (html) e.clipboardData.setData('text/html', html); e.preventDefault(); e.stopImmediatePropagation(); };
  const w = doc.defaultView;
  w.addEventListener('copy', h, true);
  let ok = false;
  try { ok = doc.execCommand('copy'); } catch (e) {}
  w.removeEventListener('copy', h, true);
  return ok;
}
