import { extractDailyFields, isValidDailyDate } from "../../../shared/dailyChallenge.mjs";
import { createLocalRecordsStore } from "../../../shared/records/localRecordsStore.mjs";
import {
  normalizeClassCode,
  normalizeCloudStatus,
  normalizeNonNegativeInteger,
  normalizeOptionalText,
  normalizePositiveInteger,
  normalizeSeatNumber,
  normalizeText,
  toIsoString,
} from "../../../shared/records/recordUtils.mjs";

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
  ["答對題數", "correct"],
  ["作答題數", "answered"],
  ["正確率", "accuracy"],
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

  const answered = normalizeNonNegativeInteger(input?.answered);
  const correct = Math.min(answered, normalizeNonNegativeInteger(input?.correct));

  return {
    gameId: GAME_ID,
    classCode,
    seatNumber,
    mode: normalizeText(input?.mode) || "mixed",
    roundSeconds: normalizePositiveInteger(input?.roundSeconds, 60),
    score: normalizeNonNegativeInteger(input?.score),
    bestStreak: normalizeNonNegativeInteger(input?.bestStreak),
    correct,
    answered,
    accuracy: answered ? Math.round((correct / answered) * 100) : 0,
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

function isRecord(record) {
  return record?.gameId === GAME_ID
    && typeof record.classCode === "string"
    && typeof record.seatNumber === "string"
    && typeof record.mode === "string"
    && Number.isInteger(record.roundSeconds)
    && Number.isInteger(record.score)
    && Number.isInteger(record.bestStreak)
    && (record.correct === undefined || Number.isInteger(record.correct))
    && (record.answered === undefined || Number.isInteger(record.answered))
    && (record.accuracy === undefined || Number.isInteger(record.accuracy))
    && typeof record.finishedAt === "string"
    && (!record.cloudStatus || ["pending", "synced", "failed"].includes(record.cloudStatus))
    && (!record.cloudId || typeof record.cloudId === "string")
    && ((record.challengeMode === undefined && record.dailyDate === undefined)
      || (record.challengeMode === "daily" && isValidDailyDate(record.dailyDate)));
}
