import { useRef, useEffect } from "react";
import { Editor } from "@/lib/Editor";

import type { Ref } from "react";

export function useCanvas(): Ref<HTMLCanvasElement> {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) {
      return;
    }

    const editor = new Editor(canvas);
    void editor.loadUserKeymap();
    void editor.loadUserSettings();
    const resizeCanvas = (): void => {
      const r = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;

      canvas.width = Math.floor(w * r);
      canvas.height = Math.floor(h * r);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";

      editor.handleResize();
    };

    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      editor.destroy();
    };
  }, []);

  return canvasRef;
}
