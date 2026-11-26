import { CanvasBuffer } from "./canvas/CanvasBuffer";

export class Editor {
  private buffer: CanvasBuffer;
  private renderer;
  private path = "";

  constructor(canvas: HTMLCanvasElement) {
    this.buffer = new CanvasBuffer();
  }
}
