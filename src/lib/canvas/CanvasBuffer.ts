export class CanvasBuffer {
  private lines: BufferLine[] = [{ value: "", dirty: true }];
  private caret: Position = { x: 0, y: 0 };

  set source(contents: string[]) {
    this.lines = contents.map((value) => ({ value, dirty: true }));
    this.caret = { x: 0, y: 0 };
  }

  get source(): string[] {
    return this.lines.map((line) => line.value);
  }

  get payload(): BufferPayload {
    return {
      lines: [...this.lines],
      caret: { ...this.caret },
    };
  }

  readonly cleanup = (): void => {
    for (const line of this.lines) {
      line.dirty = false;
    }
  };

  // HELPERS

  readonly getLine = (i: number): BufferLine | undefined => {
    return this.lines[i];
  };

  readonly getCaret = (): Position => {
    return { ...this.caret };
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

  // PRIMITIVES

  readonly jumpCaret = (position: Partial<Position>): void => {
    const { x = this.caret.x, y = this.caret.y } = position;

    this.markLine(this.caret.y);

    this.caret.x = Math.max(0, x);
    this.caret.y = Math.min(this.lines.length, Math.max(0, y));

    this.markLine(this.caret.y);
  };

  readonly moveCaret = (position: Partial<Position>): void => {
    const { x = 0, y = 0 } = position;

    this.jumpCaret({
      x: this.caret.x + x,
      y: this.caret.y + y,
    });
  };

  readonly spliceLine = (
    index: number,
    start: number,
    deleteCount: number,
    ...insert: string[]
  ): void => {
    const line = this.getLine(index);

    if (!line) {
      console.warn("Expected line");
      return;
    }

    const left = { ...line };
    const right = { ...line };
    const lines: BufferLine[] = insert.map((value) => ({ value, dirty: true }));

    left.value = line.value.substring(0, start);
    right.value = line.value.substring(start);

    this.lines.splice(index, deleteCount + 1, left, right, ...lines);
    this.markLinesBelow(index);
  };

  readonly spliceString = (
    index: number,
    start: number,
    deleteCount: number,
    insert: string,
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

export type BufferPayload = {
  lines: BufferLine[];
  caret: Position;
};
