import "./App.css";
import { useCanvas } from "@/hooks/useCanvas";

export function App() {
  const canvasRef = useCanvas();

  return (
    <main className="app">
      <canvas ref={canvasRef}></canvas>
    </main>
  );
}
