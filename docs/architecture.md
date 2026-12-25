# Architecture

## Stack

| Layer           | Tech                                                                                                                       |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Desktop shell   | Tauri 2 (`src-tauri/`)                                                                                                     |
| Frontend        | React 19, Vite 8, TypeScript                                                                                               |
| Package manager | Bun (`bun.lock`)                                                                                                           |
| UI chrome       | Radix Themes (theme wrapper + CSS vars), react-hot-toast; chromeless canvas UI                                             |
| Rendering       | Custom HTML Canvas 2D (not textarea / CodeMirror / Monaco)                                                                 |
| Native I/O      | Custom Rust commands `read_file` / `write_file` / `read_user_keymap` / `read_user_settings`; dialog, clipboard, OS plugins |

## Module layout

```
main.tsx
  └─ Provider.tsx          Radix Theme + Toaster + useSystemTheme
       └─ App.tsx          single <canvas>
            └─ useCanvas   Editor lifecycle, DPI resize, user keymap + settings load
                 ├─ Editor.ts          keymap, settings, files, clipboard, undo
                 ├─ keymaps/           OS default JSON + loader
                 ├─ settings/          bundled defaults + user overlay loader
                 ├─ CanvasBuffer.ts    lines, caret, selection, edits
                 └─ CanvasRenderer.ts  gutter, text, selection, caret
```

React is a host. Almost all editor behavior lives in TypeScript classes under
`src/lib/`. The product is chromeless: one canvas, no menus/toolbars/settings UI.

| Module                 | Responsibility                                                                 |
| ---------------------- | ------------------------------------------------------------------------------ |
| `Editor`               | Command registry, keymap resolve, settings, file dialogs, clipboard, undo/redo |
| `keymaps/`             | Bundled per-OS defaults; merge optional `~/.kodla/keymaps.json`                |
| `settings/`            | Bundled editor + renderer defaults; merge optional `~/.kodla/settings.json`    |
| `CanvasBuffer`         | Line-array text model, caret/selection, edit operations                        |
| `CanvasRenderer`       | Canvas paint: gutter, selection, caret, dirty-line redraw                      |
| `src-tauri/src/lib.rs` | Sync `std::fs` commands; plugin wiring                                         |

## Keymaps

1. `@tauri-apps/plugin-os` `platform()` selects `windows` / `macos` / `linux` defaults
2. Merge `common.json` + OS file under `src/lib/keymaps/`
3. Optional user overlay from `read_user_keymap` (`$HOME/.kodla/keymaps.json`)
4. Chord → command name → `Editor` method registry

## Settings

1. Bundled `src/lib/settings/defaults.json` (tab width, undo depth, renderer colors/font/layout)
2. Optional user overlay from `read_user_settings` (`$HOME/.kodla/settings.json`)
3. Known keys shallow-merge over defaults; invalid values ignored
4. `Editor` applies editor keys; `CanvasRenderer.applySettings` applies renderer keys (CSS `--*` colors resolved via `getComputedStyle`)
5. `gutterWidth`: `-1` = no gutter; `0` = auto; `>0` = minimum width (still grows with line-number digit width)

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
