import test from "node:test";
import assert from "node:assert/strict";

import { buildGameResultPayload, recordsToCsv } from "./cloudRecords.mjs";

test("分數跑者紀錄轉成 Firestore payload", () => {
  const payload = buildGameResultPayload({
    gameId: "fraction-runner",
    classCode: " 701 ",
    seatNumber: " 3 ",
    mode: "mixed",
    roundSeconds: 30,
    score: 90,
    bestStreak: 6,
    finishedAt: "2026-06-15T02:49:00.000Z",
  }, "SERVER_TIME");

  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.classCode, "701");
  assert.equal(payload.seatNumber, "3");
  assert.equal(payload.createdAt, "SERVER_TIME");
  assert.deepEqual(payload.details, { mode: "mixed", roundSeconds: 30, bestStreak: 6 });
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

test("CSV 匯出可處理中文與逗號", () => {
  const csv = recordsToCsv([{
    gameId: "geometry-grid",
    classCode: "七年一班,甲",
    seatNumber: "08",
    score: 70,
    finishedAtIso: "2026-06-15T07:00:00.000Z",
    details: { accuracy: 70 },
  }]);

  assert.equal(
    csv,
    "遊戲,班級代碼,座號,分數,表現,完成時間\r\n"
      + "geometry-grid,\"七年一班,甲\",08,70,正確率 70%,2026-06-15T07:00:00.000Z",
  );
});
