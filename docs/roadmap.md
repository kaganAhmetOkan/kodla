# Roadmap

Prioritized next steps grounded in the current codebase. Update this file when
items ship or priorities change.

## Short-term — finish the v0.1 editor loop

1. **Document shortcuts in README** — UI has no menus; README is the help surface
2. **Missing bindings** — Select All; Meta (Cmd) duplicates of Ctrl chords; Ctrl+Y redo
3. **Settings object** — replace the two HACKs (tab width, undo depth) with configurable values
4. **Dirty / unsaved state** — confirm before New/Open; `filename*` in window title
5. **Click mapping polish** — fix `pixelsToPosition` magic offset
6. **Add `@types/node`** — drop `@ts-expect-error` in `vite.config.ts`
7. **Unit tests** for `CanvasBuffer` + undo coalesce — highest ROI bug surface

## Medium-term — daily usability

8. Find (then replace)
9. Word motion, double-click select, Shift+Tab
10. IME composition events (required for non-Latin input)
11. Native File / Edit menus
12. Status line (line/col, UTF-8)
13. Bundle a monospace font or drop Geist from the stack
14. CI: typecheck + buffer tests on PR; optional Tauri build on tags
15. Safer / async file I/O for large files and non-UTF-8 handling

## Later (explicitly out of scope for now)

Syntax highlighting, LSP, project explorer, tabs/splits — only after the
plaintext loop above is solid.
