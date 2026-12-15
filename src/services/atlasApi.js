const ATLAS_BASE_URL = "https://api.atlasacademy.io";
const EXPORT_REGION = "NA";
const CACHE_STORAGE_KEY = "chaldea_summon_atlas_na_v5";
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const ENDPOINTS = Object.freeze({
  servants: `${ATLAS_BASE_URL}/export/${EXPORT_REGION}/nice_servant.json`,
  craftEssences: `${ATLAS_BASE_URL}/export/${EXPORT_REGION}/nice_equip.json`,
});

function createEmptyPools() {
  return {
    servant5: [],
    servant4: [],
    servant3: [],
    ce5: [],
    ce4: [],
    ce3: [],
  };
}

function getStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readCachedAtlasExports(options = {}) {
  const storage = getStorage();
  if (!storage) return null;

  const maxAgeMs = options.maxAgeMs ?? CACHE_TTL_MS;
  const raw = storage.getItem(CACHE_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.pools) return null;

    const fetchedAt = Number(parsed.fetchedAt) || 0;
    const isExpired = Date.now() - fetchedAt > maxAgeMs;

    return {
      fetchedAt,
      isExpired,
      region: parsed.region ?? EXPORT_REGION,
      pools: normalizePools(parsed.pools),
    };
  } catch {
    return null;
  }
}

export function writeCachedAtlasExports(pools, fetchedAt = Date.now()) {
  const storage = getStorage();
  if (!storage) return false;

  try {
    // Purge older cache keys so localStorage quota isn't exceeded
    for (const oldKey of [
      "chaldea_summon_atlas_na_v1",
      "chaldea_summon_atlas_na_v2",
      "chaldea_summon_atlas_na_v3",
      "chaldea_summon_atlas_na_v4",
    ]) {
      storage.removeItem(oldKey);
    }

    const payload = JSON.stringify({
      region: EXPORT_REGION,
      fetchedAt,
      pools: normalizePools(pools),
    });
    storage.setItem(CACHE_STORAGE_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

export function clearAtlasCache() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(CACHE_STORAGE_KEY);
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function findFirstHttpUrl(node, preferredKeys = ["3", "2", "1", "0", "4"]) {
  if (!node) return null;
  if (typeof node === "string" && node.startsWith("http")) {
    return node;
  }
  if (typeof node !== "object") return null;

  // Check nested containers like .ascension or .equip first
  for (const containerKey of ["ascension", "equip", "story"]) {
    if (node[containerKey]) {
      const found = findFirstHttpUrl(node[containerKey], preferredKeys);
      if (found) return found;
    }
  }

  // Check preferred ascension/id keys
  for (const key of preferredKeys) {
    if (node[key]) {
      const found = findFirstHttpUrl(node[key], preferredKeys);
      if (found) return found;
    }
  }

  // Fallback: scan any remaining values
  for (const val of Object.values(node)) {
    const found = findFirstHttpUrl(val, preferredKeys);
    if (found) return found;
  }

  return null;
}

function normalizeServantItem(entry) {
  const className = entry.className ?? entry.class ?? "Unknown";
  const face =
    findFirstHttpUrl(entry?.extraAssets?.faces, ["3", "2", "1", "0"]) ??
    (typeof entry.face === "string" ? entry.face : null);

  const portrait =
    findFirstHttpUrl(entry?.extraAssets?.charaGraph, ["3", "2", "1", "0", "4"]) ??
    findFirstHttpUrl(entry?.extraAssets?.narrowFigure, ["3", "2", "1", "0"]) ??
    face;

  return {
    id: entry.id,
    collectionNo: entry.collectionNo ?? entry.id,
    name: entry.name ?? "Unknown Servant",
    rarity: Number(entry.rarity) || 0,
    type: "servant",
    className,
    attribute: entry.attribute ?? null,
    face,
    portrait,
  };
}

function normalizeCraftEssenceItem(entry) {
  const idKey = String(entry.id ?? "");
  const face =
    findFirstHttpUrl(entry?.extraAssets?.faces, [idKey, "0"]) ??
    (typeof entry.face === "string" ? entry.face : null);

  const portrait =
    findFirstHttpUrl(entry?.extraAssets?.charaGraph, [idKey, "0"]) ??
    findFirstHttpUrl(entry?.extraAssets?.equip, [idKey, "0"]) ??
    face;

  return {
    id: entry.id,
    collectionNo: entry.collectionNo ?? entry.id,
    name: entry.name ?? "Unknown Craft Essence",
    rarity: Number(entry.rarity) || 0,
    type: "ce",
    face,
    portrait,
  };
}

function normalizePools(rawPools) {
  const pools = createEmptyPools();
  for (const key of Object.keys(pools)) {
    const list = Array.isArray(rawPools?.[key]) ? rawPools[key] : [];
    pools[key] = list;
  }
  return pools;
}

export function partitionSummonPools(servants = [], craftEssences = []) {
  const pools = createEmptyPools();

  for (const entry of Array.isArray(servants) ? servants : []) {
    const rarity = Number(entry?.rarity);
    if (rarity < 3 || rarity > 5) continue;
    pools[`servant${rarity}`].push(normalizeServantItem(entry));
  }

  for (const entry of Array.isArray(craftEssences) ? craftEssences : []) {
    const rarity = Number(entry?.rarity);
    if (rarity < 3 || rarity > 5) continue;
    pools[`ce${rarity}`].push(normalizeCraftEssenceItem(entry));
  }

  return pools;
}

function countPoolItems(pools) {
  return Object.values(pools).reduce((sum, list) => sum + list.length, 0);
}

async function fetchJson(url, signal) {
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Atlas Academy request failed (${response.status}) for ${url}`);
  }

  return response.json();
}

export async function fetchAtlasSummonData(options = {}) {
  const forceRefresh = Boolean(options.forceRefresh);
  const maxAgeMs = options.maxAgeMs ?? CACHE_TTL_MS;
  const cached = readCachedAtlasExports({ maxAgeMs });

  if (!forceRefresh && cached && !cached.isExpired && countPoolItems(cached.pools) > 0) {
    return {
      status: "ready",
      source: "cache",
      fetchedAt: cached.fetchedAt,
      pools: cached.pools,
      error: null,
    };
  }

  try {
    const [servants, craftEssences] = await Promise.all([
      fetchJson(ENDPOINTS.servants, options.signal),
      fetchJson(ENDPOINTS.craftEssences, options.signal),
    ]);

    const pools = partitionSummonPools(servants, craftEssences);
    const totalCount = countPoolItems(pools);

    if (totalCount === 0) {
      return {
        status: "empty",
        source: "network",
        fetchedAt: Date.now(),
        pools,
        error: "Atlas Academy returned zero 3★–5★ Servants and Craft Essences.",
      };
    }

    const fetchedAt = Date.now();
    writeCachedAtlasExports(pools, fetchedAt);

    return {
      status: "ready",
      source: "network",
      fetchedAt,
      pools,
      error: null,
    };
  } catch (err) {
    if (cached && countPoolItems(cached.pools) > 0) {
      return {
        status: "ready",
        source: "stale-cache",
        fetchedAt: cached.fetchedAt,
        pools: cached.pools,
        error: err instanceof Error ? err.message : "Network error; using cached data.",
      };
    }

    return {
      status: "error",
      source: "none",
      fetchedAt: cached?.fetchedAt ?? null,
      pools: createEmptyPools(),
      error: err instanceof Error ? err.message : "Failed to load Atlas Academy exports.",
    };
  }
}