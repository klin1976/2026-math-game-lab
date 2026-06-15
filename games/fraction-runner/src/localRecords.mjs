export const GAME_ID = "fraction-runner";
export const STORAGE_KEY = "fraction-runner.records.v1";
export const MAX_RECORDS = 20;

const CSV_COLUMNS = Object.freeze([
  ["遊戲", "gameId"],
  ["班級代碼", "classCode"],
  ["座號", "seatNumber"],
  ["題型", "mode"],
  ["回合秒數", "roundSeconds"],
  ["分數", "score"],
  ["最高連勝", "bestStreak"],
  ["完成時間", "finishedAt"],
]);

export function createRecord(input, now = new Date()) {
  const classCode = normalizeText(input?.classCode);
  const seatNumber = normalizeText(input?.seatNumber);

  if (!classCode || !seatNumber) {
    return null;
  }

  return {
    gameId: GAME_ID,
    classCode,
    seatNumber,
    mode: normalizeText(input?.mode) || "mixed",
    roundSeconds: normalizePositiveInteger(input?.roundSeconds, 60),
    score: normalizeNonNegativeInteger(input?.score),
    bestStreak: normalizeNonNegativeInteger(input?.bestStreak),
    finishedAt: toIsoString(now),
    cloudStatus: normalizeCloudStatus(input?.cloudStatus),
    cloudId: normalizeOptionalText(input?.cloudId),
  };
}

export function loadRecords(storage = globalThis.localStorage) {
  if (!storage) return [];

  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isRecord).slice(0, MAX_RECORDS);
  } catch {
    return [];
  }
}

export function saveRecord(record, storage = globalThis.localStorage) {
  if (!storage || !isRecord(record)) {
    return loadRecords(storage);
  }

  const records = [record, ...loadRecords(storage)].slice(0, MAX_RECORDS);
  storage.setItem(STORAGE_KEY, JSON.stringify(records));
  return records;
}

export function updateRecordCloudStatus(record, cloudStatus, cloudId = "", storage = globalThis.localStorage) {
  if (!storage || !isRecord(record)) {
    return loadRecords(storage);
  }

  const records = loadRecords(storage).map((storedRecord) => {
    if (isSameRecord(storedRecord, record)) {
      return {
        ...storedRecord,
        cloudStatus: normalizeCloudStatus(cloudStatus),
        cloudId: normalizeOptionalText(cloudId),
      };
    }
    return storedRecord;
  });
  storage.setItem(STORAGE_KEY, JSON.stringify(records));
  return records;
}

export function recordsToCsv(records) {
  const rows = [
    CSV_COLUMNS.map(([header]) => header),
    ...records.filter(isRecord).map((record) => CSV_COLUMNS.map(([, key]) => record[key])),
  ];

  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}

function normalizeText(value) {
  return String(value ?? "").trim();
}

function normalizeOptionalText(value) {
  const text = normalizeText(value);
  return text || "";
}

function normalizeCloudStatus(value) {
  return ["pending", "synced", "failed"].includes(value) ? value : "pending";
}

function normalizePositiveInteger(value, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

function normalizeNonNegativeInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : 0;
}

function toIsoString(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function isRecord(record) {
  return record?.gameId === GAME_ID
    && typeof record.classCode === "string"
    && typeof record.seatNumber === "string"
    && typeof record.mode === "string"
    && Number.isInteger(record.roundSeconds)
    && Number.isInteger(record.score)
    && Number.isInteger(record.bestStreak)
    && typeof record.finishedAt === "string"
    && (!record.cloudStatus || ["pending", "synced", "failed"].includes(record.cloudStatus))
    && (!record.cloudId || typeof record.cloudId === "string");
}

function isSameRecord(left, right) {
  return left.gameId === right.gameId
    && left.classCode === right.classCode
    && left.seatNumber === right.seatNumber
    && left.finishedAt === right.finishedAt;
}

function escapeCsvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
