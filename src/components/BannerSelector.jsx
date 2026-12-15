const DEFAULT_BANNERS = [
  {
    id: "na-story-general",
    name: "Chaldea Standard Summon",
    subtitle: "Full NA 3★–5★ pool · 330-pull guarantee",
    rateUpLabel: "General Pool",
    accent: "emerald",
    bannerRateUp: null,
  },
  {
    id: "na-rateup-preview",
    name: "Featured Rate-Up Slot",
    subtitle: "Hook ready for servant5Ids & rateUpShare",
    rateUpLabel: "Rate-Up Ready",
    accent: "amber",
    bannerRateUp: {
      servant5Ids: [],
      rateUpShare: 0.8,
    },
  },
];

function formatPityProgress(pityState) {
  const totalPulls = pityState?.totalPulls ?? 0;
  const pullsSinceSsr = pityState?.pullsSinceSsr ?? 0;
  const remaining = Math.max(0, 330 - totalPulls);
  return { totalPulls, pullsSinceSsr, remaining };
}

export default function BannerSelector({
  banners = DEFAULT_BANNERS,
  selectedBannerId,
  onSelectBanner,
  pityByBanner = {},
  dataStatus = "idle",
  cacheSource = "none",
  onRefreshCache,
  disabled = false,
}) {
  const activeId = selectedBannerId ?? banners[0]?.id;

  return (
    <section
      aria-label="Summon banner selector"
      className="rounded-xl border border-emerald-500/25 bg-slate-950/90 p-4 text-slate-100 shadow-lg"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-emerald-300 uppercase">
            Banner Select
          </h2>
          <p className="text-xs text-slate-400">
            Per-banner 330-pull pity persists in localStorage
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-300">
            Atlas: {dataStatus} ({cacheSource})
          </span>
          {typeof onRefreshCache === "function" && (
            <button
              type="button"
              onClick={onRefreshCache}
              disabled={disabled || dataStatus === "loading"}
              className="rounded border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sync NA Pool
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {banners.map((banner) => {
          const isSelected = banner.id === activeId;
          const pity = formatPityProgress(pityByBanner[banner.id]);
          const percent = Math.min(100, Math.round((pity.totalPulls / 330) * 100));

          return (
            <button
              key={banner.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectBanner?.(banner.id)}
              aria-pressed={isSelected}
              className={`group flex flex-col justify-between rounded-lg border p-3 text-left transition ${
                isSelected
                  ? "border-emerald-400 bg-emerald-950/40 ring-1 ring-emerald-400/50"
                  : "border-slate-800 bg-slate-900/70 hover:border-slate-600 hover:bg-slate-900"
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-100">
                    {banner.name}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {banner.subtitle}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    isSelected
                      ? "bg-emerald-400/20 text-emerald-200"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {banner.rateUpLabel ?? "NA"}
                </span>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>
                    Pity: <strong className="text-emerald-300">{pity.totalPulls}</strong>/330
                  </span>
                  <span>
                    {pity.remaining === 0
                      ? "SSR Guaranteed"
                      : `${pity.remaining} left · ${pity.pullsSinceSsr} since 5★`}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}