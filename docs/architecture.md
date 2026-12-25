# Architecture

## Stack

| Layer           | Tech                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------- |
| Desktop shell   | Tauri 2 (`src-tauri/`)                                                                              |
| Frontend        | React 19, Vite 8, TypeScript                                                                        |
| Package manager | Bun (`bun.lock`)                                                                                    |
| UI chrome       | Radix Themes (theme wrapper + CSS vars), react-hot-toast; chromeless canvas UI                      |
| Rendering       | Custom HTML Canvas 2D (not textarea / CodeMirror / Monaco)                                          |
| Native I/O      | Custom Rust commands `read_file` / `write_file` / `read_user_keymap`; dialog, clipboard, OS plugins |

## Module layout

```
main.tsx
  └─ Provider.tsx          Radix Theme + Toaster + useSystemTheme
       └─ App.tsx          single <canvas>
            └─ useCanvas   Editor lifecycle, DPI resize, user keymap load
                 ├─ Editor.ts          keymap, files, clipboard, undo
                 ├─ keymaps/           OS default JSON + loader
                 ├─ CanvasBuffer.ts    lines, caret, selection, edits
                 └─ CanvasRenderer.ts  gutter, text, selection, caret
```

React is a host. Almost all editor behavior lives in TypeScript classes under
`src/lib/`. The product is chromeless: one canvas, no menus/toolbars/settings UI.

| Module                 | Responsibility                                                       |
| ---------------------- | -------------------------------------------------------------------- |
| `Editor`               | Command registry, keymap resolve, file dialogs, clipboard, undo/redo |
| `keymaps/`             | Bundled per-OS defaults; merge optional `~/.kodla/keymaps.json`      |
| `CanvasBuffer`         | Line-array text model, caret/selection, edit operations              |
| `CanvasRenderer`       | Canvas paint: gutter, selection, caret, dirty-line redraw            |
| `src-tauri/src/lib.rs` | Sync `std::fs` commands; plugin wiring                               |

## Keymaps

1. `@tauri-apps/plugin-os` `platform()` selects `windows` / `macos` / `linux` defaults
2. Merge `common.json` + OS file under `src/lib/keymaps/`
3. Optional user overlay from `read_user_keymap` (`$HOME/.kodla/keymaps.json`)
4. Chord → command name → `Editor` method registry

## Text model

- Lines stored as `string[]` with a dirty flag for incremental redraw
- History: coalesced insert/backspace/delete plus atomic newline/tab
- Payload copies (`buffer.payload`) drive renderer updates each edit

## Capabilities

`src-tauri/capabilities/default.json`: core defaults, dialog, clipboard
read/write, `os:default`. File I/O is custom commands (not `tauri-plugin-fs`).

## Dev commands

```bash
bun install
bun run dev      # tauri dev
bun run build    # tauri build
bun run web:dev  # vite only
bun run web:build
```

Window defaults: 800×600, title `kodla`, identifier `com.ako.kodla`.
