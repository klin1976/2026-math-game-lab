import {
  escapeCsvCell,
  normalizeCloudStatus,
  normalizeOptionalText,
} from "./recordUtils.mjs";

export function createLocalRecordsStore({
  gameId,
  storageKey,
  maxRecords = 20,
  csvColumns,
  isRecord,
}) {
  function isSameRecord(left, right) {
    return left.gameId === right.gameId
      && left.classCode === right.classCode
      && left.seatNumber === right.seatNumber
      && left.finishedAt === right.finishedAt;
  }

  function loadRecords(storage = globalThis.localStorage) {
    if (!storage) return [];

    try {
      const parsed = JSON.parse(storage.getItem(storageKey) ?? "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isRecord).slice(0, maxRecords);
    } catch {
      return [];
    }
  }

  function saveRecord(record, storage = globalThis.localStorage) {
    if (!storage || !isRecord(record)) {
      return loadRecords(storage);
    }

    const records = [record, ...loadRecords(storage)].slice(0, maxRecords);
    storage.setItem(storageKey, JSON.stringify(records));
    return records;
  }

  function updateRecordCloudStatus(record, cloudStatus, cloudId = "", storage = globalThis.localStorage) {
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
    storage.setItem(storageKey, JSON.stringify(records));
    return records;
  }

  function recordsToCsv(records) {
    const rows = [
      csvColumns.map(([header]) => header),
      ...records.filter(isRecord).map((record) => csvColumns.map(([, key]) => record[key])),
    ];
    return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  }

  return {
    gameId,
    storageKey,
    maxRecords,
    loadRecords,
    saveRecord,
    updateRecordCloudStatus,
    recordsToCsv,
  };
}
