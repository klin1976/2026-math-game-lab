import { FirebaseNotConfiguredError, getAuthApi, getFirebaseServices, getFirestoreApi } from "../firebase/firebaseClient.mjs";

export const CLOUD_COLLECTION = "gameResults";
export const SCHEMA_VERSION = 1;

const CSV_COLUMNS = Object.freeze([
  ["遊戲", "gameId"],
  ["班級代碼", "classCode"],
  ["座號", "seatNumber"],
  ["分數", "score"],
  ["表現", "performance"],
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
  const clauses = [orderBy("finishedAtIso", "desc"), limit(500)];

  if (filters.classCode) clauses.unshift(where("classCode", "==", String(filters.classCode).trim()));
  if (filters.gameId) clauses.unshift(where("gameId", "==", filters.gameId));
  if (filters.dateFrom) clauses.unshift(where("finishedAtIso", ">=", `${filters.dateFrom}T00:00:00.000Z`));
  if (filters.dateTo) clauses.unshift(where("finishedAtIso", "<=", `${filters.dateTo}T23:59:59.999Z`));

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
    ...records.map((record) => CSV_COLUMNS.map(([, key]) => key === "performance" ? getPerformanceText(record) : record[key])),
  ];
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}

export function getPerformanceText(record) {
  const details = record?.details ?? {};
  if (record?.gameId === "fraction-runner") {
    return `最高連勝 ${details.bestStreak ?? 0}`;
  }
  if (record?.gameId === "integer-battle") {
    return `正確率 ${details.accuracy ?? 0}%`;
  }
  if (record?.gameId === "geometry-grid") {
    return `正確率 ${details.accuracy ?? 0}%`;
  }
  return "";
}

function normalizeRecord(record) {
  const gameId = normalizeGameId(record?.gameId);
  const classCode = normalizeText(record?.classCode);
  const seatNumber = normalizeText(record?.seatNumber);
  if (!gameId || !classCode || !seatNumber) return null;

  const score = normalizeNonNegativeInteger(record?.score);
  const finishedAtIso = toIsoString(record?.finishedAtIso ?? record?.finishedAt);
  const details = normalizeDetails(gameId, record);
  if (!details) return null;

  return { gameId, classCode, seatNumber, score, finishedAtIso, details };
}

function normalizeGameId(value) {
  return ["fraction-runner", "integer-battle", "geometry-grid"].includes(value) ? value : "";
}

function normalizeDetails(gameId, record) {
  if (gameId === "fraction-runner") {
    return {
      mode: normalizeText(record.mode) || "mixed",
      roundSeconds: normalizePositiveInteger(record.roundSeconds, 60),
      bestStreak: normalizeNonNegativeInteger(record.bestStreak),
    };
  }

  if (gameId === "integer-battle") {
    return {
      level: normalizeText(record.level) || "easy",
      operations: normalizeText(record.operations) || "add",
      totalRounds: normalizePositiveInteger(record.totalRounds, 10),
      correct: normalizeNonNegativeInteger(record.correct),
      answered: normalizeNonNegativeInteger(record.answered),
      accuracy: normalizePercent(record.accuracy),
      result: normalizeText(record.result) || "defeat",
    };
  }

  if (gameId === "geometry-grid") {
    return {
      totalRounds: normalizePositiveInteger(record.totalRounds, 10),
      correct: normalizeNonNegativeInteger(record.correct),
      answered: normalizeNonNegativeInteger(record.answered),
      accuracy: normalizePercent(record.accuracy),
      topicCounts: normalizeTopicCounts(record.topicCounts),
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

function normalizeText(value) {
  return String(value ?? "").trim();
}

function normalizePositiveInteger(value, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

function normalizeNonNegativeInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : 0;
}

function normalizePercent(value) {
  return Math.min(100, Math.max(0, normalizeNonNegativeInteger(value)));
}

function toIsoString(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function escapeCsvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
