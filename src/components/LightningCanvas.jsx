import { useEffect, useRef } from "react";

function subdivideArc(points, jitter, iterations) {
  let pts = points;
  for (let step = 0; step < iterations; step += 1) {
    const next = [pts[0]];
    const amp = jitter * Math.pow(0.54, step);
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (Math.random() - 0.5) * 2 * amp;
      next.push({
        x: (a.x + b.x) * 0.5 + nx * offset,
        y: (a.y + b.y) * 0.5 + ny * offset,
      });
      next.push(b);
    }
    pts = next;
  }
  return pts;
}

function drawArc(ctx, pts, color, width, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();
  ctx.restore();
}

export default function LightningCanvas({
  tone = "blue", // "blue" | "gold" | "rainbow"
  active = false,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      return;
    }

    let rafId = 0;
    let lastGen = 0;
    let arcs = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const palette =
      tone === "rainbow"
        ? ["#f472b6", "#facc15", "#38bdf8", "#c084fc"]
        : tone === "gold"
          ? ["#f59e0b", "#fde047", "#fef9c3"]
          : ["#0284c7", "#38bdf8", "#bae6fd"];

    const generateStorm = (w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.52;
      const next = [];

      // 1. Wide chamber-spanning arcs (top band, bottom altar, diagonals)
      const count = active ? 9 : 3;
      for (let i = 0; i < count; i += 1) {
        const mode = i % 3;
        let start;
        let end;

        if (mode === 0) {
          // Sweeping horizontal discharge across the room
          const yBase = h * (0.16 + Math.random() * 0.68);
          start = { x: 0, y: yBase + (Math.random() - 0.5) * 60 };
          end = { x: w, y: yBase + (Math.random() - 0.5) * 60 };
        } else if (mode === 1) {
          // Edge-to-core plasma strike
          const angle = Math.random() * Math.PI * 2;
          const radius = Math.max(w, h) * 0.72;
          start = {
            x: cx + Math.cos(angle) * radius,
            y: cy + Math.sin(angle) * radius * 0.75,
          };
          end = {
            x: cx + (Math.random() - 0.5) * w * 0.28,
            y: cy + (Math.random() - 0.5) * h * 0.28,
          };
        } else {
          // Altar rim arc jumping across the lower summoning circle
          const a1 = Math.random() * Math.PI * 2;
          const a2 = a1 + Math.PI * (0.45 + Math.random() * 0.65);
          start = {
            x: cx + Math.cos(a1) * w * 0.42,
            y: h * 0.78 + Math.sin(a1) * h * 0.16,
          };
          end = {
            x: cx + Math.cos(a2) * w * 0.42,
            y: h * 0.78 + Math.sin(a2) * h * 0.16,
          };
        }

        const mid = {
          x: (start.x + end.x) * 0.5 + (Math.random() - 0.5) * w * 0.22,
          y: (start.y + end.y) * 0.5 + (Math.random() - 0.5) * h * 0.2,
        };
        const main = subdivideArc(
          [start, mid, end],
          Math.min(w, h) * (active ? 0.22 : 0.11),
          4,
        );
        const color = palette[i % palette.length];
        next.push({ pts: main, color, life: 1, width: active ? 2.8 : 1.8 });

        // Branching tendrils that shift shape every strike
        const branches = active ? 2 : 1;
        for (let b = 0; b < branches; b += 1) {
          const anchor = main[Math.floor(main.length * (0.25 + Math.random() * 0.5))];
          const bEnd = {
            x: anchor.x + (Math.random() - 0.5) * w * 0.26,
            y: anchor.y + (Math.random() - 0.5) * h * 0.26,
          };
          next.push({
            pts: subdivideArc([anchor, bEnd], 48, 3),
            color,
            life: 0.75,
            width: 1.4,
          });
        }
      }

      // 2. Ambient plasma glow pockets
      const puffs = active ? 6 : 2;
      for (let p = 0; p < puffs; p += 1) {
        next.push({
          puff: true,
          x: Math.random() * w,
          y: Math.random() * h,
          r: (active ? 55 : 32) + Math.random() * 65,
          color: palette[p % palette.length],
          life: 0.65,
        });
      }

      arcs = next;
    };

    const render = (now) => {
      const w = canvas.width;
      const h = canvas.height;

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);

      const cad = active ? 55 : 280;
      if (now - lastGen > cad) {
        generateStorm(w, h);
        lastGen = now;
      }

      ctx.globalCompositeOperation = "lighter";
      for (let i = arcs.length - 1; i >= 0; i -= 1) {
        const item = arcs[i];
        if (item.puff) {
          const grad = ctx.createRadialGradient(
            item.x,
            item.y,
            2,
            item.x,
            item.y,
            item.r,
          );
          grad.addColorStop(0, item.color);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.save();
          ctx.globalAlpha = 0.26 * item.life;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          drawArc(ctx, item.pts, item.color, item.width * 5, 0.2 * item.life);
          drawArc(ctx, item.pts, item.color, item.width * 1.8, 0.78 * item.life);
          drawArc(ctx, item.pts, "#ffffff", Math.max(1, item.width * 0.65), 0.98 * item.life);
        }
        item.life -= active ? 0.22 : 0.14;
        if (item.life <= 0) arcs.splice(i, 1);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [tone, active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}