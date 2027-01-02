import test from "node:test";
import assert from "node:assert/strict";

import {
  buildGameResultPayload,
  computeClassSummary,
  recordsToCsv,
} from "./cloudRecords.mjs";
import { createLocalRecordsStore } from "./localRecordsStore.mjs";
import {
  escapeCsvCell,
  formatLocalDateKey,
  getLocalDateBoundaryIso,
  normalizeClassCode,
} from "./recordUtils.mjs";

test("分數跑者紀錄轉成 Firestore payload 並統一大寫 classCode", () => {
  const payload = buildGameResultPayload({
    gameId: "fraction-runner",
    classCode: " 701a ",
    seatNumber: " 3 ",
    mode: "mixed",
    roundSeconds: 30,
    score: 90,
    bestStreak: 6,
    correct: 6,
    answered: 7,
    accuracy: 90,
    finishedAt: "2026-06-15T02:49:00.000Z",
  }, "SERVER_TIME");

  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.classCode, "701A");
  assert.equal(payload.seatNumber, "3");
  assert.equal(payload.createdAt, "SERVER_TIME");
  assert.deepEqual(payload.details, {
    mode: "mixed", roundSeconds: 30, bestStreak: 6, correct: 6, answered: 7, accuracy: 86,
  });
});

test("整數對戰紀錄保留正確率與結果", () => {
  const payload = buildGameResultPayload({
    gameId: "integer-battle",
    classCode: "701",
    seatNumber: "12",
    score: 520,
    level: "normal",
    operations: "add+subtract",
    totalRounds: 10,
    correct: 8,
    answered: 10,
    accuracy: 80,
    result: "victory",
    finishedAt: "2026-06-15T06:00:00.000Z",
  });

  assert.equal(payload.details.accuracy, 80);
  assert.equal(payload.details.result, "victory");
});

test("整數對戰紀錄保證 correct 不超過 answered", () => {
  const payload = buildGameResultPayload({
    gameId: "integer-battle",
    classCode: "701",
    seatNumber: "12",
    score: 520,
    level: "normal",
    operations: "add",
    totalRounds: 10,
    correct: 9,
    answered: 5,
    accuracy: 100,
    result: "victory",
  });

  assert.equal(payload.details.correct, 5);
  assert.equal(payload.details.answered, 5);
});

test("幾何方格紀錄轉成固定十題資料", () => {
  const payload = buildGameResultPayload({
    gameId: "geometry-grid",
    classCode: "701",
    seatNumber: "8",
    score: 70,
    totalRounds: 10,
    correct: 7,
    answered: 10,
    accuracy: 70,
    topicCounts: { area: 3, perimeter: 3, coordinate: 4 },
    finishedAt: "2026-06-15T07:00:00.000Z",
  });

  assert.deepEqual(payload.details.topicCounts, { area: 3, perimeter: 3, coordinate: 4 });
});

test("CSV 匯出可處理中文、逗號與展開細節欄位", () => {
  const csv = recordsToCsv([{
    gameId: "geometry-grid",
    classCode: "七年一班,甲",
    seatNumber: "08",
    score: 70,
    finishedAtIso: "2026-06-15T07:00:00.000Z",
    details: { totalRounds: 10, correct: 7, answered: 10, accuracy: 70, topicCounts: { area: 3, perimeter: 3, coordinate: 4 } },
  }]);

  assert.equal(
    csv,
    "遊戲,挑戰模式,班級代碼,座號,分數,表現,題型／難度,細節,作答／答對,結果,完成時間\r\n"
      + "幾何方格挑戰,一般,\"七年一班,甲\",08,70,正確率 70%,固定十題,面3/周3/座4,7/10,70%,2026-06-15T07:00:00.000Z",
  );
});

test("CSV 防範公式注入", () => {
  assert.equal(escapeCsvCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell("+1+1"), "'+1+1");
  assert.equal(escapeCsvCell("@cmd"), "'@cmd");
});

test("班級摘要統計計算總筆數、不重複座號與平均表現", () => {
  const summary = computeClassSummary([
    { gameId: "fraction-runner", classCode: "701A", seatNumber: "1", score: 80, details: { bestStreak: 5, correct: 4, answered: 5, accuracy: 80 } },
    { gameId: "integer-battle", classCode: "701a", seatNumber: "1", score: 100, details: { accuracy: 90 } },
    { gameId: "geometry-grid", classCode: "701A", seatNumber: "2", score: 60, details: { accuracy: 70 } },
  ]);

  assert.equal(summary.totalCount, 3);
  assert.equal(summary.distinctSeats, 2);
  assert.equal(summary.avgScore, 80);
  assert.equal(summary.avgAccuracy, 80);
  assert.equal(summary.topStreak, 5);
  assert.equal(summary.mayBeTruncated, false);
});

test("本地時區日期邊界與班級代碼正規化", () => {
  assert.equal(normalizeClassCode("  701ab "), "701AB");
  assert.equal(formatLocalDateKey(new Date(2026, 11, 29, 0, 10)), "2026-12-29");
  const startIso = getLocalDateBoundaryIso("2026-12-29", "start");
  const endIso = getLocalDateBoundaryIso("2026-12-29", "end");
  assert.ok(startIso.endsWith("Z"));
  assert.ok(endIso.endsWith("Z"));
  assert.ok(new Date(startIso) < new Date(endIso));
});

test("本機紀錄雲端狀態轉移：失敗保留於待補傳、補傳成功後退出待補傳", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
  };
  const store = createLocalRecordsStore({
    gameId: "geometry-grid",
    storageKey: "test.records.v1",
    maxRecords: 20,
    csvColumns: [["遊戲", "gameId"]],
    isRecord: (r) => r?.gameId === "geometry-grid" && typeof r.finishedAt === "string",
  });

  const target = {
    gameId: "geometry-grid",
    classCode: "QA261230",
    seatNumber: "98",
    score: 90,
    finishedAt: "2026-12-30T01:00:00.000Z",
    cloudStatus: "pending",
    cloudId: "",
  };
  const other = {
    gameId: "geometry-grid",
    classCode: "QA261230",
    seatNumber: "97",
    score: 80,
    finishedAt: "2026-12-30T02:00:00.000Z",
    cloudStatus: "pending",
    cloudId: "",
  };

  store.saveRecord(target, storage);
  store.saveRecord(other, storage);

  // 模擬上傳失敗：狀態改為 failed，仍留在本機與待補傳集合內
  store.updateRecordCloudStatus(target, "failed", "", storage);
  let loaded = store.loadRecords(storage);
  assert.equal(loaded.length, 2);
  assert.equal(loaded.find((r) => r.seatNumber === "98").cloudStatus, "failed");
  assert.equal(loaded.find((r) => r.seatNumber === "98").cloudId, "");
  assert.equal(loaded.filter((r) => r.cloudStatus !== "synced").length, 2);
  assert.equal(loaded.find((r) => r.seatNumber === "97").cloudStatus, "pending");

  // 模擬恢復連線補傳成功：狀態改為 synced 並寫入 cloudId，退出待補傳集合（紀錄本身保留供本機歷史查詢）
  store.updateRecordCloudStatus(target, "synced", "doc-123", storage);
  loaded = store.loadRecords(storage);
  assert.equal(loaded.length, 2);
  assert.equal(loaded.find((r) => r.seatNumber === "98").cloudStatus, "synced");
  assert.equal(loaded.find((r) => r.seatNumber === "98").cloudId, "doc-123");
  assert.equal(loaded.filter((r) => r.cloudStatus !== "synced").length, 1);
  assert.equal(loaded.find((r) => r.seatNumber === "97").cloudStatus, "pending");

  // 非預期狀態值會正規化為 pending
  store.updateRecordCloudStatus(other, "unknown-status", "", storage);
  loaded = store.loadRecords(storage);
  assert.equal(loaded.find((r) => r.seatNumber === "97").cloudStatus, "pending");
});
