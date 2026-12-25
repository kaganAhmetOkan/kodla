import { CanvasBuffer } from "./canvas/CanvasBuffer";
import { CanvasRenderer } from "./canvas/CanvasRenderer";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readText, writeText } from "@tauri-apps/plugin-clipboard-manager";
import { invoke } from "@tauri-apps/api/core";
import toast from "react-hot-toast";
import { shallowEquals } from "./shallowEquals";
import { getDefaultKeymapJson, loadKeymapJson } from "./keymaps";
import {
  getDefaultSettings,
  getRendererSettings,
  loadSettingsJson,
} from "./settings";

import type { Position } from "./canvas/CanvasBuffer";
import type { CommandName, KeymapJson } from "./keymaps";
import type { Settings } from "./settings";

export class Editor {
  private buffer: CanvasBuffer;
  private renderer: CanvasRenderer;
  private undoHistory: EditorChange[] = [];
  private redoHistory: EditorChange[] = [];
  private change: Partial<EditorChange> = {};
  private path: string | null = null;
  private keymap: Record<string, EditorCommand> = {};
  private settings: Settings = getDefaultSettings();

  constructor(canvas: HTMLCanvasElement) {
    this.buffer = new CanvasBuffer();
    this.renderer = new CanvasRenderer(
      canvas,
      this.buffer.cleanup,
      getRendererSettings(this.settings),
    );

    this.renderer.dispatchRender(this.buffer.payload, true);
    this.keymap = this.resolveKeymap(getDefaultKeymapJson());

    window.addEventListener("keydown", this.handleKeyboard);
    window.addEventListener("wheel", this.handleWheel);
    window.addEventListener("mousedown", this.handleMouseDown);
    window.addEventListener("mouseup", this.handleMouseUp);
  }

  readonly loadUserKeymap = async (): Promise<void> => {
    this.keymap = this.resolveKeymap(await loadKeymapJson());
  };

  readonly loadUserSettings = async (): Promise<void> => {
    this.settings = await loadSettingsJson();
    this.renderer.applySettings(getRendererSettings(this.settings));
    this.renderer.dispatchRender(this.buffer.payload, true);
  };

  static getChord(event: KeyboardEvent): string {
    let chord = event.code;

    if (event.metaKey) {
      chord = "Meta::".concat(chord);
    }

    if (event.shiftKey) {
      chord = "Shift::".concat(chord);
    }

    if (event.altKey) {
      chord = "Alt::".concat(chord);
    }

    if (event.ctrlKey) {
      chord = "Ctrl::".concat(chord);
    }

    return chord;
  }

  readonly destroy = (): void => {
    window.removeEventListener("keydown", this.handleKeyboard);
    window.removeEventListener("wheel", this.handleWheel);
    window.removeEventListener("mousedown", this.handleMouseDown);
    window.removeEventListener("mouseup", this.handleMouseUp);
  };

  readonly handleResize = (): void => {
    this.renderer.dispatchRender(this.buffer.payload, true);
  };

  private handleKeyboard = async (event: KeyboardEvent): Promise<void> => {
    const chord = Editor.getChord(event);
    let full = false;

    const shortcut = this.keymap[chord];
    const command = this.keymap[event.code];
    if (shortcut) {
      if (await shortcut(event)) {
        full = true;
      }
    } else if (command) {
      if (await command(event)) {
        full = true;
      }
    } else if (event.key.length === 1) {
      this.begin();

      const selection = this.buffer.deleteSelection();
      this.buffer.insertText(event.key);

      this.commit(event.key, selection, "insert");
    } else {
      return;
    }

    event.preventDefault();

    const payload = this.buffer.payload;
    if (this.renderer.syncScroll(payload.caret)) {
      full = true;
    }

    this.renderer.dispatchRender(payload, full);
  };

  private handleWheel = (event: WheelEvent): void => {
    const s = Math.max(-5, Math.min(5, event.deltaY));

    if (event.shiftKey) {
      this.renderer.moveScroll({ x: s });
    } else {
      this.renderer.moveScroll({ y: s });
    }

    this.renderer.dispatchRender(this.buffer.payload, true);
  };

  private handleMouseDown = (event: MouseEvent): void => {
    const { x, y } = this.pixelsToPosition({
      x: event.clientX,
      y: event.clientY,
    });

    this.buffer.jumpCaret({ x, y });
    this.renderer.dispatchRender(this.buffer.payload);

    window.addEventListener("mousemove", this.handleMouseMove);
  };

  private handleMouseUp = (): void => {
    window.removeEventListener("mousemove", this.handleMouseMove);
  };

  private handleMouseMove = (event: MouseEvent): void => {
    const { x, y } = this.pixelsToPosition({
      x: event.clientX,
      y: event.clientY,
    });

    this.buffer.jumpCaret({ x, y }, true);
    this.renderer.dispatchRender(this.buffer.payload);
  };

  // SHORTCUTS

  private openFile: EditorCommand = async () => {
    const path = await open();
    if (!path) {
      return false;
    }

    try {
      await toast.promise(
        async () => {
          const contents = await invoke("read_file", { path });
          if (typeof contents !== "string") {
            return Promise.reject("Expected string");
          }

          this.path = path;
          this.undoHistory = [];
          this.redoHistory = [];
          this.change = {};
          this.buffer.source = contents.split("\n");
          this.renderer.jumpScroll({ x: 0, y: 0 });
        },
        {
          loading: "Opening...",
          error: "Failed to open file!",
          success: "Opened.",
        },
      );
    } catch {
      return false;
    }

    return true;
  };

  private openNewFile: EditorCommand = () => {
    this.path = null;
    this.undoHistory = [];
    this.redoHistory = [];
    this.change = {};
    this.buffer.source = [""];
    this.renderer.jumpScroll({ x: 0, y: 0 });
    return true;
  };

  private writeToPath = async (path: string): Promise<boolean> => {
    try {
      await toast.promise(
        async () => {
          const contents = this.buffer.source.join("\n");
          await invoke("write_file", { path, contents });
        },
        {
          loading: "Saving...",
          error: "Failed to save file!",
          success: "Saved.",
        },
      );
      return true;
    } catch {
      return false;
    }
  };

  private saveFile: EditorCommand = async () => {
    let path = this.path;

    if (path === null) {
      path = await save();

      if (path === null) {
        return false;
      }
    }

    if (!(await this.writeToPath(path))) {
      return false;
    }

    this.path = path;
    return false;
  };

  private saveFileAs: EditorCommand = async () => {
    const path = await save();

    if (path === null) {
      return false;
    }

    if (!(await this.writeToPath(path))) {
      return false;
    }

    this.path = path;
    return false;
  };

  private pasteText: EditorCommand = async () => {
    const text = await readText();
    this.begin();

    const selection = this.buffer.deleteSelection();
    this.buffer.insertText(text);

    this.commit(text, selection);
    return false;
  };

  private copyText: EditorCommand = async () => {
    const text = this.buffer.readSelection();
    if (text) await writeText(text);
    return false;
  };

  private cutText: EditorCommand = async (event) => {
    await this.copyText(event);
    this.begin();

    const selection = this.buffer.deleteSelection();

    this.commit("", selection);
    return false;
  };

  private undo: EditorCommand = () => {
    const change = this.undoHistory.pop();
    if (!change) return false;

    // delete inserted, insert deleted
    this.buffer.jumpCaret(change.origin);

    if (change.inserted) {
      this.removeText(change.inserted);
    }

    this.buffer.insertText(change.deleted);

    this.redoHistory.push(change);
    return false;
  };

  private redo: EditorCommand = () => {
    const change = this.redoHistory.pop();
    if (!change) return false;

    // delete deleted, insert inserted
    this.buffer.jumpCaret(change.origin);

    if (change.deleted) {
      this.removeText(change.deleted);
    }

    this.buffer.insertText(change.inserted);
    this.buffer.jumpCaret(change.after);

    this.undoHistory.push(change);
    return false;
  };

  private selectAll: EditorCommand = () => {
    const lastY = this.buffer.lineCount - 1;
    const lastLine = this.buffer.getLine(lastY);
    if (!lastLine) return false;

    this.buffer.jumpCaret({ x: 0, y: 0 });
    this.buffer.jumpCaret({ x: lastLine.value.length, y: lastY }, true);
    return false;
  };

  // COMMANDS

  private moveLeft: EditorCommand = (event) => {
    this.buffer.pushCaret("left", event.shiftKey);
    return false;
  };

  private moveRight: EditorCommand = (event) => {
    this.buffer.pushCaret("right", event.shiftKey);
    return false;
  };

  private moveUp: EditorCommand = (event) => {
    this.buffer.pushCaret("up", event.shiftKey);
    return false;
  };

  private moveDown: EditorCommand = (event) => {
    this.buffer.pushCaret("down", event.shiftKey);
    return false;
  };

  private backspace: EditorCommand = () => {
    this.begin();

    const selection = this.buffer.deleteSelection();
    if (selection) {
      this.commit("", selection);
      return false;
    }

    const char = this.buffer.deleteBackward();
    if (char) {
      this.capture();
    }

    this.commit("", char, char === "\n" ? "atomic" : "backspace");
    return false;
  };

  private delete: EditorCommand = () => {
    this.begin();

    const selection = this.buffer.deleteSelection();
    if (selection) {
      this.commit("", selection);
      return false;
    }

    const char = this.buffer.deleteForward();

    this.commit("", char, char === "\n" ? "atomic" : "delete");
    return false;
  };

  private enter: EditorCommand = () => {
    this.begin();

    const selection = this.buffer.deleteSelection();
    this.buffer.insertNewline();

    this.commit("\n", selection);
    return false;
  };

  private tab: EditorCommand = () => {
    this.begin();

    const selection = this.buffer.deleteSelection();
    const space = " ".repeat(this.settings.tabWidth);
    this.buffer.insertText(space);

    this.commit(space, selection);
    return false;
  };

  private home: EditorCommand = (event) => {
    this.buffer.jumpCaret({ x: 0 }, event.shiftKey);
    return false;
  };

  private end: EditorCommand = (event) => {
    const line = this.buffer.getCaretLine();
    this.buffer.jumpCaret({ x: line.value.length }, event.shiftKey);
    return false;
  };

  private pageUp: EditorCommand = (event) => {
    const page = Math.max(1, this.renderer.getLayout().rows - 1);
    this.buffer.moveCaret({ y: -page }, event.shiftKey);
    this.buffer.clampCaret();
    return false;
  };

  private pageDown: EditorCommand = (event) => {
    const page = Math.max(1, this.renderer.getLayout().rows - 1);
    this.buffer.moveCaret({ y: page }, event.shiftKey);
    this.buffer.clampCaret();
    return false;
  };

  // HELPERS

  private commandRegistry = (): Record<CommandName, EditorCommand> => ({
    openFile: this.openFile,
    openNewFile: this.openNewFile,
    saveFile: this.saveFile,
    saveFileAs: this.saveFileAs,
    pasteText: this.pasteText,
    copyText: this.copyText,
    cutText: this.cutText,
    undo: this.undo,
    redo: this.redo,
    selectAll: this.selectAll,
    moveLeft: this.moveLeft,
    moveRight: this.moveRight,
    moveUp: this.moveUp,
    moveDown: this.moveDown,
    backspace: this.backspace,
    delete: this.delete,
    enter: this.enter,
    tab: this.tab,
    home: this.home,
    end: this.end,
    pageUp: this.pageUp,
    pageDown: this.pageDown,
  });

  private resolveKeymap = (json: KeymapJson): Record<string, EditorCommand> => {
    const commands = this.commandRegistry();
    const keymap: Record<string, EditorCommand> = {};

    for (const [chord, name] of Object.entries(json)) {
      const command = commands[name as CommandName];
      if (!command) {
        console.warn(`Unknown keymap command "${name}" for chord "${chord}"`);
        continue;
      }
      keymap[chord] = command;
    }

    return keymap;
  };

  private begin = (): void => {
    this.buffer.clampCaret();

    const { x, y } = this.buffer.getCaret();
    const { start, end } = this.buffer.getSelection();
    this.change = {
      before: { x, y },
      origin: start ?? end,
    };
  };

  private commit = (
    inserted = "",
    deleted = "",
    kind: ChangeKind = "atomic",
  ): void => {
    if (!this.change.before || !this.change.origin) {
      console.warn(
        "Missing 'change' properties, did you forget to call begin?",
      );
      return;
    }

    if (!inserted && !deleted) {
      this.reset();
      return;
    }

    const { x, y } = this.buffer.getCaret();
    const next = {
      after: { x, y },
      before: this.change.before,
      origin: this.change.origin,
      deleted,
      inserted,
      kind,
    };
    const prev = this.undoHistory.at(-1);
    const merged = this.coalesce(prev, next);

    if (merged) {
      this.undoHistory[this.undoHistory.length - 1] = merged;
    } else {
      this.undoHistory.push(next);
    }

    while (this.undoHistory.length > this.settings.undoDepth) {
      this.undoHistory.shift();
    }

    this.redoHistory = [];
    this.reset();
  };

  private capture = (): void => {
    if (!this.change.before || !this.change.origin) {
      console.warn(
        "Missing 'change' properties, did you forget to call begin?",
      );
      return;
    }

    const { x, y } = this.buffer.getCaret();
    this.change.origin = { x, y };
  };

  private reset = (): void => {
    this.change = {};
  };

  private coalesce = (
    prev?: EditorChange,
    next?: EditorChange,
  ): EditorChange | null => {
    if (
      !prev ||
      !next ||
      prev.kind === "atomic" ||
      next.kind === "atomic" ||
      prev.kind !== next.kind ||
      !shallowEquals(prev.after, next.before)
    )
      return null;

    switch (prev.kind) {
      case "insert": {
        return {
          origin: prev.origin,
          before: prev.before,
          after: next.after,
          inserted: prev.inserted + next.inserted,
          deleted: "",
          kind: prev.kind,
        };
      }
      case "backspace": {
        return {
          origin: next.origin,
          before: prev.before,
          after: next.after,
          deleted: next.deleted + prev.deleted,
          inserted: "",
          kind: prev.kind,
        };
      }
      case "delete": {
        return {
          origin: prev.origin,
          before: prev.before,
          after: next.after,
          deleted: prev.deleted + next.deleted,
          inserted: "",
          kind: prev.kind,
        };
      }
      default: {
        throw new Error("Expected 'kind' to be ChangeKind");
      }
    }
  };

  private removeText = (text: string): void => {
    const lines = text.split("\n");
    const last = lines.pop();

    if (lines.length > 0) {
      this.buffer.moveCaret({ y: lines.length }, true);
      this.buffer.jumpCaret({ x: last?.length }, true);
    } else {
      this.buffer.moveCaret({ x: last?.length }, true);
    }

    this.buffer.deleteSelection();
  };

  private pixelsToPosition = (position: Position): Position => {
    const { x, y } = position;
    const { x: sx, y: sy } = this.renderer.getScroll();
    const { cellWidth, cellHeight, gutterEnd } = this.renderer.getLayout();
    let tx = x - gutterEnd;
    let ty = y;

    tx = Math.round(tx / cellWidth - 1.5);
    ty = Math.floor(ty / cellHeight);

    return { x: tx + sx, y: ty + sy };
  };
}

/**
 * Editor Command function type
 *
 * @param event - Keyboard event from Editor
 * @returns Whether a full draw is needed
 */
export type EditorCommand = (
  event: KeyboardEvent,
) => boolean | Promise<boolean>;

export type ChangeKind = "atomic" | "delete" | "backspace" | "insert";

export type EditorChange = {
  before: Position;
  after: Position;
  origin: Position;
  deleted: string;
  inserted: string;
  kind: ChangeKind;
};
