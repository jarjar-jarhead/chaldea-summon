export const PITY_CAP = 330;
export const SINGLE_PULL_COUNT = 1;
export const MULTI_PULL_COUNT = 11;

export const NA_RATES = Object.freeze({
  servant5: 0.01,
  servant4: 0.03,
  servant3: 0.40,
  ce5: 0.04,
  ce4: 0.12,
  ce3: 0.40,
});

const RATE_BUCKETS = [
  { type: "servant", rarity: 5, weight: NA_RATES.servant5 },
  { type: "servant", rarity: 4, weight: NA_RATES.servant4 },
  { type: "servant", rarity: 3, weight: NA_RATES.servant3 },
  { type: "ce", rarity: 5, weight: NA_RATES.ce5 },
  { type: "ce", rarity: 4, weight: NA_RATES.ce4 },
  { type: "ce", rarity: 3, weight: NA_RATES.ce3 },
];

export function createBannerPityState(pullsSinceSsr = 0, totalPulls = 0) {
  return {
    pullsSinceSsr: Math.max(0, Number(pullsSinceSsr) || 0),
    totalPulls: Math.max(0, Number(totalPulls) || 0),
    guaranteedSsrEarned: totalPulls >= PITY_CAP,
  };
}

function pickFromBuckets(buckets, rng) {
  const totalWeight = buckets.reduce((sum, item) => sum + item.weight, 0);
  let cursor = rng() * totalWeight;

  for (const bucket of buckets) {
    cursor -= bucket.weight;
    if (cursor <= 0) {
      return { type: bucket.type, rarity: bucket.rarity };
    }
  }

  const last = buckets[buckets.length - 1];
  return { type: last.type, rarity: last.rarity };
}

function pickPoolItem(pool, rng) {
  if (!Array.isArray(pool) || pool.length === 0) {
    return null;
  }
  const index = Math.floor(rng() * pool.length);
  return pool[index];
}

function buildPoolsByKey(pools = {}) {
  return {
    servant5: pools.servant5 ?? [],
    servant4: pools.servant4 ?? [],
    servant3: pools.servant3 ?? [],
    ce5: pools.ce5 ?? [],
    ce4: pools.ce4 ?? [],
    ce3: pools.ce3 ?? [],
  };
}

function resolveCardFromPools(slot, poolsByKey, rng, bannerRateUp = null) {
  const key = `${slot.type}${slot.rarity}`;
  const fallbackPool = poolsByKey[key] ?? [];

  // Optional rate-up hook for future banner config without coupling UI to RNG.
  const rateUpIds =
    slot.type === "servant" && slot.rarity === 5
      ? bannerRateUp?.servant5Ids ?? []
      : [];

  if (rateUpIds.length > 0 && rng() < (bannerRateUp?.rateUpShare ?? 0.8)) {
    const rateUpMatch = fallbackPool.find((item) => rateUpIds.includes(item.id));
    if (rateUpMatch) {
      return { item: rateUpMatch, isRateUp: true };
    }
  }

  return { item: pickPoolItem(fallbackPool, rng), isRateUp: false };
}

export function rollSinglePull(pools, pityState, options = {}) {
  const rng = options.rng ?? Math.random;
  const poolsByKey = buildPoolsByKey(pools);
  const currentPity = createBannerPityState(
    pityState?.pullsSinceSsr,
    pityState?.totalPulls,
  );

  const nextTotalPulls = currentPity.totalPulls + 1;
  const isPityGuarantee = nextTotalPulls === PITY_CAP;

  let slot;
  if (isPityGuarantee) {
    slot = { type: "servant", rarity: 5, guarantee: "pity-330" };
  } else if (options.forceServant3Plus) {
    const servantBuckets = RATE_BUCKETS.filter(
      (b) => b.type === "servant" && b.rarity >= 3,
    );
    slot = { ...pickFromBuckets(servantBuckets, rng), guarantee: "servant-3plus" };
  } else if (options.forceCard4Plus) {
    const fourPlusBuckets = RATE_BUCKETS.filter((b) => b.rarity >= 4);
    slot = { ...pickFromBuckets(fourPlusBuckets, rng), guarantee: "card-4plus" };
  } else {
    slot = { ...pickFromBuckets(RATE_BUCKETS, rng), guarantee: "standard" };
  }

  const isFiveStarServant = slot.type === "servant" && slot.rarity === 5;
  const nextPullsSinceSsr = isFiveStarServant ? 0 : currentPity.pullsSinceSsr + 1;
  const { item, isRateUp } = resolveCardFromPools(
    slot,
    poolsByKey,
    rng,
    options.bannerRateUp,
  );

  const nextPityState = createBannerPityState(nextPullsSinceSsr, nextTotalPulls);

  return {
    card: {
      type: slot.type,
      rarity: slot.rarity,
      guarantee: slot.guarantee,
      isRateUp,
      item,
    },
    pityState: nextPityState,
  };
}

export function rollMultiPull(pools, pityState, options = {}) {
  const count = options.count ?? MULTI_PULL_COUNT;
  const rng = options.rng ?? Math.random;
  let currentPity = createBannerPityState(
    pityState?.pullsSinceSsr,
    pityState?.totalPulls,
  );

  const results = [];
  let hasFourPlusCard = false;
  let hasThreePlusServant = false;

  for (let i = 0; i < count; i += 1) {
    const isLastSlot = i === count - 1;
    const isSecondToLastSlot = i === count - 2;

    let forceServant3Plus = false;
    let forceCard4Plus = false;

    // NA 11-roll guarantees at least one 4★+ card and one 3★+ Servant.
    if (isLastSlot && !hasFourPlusCard && !hasThreePlusServant) {
      forceServant3Plus = true;
    } else if (isLastSlot && !hasFourPlusCard) {
      forceCard4Plus = true;
    } else if (isLastSlot && !hasThreePlusServant) {
      forceServant3Plus = true;
    } else if (isSecondToLastSlot && !hasFourPlusCard && !hasThreePlusServant) {
      forceCard4Plus = true;
    }

    const step = rollSinglePull(pools, currentPity, {
      rng,
      bannerRateUp: options.bannerRateUp,
      forceCard4Plus,
      forceServant3Plus,
    });

    if (step.card.rarity >= 4) {
      hasFourPlusCard = true;
    }
    if (step.card.type === "servant" && step.card.rarity >= 3) {
      hasThreePlusServant = true;
    }

    results.push({
      index: i,
      ...step.card,
    });
    currentPity = step.pityState;
  }

  return {
    results,
    pityState: currentPity,
    guaranteesMet: {
      card4Plus: hasFourPlusCard,
      servant3Plus: hasThreePlusServant,
    },
  };
}