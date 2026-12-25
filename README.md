# kodla

A simple canvas-based code editor built with Tauri and React.

Open and save files, edit text with selection and clipboard support, and undo/redo changes. No syntax highlighting, project explorer, or language services — just a focused plaintext editor.

## Shortcuts

Modifier is **Ctrl** on Windows/Linux and **Cmd** on macOS.

| Action             | Shortcut                            |
| ------------------ | ----------------------------------- |
| Open               | Ctrl/Cmd+O                          |
| New                | Ctrl/Cmd+N                          |
| Save               | Ctrl/Cmd+S                          |
| Save as            | Ctrl/Cmd+Shift+S                    |
| Copy / Cut / Paste | Ctrl/Cmd+C / X / V                  |
| Undo / Redo        | Ctrl/Cmd+Z / Ctrl/Cmd+Shift+Z or Y  |
| Select all         | Ctrl/Cmd+A                          |
| Move caret         | Arrows, Home, End, PageUp, PageDown |
| Extend selection   | Shift+arrows / Home / End / Page    |
| Tab                | Tab (N spaces, default 2)           |

### Custom keymaps

Bundled defaults live under `src/lib/keymaps/`. Optional user overlay (same JSON schema):

- Linux / macOS: `~/.kodla/keymaps.json`
- Windows: `%USERPROFILE%\.kodla\keymaps.json`

Example — rebind select all to Ctrl+Shift+A on Windows/Linux:

```json
{
  "Ctrl::Shift::KeyA": "selectAll"
}
```

Chords use `Editor.getChord` form (`Ctrl::KeyO`, `Shift::Meta::KeyS`, …). Values are command names such as `openFile`, `saveFile`, `undo`, `selectAll`. User keys shallow-merge over defaults; missing file is ignored. The app does not create this file for you.

### Custom settings

Bundled defaults live in `src/lib/settings/defaults.json` (tab width, undo depth, and renderer colors/font/layout). Optional user overlay (same JSON schema):

- Linux / macOS: `~/.kodla/settings.json`
- Windows: `%USERPROFILE%\.kodla\settings.json`

Example:

```json
{
  "tabWidth": 4,
  "undoDepth": 50,
  "fontSize": 18,
  "lineHeight": 28
}
```

Known keys shallow-merge over defaults; invalid or unknown keys are ignored. Color values may be CSS custom-property names (`--sand-11`) or concrete colors. Missing file is ignored. The app does not create this file for you.

`gutterWidth`: `-1` hides the line-number gutter; `0` sizes it automatically; any value `>0` is a minimum width (the gutter still grows if line numbers need more space).

## Docs

Development status, architecture, and roadmap live under [`docs/`](./docs/).

## License

This project is licensed under the [GNU Affero General Public License v3.0](https://choosealicense.com/licenses/agpl-3.0/) ([`LICENSE`](LICENSE)).
