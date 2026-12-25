# Roadmap

Prioritized next steps grounded in the current codebase. Update this file when
items ship or priorities change.

## Short-term — finish the v0.1 editor loop

1. **Missing bindings** — Select All; Ctrl+Y / Cmd+Y redo
2. **Settings object** — replace the two HACKs (tab width, undo depth) with configurable values
3. **Dirty / unsaved state** — confirm before New/Open; `filename*` in window title
4. **Click mapping polish** — fix `pixelsToPosition` magic offset
5. **Add `@types/node`** — drop `@ts-expect-error` in `vite.config.ts`
6. **Unit tests** for `CanvasBuffer` + undo coalesce — highest ROI bug surface

## Medium-term — daily usability

7. Find (then replace)
8. Word motion, double-click select, Shift+Tab
9. IME composition events (required for non-Latin input)
10. Native File / Edit menus
11. Status line (line/col, UTF-8)
12. Bundle a monospace font or drop Geist from the stack
13. CI: typecheck + buffer tests on PR; optional Tauri build on tags
14. Safer / async file I/O for large files and non-UTF-8 handling

## Later (explicitly out of scope for now)

Syntax highlighting, LSP, project explorer, tabs/splits — only after the
plaintext loop above is solid.
