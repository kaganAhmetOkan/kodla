# Roadmap

Prioritized next steps grounded in the current codebase. Update this file when
items ship or priorities change.

## Short-term — finish the v0.1 editor loop

1. **Dirty / unsaved state** — confirm before New/Open; `filename*` in window title
2. **Click mapping polish** — fix `pixelsToPosition` magic offset
3. **Add `@types/node`** — drop `@ts-expect-error` in `vite.config.ts`
4. **Unit tests** for `CanvasBuffer` + undo coalesce — highest ROI bug surface

## Medium-term — daily usability

5. Find (then replace)
6. Word motion, double-click select, Shift+Tab
7. IME composition events (required for non-Latin input)
8. Native File / Edit menus
9. Status line (line/col, UTF-8)
10. Bundle a monospace font or drop Geist from the stack
11. CI: typecheck + buffer tests on PR; optional Tauri build on tags
12. Safer / async file I/O for large files and non-UTF-8 handling

## Later (explicitly out of scope for now)

Syntax highlighting, LSP, project explorer, tabs/splits — only after the
plaintext loop above is solid.
