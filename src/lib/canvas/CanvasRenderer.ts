import { shallowEquals } from "../shallowEquals";

import type { BufferLine, BufferPayload, Position } from "./CanvasBuffer";

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private settings: RendererSettings;
  private callback: () => void;
  private scroll: Position = { x: 0, y: 0 };
  private border: Position = { x: 0, y: 0 };
  private renderId = 0;
  private layout = {
    width: 0,
    height: 0,
    gutterWidth: 0,
    gutterStart: 0,
    gutterEnd: 0,
    lineWidth: 0,
    lineStart: 0,
    lineEnd: 0,
    cellWidth: 0,
    cellHeight: 0,
    rows: 0,
    columns: 0,
  };

  constructor(
    canvas: HTMLCanvasElement,
    callback: () => void,
    settings?: Partial<RendererSettings>,
  ) {
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Expected context");
    }

    this.canvas = canvas;
    this.context = context;
    this.settings = CanvasRenderer.parseSettings(
      { ...defaultRendererSettings, ...settings },
      canvas,
    );
    this.callback = callback;

    this.setupContext();
    this.setupLayout();
  }

  static parseSettings(
    settings: RendererSettings,
    element: Element,
  ): RendererSettings {
    const parsed = { ...settings };
    const styles = getComputedStyle(element);

    for (const key of Object.keys(parsed)) {
      const k = key as keyof typeof parsed;

      if (typeof parsed[k] !== "string") {
        continue;
      }

      if (parsed[k].startsWith("--")) {
        // @ts-ignore
        parsed[k] = styles.getPropertyValue(parsed[k]);
      }
    }

    return parsed;
  }

  readonly jumpScroll = (position: Partial<Position>): void => {
    const { x = this.scroll.x, y = this.scroll.y } = position;
    const bx = Math.max(this.border.x - Math.floor(this.layout.columns / 2), 0);
    const by = Math.max(this.border.y - Math.floor(this.layout.rows / 2), 0);

    this.scroll.x = Math.min(Math.max(0, x), bx);
    this.scroll.y = Math.min(Math.max(0, y), by);
  };

  readonly moveScroll = (position: Partial<Position>): void => {
    const { x = 0, y = 0 } = position;

    this.jumpScroll({
      x: this.scroll.x + x,
      y: this.scroll.y + y,
    });
  };

  readonly syncScroll = (position: Position): boolean => {
    const previous = { ...this.scroll };
    const { x, y } = position;
    const fx = this.scroll.x;
    const fy = this.scroll.y;
    const cx = this.scroll.x + this.layout.columns;
    const cy = this.scroll.y + this.layout.rows;
    let nx = this.scroll.x;
    let ny = this.scroll.y;

    if (x < fx) {
      nx = x;
    } else if (x >= cx) {
      nx = x - this.layout.columns + 1;
    }

    if (y < fy) {
      ny = y;
    } else if (y >= cy) {
      ny = y - this.layout.rows + 1;
    }

    this.jumpScroll({ x: nx, y: ny });

    return !shallowEquals(this.scroll, previous);
  };

  readonly getScroll = (): Position => {
    return { ...this.scroll };
  };

  readonly getLayout = (): typeof this.layout => {
    return { ...this.layout };
  };

  // CONFIGURATION

  private setupContext(): void {
    const fontFamily = this.settings.fontFamily;
    const fontWeight = this.settings.fontWeight;
    const fontSize = this.settings.fontSize;
    const r = window.devicePixelRatio || 1;

    this.context.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    this.context.textBaseline = "ideographic";
    this.context.setTransform(r, 0, 0, r, 0, 0);
  }

  private setupLayout(): void {
    const layout = this.layout;

    layout.width = this.canvas.clientWidth;
    layout.height = this.canvas.clientHeight;

    const paddingLeft = this.settings.paddingLeft;
    const paddingRight = this.settings.paddingRight;
    const lineHeight = this.settings.lineHeight;

    layout.lineWidth = layout.width - layout.gutterWidth;
    layout.lineStart = layout.gutterWidth + paddingLeft;
    layout.lineEnd = layout.width - paddingRight;

    layout.cellWidth = this.context.measureText("A").width;
    layout.cellHeight = lineHeight;

    layout.rows = Math.floor(layout.height / layout.cellHeight);
    layout.columns = Math.floor(
      (layout.lineEnd - layout.lineStart) / layout.cellWidth,
    );
  }

  private setupGutter(payload: BufferPayload): boolean {
    const paddingLeftGutter = this.settings.paddingLeftGutter;
    const paddingRightGutter = this.settings.paddingRightGutter;
    const gutterWidth = this.settings.gutterWidth;

    const previous = { ...this.layout };
    const layout = this.layout;

    if (gutterWidth < 0) {
      layout.gutterWidth = 0;
      layout.gutterStart = 0;
      layout.gutterEnd = 0;
    } else {
      const minWidth = Math.ceil(
        this.context.measureText(payload.lines.length.toString()).width +
          paddingLeftGutter +
          paddingRightGutter,
      );

      layout.gutterWidth = Math.max(minWidth, gutterWidth);
      layout.gutterStart = paddingLeftGutter;
      layout.gutterEnd = layout.gutterWidth - paddingRightGutter;
    }

    return !shallowEquals(this.layout, previous);
  }

  // RENDER

  readonly dispatchRender = (
    payload: BufferPayload,
    full: boolean = false,
  ): void => {
    if (this.renderId) {
      if (!full) return;

      cancelAnimationFrame(this.renderId);
    }

    this.renderId = requestAnimationFrame(() => this.render(payload, full));
  };

  private render(payload: BufferPayload, full: boolean): void {
    this.border = payload.border;

    if (this.setupGutter(payload)) {
      full = true;
    }

    if (full) {
      this.setupContext();
      this.setupLayout();
    }

    const visibleLines = this.getVisibleLines(payload);

    for (const line of visibleLines) {
      if (line.dirty || full) {
        this.renderLine(line, payload);
        this.renderGutter(line, payload);
      }
    }

    this.renderCaret(payload);
    this.renderTrailing(visibleLines);

    this.renderId = 0;
    this.callback();
  }

  private renderLine(line: RendererLine, payload: BufferPayload): void {
    const foreground = this.settings.foreground;
    const background =
      payload.caret.y === line.index
        ? this.settings.backgroundCaret
        : this.settings.background;

    let x = this.layout.gutterWidth;
    let y = this.layout.cellHeight * (line.index - this.scroll.y);
    const w = this.layout.lineWidth;
    const h = this.layout.cellHeight;

    this.context.fillStyle = background;
    this.context.fillRect(x, y, w, h);

    if (payload.selection.start) {
      const start = payload.selection.start;
      const end = payload.selection.end;
      const fs = payload.lines[start.y].value.length;
      const fe = payload.lines[end.y].value.length;

      const sx =
        this.layout.lineStart +
        this.layout.cellWidth * (Math.min(start.x, fs) - this.scroll.x);
      const ex =
        this.layout.lineStart +
        this.layout.cellWidth * (Math.min(end.x, fe) - this.scroll.x);
      const x = this.layout.lineStart;
      const w = this.layout.lineEnd - x;

      this.context.fillStyle = this.settings.backgroundSelection;

      if (line.index > start.y && line.index < end.y) {
        this.context.fillRect(x, y, w, h);
      } else if (line.index === start.y && line.index === end.y) {
        this.context.fillRect(sx, y, ex - sx, h);
      } else if (line.index === start.y) {
        this.context.fillRect(sx, y, w - sx + x, h);
      } else if (line.index === end.y) {
        this.context.fillRect(x, y, ex - x, h);
      }
    }

    const text = line.value.substring(
      this.scroll.x,
      this.scroll.x + this.layout.columns + 2,
    );
    x = this.layout.lineStart;
    y = this.layout.cellHeight * (line.index + 1 - this.scroll.y) - 1;

    this.context.fillStyle = foreground;
    this.context.textAlign = "start";
    this.context.fillText(text, x, y);
  }

  private renderGutter(line: RendererLine, payload: BufferPayload): void {
    const background =
      payload.caret.y === line.index
        ? this.settings.backgroundCaret
        : this.settings.backgroundGutter;

    let x = 0;
    let y = this.layout.cellHeight * (line.index - this.scroll.y);
    const w = this.layout.gutterWidth;
    const h = this.layout.cellHeight;

    this.context.fillStyle = background;
    this.context.fillRect(x, y, w, h);

    const text = (line.index + 1).toString();
    x = this.layout.gutterEnd;
    y = this.layout.cellHeight * (line.index + 1 - this.scroll.y) - 1;

    this.context.fillStyle = this.settings.foregroundGutter;
    this.context.textAlign = "end";
    this.context.fillText(text, x, y);
  }

  private renderCaret(payload: BufferPayload): void {
    const fx = payload.lines[payload.caret.y].value.length - this.scroll.x;
    const rx = payload.caret.x - this.scroll.x;

    const x = Math.min(fx, rx) * this.layout.cellWidth + this.layout.lineStart;
    const y = (payload.caret.y - this.scroll.y) * this.layout.cellHeight;
    const w = 1;
    const h = this.layout.cellHeight;

    if (x > this.layout.gutterEnd) {
      this.context.fillStyle = this.settings.foregroundCaret;
      this.context.fillRect(x, y, w, h);
    }
  }

  private renderTrailing(lines: BufferLine[]): void {
    let x = 0;
    const y = lines.length * this.layout.cellHeight;
    const h = this.layout.height - y;
    let w = this.layout.gutterWidth;

    this.context.fillStyle = this.settings.backgroundGutter;
    this.context.fillRect(x, y, w, h);

    x = this.layout.gutterWidth;
    w = this.layout.lineWidth;

    this.context.fillStyle = this.settings.background;
    this.context.fillRect(x, y, w, h);
  }

  // HELPERS

  private getVisibleLines(payload: BufferPayload): RendererLine[] {
    const indexed: RendererLine[] = [];

    for (let i = this.scroll.y; i < this.scroll.y + this.layout.rows; i++) {
      const line = payload.lines[i];
      if (!line) break;

      indexed.push({ index: i, ...line });
    }

    return indexed;
  }
}

const defaultRendererSettings = {
  foreground: "--sand-11",
  background: "--sand-2",
  foregroundCaret: "--sand-12",
  backgroundCaret: "--sand-3",
  foregroundGutter: "--sand-7",
  backgroundGutter: "--sand-1",
  backgroundSelection: "--sand-6",

  fontFamily: "'Geist Mono', 'Cascadia Mono', monospace",
  fontWeight: 400,
  fontSize: 16,
  lineHeight: 24,

  paddingLeft: 8,
  paddingRight: 4,
  paddingLeftGutter: 8,
  paddingRightGutter: 8,
  gutterWidth: 40, // -1=no_gutter; 0=auto_width
};

export type RendererSettings = typeof defaultRendererSettings;

export type RendererLine = {
  index: number;
} & BufferLine;
