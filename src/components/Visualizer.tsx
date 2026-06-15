import { useEffect, useRef } from "react";
import { engine } from "../audio/engine";

/** Oscilloscope + spectrum readout from the master AnalyserNode. */
export function Visualizer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const time = new Uint8Array(1024);
    const freq = new Uint8Array(512);

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const analyser = engine.getAnalyser();
      const w = (canvas.width = canvas.clientWidth);
      const h = (canvas.height = canvas.clientHeight);
      ctx.clearRect(0, 0, w, h);

      if (!analyser) {
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.font = "11px ui-monospace, monospace";
        ctx.fillText("press a pad to wake the synth…", 10, h / 2);
        return;
      }

      analyser.getByteFrequencyData(freq);
      const bars = 64;
      const bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const v = freq[i * 4] / 255;
        const bh = v * h;
        const hue = 260 + i * 1.6;
        ctx.fillStyle = `hsla(${hue}, 90%, 60%, 0.45)`;
        ctx.fillRect(i * bw, h - bh, bw - 1, bh);
      }

      analyser.getByteTimeDomainData(time);
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(168,85,247,0.95)";
      for (let i = 0; i < time.length; i++) {
        const x = (i / time.length) * w;
        const y = (time[i] / 255) * h;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-16 w-full rounded-lg border border-white/10 bg-black/30"
      aria-hidden="true"
    />
  );
}
