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
  toIsoString,
} from "../../../shared/records/recordUtils.mjs";

export const GAME_ID = "decimal-percent";
export const STORAGE_KEY = "decimal-percent.records.v1";
export const MAX_RECORDS = 20;

const CSV_COLUMNS = Object.freeze([
  ["遊戲", "gameId"],
  ["班級代碼", "classCode"],
  ["座號", "seatNumber"],
  ["回合數", "totalRounds"],
  ["分數", "score"],
  ["答對題數", "correct"],
  ["作答題數", "answered"],
  ["正確率", "accuracy"],
  ["小數加減題", "decimalArithmeticCount"],
  ["百分率換算題", "percentConversionCount"],
  ["折扣情境題", "discountCount"],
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
  if (!classCode || !seatNumber) return null;

  const topicCounts = normalizeTopicCounts(input?.topicCounts);

  return {
    gameId: GAME_ID,
    classCode,
    seatNumber,
    totalRounds: normalizePositiveInteger(input?.totalRounds, 10),
    score: normalizeNonNegativeInteger(input?.score),
    correct: normalizeNonNegativeInteger(input?.correct),
    answered: normalizeNonNegativeInteger(input?.answered),
    accuracy: normalizePercent(input?.accuracy),
    topicCounts,
    decimalArithmeticCount: topicCounts.decimalArithmetic,
    percentConversionCount: topicCounts.percentConversion,
    discountCount: topicCounts.discount,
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

function normalizeTopicCounts(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    decimalArithmetic: normalizeNonNegativeInteger(source.decimalArithmetic),
    percentConversion: normalizeNonNegativeInteger(source.percentConversion),
    discount: normalizeNonNegativeInteger(source.discount),
  };
}

function isRecord(record) {
  return record?.gameId === GAME_ID
    && typeof record.classCode === "string"
    && typeof record.seatNumber === "string"
    && Number.isInteger(record.totalRounds)
    && Number.isInteger(record.score)
    && Number.isInteger(record.correct)
    && Number.isInteger(record.answered)
    && Number.isInteger(record.accuracy)
    && record.topicCounts
    && Number.isInteger(record.topicCounts.decimalArithmetic)
    && Number.isInteger(record.topicCounts.percentConversion)
    && Number.isInteger(record.topicCounts.discount)
    && typeof record.finishedAt === "string"
    && (!record.cloudStatus || ["pending", "synced", "failed"].includes(record.cloudStatus))
    && (!record.cloudId || typeof record.cloudId === "string")
    && ((record.challengeMode === undefined && record.dailyDate === undefined)
      || (record.challengeMode === "daily" && isValidDailyDate(record.dailyDate)));
}
