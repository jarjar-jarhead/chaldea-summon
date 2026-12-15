function summarizeHistory(history = []) {
  const stats = {
    totalPulls: history.length,
    servant5: 0,
    servant4: 0,
    servant3: 0,
    ce5: 0,
    ce4: 0,
    ce3: 0,
    rateUp5: 0,
  };

  for (const entry of history) {
    const type = entry?.type;
    const rarity = Number(entry?.rarity);

    if (type === "servant" && rarity === 5) {
      stats.servant5 += 1;
      if (entry?.isRateUp) stats.rateUp5 += 1;
    } else if (type === "servant" && rarity === 4) {
      stats.servant4 += 1;
    } else if (type === "servant" && rarity === 3) {
      stats.servant3 += 1;
    } else if (type === "ce" && rarity === 5) {
      stats.ce5 += 1;
    } else if (type === "ce" && rarity === 4) {
      stats.ce4 += 1;
    } else if (type === "ce" && rarity === 3) {
      stats.ce3 += 1;
    }
  }

  return stats;
}

function formatRate(count, total) {
  if (!total) return "0.00%";
  return `${((count / total) * 100).toFixed(2)}%`;
}

export default function SummaryGrid({
  history = [],
  bannerName = "All Banners",
  onResetHistory,
  disabled = false,
}) {
  const stats = summarizeHistory(history);
  const sqSpent = stats.totalPulls * 3;
  const recentFiveStarServants = history
    .filter((entry) => entry?.type === "servant" && Number(entry?.rarity) === 5)
    .slice(-6)
    .reverse();

  const cards = [
    { label: "Total Pulls", value: stats.totalPulls, sub: `${sqSpent} SQ eq.` },
    {
      label: "5★ Servants",
      value: stats.servant5,
      sub: `${formatRate(stats.servant5, stats.totalPulls)} (1.00% NA)`,
      tone: "amber",
    },
    {
      label: "4★ Servants",
      value: stats.servant4,
      sub: `${formatRate(stats.servant4, stats.totalPulls)} (3.00% NA)`,
      tone: "fuchsia",
    },
    {
      label: "5★ Craft Essences",
      value: stats.ce5,
      sub: `${formatRate(stats.ce5, stats.totalPulls)} (4.00% NA)`,
      tone: "amber",
    },
    {
      label: "4★ Craft Essences",
      value: stats.ce4,
      sub: `${formatRate(stats.ce4, stats.totalPulls)} (12.00% NA)`,
      tone: "fuchsia",
    },
    {
      label: "3★ Pool (SV+CE)",
      value: stats.servant3 + stats.ce3,
      sub: `${stats.servant3} SV · ${stats.ce3} CE`,
      tone: "sky",
    },
  ];

  return (
    <section
      aria-label="Session summon summary"
      className="rounded-xl border border-slate-800 bg-slate-950/90 p-4 text-slate-100 shadow-lg"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-emerald-300 uppercase">
            Pull Ledger &amp; Rates
          </h2>
          <p className="text-xs text-slate-400">
            Scope: {bannerName} · Rate-Up 5★ logged: {stats.rateUp5}
          </p>
        </div>

        {typeof onResetHistory === "function" && (
          <button
            type="button"
            onClick={onResetHistory}
            disabled={disabled || stats.totalPulls === 0}
            className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset Banner Log
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-slate-800 bg-slate-900/75 p-3"
          >
            <div className="text-[11px] font-medium text-slate-400">
              {card.label}
            </div>
            <div className="mt-1 text-xl font-bold text-slate-100">
              {card.value}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">{card.sub}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 border-t border-slate-800/90 pt-3">
        <div className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Recent 5★ Servants
        </div>

        {recentFiveStarServants.length === 0 ? (
          <p className="text-xs text-slate-500">
            No 5★ Servants in this banner log yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {recentFiveStarServants.map((entry, idx) => (
              <span
                key={`${entry.item?.id ?? "ssr"}-${entry.pulledAt ?? idx}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200"
              >
                <span>{entry.item?.name ?? "Unknown SSR"}</span>
                {entry.isRateUp && (
                  <span className="rounded bg-emerald-400/20 px-1 py-0.2 text-[10px] font-bold text-emerald-200">
                    UP
                  </span>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}