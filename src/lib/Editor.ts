import { CanvasBuffer } from "./canvas/CanvasBuffer";
import { CanvasRenderer } from "./canvas/CanvasRenderer";

export class Editor {
  private buffer: CanvasBuffer;
  private renderer: CanvasRenderer;
  private path = "";

  constructor(canvas: HTMLCanvasElement) {
    this.buffer = new CanvasBuffer();
    this.renderer = new CanvasRenderer(canvas, this.buffer.cleanup);

    this.renderer.dispatchRender(this.buffer.payload, true);

    window.addEventListener("keydown", this.handleKeyboard);
  }

  readonly destroy = (): void => {
    window.removeEventListener("keydown", this.handleKeyboard);
  };

  private handleKeyboard = (event: KeyboardEvent): void => {
    let { x, y } = this.buffer.getCaret();
    const line = this.buffer.getLine(y);
    const above = this.buffer.getLine(y - 1);
    const below = this.buffer.getLine(y + 1);

    if (!line) {
      throw new Error("Expected caret line");
    }

    switch (event.code) {
      case "ArrowLeft": {
        if (x > line.value.length) {
          x = line.value.length;
        }

        if (x === line.value.length && above) {
          this.buffer.moveCaret({ y: -1 });
          this.buffer.jumpCaret({ x: above.value.length });
          break;
        }

        this.buffer.moveCaret({ x: -1 });
        break;
      }
      case "ArrowRight": {
        if (x > line.value.length) {
          x = line.value.length;
        }

        if (x === line.value.length && below) {
          this.buffer.moveCaret({ y: 1 });
          this.buffer.jumpCaret({ x: 0 });
          break;
        }

        this.buffer.moveCaret({ x: 1 });
        break;
      }
      case "ArrowUp": {
        if (!above) {
          this.buffer.jumpCaret({ x: 0 });
          break;
        }

        this.buffer.moveCaret({ y: -1 });
        break;
      }
      case "ArrowDown": {
        if (!below) {
          this.buffer.jumpCaret({ x: line.value.length });
          break;
        }

        this.buffer.moveCaret({ y: 1 });
        break;
      }
      case "Backspace": {
        if (x === 0 && above) {
          const left = above.value;
          const right = line.value;

          this.buffer.moveCaret({ y: -1 });
          this.buffer.spliceLine(y - 1, 2, left + right);
          break;
        }

        this.buffer.spliceString(y, x - 1, 1);
        this.buffer.moveCaret({ x: -1 });
        break;
      }
      case "Delete": {
        if (x >= line.value.length && below) {
          const left = line.value;
          const right = below.value;

          this.buffer.spliceLine(y, 2, left + right);
          break;
        }

        this.buffer.spliceString(y, x, 1);
        break;
      }
      case "Enter": {
        const left = line.value.substring(0, x);
        const right = line.value.substring(x);

        this.buffer.spliceLine(y, 1, left, right);
        this.buffer.moveCaret({ y: 1 });
        this.buffer.jumpCaret({ x: 0 });
        break;
      }
      default: {
        if (event.key.length === 1) {
          this.buffer.spliceString(y, x, 0, event.key);
          this.buffer.moveCaret({ x: 1 });
        }
      }
    }

    this.renderer.dispatchRender(this.buffer.payload);
  };
}
