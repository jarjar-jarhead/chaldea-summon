import { useCallback, useEffect, useMemo, useState } from "react";
import BannerSelector from "./components/BannerSelector";
import SummonStage from "./components/SummonStage";
import SummaryGrid from "./components/SummaryGrid";
import { fetchAtlasSummonData } from "./services/atlasApi";
import {
  MULTI_PULL_COUNT,
  SINGLE_PULL_COUNT,
  createBannerPityState,
  rollMultiPull,
  rollSinglePull,
} from "./utils/gachaRng";

const STATE_STORAGE_KEY = "chaldea_summon_state_v1";

const BANNERS = [
  {
    id: "na-story-general",
    name: "Chaldea Standard Summon",
    subtitle: "Full NA 3★–5★ pool · 330-pull guarantee",
    rateUpLabel: "General Pool",
    bannerRateUp: null,
  },
  {
    id: "na-rateup-preview",
    name: "Featured Rate-Up Slot",
    subtitle: "Hook ready for servant5Ids & rateUpShare",
    rateUpLabel: "Rate-Up Ready",
    bannerRateUp: {
      servant5Ids: [],
      rateUpShare: 0.8,
    },
  },
];

const EXTRA_ALTER_CLASSES = new Set([
  "Moon Cancer",
  "Alter Ego",
  "Pretender",
  "Avenger",
  "Foreigner",
]);

function stampSummonCard(card, index, pulledAt) {
  const rarity = Number(card?.rarity) || 3;
  const isServant = card?.type === "servant";
  const className = card?.item?.className ?? "";

  const isSpark = rarity >= 4 && Math.random() < 0.16;
  const isDoubleSided = !isSpark && rarity >= 4 && Math.random() < 0.12;
  const isClassAlter =
    isServant &&
    rarity >= 4 &&
    EXTRA_ALTER_CLASSES.has(className) &&
    Math.random() < 0.25;

  const ringLines =
    card?.type === "exp" || card?.type === "fou"
      ? 0
      : card?.type === "command_code"
        ? 2
        : isServant
          ? 3
          : 1;

  return {
    ...card,
    index,
    pulledAt,
    ringLines,
    isSpark,
    isDoubleSided,
    isClassAlter,
    fourStarGoldOrb: rarity === 4 && Math.random() < 0.5,
  };
}

function createDefaultState() {
  const pityByBanner = {};
  const historyByBanner = {};

  for (const banner of BANNERS) {
    pityByBanner[banner.id] = createBannerPityState(0, 0);
    historyByBanner[banner.id] = [];
  }

  return {
    selectedBannerId: BANNERS[0].id,
    pityByBanner,
    historyByBanner,
  };
}

function loadSavedState() {
  const fallback = createDefaultState();
  try {
    const raw = globalThis.localStorage?.getItem(STATE_STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;

    const pityByBanner = { ...fallback.pityByBanner };
    const historyByBanner = { ...fallback.historyByBanner };

    for (const banner of BANNERS) {
      const savedPity = parsed.pityByBanner?.[banner.id];
      if (savedPity) {
        pityByBanner[banner.id] = createBannerPityState(
          savedPity.pullsSinceSsr,
          savedPity.totalPulls,
        );
      }

      const savedHistory = parsed.historyByBanner?.[banner.id];
      if (Array.isArray(savedHistory)) {
        historyByBanner[banner.id] = savedHistory.slice(-1000);
      }
    }

    const validBannerIds = BANNERS.map((b) => b.id);
    const selectedBannerId = validBannerIds.includes(parsed.selectedBannerId)
      ? parsed.selectedBannerId
      : fallback.selectedBannerId;

    return { selectedBannerId, pityByBanner, historyByBanner };
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialState = useMemo(() => loadSavedState(), []);

  const [selectedBannerId, setSelectedBannerId] = useState(
    initialState.selectedBannerId,
  );
  const [pityByBanner, setPityByBanner] = useState(initialState.pityByBanner);
  const [historyByBanner, setHistoryByBanner] = useState(
    initialState.historyByBanner,
  );
  const [stageResults, setStageResults] = useState([]);
  const [batchNonce, setBatchNonce] = useState(0);
  const [isSummoning, setIsSummoning] = useState(false);

  const [atlasState, setAtlasState] = useState({
    status: "loading",
    source: "none",
    fetchedAt: null,
    pools: null,
    error: null,
  });

  const activeBanner = useMemo(
    () => BANNERS.find((b) => b.id === selectedBannerId) ?? BANNERS[0],
    [selectedBannerId],
  );

  const loadAtlas = useCallback(async (forceRefresh = false, signal) => {
    setAtlasState((prev) => ({ ...prev, status: "loading", error: null }));
    const result = await fetchAtlasSummonData({ forceRefresh, signal });
    if (signal?.aborted) return;

    setAtlasState({
      status: result.status,
      source: result.source,
      fetchedAt: result.fetchedAt,
      pools: result.pools,
      error: result.error,
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadAtlas(false, controller.signal);
    return () => controller.abort();
  }, [loadAtlas]);

  useEffect(() => {
    try {
      const payload = JSON.stringify({
        selectedBannerId,
        pityByBanner,
        historyByBanner,
      });
      globalThis.localStorage?.setItem(STATE_STORAGE_KEY, payload);
    } catch {
      // Ignore quota or private-browsing storage errors.
    }
  }, [selectedBannerId, pityByBanner, historyByBanner]);

  function handleSelectBanner(bannerId) {
    setSelectedBannerId(bannerId);
    setStageResults([]);
    setIsSummoning(false);
  }

  function handleSingleSummon() {
    if (atlasState.status !== "ready" || !atlasState.pools || isSummoning) {
      return;
    }

    const currentPity =
      pityByBanner[activeBanner.id] ?? createBannerPityState(0, 0);

    const outcome = rollSinglePull(atlasState.pools, currentPity, {
      count: SINGLE_PULL_COUNT,
      bannerRateUp: activeBanner.bannerRateUp,
    });

    const stampedCard = stampSummonCard(outcome.card, 0, Date.now());

    setIsSummoning(true);
    setStageResults([stampedCard]);
    setBatchNonce((prev) => prev + 1);
    setPityByBanner((prev) => ({
      ...prev,
      [activeBanner.id]: outcome.pityState,
    }));
    setHistoryByBanner((prev) => ({
      ...prev,
      [activeBanner.id]: [...(prev[activeBanner.id] ?? []), stampedCard].slice(
        -1000,
      ),
    }));
  }

  function handleMultiSummon() {
    if (atlasState.status !== "ready" || !atlasState.pools || isSummoning) {
      return;
    }

    const currentPity =
      pityByBanner[activeBanner.id] ?? createBannerPityState(0, 0);

    const outcome = rollMultiPull(atlasState.pools, currentPity, {
      count: MULTI_PULL_COUNT,
      bannerRateUp: activeBanner.bannerRateUp,
    });

    const now = Date.now();
    const stampedResults = outcome.results.map((card, idx) =>
      stampSummonCard(card, idx, now),
    );

    setIsSummoning(true);
    setStageResults(stampedResults);
    setBatchNonce((prev) => prev + 1);
    setPityByBanner((prev) => ({
      ...prev,
      [activeBanner.id]: outcome.pityState,
    }));
    setHistoryByBanner((prev) => ({
      ...prev,
      [activeBanner.id]: [
        ...(prev[activeBanner.id] ?? []),
        ...stampedResults,
      ].slice(-1000),
    }));
  }

  function handleResetBannerLog() {
    setPityByBanner((prev) => ({
      ...prev,
      [activeBanner.id]: createBannerPityState(0, 0),
    }));
    setHistoryByBanner((prev) => ({
      ...prev,
      [activeBanner.id]: [],
    }));
    setStageResults([]);
    setIsSummoning(false);
  }

  return (
    <div className="min-h-screen bg-[#02050b] text-slate-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-sky-500/25 bg-slate-950/90 px-5 py-4">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.2em] text-sky-400 uppercase">
              Chaldea Summon // NA Static Client
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-50">
              FGO Summon Simulator
            </h1>
          </div>
          <div className="text-right text-xs text-slate-400">
            <div>330-Pull Pity · 11x Guarantees</div>
            <div className="text-sky-300/90">
              Atlas Cache + LocalStorage Ledger
            </div>
          </div>
        </header>

        <BannerSelector
          banners={BANNERS}
          selectedBannerId={selectedBannerId}
          onSelectBanner={handleSelectBanner}
          pityByBanner={pityByBanner}
          dataStatus={atlasState.status}
          cacheSource={atlasState.source}
          onRefreshCache={() => loadAtlas(true)}
        />

        <SummonStage
          results={stageResults}
          batchNonce={batchNonce}
          bannerName={activeBanner.name}
          dataStatus={atlasState.status}
          dataError={atlasState.error}
          onSingleSummon={handleSingleSummon}
          onMultiSummon={handleMultiSummon}
          onClearStage={() => {
            setStageResults([]);
            setIsSummoning(false);
          }}
          isSummoning={isSummoning}
          onSummoningChange={setIsSummoning}
        />

        <SummaryGrid
          history={historyByBanner[activeBanner.id] ?? []}
          bannerName={activeBanner.name}
          onResetHistory={handleResetBannerLog}
        />
      </div>
    </div>
  );
}