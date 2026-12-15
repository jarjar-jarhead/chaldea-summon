import { useEffect, useMemo, useRef, useState } from "react";
import CardReveal from "./CardReveal";
import ChaldeaBackdrop from "./ChaldeaBackdrop";

function getCardOrbTone(card) {
  if (!card) return "blue";
  const rarity = Number(card.rarity) || 3;
  if (card.type === "servant" && rarity === 5) return "rainbow";
  if (rarity === 4) return card.fourStarGoldOrb ? "gold" : "blue";
  if (rarity === 5) return "gold";
  return "blue";
}

function getRingLines(card) {
  if (!card) return 3;
  if (typeof card.ringLines === "number") return card.ringLines;
  if (card.type === "exp" || card.type === "fou") return 0;
  if (card.type === "command_code") return 2;
  if (card.type === "servant") return 3;
  return 1;
}

function getUpgradedKeys(results) {
  const upgraded = new Set();
  results.forEach((card, idx) => {
    const key = card.index ?? idx;
    const isFiveStarServant =
      card?.type === "servant" && Number(card?.rarity) === 5;
    if (
      isFiveStarServant &&
      (card?.guarantee === "pity-330" || card?.isRateUp)
    ) {
      upgraded.add(key);
    }
  });
  return upgraded;
}

export default function SummonStage({
  results = [],
  batchNonce = 0,
  bannerName = "Chaldea Standard Summon",
  dataStatus = "idle",
  dataError = null,
  onSingleSummon,
  onMultiSummon,
  onClearStage,
  isSummoning = false,
  onSummoningChange = () => {},
}) {
  // "idle" | "spotlight" | "grid"
  const [mode, setMode] = useState("idle");
  const [activeIndex, setActiveIndex] = useState(0);
  // "orb_charge" | "ellipse_spin" | "card_brake" | "surge" | "burst" | "burn" | "revealed"
  const [phase, setPhase] = useState("orb_charge");
  const [shiftingToGold, setShiftingToGold] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [cardRunNonce, setCardRunNonce] = useState(0);

  const timersRef = useRef([]);
  const batchRunRef = useRef(0);

  const upgradedKeys = useMemo(() => getUpgradedKeys(results), [results]);
  const totalCount = results.length;
  const activeCard = results[activeIndex] ?? null;
  const activeKey = activeCard?.index ?? activeIndex;
  const targetTone = getCardOrbTone(activeCard);
  const ringLines = getRingLines(activeCard);

  const isSparkFakeOut = Boolean(
    activeCard?.isSpark &&
      mode === "spotlight" &&
      (phase === "orb_charge" ||
        phase === "ellipse_spin" ||
        (phase === "card_brake" && !shiftingToGold)),
  );

  function clearAllTimers() {
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  }

  function schedule(fn, delayMs) {
    const id = setTimeout(fn, delayMs);
    timersRef.current.push(id);
    return id;
  }

  function startCard(index, runToken = batchRunRef.current) {
    clearAllTimers();
    setShiftingToGold(false);
    setActiveIndex(index);
    setCardRunNonce((n) => n + 1);
    setMode("spotlight");
    onSummoningChange(true);

    // 1. Converging pillars + core lightning ball (no card yet)
    setPhase("orb_charge");

    // 2. Balls whip into ellipses & elliptical smear with core-anchored sparks
    schedule(() => {
      if (batchRunRef.current !== runToken) return;
      setPhase("ellipse_spin");
    }, 3100);

    // 3. Condense into a card that whips fast, then spends 5000ms winding down
    schedule(() => {
      if (batchRunRef.current !== runToken) return;
      setPhase("card_brake");
    }, 6400);

    const card = results[index];
    const tone = getCardOrbTone(card);
    if (tone === "gold" || tone === "rainbow") {
      const shiftDelay = card?.isSpark ? 10250 : 9450;
      schedule(() => {
        if (batchRunRef.current !== runToken) return;
        setShiftingToGold(true);
      }, shiftDelay);
    }

    // 4. Surge after 5000ms brake -> burst -> optional Extra Class burn -> reveal
    schedule(() => {
      if (batchRunRef.current !== runToken) return;
      setPhase("surge");
    }, 11400);
  }

  useEffect(() => {
    clearAllTimers();
    setShiftingToGold(false);

    if (!totalCount) {
      setMode("idle");
      setActiveIndex(0);
      setPhase("orb_charge");
      onSummoningChange(false);
      return;
    }

    const runToken = batchRunRef.current + 1;
    batchRunRef.current = runToken;
    startCard(0, runToken);

    return clearAllTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchNonce, totalCount]);

  useEffect(() => {
    const active =
      mode === "spotlight" && totalCount > 0 && phase !== "revealed";
    onSummoningChange(active);
  }, [mode, phase, totalCount, onSummoningChange]);

  useEffect(() => {
    if (mode !== "spotlight" || !totalCount) return;
    const runToken = batchRunRef.current;

    if (phase === "surge") {
      const id = setTimeout(() => {
        if (batchRunRef.current !== runToken) return;
        setPhase("burst");
      }, 420);
      return () => clearTimeout(id);
    }

    if (phase === "burst") {
      const nextPhase = activeCard?.isClassAlter ? "burn" : "revealed";
      const id = setTimeout(() => {
        if (batchRunRef.current !== runToken) return;
        if (nextPhase === "revealed") setShiftingToGold(false);
        setPhase(nextPhase);
      }, 520);
      return () => clearTimeout(id);
    }

    if (phase === "burn") {
      const id = setTimeout(() => {
        if (batchRunRef.current !== runToken) return;
        setShiftingToGold(false);
        setPhase("revealed");
      }, 650);
      return () => clearTimeout(id);
    }

    if (phase === "revealed" && autoAdvance) {
      if (totalCount === 1) return;
      // 1s rest after the card is displayed before stepping to the next slot
      const id = setTimeout(() => {
        if (batchRunRef.current !== runToken) return;
        if (activeIndex + 1 < totalCount) {
          startCard(activeIndex + 1, runToken);
        } else {
          setMode("grid");
          onSummoningChange(false);
        }
      }, 1000);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, phase, activeIndex, activeCard, totalCount, autoAdvance]);

  const orbState = useMemo(() => {
    if (!totalCount || mode === "idle") return "blue";
    if (mode === "grid") {
      const hasSsrServant = results.some(
        (c) => c?.type === "servant" && Number(c?.rarity) === 5,
      );
      const hasGold = results.some(
        (c) => Number(c?.rarity) === 5 || c?.fourStarGoldOrb,
      );
      return hasSsrServant ? "rainbow" : hasGold ? "gold" : "blue";
    }
    if (isSparkFakeOut) return "blue";
    if (
      (phase === "orb_charge" || phase === "ellipse_spin") &&
      !shiftingToGold
    ) {
      return "blue";
    }
    if (phase === "card_brake" && !shiftingToGold) return "blue";
    return targetTone;
  }, [
    totalCount,
    mode,
    results,
    isSparkFakeOut,
    phase,
    shiftingToGold,
    targetTone,
  ]);

  function handleSpotlightInteract() {
    if (mode !== "spotlight") return;
    clearAllTimers();
    if (phase === "orb_charge" || phase === "ellipse_spin") {
      setPhase("card_brake");
      return;
    }
    if (phase === "card_brake") {
      setShiftingToGold(targetTone !== "blue");
      setPhase("surge");
      return;
    }
    if (phase === "surge" || phase === "burst") {
      if (activeCard?.isClassAlter && phase === "burst") {
        setPhase("burn");
        return;
      }
      setShiftingToGold(false);
      setPhase("revealed");
      return;
    }
    if (phase === "burn") {
      setShiftingToGold(false);
      setPhase("revealed");
      return;
    }
    handleNextCard();
  }

  function handleNextCard() {
    if (activeIndex + 1 < totalCount) {
      startCard(activeIndex + 1);
    } else {
      clearAllTimers();
      setShiftingToGold(false);
      setMode("grid");
      onSummoningChange(false);
    }
  }

  function handleSkipAll() {
    batchRunRef.current += 1;
    clearAllTimers();
    setShiftingToGold(false);
    setMode("grid");
    onSummoningChange(false);
  }

  function handleReplayOneByOne() {
    if (!totalCount) return;
    const runToken = batchRunRef.current + 1;
    batchRunRef.current = runToken;
    startCard(0, runToken);
  }

  const canSummon = dataStatus === "ready" && !isSummoning;
  const backdropIntensity =
    mode === "idle" || totalCount === 0
      ? "idle"
      : mode === "grid"
        ? "grid"
        : phase === "revealed"
          ? "idle"
          : phase;
  const showCard =
    phase === "card_brake" ||
    phase === "surge" ||
    phase === "burst" ||
    phase === "burn" ||
    phase === "revealed";

  const cardStage =
    phase === "card_brake"
      ? "spin"
      : phase === "burn"
        ? "burn"
        : phase === "revealed"
          ? "revealed"
          : "flash";

  return (
    <section
      aria-label="Summon stage"
      className="relative overflow-hidden rounded-xl border border-sky-500/25 bg-slate-950/95 p-4 text-slate-100 shadow-xl"
    >
      <ChaldeaBackdrop
        orbState={orbState}
        shiftingToGold={shiftingToGold}
        intensity={backdropIntensity}
        cardType={activeCard?.type ?? "servant"}
        ringLines={ringLines}
        spinNonce={`${batchNonce}-${activeIndex}-${cardRunNonce}`}
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-2.5">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
            Leyline Summoning Circle ·{" "}
            {mode === "spotlight"
              ? `${activeIndex + 1} / ${totalCount}`
              : mode.toUpperCase()}
          </div>
          <h2 className="text-base font-bold text-slate-100">{bannerName}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoAdvance((prev) => !prev)}
            className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
              autoAdvance
                ? "border-sky-400/50 bg-sky-500/15 text-sky-200"
                : "border-slate-700 bg-slate-900 text-slate-300"
            }`}
          >
            Auto-Step: {autoAdvance ? "ON" : "OFF"}
          </button>

          {totalCount > 0 && mode === "grid" && (
            <button
              type="button"
              onClick={handleReplayOneByOne}
              className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-sky-400/60"
            >
              Replay 1-by-1
            </button>
          )}

          {totalCount > 0 && mode !== "grid" && (
            <button
              type="button"
              onClick={handleSkipAll}
              className="rounded border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
            >
              Skip All
            </button>
          )}

          {totalCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onSummoningChange(false);
                onClearStage();
              }}
              disabled={isSummoning}
              className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-500 disabled:opacity-40"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {dataStatus === "loading" && (
        <div className="relative z-10 my-5 rounded-lg border border-slate-800 bg-slate-900/60 p-6 text-center text-sm text-slate-300">
          Syncing Atlas Academy NA Servant &amp; Craft Essence exports...
        </div>
      )}

      {dataStatus === "error" && (
        <div className="relative z-10 my-5 rounded-lg border border-rose-500/40 bg-rose-950/30 p-5 text-sm text-rose-200">
          <div className="font-semibold">Failed to load NA pool</div>
          <p className="mt-1 text-xs text-rose-300/90">
            {dataError ?? "Check network access to api.atlasacademy.io."}
          </p>
        </div>
      )}

      {dataStatus === "empty" && (
        <div className="relative z-10 my-5 rounded-lg border border-amber-500/40 bg-amber-950/20 p-5 text-sm text-amber-200">
          Pool returned zero entries. Try syncing the NA cache again.
        </div>
      )}

      {totalCount > 0 && mode === "spotlight" && activeCard && (
        <div
          onClick={handleSpotlightInteract}
          className="relative z-10 my-3 flex max-h-[68vh] min-h-[390px] cursor-pointer flex-col items-center justify-between gap-2.5 rounded-xl border border-sky-500/20 bg-slate-950/35 p-3.5"
        >
          <div className="flex w-full max-w-[260px] items-center justify-between text-xs text-slate-300">
            <span>
              Slot {activeIndex + 1} / {totalCount}
            </span>
            <div className="flex gap-1">
              {results.map((entry, idx) => {
                const tone = getCardOrbTone(entry);
                const done = idx < activeIndex;
                const current = idx === activeIndex;
                const dotClass = current
                  ? "bg-white"
                  : done
                    ? tone === "rainbow"
                      ? "bg-fuchsia-400"
                      : tone === "gold"
                        ? "bg-amber-300"
                        : "bg-sky-400"
                    : "bg-slate-800";
                return (
                  <span
                    key={entry.index ?? idx}
                    className={`h-1.5 w-3.5 rounded-full ${dotClass}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex w-full flex-1 items-center justify-center">
            {showCard ? (
              <CardReveal
                key={`${activeKey}-${batchNonce}-${cardRunNonce}`}
                card={activeCard}
                stage={cardStage}
                sparkFakeOut={isSparkFakeOut}
                spotlight
                upgraded={upgradedKeys.has(activeKey)}
                onInteract={handleSpotlightInteract}
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-[240px] w-[172px] items-center justify-center"
              />
            )}
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-3"
          >
            {totalCount > 1 && (
              <button
                type="button"
                onClick={handleNextCard}
                className="rounded-lg border border-sky-400/70 bg-sky-500/20 px-4 py-1 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/30"
              >
                {activeIndex + 1 < totalCount ? "Next Card →" : "Finish to Grid"}
              </button>
            )}
          </div>
        </div>
      )}

      {totalCount > 0 && mode === "grid" && (
        <div
          className={`relative z-10 mt-3 grid items-start justify-items-center gap-2.5 ${
            totalCount === 1
              ? "mx-auto max-w-[192px] grid-cols-1"
              : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
          }`}
        >
          {results.map((card, idx) => {
            const key = card.index ?? idx;
            return (
              <CardReveal
                key={key}
                card={card}
                stage="revealed"
                compact={totalCount > 1}
                upgraded={upgradedKeys.has(key)}
              />
            );
          })}
        </div>
      )}

      {totalCount === 0 && dataStatus === "ready" && (
        <div className="relative z-10 my-5 flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed border-sky-400/30 bg-slate-950/60 p-6 text-center">
          <div className="text-sm font-semibold text-sky-200">
            Ready to summon
          </div>
          <p className="mt-1 max-w-md text-xs text-slate-300">
            Pull from the NA Servant and Craft Essence pool below.
          </p>
        </div>
      )}

      <div className="relative z-10 mt-3 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-800/90 pt-3">
        <button
          type="button"
          onClick={onSingleSummon}
          disabled={!canSummon}
          className="rounded-lg border border-slate-600 bg-slate-900/90 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:border-sky-400/70 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Summon 1x (3 SQ)
        </button>
        <button
          type="button"
          onClick={onMultiSummon}
          disabled={!canSummon}
          className="rounded-lg border border-sky-400 bg-sky-500/20 px-5 py-2 text-sm font-bold text-sky-100 shadow-lg shadow-sky-950/60 transition hover:bg-sky-500/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Summon 11x (30 SQ)
        </button>
      </div>
    </section>
  );
}