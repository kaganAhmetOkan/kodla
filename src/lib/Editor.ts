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
  }
}
