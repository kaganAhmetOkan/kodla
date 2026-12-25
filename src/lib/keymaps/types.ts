export type KeymapPlatform = "windows" | "macos" | "linux";

export type CommandName =
  | "openFile"
  | "openNewFile"
  | "saveFile"
  | "saveFileAs"
  | "pasteText"
  | "copyText"
  | "cutText"
  | "undo"
  | "redo"
  | "selectAll"
  | "moveLeft"
  | "moveRight"
  | "moveUp"
  | "moveDown"
  | "backspace"
  | "delete"
  | "enter"
  | "tab"
  | "home"
  | "end"
  | "pageUp"
  | "pageDown";

export type KeymapJson = Record<string, string>;
