# Labrador

Labrador is a local-first Markdown notes workspace. It runs from a single HTML file in a modern browser and works with a notes folder selected by the user. Notes remain ordinary Markdown files in that folder.

## Main features

- **Local Markdown workspace:** open a folder, create and organise notes and folders, edit Markdown, and save directly to the selected folder.
- **Markdown bullet lists:** lines beginning with `-` or `*` are recognised as unordered-list items and shown with a bullet marker in the editor.
- **Nested bullet trees:** press `Enter` on a list item to continue the list; press `Enter` on an empty list item to leave the list. Use `Tab` to indent a bullet into a child level and `Shift+Tab` to outdent it. Multi-line selections can be indented or outdented together.
- **Note title:** the note filename is displayed above the editor in a prominent first-level-heading style.
- **Multiple open tabs:** opened notes remain in the tab strip; select a tab to switch notes, use its close control to close it, and drag tabs to reorder them.
- **Navigation history:** the left and right arrow controls move backward and forward through recently viewed notes. `Alt+Left` and `Alt+Right` provide the same navigation.
- **Session restoration:** Labrador remembers the last viewed note and open-tab order, and attempts to reopen the last note when the selected folder is available on the next launch.
- **Keyboard shortcut reference:** use the **Shortcuts** button in the tab bar to see the current shortcut list. Update this list whenever a shortcut is added or changed.
- **Logo de Labrador** : le favicon de l’onglet du navigateur utilise le fichier vectoriel `labrador-logo.svg`, intégré directement dans le HTML pour conserver un fichier autonome.
- **Graph view:** linked notes are displayed as nodes and links. The layout settles and then freezes to avoid continuous node movement; dragging a node only triggers a short re-layout.
- **Graph customization:** assign and persist a color to each tag from the graph toolbar, and toggle node sizing according to the number of connections (degree).
- **Additional workspace tools:** backlinks, outline, PDF annotation, tags, themes, and adjustable side panels.

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| Open note switcher | `Ctrl/⌘ + O` |
| Create a new note | `Alt + N` |
| Save current note | `Ctrl/⌘ + S` |
| Focus note search | `Ctrl/⌘ + Shift + F` |
| Insert a Markdown table | `Alt + T` |
| Previous viewed note | `Alt + ←` |
| Next viewed note | `Alt + →` |
| Indent bullet / create nested bullet level | `Tab` |
| Outdent bullet | `Shift + Tab` |

## Run

1. Open `research-notes.html` in a recent version of Chrome or Edge.
2. Select **Open notes folder** and grant access to the folder containing your Markdown notes.
3. Create or open a note from the left-hand file tree.

The browser's File System Access API is required for direct folder editing. Folder permission may need to be granted again after restarting the browser.

## Version

Current application version: **0.7.0**.
