# Text Tidy

Turns pasted text into clean `- ` lines for ticket notes, then copies it back out, either as plain text or with clickable links kept.

Comes in two forms with identical tidy logic:

- **`text-tidy.html`**: standalone page. Open it in any browser, nothing to install.
- **`extension/`**: Chromium extension (Chrome, Edge, Brave, Vivaldi and so on). Adds a toolbar pop-down, side panel, keyboard shortcut and a mouse-button "select and copy tidied" binding.

---

## How it works

Paste text into **Input**, the tidied version appears live in **Result**, hit **Copy**.

Leading whitespace is always stripped from every line. The four toggles (green = on, all on by default) do the rest:

| Toggle | What it does |
|---|---|
| **No blanks** | Removes empty lines, whitespace-only lines, and bare `-` bullets with no text. |
| **Add "- "** | Prefixes `- ` to every line that doesn't already start with a hyphen and a space. `-   text` is normalised to `- text`. |
| **No end .** | Removes one trailing full stop from each line. `...` is left alone. |
| **Drew** | Strips leading junk (bullets, `•`, `*`, `>`, `#`, numbering punctuation, emoji etc) up to the first real character, then prefixes `- `. Real = a letter, a number, `( ) [ ]`, `$` before a number, or a minus before a number, so `$50`, `-5` and `-$5` survive. Applies the `- ` prefix even if **Add "- "** is off. |

Example, all toggles on:

```
    • Rebooted the server.
1) Checked event log...

  -  Cleared print queue.
```

becomes

```
- Rebooted the server
- 1) Checked event log...
- Cleared print queue
```

### Buttons and shortcuts

| Control | Action |
|---|---|
| **Paste** | Reads the clipboard into Input. If the clipboard holds HTML with links, the links are kept. Falls back to "Ctrl+V" if the browser blocks clipboard read. |
| **Copy** / `Ctrl+Enter` | Copies the result as plain text. |
| **Copy rich** / `Ctrl+Shift+Enter` | Copies as HTML with clickable links, plus plain text as a fallback. Use this when pasting into a ticket, email or doc that accepts formatting. Bare `http(s)://` URLs are made clickable too. |
| **Clear** | Empties Input. |
| `Ctrl+V` in Input | Keeps links from copied web content. |
| `Ctrl+Shift+V` in Input | Always pastes plain, dropping links. |

The stats line under Result shows lines, words, characters and links. Input text and toggle settings are remembered between sessions (browser local storage, never sent anywhere).

### Extension-only features

- **Toolbar icon**: opens a compact pop-down. Shortcut `Alt+Shift+T`.
- **Right-click the toolbar icon**: **Open in side panel** (stays open beside the page) or **Open as narrow window**.
- **Mouse button binding** (the **Mouse** dropdown above Input, default **Fwd**): select text on any web page and press that mouse button. The tidied text goes straight to the clipboard and a green toast confirms it. Hold `Shift` while pressing it for a rich copy. With nothing selected the button does its normal job (back/forward/middle-click), so it doesn't get in the way. Set it to **Off** to disable.
- Settings are shared between the pop-down, side panel, window and mouse binding.

The mouse binding doesn't work on browser-internal pages (`chrome://`, `edge://`, the extension stores), as browsers block extensions there. Pages already open when the extension is installed need a refresh before the binding works on them.

---

## Installing the extension in a Chromium browser

The extension isn't in the Chrome Web Store; it's loaded as an unpacked extension straight from this folder.

1. Put the `TextTidy/extension` folder somewhere permanent (a clone of this repo is fine). The browser loads it from that location every launch, so don't delete or move it afterwards.
2. Open the extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Others: Menu > Extensions > Manage extensions
3. Turn on **Developer mode** (top-right toggle in Chrome and Brave, left-hand pane in Edge).
4. Click **Load unpacked** and select the `extension` folder (the one containing `manifest.json`).
5. Click the puzzle-piece icon in the toolbar and pin **Text Tidy** so its icon is always visible.

If the Developer mode toggle is greyed out or Load unpacked is missing, unpacked extensions are blocked by browser policy on that machine.

### Changing the keyboard shortcut

Go to `chrome://extensions/shortcuts` (or `edge://extensions/shortcuts`) and set **Open Text Tidy** to whatever you like. If `Alt+Shift+T` clashes with something, it will show as unset there.

### Updating

Pull the latest repo (or copy the new files over the old folder), then on the extensions page click the **reload** icon on the Text Tidy card. Refresh any open tabs to pick up the new mouse-binding script.

### Removing

Click **Remove** on the Text Tidy card on the extensions page.

---

## Maintenance note

`text-tidy.html` is `extension/tidy.html` with `core.js` and `ui.js` inlined. If you change the logic, update both so they stay in step. `extension/popup.html` is the same page with a fixed 400 x 540 size and the panes stacked. Bump `version` in `manifest.json` when the extension changes.
