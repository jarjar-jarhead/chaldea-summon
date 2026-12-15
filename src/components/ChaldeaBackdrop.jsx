import { useEffect, useRef } from "react";

const ORB_COUNT = 7;

const RIM_ORBS = [
  { x: 185, y: 234 },
  { x: 222, y: 212 },
  { x: 262, y: 198 },
  { x: 300, y: 193 },
  { x: 338, y: 198 },
  { x: 378, y: 212 },
  { x: 415, y: 234 },
];

const CLOCK_PIPS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
  return {
    cx: 250 + Math.cos(angle) * 58,
    cy: 250 + Math.sin(angle) * 58,
  };
});

const GEAR_TEETH = Array.from({ length: 36 }, (_, i) => {
  const angle = (i / 36) * Math.PI * 2;
  const x1 = 250 + Math.cos(angle) * 76;
  const y1 = 250 + Math.sin(angle) * 76;
  const x2 = 250 + Math.cos(angle) * 84;
  const y2 = 250 + Math.sin(angle) * 84;
  return { x1, y1, x2, y2 };
});

function MashShieldFloor({ visible, tone }) {
  const stroke =
    tone === "rainbow"
      ? "#f9a8d4"
      : tone === "gold"
        ? "#fde047"
        : "#7dd3fc";

  const fillTint =
    tone === "rainbow"
      ? "rgba(244, 114, 182, 0.2)"
      : tone === "gold"
        ? "rgba(250, 204, 21, 0.2)"
        : "rgba(14, 165, 233, 0.24)";

  return (
    <div
      style={{ perspective: "920px" }}
      className={`pointer-events-none absolute inset-x-0 bottom-[-28px] z-[2] flex h-72 items-end justify-center transition-all duration-500 sm:h-88 ${
        visible
          ? "translate-y-0 scale-115 opacity-100"
          : "translate-y-8 scale-90 opacity-0"
      }`}
    >
      <div style={{ transform: "rotateX(67deg)" }} className="w-full max-w-[940px]">
        <svg className="h-76 w-full sm:h-96" viewBox="0 0 500 500" fill="none">
          <path
            d="M214 14 L250 28 L286 14 L276 58 L256 64 L256 96 L250 106 L244 96 L244 64 L224 58 Z
               M286 486 L250 472 L214 486 L224 442 L244 436 L244 404 L250 394 L256 404 L256 436 L276 442 Z
               M14 214 L28 250 L14 286 L58 276 L64 256 L96 256 L106 250 L96 244 L64 244 L58 224 Z
               M486 286 L472 250 L486 214 L442 224 L436 244 L404 244 L394 250 L404 256 L436 256 L442 276 Z"
            fill={fillTint}
            stroke={stroke}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          <path
            d="M218 24 C216 118 194 176 148 188 C108 198 62 210 22 216
               L58 238 L94 234 L124 250 L94 266 L58 262 L22 284
               C62 290 108 302 148 312 C194 324 216 382 218 476
               L240 442 L238 402 L250 374 L262 402 L260 442 L282 476
               C284 382 306 324 352 312 C392 302 438 290 478 284
               L442 262 L406 266 L376 250 L406 234 L442 238 L478 216
               C438 210 392 198 352 188 C306 176 284 118 282 24
               L260 58 L262 98 L250 126 L238 98 L240 58 Z"
            fill="rgba(7, 22, 42, 0.72)"
            stroke={stroke}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          <circle
            cx="250"
            cy="250"
            r="122"
            fill="rgba(2, 132, 199, 0.14)"
            stroke={stroke}
            strokeWidth="2.4"
          />
          <circle
            cx="250"
            cy="250"
            r="82"
            fill="rgba(15, 23, 42, 0.85)"
            stroke={stroke}
            strokeWidth="2.6"
          />

          {GEAR_TEETH.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={stroke}
              strokeWidth="2"
              strokeOpacity="0.85"
            />
          ))}

          {CLOCK_PIPS.map((p, idx) => (
            <circle
              key={idx}
              cx={p.cx}
              cy={p.cy}
              r="5.5"
              fill={stroke}
              fillOpacity="0.9"
            />
          ))}

          <ellipse
            cx="250"
            cy="148"
            rx="12"
            ry="18"
            fill="#1d4ed8"
            stroke="#e0f2fe"
            strokeWidth="2"
          />
          <ellipse
            cx="250"
            cy="352"
            rx="12"
            ry="18"
            fill="#1d4ed8"
            stroke="#e0f2fe"
            strokeWidth="2"
          />

          <path
            d="M250 198 C243 212 257 224 248 238 C242 248 258 260 249 276 C244 286 254 296 250 306"
            stroke="#e0f2fe"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}

function UnifiedCircleEllipseCanvas({
  active,
  phase,
  tone,
  ringCount,
  spinNonce,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const palette =
      tone === "rainbow"
        ? { main: "#f472b6", glow: "rgba(244,114,182,0.95)", core: "#fdf2f8" }
        : tone === "gold"
          ? { main: "#facc15", glow: "rgba(250,204,21,0.95)", core: "#fef9c3" }
          : { main: "#38bdf8", glow: "rgba(56,189,248,0.95)", core: "#e0f2fe" };

    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const lerp = (a, b, t) => a + (b - a) * t;

    const draw = (now) => {
      const elapsed = now - startTime;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.75;

      let morph = 0;
      let popScale = 1;
      let angularSpeed = 0.025;
      let globalAlpha = 1;

      if (phase === "orb_charge") {
        popScale = clamp01(elapsed / 420);
        morph = 0;
        angularSpeed = 0.03;
      } else if (phase === "ellipse_spin") {
        popScale = 1;
        morph = clamp01(elapsed / 950);
        angularSpeed = lerp(0.05, 0.34, morph);
      } else if (phase === "card_brake") {
        const brakeT = clamp01(elapsed / 1400);
        morph = lerp(1, 0.15, brakeT);
        angularSpeed = lerp(0.26, 0.02, brakeT);
        globalAlpha = lerp(1, 0, Math.pow(brakeT, 1.6));
      } else {
        globalAlpha = 0;
      }

      ctx.clearRect(0, 0, w, h);
      if (globalAlpha <= 0.01) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      ctx.save();
      ctx.globalAlpha = globalAlpha;
      ctx.globalCompositeOperation = "lighter";

      for (let r = 0; r < ringCount; r += 1) {
        const baseRadius = Math.min(w * 0.38, 340) - r * 38;
        const rx = Math.max(54, baseRadius * popScale * lerp(1, 1.78, morph));
        const ry = Math.max(18, baseRadius * popScale * lerp(0.38, 0.18, morph));

        ctx.save();
        ctx.strokeStyle = palette.main;
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = lerp(12, 36, morph);
        ctx.lineWidth = lerp(2.8, 7.2, morph);
        ctx.setLineDash(morph > 0.65 ? [] : [14, 9]);
        ctx.lineDashOffset = -elapsed * (0.04 + morph * 0.25);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const orbitRx = Math.min(w * 0.42, 375) * popScale * lerp(1, 1.62, morph);
      const orbitRy = Math.max(
        24,
        Math.min(w * 0.42, 375) * popScale * lerp(0.42, 0.2, morph),
      );
      const baseAngle = elapsed * 0.0018 * (1 + morph * 5.6) + angularSpeed;

      for (let i = 0; i < ORB_COUNT; i += 1) {
        const theta = baseAngle + (i / ORB_COUNT) * Math.PI * 2;
        const tailArc = lerp(0.05, 1.25, morph);

        if (morph < 0.25) {
          const ox = cx + Math.cos(theta) * orbitRx;
          const oy = cy + Math.sin(theta) * orbitRy;
          const orbR = lerp(10, 6, morph) * popScale;

          ctx.save();
          ctx.fillStyle = palette.core;
          ctx.shadowColor = palette.glow;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(ox, oy, orbR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const x0 = cx + Math.cos(theta - tailArc) * orbitRx;
          const y0 = cy + Math.sin(theta - tailArc) * orbitRy;
          const x1 = cx + Math.cos(theta) * orbitRx;
          const y1 = cy + Math.sin(theta) * orbitRy;

          const grad = ctx.createLinearGradient(x0, y0, x1, y1);
          grad.addColorStop(0, "rgba(255,255,255,0)");
          grad.addColorStop(0.55, palette.main);
          grad.addColorStop(1, palette.core);

          ctx.save();
          ctx.strokeStyle = grad;
          ctx.shadowColor = palette.glow;
          ctx.shadowBlur = 32 * morph;
          ctx.lineWidth = lerp(8, 18, morph);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.ellipse(cx, cy, orbitRx, orbitRy, 0, theta - tailArc, theta);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [active, phase, tone, ringCount, spinNonce]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
}

export default function ChaldeaBackdrop({
  orbState = "blue",
  shiftingToGold = false,
  intensity = "idle",
  cardType = "servant",
  ringLines = 3,
  spinNonce = 0,
}) {
  const isPillars = intensity === "orb_charge";
  const isEllipseSpin = intensity === "ellipse_spin";
  const isCardBrake = intensity === "card_brake";
  const isSurgeOrBurst = intensity === "surge" || intensity === "burst";
  const isBurning = intensity === "burn";
  const showChamber =
    isPillars || isEllipseSpin || isCardBrake || isSurgeOrBurst || isBurning;
  const showUnifiedMorph = isPillars || isEllipseSpin || isCardBrake;

  const ringCount = cardType === "ce" ? 1 : 3;
  const isRainbow = orbState === "rainbow";
  const isGold = orbState === "gold" || shiftingToGold;
  const tone = isRainbow ? "rainbow" : isGold ? "gold" : "blue";

  const pillarColor = isRainbow
    ? "url(#chaldea-rainbow-grad)"
    : isGold
      ? "url(#chaldea-gold-pillar)"
      : "url(#chaldea-cyan-pillar)";

  const coreStroke = isRainbow
    ? "#f9a8d4"
    : isGold
      ? "#fef08a"
      : "#bae6fd";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl bg-[#02050b]"
    >
      <div className="chaldea-starfield absolute inset-0 opacity-75" />
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          showChamber ? "opacity-100" : "opacity-0"
        } bg-[radial-gradient(ellipse_at_50%_62%,rgba(14,165,233,0.32),rgba(2,5,11,0.95)_74%)]`}
      />

      <svg
        className={`chaldea-circuit-static pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${
          showChamber ? "opacity-100" : "opacity-0"
        }`}
        viewBox="0 0 1560 640"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="chaldea-cyan-band" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.18" />
            <stop offset="22%" stopColor="#38bdf8" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#e0f2fe" stopOpacity="1" />
            <stop offset="78%" stopColor="#38bdf8" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="chaldea-cyan-pillar" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="1" />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="chaldea-gold-pillar" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="1" />
            <stop offset="55%" stopColor="#facc15" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#d97706" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="chaldea-rainbow-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f43f5e" />
            <stop offset="25%" stopColor="#facc15" />
            <stop offset="50%" stopColor="#34d399" />
            <stop offset="75%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>
        </defs>

        <g stroke="#38bdf8" strokeOpacity="0.22" strokeWidth="1.2">
          <line x1="0" y1="324" x2="1560" y2="324" />
          <line x1="120" y1="640" x2="780" y2="324" />
          <line x1="1440" y1="640" x2="780" y2="324" />
          <line x1="420" y1="640" x2="780" y2="324" />
          <line x1="1140" y1="640" x2="780" y2="324" />
        </g>

        <g stroke="url(#chaldea-cyan-band)">
          <path d="M-80 118 Q780 230 1640 118" strokeWidth="38" strokeOpacity="0.22" />
          <path d="M-80 86 Q780 192 1640 86" strokeWidth="3.2" strokeDasharray="44 12 10 12" />
          <path d="M-80 116 Q780 226 1640 116" strokeWidth="5" />
          <path d="M-80 148 Q780 260 1640 148" strokeWidth="2.4" strokeDasharray="20 12 6 12" />
          <path d="M-80 468 Q780 342 1640 468" strokeWidth="34" strokeOpacity="0.2" />
          <path d="M-80 434 Q780 308 1640 434" strokeWidth="3" strokeDasharray="36 14 8 14" />
          <path d="M-80 466 Q780 340 1640 466" strokeWidth="4.5" />
          <path d="M-80 498 Q780 376 1640 498" strokeWidth="2.2" strokeDasharray="18 10" />
        </g>
      </svg>

      {isPillars && (
        <div
          key={`pillars-${spinNonce}-${intensity}`}
          className="pointer-events-none absolute inset-x-0 bottom-12 mx-auto h-[72%] w-full max-w-[560px]"
        >
          <svg className="h-full w-full" viewBox="0 0 600 420" preserveAspectRatio="none" fill="none">
            {RIM_ORBS.map((pt, idx) => (
              <g key={idx} className={`chaldea-pillar-${idx}`}>
                <rect
                  x={pt.x - 6}
                  y={0}
                  width={12}
                  height={pt.y}
                  fill={pillarColor}
                  opacity={idx === 3 ? 1 : 0.78}
                />
                <rect
                  x={pt.x - 2}
                  y={0}
                  width={4}
                  height={pt.y}
                  fill="#ffffff"
                  opacity="0.95"
                />
              </g>
            ))}
          </svg>
        </div>
      )}

      {isPillars && ringLines > 0 && (
        <svg
          key={`lines-${ringLines}-${spinNonce}`}
          className="pointer-events-none absolute inset-x-0 bottom-14 mx-auto h-[68%] w-full max-w-[560px]"
          viewBox="0 0 600 420"
          fill="none"
        >
          {Array.from({ length: ringLines }).map((_, idx) => {
            const spread = (idx - (ringLines - 1) / 2) * 44;
            const topY = ringLines === 3 ? 8 : 95;
            return (
              <line
                key={idx}
                x1="300"
                y1="265"
                x2={300 + spread}
                y2={topY}
                stroke={coreStroke}
                strokeWidth={ringLines === 3 ? 5.5 : 3}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      )}

      <div
        className={`pointer-events-none absolute inset-x-0 top-[46%] mx-auto flex h-56 w-56 -translate-y-1/2 items-center justify-center transition-all duration-300 ${
          !showChamber
            ? "scale-50 opacity-0"
            : isSurgeOrBurst || isBurning
              ? "scale-185 opacity-100"
              : isEllipseSpin
                ? "scale-135 opacity-100"
                : "scale-90 opacity-65"
        }`}
      >
        <div
          className={`h-28 w-28 rounded-full blur-2xl ${
            isRainbow
              ? "chaldea-rainbow-border opacity-95"
              : isGold
                ? "bg-amber-200/90"
                : "bg-sky-200/90"
          }`}
        />
        {(isPillars || isEllipseSpin || isSurgeOrBurst || isBurning) && (
          <svg
            key={`corona-${spinNonce}-${intensity}`}
            className="chaldea-core-corona absolute h-56 w-56"
            viewBox="0 0 180 180"
            fill="none"
          >
            <path
              d="M90 12 L98 58 L128 42 L108 76 L168 90 L110 104 L132 138 L98 118 L90 168 L80 118 L48 136 L70 102 L12 90 L70 76 L52 44 L80 60 Z"
              stroke={coreStroke}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle cx="90" cy="90" r="18" fill="#ffffff" />
          </svg>
        )}
      </div>

      <MashShieldFloor visible={showChamber} tone={tone} />

      <UnifiedCircleEllipseCanvas
        active={showUnifiedMorph}
        phase={intensity}
        tone={tone}
        ringCount={ringCount}
        spinNonce={spinNonce}
      />
    </div>
  );
}