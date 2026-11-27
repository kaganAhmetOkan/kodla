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
      console.warn("Expected i1 to be bigger or equal to i2");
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

  readonly jumpCaret = (position: Partial<Position>, extend = false): void => {
    const { x = this.caret.x, y = this.caret.y } = position;

    this.markLine(this.caret.y);

    if (extend) {
      if (this.caret.anchor === null) {
        this.caret.anchor = {
          x: this.caret.x,
          y: this.caret.y,
        };
      }
    } else {
      if (this.caret.anchor !== null) {
        const { start, end } = this.getSelection();
        this.markLinesBetween(start!.y, end.y + 1);
        this.caret.anchor = null;
      }
    }

    this.caret.x = Math.max(0, x);
    this.caret.y = Math.min(this.lines.length - 1, Math.max(0, y));

    this.markLine(this.caret.y);

    const { start, end } = this.getSelection();
    if (start) {
      this.markLinesBetween(start.y, end.y + 1);
    }
  };

  readonly moveCaret = (position: Partial<Position>, extend = false): void => {
    const { x = 0, y = 0 } = position;

    this.jumpCaret(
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
    const lines = insert?.map((value) => ({ value, dirty: true }));

    this.lines.splice(index, deleteCount, ...lines);
    this.markLinesBelow(index + deleteCount - 1);
  };

  readonly spliceString = (
    index: number,
    start: number,
    deleteCount: number,
    insert: string = "",
  ): void => {
    const line = this.getLine(index);

    if (!line) {
      console.warn("Expected line");
      return;
    }

    const left = line.value.substring(0, start);
    const right = line.value.substring(start + deleteCount);

    line.value = left + insert + right;
    line.dirty = true;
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
