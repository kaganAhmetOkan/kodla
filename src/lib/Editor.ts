import { CanvasBuffer } from "./canvas/CanvasBuffer";
import { CanvasRenderer } from "./canvas/CanvasRenderer";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readText } from "@tauri-apps/plugin-clipboard-manager";
import { invoke } from "@tauri-apps/api/core";
import toast from "react-hot-toast";

import type { Position } from "./canvas/CanvasBuffer";

// BUG: caret selected/deselected lines may not be properly marked dirty if the selection jumps multiple lines in the opposite direction (for example with PageUp, PageDown keys or fast mouse movement)

export class Editor {
  private buffer: CanvasBuffer;
  private renderer: CanvasRenderer;
  private path: string | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.buffer = new CanvasBuffer();
    this.renderer = new CanvasRenderer(canvas, this.buffer.cleanup);

    this.renderer.dispatchRender(this.buffer.payload, true);

    window.addEventListener("keydown", this.handleKeyboard);
    window.addEventListener("wheel", this.handleWheel);
    window.addEventListener("mousedown", this.handleMouseDown);
    window.addEventListener("mouseup", this.handleMouseUp);
  }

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
    let { x, y } = this.buffer.getCaret();
    const line = this.buffer.getLine(y);

    if (!line) {
      throw new Error("Expected caret line");
    }

    switch (chord) {
      case "Ctrl::KeyO": {
        const path = await open();

        if (!path) {
          console.warn("Expected path");
          return;
        }

        const contents = await invoke("read_file", { path });

        if (typeof contents !== "string") {
          console.warn("Expected string");
          return;
        }

        this.path = path;
        this.buffer.source = contents.split("\n");
        this.renderer.jumpScroll({ x: 0, y: 0 });
        this.renderer.dispatchRender(this.buffer.payload, true);
        return;
      }
      case "Ctrl::KeyN": {
        this.path = null;
        this.buffer.source = [""];
        this.renderer.jumpScroll({ x: 0, y: 0 });
        this.renderer.dispatchRender(this.buffer.payload, true);
        return;
      }
      case "Ctrl::KeyS": {
        toast.promise(
          async () => {
            if (this.path === null) {
              const path = await save();

              if (path === null) {
                console.warn("Expected path");
                Promise.reject();
              }

              this.path = path;
            }

            const contents = this.buffer.source.join("\n");
            await invoke("write_file", { path: this.path, contents });
          },
          {
            loading: "Saving...",
            error: "Failed to save!",
            success: "Saved.",
          },
        );

        return;
      }
      case "Ctrl::Shift::KeyS": {
        toast.promise(
          async () => {
            const path = await save();

            if (path === null) {
              console.warn("Expected path");
              Promise.reject();
            }

            this.path = path;

            const contents = this.buffer.source.join("\n");
            await invoke("write_file", { path: this.path, contents });
          },
          {
            loading: "Saving...",
            error: "Failed to save!",
            success: "Saved.",
          },
        );

        return;
      }
      case "Ctrl::KeyV": {
        const insert = await readText();
        this.buffer.spliceString(y, x, 0, insert);
        this.buffer.moveCaret({ x: insert.length });
        this.renderer.dispatchRender(this.buffer.payload);
        return;
      }
    }

    switch (event.code) {
      case "ArrowLeft": {
        this.buffer.pushCaret("left");
        break;
      }
      case "ArrowRight": {
        this.buffer.pushCaret("right");
        break;
      }
      case "ArrowUp": {
        this.buffer.pushCaret("up");
        break;
      }
      case "ArrowDown": {
        this.buffer.pushCaret("down");
        break;
      }
      case "Backspace": {
        this.buffer.clampCaretToLineEnd();

        if (this.buffer.deleteSelection()) {
          break;
        }

        this.buffer.deleteBackward();
        break;
      }
      case "Delete": {
        this.buffer.clampCaretToLineEnd();

        if (this.buffer.deleteSelection()) {
          break;
        }

        this.buffer.deleteForward();
        break;
      }
      case "Enter": {
        this.buffer.clampCaretToLineEnd();
        this.buffer.deleteSelection();
        this.buffer.insertNewline();
        break;
      }
      case "Home": {
        this.buffer.jumpCaret({ x: 0 }, event.shiftKey);
        break;
      }
      case "End": {
        this.buffer.jumpCaret({ x: line.value.length }, event.shiftKey);
        break;
      }
      case "PageUp": {
        this.buffer.jumpCaret({ x: 0, y: 0 }, event.shiftKey);
        break;
      }
      case "PageDown": {
        const { lines } = this.buffer.payload;

        this.buffer.jumpCaret(
          {
            x: lines[lines.length - 1].value.length,
            y: lines.length - 1,
          },
          event.shiftKey,
        );

        break;
      }
      default: {
        if (event.key.length === 1) {
          this.buffer.clampCaretToLineEnd();
          this.buffer.insertText(event.key);
        } else {
          return;
        }
      }
    }

    const payload = this.buffer.payload;
    const full = this.renderer.syncScroll(payload.caret);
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

  // HELPERS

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
