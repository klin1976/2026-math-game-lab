import { extractDailyFields, isValidDailyDate } from "../../../shared/dailyChallenge.mjs";
import { createLocalRecordsStore } from "../../../shared/records/localRecordsStore.mjs";
import {
  normalizeClassCode,
  normalizeCloudStatus,
  normalizeNonNegativeInteger,
  normalizeOptionalText,
  normalizePercent,
  normalizePositiveInteger,
  normalizeSeatNumber,
  normalizeText,
  toIsoString,
} from "../../../shared/records/recordUtils.mjs";

export const GAME_ID = "integer-battle";
export const STORAGE_KEY = "integer-battle.records.v1";
export const MAX_RECORDS = 20;

const CSV_COLUMNS = Object.freeze([
  ["遊戲", "gameId"],
  ["班級代碼", "classCode"],
  ["座號", "seatNumber"],
  ["難度", "level"],
  ["題型", "operations"],
  ["回合數", "totalRounds"],
  ["分數", "score"],
  ["答對題數", "correct"],
  ["作答題數", "answered"],
  ["正確率", "accuracy"],
  ["結果", "result"],
  ["完成時間", "finishedAt"],
]);

const store = createLocalRecordsStore({
  gameId: GAME_ID,
  storageKey: STORAGE_KEY,
  maxRecords: MAX_RECORDS,
  csvColumns: CSV_COLUMNS,
  isRecord,
});

export function createRecord(input, now = new Date()) {
  const classCode = normalizeClassCode(input?.classCode);
  const seatNumber = normalizeSeatNumber(input?.seatNumber);

  if (!classCode || !seatNumber) {
    return null;
  }

  return {
    gameId: GAME_ID,
    classCode,
    seatNumber,
    level: normalizeText(input?.level) || "easy",
    operations: normalizeOperations(input?.operations),
    totalRounds: normalizePositiveInteger(input?.totalRounds, 10),
    score: normalizeNonNegativeInteger(input?.score),
    correct: normalizeNonNegativeInteger(input?.correct),
    answered: normalizeNonNegativeInteger(input?.answered),
    accuracy: normalizePercent(input?.accuracy),
    result: normalizeText(input?.result) || "defeat",
    ...extractDailyFields(input),
    finishedAt: toIsoString(now),
    cloudStatus: normalizeCloudStatus(input?.cloudStatus),
    cloudId: normalizeOptionalText(input?.cloudId),
  };
}

export const loadRecords = store.loadRecords;
export const saveRecord = store.saveRecord;
export const updateRecordCloudStatus = store.updateRecordCloudStatus;
export const recordsToCsv = store.recordsToCsv;

function normalizeOperations(value) {
  const operations = Array.isArray(value) ? value : String(value ?? "").split(",");
  return operations.map(normalizeText).filter(Boolean).join("+") || "add";
}

function isRecord(record) {
  return record?.gameId === GAME_ID
    && typeof record.classCode === "string"
    && typeof record.seatNumber === "string"
    && typeof record.level === "string"
    && typeof record.operations === "string"
    && Number.isInteger(record.totalRounds)
    && Number.isInteger(record.score)
    && Number.isInteger(record.correct)
    && Number.isInteger(record.answered)
    && Number.isInteger(record.accuracy)
    && typeof record.result === "string"
    && typeof record.finishedAt === "string"
    && (!record.cloudStatus || ["pending", "synced", "failed"].includes(record.cloudStatus))
    && (!record.cloudId || typeof record.cloudId === "string")
    && ((record.challengeMode === undefined && record.dailyDate === undefined)
      || (record.challengeMode === "daily" && isValidDailyDate(record.dailyDate)));
}
