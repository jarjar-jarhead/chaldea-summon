import { useState } from "react";

const DECOY_CLASSES = ["Caster", "Rider", "Assassin", "Berserker", "Saber"];

const BORDER_PALETTE = {
  5: {
    outer: "from-amber-200 via-yellow-500 to-amber-700",
    glow: "shadow-[0_0_28px_rgba(250,204,21,0.55)]",
    accent: "text-amber-200",
    stars: "★★★★★",
  },
  4: {
    outer: "from-slate-100 via-amber-300 to-amber-600",
    glow: "shadow-[0_0_20px_rgba(245,158,11,0.35)]",
    accent: "text-amber-100",
    stars: "★★★★",
  },
  3: {
    outer: "from-slate-300 via-sky-300 to-slate-600",
    glow: "shadow-[0_0_14px_rgba(125,211,252,0.28)]",
    accent: "text-sky-100",
    stars: "★★★",
  },
};

function pickArtwork(item = {}, isRevealed = false) {
  if (!isRevealed) return null;
  return item.portrait ?? item.face ?? item.image ?? null;
}

export default function CardReveal({
  card,
  stage = "revealed", // "spin" | "flash" | "burn" | "revealed"
  sparkFakeOut = false,
  spotlight = false,
  compact = false,
  upgraded = false,
  onInteract,
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!card) return null;

  const rarity = Number(card.rarity) || 3;
  const palette = BORDER_PALETTE[rarity] ?? BORDER_PALETTE[3];
  const item = card.item ?? {};
  const name = item.name ?? "Unknown Summon";
  const cardType = card.type ?? "servant";
  const isServant = cardType === "servant";
  const isCommandCode = cardType === "command_code";

  const isRevealed = stage === "revealed";
  const isSpinning = stage === "spin";
  const isFlashing = stage === "flash";
  const isBurning = stage === "burn";
  const isRainbowServant = isServant && rarity === 5;
  const isDoubleSidedTell = Boolean(card.isDoubleSided && isSpinning);

  const decoyClass =
    DECOY_CLASSES[(Number(card.index) || 0) % DECOY_CLASSES.length];
  const artworkSrc = pickArtwork(item, isRevealed || isBurning);

  const typeLabel = isServant
    ? (item.className ?? "Servant")
    : isCommandCode
      ? "Command Code"
      : "Craft Essence";

  const widthClass = spotlight
    ? "w-[156px] sm:w-[172px]"
    : compact
      ? "w-full max-w-[164px]"
      : "w-full max-w-[184px]";

  const shapeClass = "aspect-[3/4] rounded-lg";

  const motionClass = isSpinning
    ? "chaldea-card-spin"
    : isBurning
      ? "chaldea-card-burn-anim"
      : isRevealed
        ? "chaldea-card-reveal"
        : "";

  const activeGradient = !isRevealed
    ? sparkFakeOut || isDoubleSidedTell
      ? "from-slate-200 via-slate-400 to-slate-700"
      : "from-sky-300 via-cyan-500 to-slate-800"
    : palette.outer;

  return (
    <div
      className={`mx-auto flex shrink-0 flex-col items-center justify-center ${widthClass}`}
    >
      <div className="relative flex w-full items-center justify-center">
        {isSpinning && (
          <div
            aria-hidden="true"
            className={`chaldea-afterimage-ghost absolute inset-0 ${shapeClass} bg-gradient-to-b ${activeGradient} opacity-60 blur-[2px]`}
          />
        )}

        <article
          onClick={onInteract}
          className={`relative flex w-full flex-col overflow-hidden bg-gradient-to-b p-[5px] ${activeGradient} ${shapeClass} ${
            isRevealed ? palette.glow : "shadow-[0_0_24px_rgba(56,189,248,0.45)]"
          } ${onInteract ? "cursor-pointer" : ""} ${motionClass}`}
        >
          {isRainbowServant && (isRevealed || isBurning) && (
            <div
              aria-hidden="true"
              className="chaldea-rainbow-border pointer-events-none absolute inset-0 z-10 opacity-35 mix-blend-screen"
            />
          )}

          {isFlashing && (
            <div
              aria-hidden="true"
              className={`chaldea-burst-overlay pointer-events-none absolute inset-0 z-30 ${
                isRainbowServant
                  ? "chaldea-rainbow-border"
                  : rarity >= 4
                    ? "bg-amber-100/95"
                    : "bg-sky-100/90"
              }`}
            />
          )}

          {upgraded && isRevealed && (
            <div
              aria-hidden="true"
              className="chaldea-burst-overlay pointer-events-none absolute inset-0 z-30 bg-amber-100/80"
            />
          )}

          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded bg-slate-950">
            {!isRevealed && !isBurning ? (
              <div
                aria-hidden="true"
                className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_50%_42%,rgba(255,255,255,0.22),rgba(2,5,11,0.96)_72%)]"
              >
                <div className="h-14 w-10 rounded-full bg-white/80 blur-md" />
              </div>
            ) : artworkSrc && !imgFailed ? (
              <img
                src={artworkSrc}
                alt={name}
                decoding="async"
                onError={() => setImgFailed(true)}
                className={`h-full w-full ${
                  isServant
                    ? "object-cover object-top"
                    : "object-cover object-center"
                } ${isBurning ? "brightness-150 contrast-125" : ""}`}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-900/95 px-2 text-center">
                <span className={`text-[10px] font-bold uppercase ${palette.accent}`}>
                  {typeLabel}
                </span>
                <span className="text-[10px] text-slate-400">{name}</span>
              </div>
            )}

            {isRevealed && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent px-2 pt-5 pb-1.5 text-center">
                <div className={`text-[8px] font-semibold tracking-wider uppercase ${palette.accent}`}>
                  {typeLabel} · {palette.stars}
                </div>
                <div className="truncate text-[10px] font-semibold text-slate-100">
                  {name}
                </div>
              </div>
            )}

            {isBurning && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-slate-950/85 px-2 py-1 text-center text-[9px] font-bold text-amber-200">
                {decoyClass} → {item.className ?? "EXTRA"}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}