# Labrador

A personal note-taking and literature app for researchers. It is a single self-contained `labrador.html` file: open it with a double-click in Edge or Chrome. No install, no server, no plugins. It reads and writes an ordinary folder of `.md` and `.pdf` files that you choose, through the browser's File System Access API.

Current version: **0.10.0**

## Features

- Markdown live-preview editor with `[[wikilinks]]`, backlinks, tags, callouts, tables, task checkboxes with `due:` and `priority:`, LaTeX, images (zoom and resize) and color palettes
- Tabs, previous/next history, quick switcher (`Ctrl/Cmd+O`), search, graph view with options
- Folder tree: drag notes **and folders** to move them (links are updated, deleted items go to a hidden `.trash`)
- Split view up to 4 panes, with an adjustable width
- PDF viewer: highlights and notes saved inside the PDF (original backed up in `.pdf-originals`), text search, page jump
- Literature manager: one folder per resource under `Literature/<citekey>/` (PDF, note, `ref.bib`), generated `Literature/references.bib` for your own LaTeX file, status, relevance, topics, typed connections shown in the graph, synthesis notes
- View settings: theme, accent color, font and size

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

The page has a strict Content-Security-Policy: no network, no frames, no workers, no external fonts or scripts, and the script is pinned by its hash. All libraries are bundled (CodeMirror 6, markdown-it, KaTeX, PDF.js, pdf-lib). The app stores only view settings, the tab list and a reference to the chosen folder in the browser, never copies of your notes.

**Known limits (checked on 0.10.0 with a local test listener):**

| Attempt | Result |
|---|---|
| `fetch()`, image request, beacon | blocked |
| form submit | blocked |
| page navigation (`location.href`) | **not blocked** |
| `window.open` | **not blocked** (the Split-screen view button uses it, for this same file only) |
| WebRTC | **available** to the page |

So the policy stops background connections but not navigation, pop-ups or WebRTC. This only matters if malicious code were ever able to run in the page, and the app renders Markdown with raw HTML disabled. Hardening (blocking outside navigation and WebRTC, while allowing only the same-file window) is planned as its own release. For a guarantee that does not depend on the page, use your company policy or an offline-only browser profile.

## Building from source

The repository now holds a readable source tree. The 3 MB of minified libraries and fonts are kept in separate files you never need to edit.

```
src/head.html     page head with the Content-Security-Policy
src/app.css       styles (fonts are placeholders)
src/data-urls.json  embedded fonts and images for app.css
src/mid.html      page markup
src/vendor.js     bundled libraries and the early app code (minified, do not edit)
src/app.js        readable app code (edit this)
src/tail.html     closing tags
build.py          assembles dist/labrador.html and recomputes the script hash
tests/            headless Chrome tests (need playwright and Chrome)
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
| 0.10.0 | Adjustable panes, folder drag and drop, PDF page jump, browser-style tabs, literature page restyle, Split-screen view in a second window, source tree |
