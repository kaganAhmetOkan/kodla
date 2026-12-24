export class CanvasBuffer {
  private lines: BufferLine[] = [{ value: "", dirty: true }];
  private caret: Caret = { x: 0, y: 0, anchor: null };
  private border: Position = { x: 0, y: 0 };

  set source(contents: string[]) {
    this.lines = contents.map((value) => {
      if (value.length > this.border.x) {
        this.border.x = value.length;
      }

      return { value, dirty: true };
    });
    this.border.y = this.lines.length;
    this.caret = { x: 0, y: 0, anchor: null };
  }

  get source(): string[] {
    return this.lines.map((line) => line.value);
  }

  get payload(): BufferPayload {
    return {
      lines: [...this.lines],
      caret: { ...this.caret },
      selection: this.getSelection(),
      border: { ...this.border },
    };
  }

  get lineCount(): number {
    return this.lines.length;
  }

  readonly cleanup = (): void => {
    for (const line of this.lines) {
      if (line.value.length > this.border.x) {
        this.border.x = line.value.length;
      }

      line.dirty = false;
    }

    this.border.y = this.lines.length;
  };

  // HELPERS

  readonly getLine = (i: number): BufferLine | undefined => {
    return this.lines[i];
  };

  readonly getCaret = (): Caret => {
    return { ...this.caret };
  };

  readonly getSelection = (): Selection => {
    if (this.caret.anchor === null) {
      return {
        start: null,
        end: { x: this.caret.x, y: this.caret.y },
      };
    }

    let start = { ...this.caret.anchor };
    let end = { x: this.caret.x, y: this.caret.y };

    if (start.y > end.y) {
      return {
        start: end,
        end: start,
      };
    }

    if (start.y === end.y && start.x > end.x) {
      return {
        start: end,
        end: start,
      };
    }

    return { start, end };
  };

  readonly getCaretLine = (): BufferLine => {
    const { y } = this.getCaret();
    const line = this.getLine(y);

    if (!line) {
      throw new Error("Expected caret line");
    }

    return line;
  };

  private markLine = (i: number): void => {
    const line = this.getLine(i);

    if (!line) {
      console.warn("Expected line");
      return;
    }

    line.dirty = true;
  };

  private markLinesBelow = (i: number): void => {
    for (let j = i; j < this.lines.length; j++) {
      this.markLine(j);
    }
  };

  private markLinesBetween = (i1: number, i2: number): void => {
    if (i1 > i2) {
      console.warn("Expected i1 to be less than or equal to i2");
      return;
    }

    for (let i = i1; i < i2; i++) {
      const line = this.getLine(i);

      if (!line) {
        console.warn("Expected line");
        break;
      }

      line.dirty = true;
    }
  };

  // PRIMITIVES

  readonly clampCaret = (): void => {
    const { x } = this.getCaret();
    const line = this.getCaretLine();
    const { start } = this.getSelection();

    if (x > line.value.length) {
      this.jumpCaret({ x: line.value.length }, !!start);
    }
  };

  readonly jumpCaret = (position: Partial<Position>, extend = false): Caret => {
    const { x = this.caret.x, y = this.caret.y } = position;
    const prevY = this.caret.y;
    const { start: oldStart, end: oldEnd } = this.getSelection();

    if (extend) {
      if (this.caret.anchor === null) {
        this.caret.anchor = {
          x: this.caret.x,
          y: this.caret.y,
        };
      }
    } else {
      this.caret.anchor = null;
    }

    this.caret.y = Math.min(this.lines.length - 1, Math.max(0, y));
    this.caret.x = Math.max(0, x);

    if (oldStart) {
      this.markLinesBetween(oldStart.y, oldEnd.y + 1);
    } else {
      this.markLine(prevY);
    }

    const { start, end } = this.getSelection();
    if (start) {
      this.markLinesBetween(start.y, end.y + 1);
    } else {
      this.markLine(this.caret.y);
    }

    return this.getCaret();
  };

  readonly moveCaret = (position: Partial<Position>, extend = false): Caret => {
    const { x = 0, y = 0 } = position;

    return this.jumpCaret(
      {
        x: this.caret.x + x,
        y: this.caret.y + y,
      },
      extend,
    );
  };

  readonly spliceLine = (
    index: number,
    deleteCount: number,
    ...insert: string[]
  ): void => {
    this.clampCaret();
    const lines = insert?.map((value) => ({ value, dirty: true }));

    this.lines.splice(index, deleteCount, ...lines);
    this.markLinesBelow(index + deleteCount - 1);
  };

  readonly spliceString = (
    index: number,
    start: number,
    deleteCount: number,
    insert: string = "",
  ): string => {
    const line = this.getLine(index);

    if (!line) {
      console.warn("Expected line");
      return "";
    }

    this.clampCaret();

    const left = line.value.substring(0, start);
    const right = line.value.substring(start + deleteCount);
    const deleted = line.value.substring(start, start + deleteCount);

    line.value = left + insert + right;
    line.dirty = true;
    return deleted;
  };

  // OPERATIONS

  readonly insertText = (text: string): void => {
    this.clampCaret();
    const { x, y } = this.getCaret();
    const lines = text.split("\n");

    if (lines.length === 1) {
      this.spliceString(y, x, 0, text);
      this.moveCaret({ x: text.length });
    } else {
      const line = this.getCaretLine();
      const left = line.value.substring(0, x);
      const right = line.value.substring(x);

      const first = lines.shift()!;
      const last = lines.pop()!;

      this.spliceLine(y, 1, left + first, last + right);

      if (lines.length > 0) {
        this.spliceLine(y + 1, 0, ...lines);
      }

      this.jumpCaret({ x: last.length, y: y + lines.length + 1 });
    }
  };

  readonly insertNewline = (): void => {
    this.clampCaret();
    const { x, y } = this.getCaret();
    const line = this.getCaretLine();

    const left = line.value.substring(0, x);
    const right = line.value.substring(x);

    this.spliceLine(y, 1, left, right);
    this.moveCaret({ y: 1 });
    this.jumpCaret({ x: 0 });
  };

  readonly pushCaret = (direction: Direction, extend = false): Caret => {
    if (direction === "left" || direction === "right") {
      this.clampCaret();
    }

    const { x, y } = this.getCaret();
    const line = this.getCaretLine();
    const above = this.getLine(y - 1);
    const below = this.getLine(y + 1);

    switch (direction) {
      case "left": {
        if (x === 0 && above) {
          this.moveCaret({ y: -1 }, extend);
          this.jumpCaret({ x: above.value.length }, extend);
          break;
        }

        this.moveCaret({ x: -1 }, extend);
        break;
      }
      case "right": {
        if (x === line.value.length && below) {
          this.moveCaret({ y: 1 }, extend);
          this.jumpCaret({ x: 0 }, extend);
          break;
        }

        this.moveCaret({ x: 1 }, extend);
        break;
      }
      case "up": {
        if (above) {
          this.moveCaret({ y: -1 }, extend);
        } else {
          this.jumpCaret({ x: 0 }, extend);
        }

        break;
      }
      case "down": {
        if (below) {
          this.moveCaret({ y: 1 }, extend);
        } else {
          this.jumpCaret({ x: line.value.length }, extend);
        }

        break;
      }
    }

    return this.getCaret();
  };

  readonly readSelection = (): string => {
    this.clampCaret();
    const { start, end } = this.getSelection();

    if (!start) {
      return "";
    }

    const startLine = this.getLine(start.y);
    const endLine = this.getLine(end.y);

    if (!startLine || !endLine) {
      console.warn("Expected start and end lines");
      return "";
    }

    if (start.y === end.y) {
      return startLine.value.substring(start.x, end.x);
    } else {
      const texts: string[] = [];

      texts.push(startLine.value.substring(start.x));

      for (let i = start.y + 1; i < end.y; i++) {
        texts.push(this.lines[i].value);
      }

      texts.push(endLine.value.substring(0, end.x));

      return texts.join("\n");
    }
  };

  readonly deleteSelection = (): string => {
    this.clampCaret();
    const { start, end } = this.getSelection();
    let text = "";

    if (!start) {
      return "";
    }

    if (start.y === end.y) {
      text = this.spliceString(start.y, start.x, end.x - start.x);
    } else {
      const startLine = this.getLine(start.y);
      const endLine = this.getLine(end.y);

      if (!startLine || !endLine) {
        console.warn("Expected start and end lines");
        return "";
      }

      const newStart = startLine.value.substring(0, start.x);
      const newEnd = endLine.value.substring(end.x);

      text = this.readSelection();
      this.spliceLine(start.y, end.y - start.y + 1, newStart + newEnd);
    }

    this.jumpCaret({ x: start.x, y: start.y });
    return text;
  };

  readonly deleteBackward = (): string => {
    this.clampCaret();
    const { x, y } = this.getCaret();
    const above = this.getLine(y - 1);

    if (x === 0 && above) {
      const left = above.value;
      const right = this.getCaretLine().value;

      this.moveCaret({ y: -1 });
      this.jumpCaret({ x: above.value.length });
      this.spliceLine(y - 1, 2, left + right);
      return "\n";
    }

    this.moveCaret({ x: -1 });
    return this.spliceString(y, x - 1, 1);
  };

  readonly deleteForward = (): string => {
    this.clampCaret();
    const { x, y } = this.getCaret();
    const line = this.getCaretLine();
    const below = this.getLine(y + 1);

    if (x === line.value.length && below) {
      const left = line.value;
      const right = below.value;

      this.spliceLine(y, 2, left + right);
      return "\n";
    }

    return this.spliceString(y, x, 1);
  };
}

export type BufferLine = {
  value: string;
  dirty: boolean;
};

export type Position = {
  x: number;
  y: number;
};

export type Caret = {
  anchor: Position | null;
} & Position;

export type Selection = {
  start: Position | null;
  end: Position;
};

export type BufferPayload = {
  lines: BufferLine[];
  caret: Caret;
  selection: Selection;
  border: Position;
};

export type Direction = "left" | "right" | "up" | "down";
