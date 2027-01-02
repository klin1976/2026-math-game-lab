/**
 * Shared daily challenge utilities:
 * - Asia/Taipei date string (YYYY-MM-DD)
 * - Deterministic seed hashing (FNV-1a 32-bit)
 * - Seeded PRNG (mulberry32)
 * - Fixed daily settings per game
 */

export const DAILY_CHALLENGE_VERSION = "v1";
export const DAILY_TIME_ZONE = "Asia/Taipei";
const DAILY_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const DAILY_SETTINGS = Object.freeze({
  "fraction-runner": Object.freeze({
    mode: "mixed",
    roundSeconds: 60,
  }),
  "integer-battle": Object.freeze({
    level: "normal",
    operations: Object.freeze(["add", "subtract"]),
    totalRounds: 10,
  }),
  "geometry-grid": Object.freeze({
    topicFilter: "all",
    totalRounds: 10,
  }),
  "decimal-percent": Object.freeze({
    totalRounds: 10,
  }),
});

/**
 * Returns today's date string (YYYY-MM-DD) in Asia/Taipei timezone.
 * Uses formatToParts for locale-independent output.
 */
export function getTaipeiDateString(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("Invalid date passed to getTaipeiDateString.");
  }

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: DAILY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

export function isValidDailyDate(value) {
  return typeof value === "string" && DAILY_DATE_RE.test(value);
}

/**
 * FNV-1a 32-bit hash returning an unsigned 32-bit integer seed.
 */
export function hashSeedString(input) {
  const text = String(input ?? "");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 deterministic PRNG returning floats in [0, 1).
 */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildDailySeedKey(gameId, dailyDate, version = DAILY_CHALLENGE_VERSION) {
  return `${dailyDate}:${gameId}:${version}`;
}

/**
 * Creates a deterministic seeded RNG for a game's daily challenge.
 * Captures the date at call time so games crossing midnight keep their starting day.
 */
export function createDailyRng({
  gameId,
  date = null,
  now = new Date(),
  version = DAILY_CHALLENGE_VERSION,
} = {}) {
  if (!gameId || typeof gameId !== "string") {
    throw new TypeError("gameId must be a non-empty string.");
  }
  const dailyDate = isValidDailyDate(date) ? date : getTaipeiDateString(now);
  const seedKey = buildDailySeedKey(gameId, dailyDate, version);
  const seed = hashSeedString(seedKey);
  return {
    gameId,
    dailyDate,
    version,
    seedKey,
    seed,
    rng: mulberry32(seed),
  };
}

/**
 * Normalizes optional daily challenge metadata.
 * Returns { challengeMode: "daily", dailyDate } only when both are valid daily values;
 * otherwise returns an empty object so normal/legacy records omit both fields.
 */
export function extractDailyFields(input) {
  if (!input || typeof input !== "object") return {};
  if (input.challengeMode === "daily" && isValidDailyDate(input.dailyDate)) {
    return {
      challengeMode: "daily",
      dailyDate: input.dailyDate,
    };
  }
  return {};
}
