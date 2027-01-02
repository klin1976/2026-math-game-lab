import { extractDailyFields } from "../dailyChallenge.mjs";
import { FirebaseNotConfiguredError, getAuthApi, getFirebaseServices, getFirestoreApi } from "../firebase/firebaseClient.mjs";
import {
  escapeCsvCell,
  getLocalDateBoundaryIso,
  normalizeClassCode,
  normalizeNonNegativeInteger,
  normalizePercent,
  normalizePositiveInteger,
  normalizeSeatNumber,
  normalizeText,
  toIsoString,
} from "./recordUtils.mjs";

export const CLOUD_COLLECTION = "gameResults";
export const SCHEMA_VERSION = 1;
export const QUERY_LIMIT = 500;

export const GAME_LABELS = Object.freeze({
  "fraction-runner": "分數跑者",
  "integer-battle": "整數對戰",
  "geometry-grid": "幾何方格挑戰",
  "decimal-percent": "小數與百分率",
});

export const FRACTION_MODE_LABELS = Object.freeze({
  mixed: "綜合練習",
  compare: "分數比較",
  simplify: "約分",
  sameDenominator: "同分母加減",
  differentDenominator: "異分母加減",
});

export const INTEGER_LEVEL_LABELS = Object.freeze({
  easy: "簡單",
  normal: "普通",
  boss: "魔王",
});

export const OPERATION_LABELS = Object.freeze({
  add: "加法",
  subtract: "減法",
  multiply: "乘法",
});

const CSV_COLUMNS = Object.freeze([
  ["遊戲", "gameLabel"],
  ["挑戰模式", "challengeModeLabel"],
  ["班級代碼", "classCode"],
  ["座號", "seatNumber"],
  ["分數", "score"],
  ["表現", "performance"],
  ["題型／難度", "modeOrLevel"],
  ["細節", "detailText"],
  ["作答／答對", "roundStats"],
  ["結果", "resultLabel"],
  ["完成時間", "finishedAtIso"],
]);

export function buildGameResultPayload(record, serverTimestampValue = null) {
  const normalized = normalizeRecord(record);
  if (!normalized) return null;

  return {
    schemaVersion: SCHEMA_VERSION,
    gameId: normalized.gameId,
    classCode: normalized.classCode,
    seatNumber: normalized.seatNumber,
    score: normalized.score,
    finishedAtIso: normalized.finishedAtIso,
    createdAt: serverTimestampValue,
    source: "github-pages",
    ...extractDailyFields(normalized),
    details: normalized.details,
  };
}

export async function uploadGameResult(record) {
  const [{ db }, { addDoc, collection, serverTimestamp }] = await Promise.all([
    getFirebaseServices(),
    getFirestoreApi(),
  ]);
  const payload = buildGameResultPayload(record, serverTimestamp());
  if (!payload) return { ok: false, reason: "invalid-record" };
  const docRef = await addDoc(collection(db, CLOUD_COLLECTION), payload);
  return { ok: true, id: docRef.id };
}

export async function listGameResults(filters = {}) {
  const [{ db }, firestore] = await Promise.all([
    getFirebaseServices(),
    getFirestoreApi(),
  ]);
  const { collection, getDocs, limit, orderBy, query, where } = firestore;
  const clauses = [orderBy("finishedAtIso", "desc"), limit(QUERY_LIMIT)];

  const normalizedClassCode = normalizeClassCode(filters.classCode);
  if (normalizedClassCode) clauses.unshift(where("classCode", "==", normalizedClassCode));
  if (filters.gameId) clauses.unshift(where("gameId", "==", filters.gameId));

  const dateFromIso = getLocalDateBoundaryIso(filters.dateFrom, "start");
  const dateToIso = getLocalDateBoundaryIso(filters.dateTo, "end");
  if (dateFromIso) clauses.unshift(where("finishedAtIso", ">=", dateFromIso));
  if (dateToIso) clauses.unshift(where("finishedAtIso", "<=", dateToIso));

  const snapshot = await getDocs(query(collection(db, CLOUD_COLLECTION), ...clauses));
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function signInTeacher() {
  const [{ auth }, { GoogleAuthProvider, signInWithPopup }] = await Promise.all([
    getFirebaseServices(),
    getAuthApi(),
  ]);
  const result = await signInWithPopup(auth, new GoogleAuthProvider());
  return result.user;
}

export async function signOutTeacher() {
  const [{ auth }, { signOut }] = await Promise.all([
    getFirebaseServices(),
    getAuthApi(),
  ]);
  await signOut(auth);
}

export async function observeTeacherAuth(callback) {
  try {
    const [{ auth }, { onAuthStateChanged }] = await Promise.all([
      getFirebaseServices(),
      getAuthApi(),
    ]);
    return onAuthStateChanged(auth, callback);
  } catch (error) {
    if (error instanceof FirebaseNotConfiguredError) {
      callback(null);
      return () => {};
    }
    throw error;
  }
}

export function recordsToCsv(records) {
  const rows = [
    CSV_COLUMNS.map(([header]) => header),
    ...records.map((record) => {
      const formatted = formatRecordFields(record);
      return CSV_COLUMNS.map(([, key]) => formatted[key]);
    }),
  ];
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}

export function formatRecordFields(record) {
  const details = record?.details ?? {};
  const gameId = record?.gameId ?? "";
  let modeOrLevel = "";
  let detailText = "";
  let roundStats = "";
  let resultLabel = "";

  if (gameId === "fraction-runner") {
    modeOrLevel = FRACTION_MODE_LABELS[details.mode] ?? details.mode ?? "";
    detailText = `${details.roundSeconds ?? 60} 秒`;
    roundStats = details.answered > 0 ? `${details.correct ?? 0}/${details.answered}` : "";
    resultLabel = `連勝 ${details.bestStreak ?? 0}`;
  } else if (gameId === "integer-battle") {
    modeOrLevel = INTEGER_LEVEL_LABELS[details.level] ?? details.level ?? "";
    detailText = formatOperationsLabel(details.operations);
    roundStats = `${details.correct ?? 0}/${details.answered ?? 0}（共 ${details.totalRounds ?? 0}）`;
    resultLabel = details.result === "victory" ? "勝利" : "失敗";
  } else if (gameId === "geometry-grid") {
    modeOrLevel = "固定十題";
    const topics = details.topicCounts ?? {};
    detailText = `面${topics.area ?? 0}/周${topics.perimeter ?? 0}/座${topics.coordinate ?? 0}`;
    roundStats = `${details.correct ?? 0}/${details.answered ?? 0}`;
    resultLabel = `${details.accuracy ?? 0}%`;
  } else if (gameId === "decimal-percent") {
    modeOrLevel = "固定十題";
    const topics = details.topicCounts ?? {};
    detailText = `小${topics.decimalArithmetic ?? 0}/百${topics.percentConversion ?? 0}/折${topics.discount ?? 0}`;
    roundStats = `${details.correct ?? 0}/${details.answered ?? 0}`;
    resultLabel = `${details.accuracy ?? 0}%`;
  }

  const dailyFields = extractDailyFields(record);
  const challengeModeLabel = dailyFields.challengeMode === "daily"
    ? `每日（${dailyFields.dailyDate}）`
    : "一般";

  return {
    gameId,
    gameLabel: GAME_LABELS[gameId] ?? gameId,
    challengeMode: dailyFields.challengeMode ?? "normal",
    dailyDate: dailyFields.dailyDate ?? "",
    challengeModeLabel,
    classCode: record?.classCode ?? "",
    seatNumber: record?.seatNumber ?? "",
    score: record?.score ?? 0,
    performance: getPerformanceText(record),
    modeOrLevel,
    detailText,
    roundStats,
    resultLabel,
    finishedAtIso: record?.finishedAtIso ?? "",
  };
}

export function formatOperationsLabel(operations) {
  return String(operations ?? "")
    .split("+")
    .filter(Boolean)
    .map((operation) => OPERATION_LABELS[operation] ?? operation)
    .join("、");
}

export function getPerformanceText(record) {
  const details = record?.details ?? {};
  if (record?.gameId === "fraction-runner") {
    return details.answered > 0
      ? `正確率 ${details.accuracy ?? 0}%，最高連勝 ${details.bestStreak ?? 0}`
      : `最高連勝 ${details.bestStreak ?? 0}`;
  }
  if (record?.gameId === "integer-battle" || record?.gameId === "geometry-grid" || record?.gameId === "decimal-percent") {
    return `正確率 ${details.accuracy ?? 0}%`;
  }
  return "";
}

export function computeClassSummary(records = []) {
  const list = Array.isArray(records) ? records : [];
  const totalCount = list.length;
  const distinctSeats = new Set(
    list.map((r) => `${normalizeClassCode(r.classCode)}#${normalizeSeatNumber(r.seatNumber)}`).filter(Boolean),
  ).size;
  const avgScore = totalCount
    ? Math.round(list.reduce((sum, r) => sum + (Number(r.score) || 0), 0) / totalCount)
    : 0;

  const accuracyValues = list
    .filter((r) => r.gameId === "integer-battle" || r.gameId === "geometry-grid" || r.gameId === "decimal-percent"
      || (r.gameId === "fraction-runner" && r.details?.answered > 0))
    .map((r) => Number(r.details?.accuracy))
    .filter((v) => Number.isFinite(v));
  const avgAccuracy = accuracyValues.length
    ? Math.round(accuracyValues.reduce((sum, v) => sum + v, 0) / accuracyValues.length)
    : null;

  const streakValues = list
    .filter((r) => r.gameId === "fraction-runner")
    .map((r) => Number(r.details?.bestStreak) || 0);
  const topStreak = streakValues.length ? Math.max(...streakValues) : null;

  return {
    totalCount,
    distinctSeats,
    avgScore,
    avgAccuracy,
    topStreak,
    mayBeTruncated: totalCount >= QUERY_LIMIT,
  };
}

function normalizeRecord(record) {
  const gameId = normalizeGameId(record?.gameId);
  const classCode = normalizeClassCode(record?.classCode);
  const seatNumber = normalizeSeatNumber(record?.seatNumber);
  if (!gameId || !classCode || !seatNumber) return null;

  const score = normalizeNonNegativeInteger(record?.score);
  const finishedAtIso = toIsoString(record?.finishedAtIso ?? record?.finishedAt);
  const details = normalizeDetails(gameId, record);
  if (!details) return null;

  return { gameId, classCode, seatNumber, score, finishedAtIso, ...extractDailyFields(record), details };
}

function normalizeGameId(value) {
  return ["fraction-runner", "integer-battle", "geometry-grid", "decimal-percent"].includes(value) ? value : "";
}

function normalizeDetails(gameId, record) {
  if (gameId === "fraction-runner") {
    const rawMode = normalizeText(record.mode);
    const mode = Object.hasOwn(FRACTION_MODE_LABELS, rawMode) ? rawMode : "mixed";
    const answered = normalizeNonNegativeInteger(record.answered);
    const correct = Math.min(answered, normalizeNonNegativeInteger(record.correct));
    return {
      mode,
      roundSeconds: normalizePositiveInteger(record.roundSeconds, 60),
      bestStreak: normalizeNonNegativeInteger(record.bestStreak),
      correct,
      answered,
      accuracy: answered ? Math.round((correct / answered) * 100) : 0,
    };
  }

  if (gameId === "integer-battle") {
    const answered = normalizeNonNegativeInteger(record.answered);
    const correct = Math.min(answered, normalizeNonNegativeInteger(record.correct));
    return {
      level: Object.hasOwn(INTEGER_LEVEL_LABELS, normalizeText(record.level)) ? normalizeText(record.level) : "easy",
      operations: normalizeText(record.operations) || "add",
      totalRounds: normalizePositiveInteger(record.totalRounds, 10),
      correct,
      answered,
      accuracy: normalizePercent(record.accuracy),
      result: normalizeText(record.result) === "victory" ? "victory" : "defeat",
    };
  }

  if (gameId === "geometry-grid") {
    const answered = normalizeNonNegativeInteger(record.answered);
    const correct = Math.min(answered, normalizeNonNegativeInteger(record.correct));
    return {
      totalRounds: normalizePositiveInteger(record.totalRounds, 10),
      correct,
      answered,
      accuracy: normalizePercent(record.accuracy),
      topicCounts: normalizeTopicCounts(record.topicCounts),
    };
  }

  if (gameId === "decimal-percent") {
    const answered = normalizeNonNegativeInteger(record.answered);
    const correct = Math.min(answered, normalizeNonNegativeInteger(record.correct));
    return {
      totalRounds: normalizePositiveInteger(record.totalRounds, 10),
      correct,
      answered,
      accuracy: normalizePercent(record.accuracy),
      topicCounts: normalizeDecimalTopicCounts(record.topicCounts),
    };
  }

  return null;
}

function normalizeTopicCounts(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    area: normalizeNonNegativeInteger(source.area),
    perimeter: normalizeNonNegativeInteger(source.perimeter),
    coordinate: normalizeNonNegativeInteger(source.coordinate ?? source.topRight ?? source.bottomLeft),
  };
}

function normalizeDecimalTopicCounts(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    decimalArithmetic: normalizeNonNegativeInteger(source.decimalArithmetic),
    percentConversion: normalizeNonNegativeInteger(source.percentConversion),
    discount: normalizeNonNegativeInteger(source.discount),
  };
}
