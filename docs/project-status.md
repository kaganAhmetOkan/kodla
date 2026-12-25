# Project status

**Version:** 0.1.0  
**License:** AGPL-3.0-only  
**Last reviewed:** 2026-12-25

Kodla is a focused **canvas-drawn plaintext editor** built with Tauri and React.
It is a working early desktop app, not a stub. The README product claim matches
the code: open/save, selection, clipboard, undo/redo — no syntax highlighting,
project explorer, or language services.

## Implemented

| Area      | Behavior                                                               |
| --------- | ---------------------------------------------------------------------- |
| Files     | Open / new / save / save as (Ctrl on Windows/Linux, Cmd on macOS)      |
| Clipboard | Copy / cut / paste via Tauri clipboard plugin                          |
| History   | Undo / redo; coalesced edits; 20-entry cap                             |
| Keymaps   | Bundled per-OS JSON defaults; optional `~/.kodla/keymaps.json` overlay |
| Caret     | Arrows, Home/End, PageUp/PageDown, click, drag-select                  |
| Edit      | Insert, Backspace, Delete, Enter, Tab (2 spaces)                       |
| View      | Wheel scroll (Shift = horizontal), follow-caret, line numbers          |
| UX        | Toasts on open/save; system light/dark via Radix Themes                |

## Explicit debt

Only two labeled HACKs (both in `src/lib/Editor.ts`):

- Hard-coded 2-space tab
- Hard-coded undo history length of 20

## Notable gaps

User-visible missing primitives (not stubs — never added):

- Select all (`Ctrl+A` / `Cmd+A`)
- Find / replace
- Word-wise move/select, double-click word select, Shift+Tab unindent
- IME / composition events (non-Latin input will misbehave)
- Unsaved-changes guard; dirty marker in window title
- Status bar (line/col); native app menus; file drop
- Settings UI for tab width and undo depth

Engineering gaps:

- No unit/integration tests, lint config, or CI
- No `@types/node` (vite config uses `@ts-expect-error`)
- Geist Mono referenced in the font stack but not bundled
- `saveFile` / `saveFileAs` return `false` on success (skips full redraw)
- Click-to-caret uses a magic `-1.5` cell offset in `pixelsToPosition`

## Out of scope (by design)

Syntax highlighting, LSP, file tree, tabs/splits. Stay out until the plaintext
editing loop is solid — see [roadmap.md](./roadmap.md).
