# Labrador

A personal note-taking and literature app for researchers. It is a single self-contained `labrador.html` file: open it with a double-click in Edge or Chrome. No install, no server, no plugins. It reads and writes an ordinary folder of `.md` and `.pdf` files that you choose, through the browser's File System Access API.

Current version: **0.13.1**

## Features

- Markdown live-preview editor with `[[wikilinks]]`, backlinks, tags, callouts, tables, task checkboxes with `due:` and `priority:`, LaTeX, images (zoom and resize) and color palettes
- Tabs, previous/next history, quick switcher (`Ctrl/Cmd+O`), search, graph view with options
- Folder tree: drag notes **and folders** to move them (links are updated, deleted items go to a hidden `.trash`)
- Split view up to 4 panes, with adjustable widths and heights
- PDF viewer: highlights and notes saved inside the PDF (original backed up in `.pdf-originals`), text search, page jump
- Literature manager: one folder per resource under `Literature/<citekey>/` (PDF, note, `ref.bib`), generated `Literature/references.bib` for your own LaTeX file, status, relevance, topics, typed connections shown in the graph, synthesis notes
- View settings: theme, accent color, font and size

## What is new in 0.13.1

- Checkboxes in notes (every `- [ ]` and `- [x]`, including inside callouts) are now square, with a 2 px corner radius, the same as on the Tasks page. No other change. `tests/v0131.py` checks it.

## What is new in 0.13.0: Tasks

A Tasks button in the rail (between Graph and Tools) opens the Tasks page. A small badge shows how many tasks are due today or overdue. Alt + A focuses the quick-add box from anywhere.

**Where tasks live.** Only in the `Tasks/` folder of your Labrador folder, as plain Markdown:
- `Tasks/Inbox.md` quick captures, `Tasks/Tasks.md` sorted tasks, `Tasks/Projects/<name>.md` one file per project (sub-tasks on top, context notes below), `Tasks/Archive/<yyyy-mm>.md` archive (and `Tasks/Archive/Projects/` for finished projects).
- A task is a line: `- [ ] title due:2026-12-27 plan:2026-12-26 snooze:2026-12-30 priority:high status:someday added:... touched:... done:...`. `priority:high` is the existing marker and means "important". Checkboxes elsewhere in your notes are not picked up; they keep working inside their notes.

**Views** (the page opens on the Inbox)
- Inbox: new captures. Click a row to sort it: Do today, Do tomorrow, Due on…, Important, File without a date, Move to project…, Snooze…, Someday, Edit, Open file, Drop. Items waiting more than 2 days turn amber.
- Today: Overdue, Today (warning above 5), Coming up (7 days). A bar shows how full the day is.
- Matrix: Do now (important and urgent), Plan (important), Quick or delegate (urgent), Later. Urgent means due within 2 days or overdue.
- Projects: progress, next action, sub-tasks on the left and the rendered context note on the right (wikilinks open the note). "Edit the project file" opens the Markdown.
- Review: stale tasks (no date, untouched 14 days: Keep, Snooze, Someday, Drop), Snoozed, Someday, and "Archive finished tasks now".

**Quick add.** `call Jean fri !` understands today / tomorrow / weekday names / `3d` / `2w` / `24/12` / `2026-12-24` (English and French words) and `!` for important. A task with a date or `!` goes to Tasks.md, anything else to the Inbox. A preview under the box shows what will happen.

**Keeping it small.** Finished tasks stay visible, struck through, until the next day, and move to the archive after 7 days. Dropped tasks are archived, never deleted. Snoozed and Someday tasks are hidden from daily views.

- No security change. Probe and all tests pass; `tests/v0130.py` covers the Tasks page.

## What is new in 0.12.0

**Left rail and menus**
- Alt + L opens the Literature page (Ctrl + L belongs to the browser's address bar, so it was not used).
- The Shortcuts button is now an entry in the Tools pop-up ("Keyboard shortcuts").
- Settings is a rail button, always the lowest one. The Settings window now holds "Change folder". The left sidebar no longer has a bottom button area.

**Find in a PDF**
- A "Find in file" box sits in the PDF toolbar. Ctrl/Cmd + F focuses it while a PDF is open. It counts matches over the whole document ("3 / 12"), highlights them (the current one in orange) and moves with Enter / Shift + Enter or the arrow buttons. Esc clears it. The PDF file itself is never changed.

**Graph options** (the "Graph options" button above the graph, saved between sessions)
- Filters: a search box (plain words look in name, path and text; or use the query types below), and switches for Orphans (no links), PDF files, and End notes (notes with no outgoing link but at least one incoming link).
- Groups: each group is a query and a colour. The first matching group colours the node. Query types: `path:` (words in the file's path or folder), `tag:` (tag, nested tags included, `#` optional), `line:` (all words on the same line; for PDFs one page counts as a line), `section:` (words in a heading). Several words must all match; use quotes for a phrase. Groups can be added and removed. The old per-tag colours were converted into `tag:` groups the first time you open this version.
- Display: size nodes by connections, node size, link thickness, text fade threshold (labels appear only when zoomed in enough) and arrows (direction of the link).
- Forces: center force, repel force, link force, link distance. "Reset display and forces" restores defaults and keeps filters and groups.
- No security change. Probe and all tests pass.

## What is new in 0.11.2

- Web addresses written in a note are clickable again. A click, Ctrl/Cmd+click or middle-click on `[text](https://...)`, `<https://...>` or a bare `https://...` opens it in a new tab. The pointer turns into a hand over a link. To edit a link's text, move into it with the arrow keys, or select it first (a click with text selected does not open anything).
- Security: the opening is done by `guard.js` (`labOpenLink`), which only accepts a real user event (`isTrusted`) and only http, https or mailto. The new tab has no connection back to Labrador (`noopener,noreferrer`). A script cannot call it with a fake event, and `window.open`, navigation and WebRTC stay blocked. `tests/v0112.py` checks all of this.

## What is new in 0.11.1

- Bullet points are now dark grey instead of the accent colour.
- Dark theme: the text cursor is white.
- PDF outline: every section with sub-sections has a small arrow to fold or unfold it, and a "Collapse all" / "Expand all" button sits above the list. The folded state is kept while you stay on the same PDF.
- The icon rail is wider (56 px) with slightly larger buttons and icons.
- Graph: dragging a node is smooth. The node eases toward the pointer instead of jumping, and the rest of the graph reacts gently instead of being fully re-energised on every grab.
- The Labrador logo (browser tab icon) is now #4c6fd0. The sample palette inserted by the Tools menu uses the same colour.
- No change to security: `tests/probe.py` still passes and nothing new contacts the outside.

## What is new in 0.11.0

- **Icon rail.** A narrow, always-visible bar to the left of the sidebar. It holds three icon-only buttons: Literature (open book), Graph, and Tools (wrench). The name appears when you hover a button, and the open view is highlighted. The Literature and Graph buttons left the sidebar; Change folder, Shortcuts and Settings stay there. The icons are original drawings made for Labrador.
- **Tools pop-up.** Click the wrench to choose a tool: **Insert table** (also `Alt + T`), **Insert palette**, and **LaTeX macros** (opens, or creates, `Macros.md`). Table and palette are greyed out when no note is open. The old Insert table and Insert palette buttons in the top bar are removed.
- **Bullets.** Lines starting with `-`, `*` or `+` now show a bullet (nested lists too). The text file is unchanged. Task lines (`- [ ]`) and horizontal rules are left alone.
- **PDF outline.** The right sidebar lists the PDF's own bookmarks under "Outline"; click an entry to jump to its page. A PDF with no bookmarks says so. Open the right panel with the button at the top right.
- **LaTeX.**
  - Typing `$` writes the closing `$` and puts the cursor between them. Typing `$` again steps over the closing one. Typing `$` twice in a row gives `$$ $$` for display math. Backspace on an empty `$|$` removes both. With text selected, `$` wraps the selection.
  - While the cursor is inside a formula, its source is shown in a monospace, tinted font, and a rendered preview appears under the line.
  - **Macros.** Put your definitions in a note named `Macros.md` at the top of your folder (the Tools menu creates a template). Supported: `\newcommand`, `\renewcommand`, `\providecommand` with a number of arguments (`\newcommand{\norm}[1]{\left\lVert #1 \right\rVert}`), `\DeclareMathOperator` (and the starred form), and `\def`. Optional arguments in square brackets are not supported. Macros are reloaded each time you open a note, so reopen a note after changing `Macros.md`.
- **Literature page.** The split-screen button has a new icon.

## What is new in 0.10.3

- **Web links work again.** A real click by you on a web link (http, https, mailto) opens it in a new tab, with no referrer and no connection back to Labrador, and Labrador stays where it is. Links that a script tries to click or open on its own are still blocked, with a toast. The aim of the security work is that nobody but you can send data out of Labrador or reach your files, not to stop you from browsing.

## What is new in 0.10.2

- **Stacked panes:** when two notes are stacked in a column, drag the horizontal divider between them to change their heights. Each column keeps its own height, double-click resets to equal, and the arrow keys work when the divider is focused. Heights are remembered.

## What is new in 0.10.1 (security)

- **Navigation, pop-ups and WebRTC are now blocked.** A guard (`src/guard.js`) runs before every other line of code. It removes WebRTC, allows `window.open` only for this same file (the Split-screen view), cancels any navigation other than a reload, a `#hash` of this file or a download of a file Labrador itself produced, and cancels link clicks that a script makes on its own (a real click by you is allowed, see 0.10.3). A toast tells you when something was blocked.
- **Automated test:** `tests/probe.py` makes 19 attempts to reach a local listener (fetch, image, beacon, XHR, WebSocket, form, iframe, script, prefetch, three ways of `window.open`, `location.href`, `assign`, `replace`, meta refresh, two kinds of link click), from a local page and from a `file://` page, plus a check that a real user click on a link still opens it safely. It must pass before every delivery. Version 0.10.0 fails it, 0.10.1 and later pass.
- DNS prefetching is switched off in the page head.

## What is new in 0.10.0

- **Split panes:** drag the divider between two columns to change their widths. Double-click it to reset. The width is remembered.
- **Folders:** folders in the left tree can be dragged onto another folder, or onto empty space to move them to the main folder. Links to the notes inside are updated, open tabs follow, PDF backups move with the folder. The `Literature` folder cannot be moved or filled this way (use the Literature page).
- **PDF view:** "Create literature note" is removed (the Literature page replaces it; existing `- notes.md` files are untouched). A "Page [ ] / N" box lets you type a page number and press Enter. A number above the last page goes to the last page.
- **Left tree:** folder names are in normal weight.
- **Version label:** now at the bottom of the left sidebar.
- **Tabs:** restyled like browser tabs (active tab joined to the page, separators, round close button). Drag to reorder and the close buttons are kept.
- **Previous/next arrows:** faded when there is no previous or next note.
- **Literature page:**
  - the first column is now "References"
  - clicking a title opens the PDF only (the note if the resource has no PDF yet)
  - status is a colored pill: read in green, reading in orange, to read in purple
  - relevance is five green dots: click a dot to set it, click the same dot again to clear it
  - new "Split-screen view" button on each row: the PDF opens in this window and a second Labrador window opens on the matching note, placed on the right half of the screen. Snap this window to the left half (`Win + Left`) to work side by side.

### Using two windows

The second window is the same file, sharing the same folder. It shows a notice at the top. If the same note is edited in both windows, Labrador saves the later change as a separate `(conflict …)` note instead of overwriting. The second window does not overwrite the first window's remembered tabs. If your browser asks to allow the folder again in the new window, allow it once.

## Security

The page has a strict Content-Security-Policy: no network, no frames, no workers, no external fonts or scripts, and the script is pinned by its hash. On top of that, since 0.10.1 a guard script blocks page navigation, pop-ups (except the same-file second window) and WebRTC. All libraries are bundled (CodeMirror 6, markdown-it, KaTeX, PDF.js, pdf-lib). The app stores only view settings, the tab list and a reference to the chosen folder in the browser, never copies of your notes. Markdown is rendered with raw HTML disabled.

**Tested on 0.10.3 with a local listener** (`tests/probe.py`, from `http://` and `file://`): all 19 outside-contact attempts blocked, WebRTC absent, the same-file second window, reloads, the `references.bib` download and real clicks on web links still work.

**Honest limits.** A web page cannot fully guarantee isolation. The guard relies on the browser's Navigation API (Chrome and Edge, version 102 and later) and on the page's own code being the only code that runs, which the policy enforces. Firefox is not supported. The strongest guarantee remains your company policy or an offline-only browser profile. Run `python3 tests/run_all.py` before trusting any rebuilt file.

## Building from source

The repository now holds a readable source tree. The 3 MB of minified libraries and fonts are kept in separate files you never need to edit.

```
src/head.html     page head with the Content-Security-Policy
src/guard.js      outside-contact guard, runs first (do not remove)
src/app.css       styles (fonts are placeholders)
src/data-urls.json  embedded fonts and images for app.css
src/mid.html      page markup
src/vendor.js     bundled libraries and the early app code (minified, do not edit)
src/app.js        readable app code (edit this)
src/tail.html     closing tags
build.py          assembles dist/labrador.html and recomputes the script hash
tests/            headless Chrome tests (need playwright and Chrome); run_all.py builds and runs all, probe.py is the security test
```

Build: `python3 build.py` writes `dist/labrador.html`. The script hash in the Content-Security-Policy is recomputed on every build; if it is wrong the page is blank.

## Version history

| Version | Content |
|---|---|
| 0.1.0 | Markdown editor, wikilinks, backlinks, PDF view and annotation, search, LaTeX, images, graph |
| 0.2.0 | Rename and delete with link updates, view settings |
| 0.3.x | Callouts, tags, PDF text search, quick switcher, new note, tasks |
| 0.4.x | Folder tree, tables, outline, retractable panels, name and logo |
| 0.6.0 to 0.7.0 | Tabs, history arrows, nested lists, shortcuts dialog, graph options |
| 0.8.0 | Drag notes between folders, split view, image zoom and resize, color palettes |
| 0.9.0 | Literature manager |
| 0.10.1 | Security: navigation, pop-up and WebRTC guard, automated outside-contact probe |
| 0.10.2 | Adjustable heights for stacked panes |
| 0.10.3 | Web links clickable again (new tab, no opener or referrer); script-made clicks still blocked |
| 0.11.0 | Icon rail with Literature, Graph and Tools; Tools pop-up; bullets for lists; PDF outline; `$` auto-close, equation source style and live preview, `Macros.md` for `\newcommand` |
| 0.11.1 | Grey bullets, white cursor in dark theme, collapsible PDF outline with Collapse all, wider icon rail, smooth graph dragging, logo colour #4c6fd0 |
| 0.11.2 | Clickable web addresses in notes (click, Ctrl+click, middle-click) opening a new tab, via a trusted-event-only opener in the guard |
| 0.12.0 | Alt+L Literature, Settings rail button with Change folder, Shortcuts in Tools, PDF find bar, graph panel with filters, groups (path/tag/line/section), display and force options |
| 0.13.0 | Tasks: Inbox, Today, Matrix, Projects with context, Review; plain Markdown in Tasks/; quick-add with dates; Alt+A; archive rules |
| 0.13.1 | Square checkboxes in notes |
| 0.10.0 | Adjustable panes, folder drag and drop, PDF page jump, browser-style tabs, literature page restyle, Split-screen view in a second window, source tree |
