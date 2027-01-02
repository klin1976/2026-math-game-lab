import { GAME_LABELS } from "../../shared/records/cloudRecords.mjs";

const GAME_ORDER = ["fraction-runner", "integer-battle", "geometry-grid", "decimal-percent"];

const TOPIC_LIMITATIONS = Object.freeze({
  "fraction-runner": "僅含回合模式設定，無逐題對錯資料，無法可靠彙總題型錯誤率。",
  "integer-battle": "僅含難度與運算勾選設定，無逐題對錯資料，無法可靠彙總題型錯誤率。",
  "geometry-grid": "僅含各題型出題數（topicCounts），無各題型答對數，無法可靠彙總題型錯誤率。",
  "decimal-percent": "僅含各題型出題數（topicCounts），無各題型答對數，無法可靠彙總題型錯誤率。",
});

function toFiniteNumberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function getValidAccuracy(record) {
  const details = record?.details;
  if (!details || typeof details !== "object") return null;

  // 分數跑者若未記錄作答數（舊版或 0 題），不納入平均正確率
  if (record.gameId === "fraction-runner") {
    const answered = toFiniteNumberOrNull(details.answered);
    if (answered === null || answered <= 0) return null;
  }

  const accuracy = toFiniteNumberOrNull(details.accuracy);
  if (accuracy === null || accuracy < 0 || accuracy > 100) return null;
  return accuracy;
}

/**
 * Pure aggregation over currently queried records, grouped by gameId.
 * - Counts total records per game.
 * - Averages accuracy only over records with a valid accuracy (including 0, excluding missing/invalid).
 * - Averages score only over records with a valid finite score (never returns NaN).
 * - Notes limitation when question-level accuracy data is unavailable.
 */
export function summarizeByGame(records = []) {
  const list = Array.isArray(records) ? records : [];
  const buckets = new Map();

  for (const record of list) {
    if (!record || typeof record !== "object") continue;
    const gameId = typeof record.gameId === "string" && record.gameId.trim()
      ? record.gameId.trim()
      : "unknown";

    if (!buckets.has(gameId)) {
      buckets.set(gameId, {
        gameId,
        gameLabel: GAME_LABELS[gameId] ?? gameId,
        count: 0,
        dailyCount: 0,
        scoreSum: 0,
        scoreCount: 0,
        accuracySum: 0,
        accuracyCount: 0,
        topicNote: TOPIC_LIMITATIONS[gameId] ?? "無逐題對錯資料，僅提供遊戲層級統計。",
      });
    }

    const bucket = buckets.get(gameId);
    bucket.count += 1;
    if (record.challengeMode === "daily") {
      bucket.dailyCount += 1;
    }

    const score = toFiniteNumberOrNull(record.score);
    if (score !== null && score >= 0) {
      bucket.scoreSum += score;
      bucket.scoreCount += 1;
    }

    const accuracy = getValidAccuracy(record);
    if (accuracy !== null) {
      bucket.accuracySum += accuracy;
      bucket.accuracyCount += 1;
    }
  }

  return [...buckets.values()]
    .sort((a, b) => {
      const idxA = GAME_ORDER.indexOf(a.gameId);
      const idxB = GAME_ORDER.indexOf(b.gameId);
      const orderA = idxA === -1 ? GAME_ORDER.length : idxA;
      const orderB = idxB === -1 ? GAME_ORDER.length : idxB;
      if (orderA !== orderB) return orderA - orderB;
      return a.gameId.localeCompare(b.gameId);
    })
    .map((bucket) => ({
      gameId: bucket.gameId,
      gameLabel: bucket.gameLabel,
      count: bucket.count,
      dailyCount: bucket.dailyCount,
      scoreCount: bucket.scoreCount,
      avgScore: bucket.scoreCount > 0 ? Math.round(bucket.scoreSum / bucket.scoreCount) : null,
      accuracyCount: bucket.accuracyCount,
      avgAccuracy: bucket.accuracyCount > 0 ? Math.round(bucket.accuracySum / bucket.accuracyCount) : null,
      topicNote: bucket.topicNote,
    }));
}

export function formatMetricValue(value, suffix = "") {
  return typeof value === "number" && Number.isFinite(value) ? `${value}${suffix}` : "—";
}
