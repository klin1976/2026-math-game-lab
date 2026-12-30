import test from "node:test";
import assert from "node:assert/strict";

import {
  createRecord,
  loadRecords,
  recordsToCsv,
  saveRecord,
  STORAGE_KEY,
} from "../src/localRecords.mjs";

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
  };
}

test("班級代碼與座號會修剪空白", () => {
  const record = createRecord({
    classCode: " 701 ",
    seatNumber: " 12 ",
    mode: "compare",
    roundSeconds: 30,
    score: 42,
    bestStreak: 3,
  }, new Date("2026-06-14T06:00:00.000Z"));

  assert.equal(record.classCode, "701");
  assert.equal(record.seatNumber, "12");
  assert.equal(record.finishedAt, "2026-06-14T06:00:00.000Z");
});

test("空班級代碼或座號不建立紀錄", () => {
  assert.equal(createRecord({ classCode: "", seatNumber: "12" }), null);
  assert.equal(createRecord({ classCode: "701", seatNumber: "  " }), null);
});

test("儲存第 21 筆後只保留最近 20 筆", () => {
  const storage = createStorage();

  for (let index = 1; index <= 21; index += 1) {
    const record = createRecord({
      classCode: "701",
      seatNumber: String(index),
      mode: "mixed",
      roundSeconds: 60,
      score: index,
      bestStreak: 2,
    }, new Date(`2026-06-14T06:${String(index).padStart(2, "0")}:00.000Z`));
    saveRecord(record, storage);
  }

  const records = loadRecords(storage);
  assert.equal(records.length, 20);
  assert.equal(records[0].seatNumber, "21");
  assert.equal(records.at(-1).seatNumber, "2");
});

test("壞掉的 localStorage 內容不會讓遊戲崩潰", () => {
  const storage = createStorage({ [STORAGE_KEY]: "not json" });
  assert.deepEqual(loadRecords(storage), []);
});

test("CSV 表頭與資料欄位順序固定，中文與逗號能正確處理", () => {
  const record = createRecord({
    classCode: "七年一班,甲",
    seatNumber: "08",
    mode: "simplify",
    roundSeconds: 90,
    score: 36,
    bestStreak: 4,
    correct: 6,
    answered: 7,
  }, new Date("2026-06-14T06:30:00.000Z"));

  const csv = recordsToCsv([record]);
  assert.equal(
    csv,
    "遊戲,班級代碼,座號,題型,回合秒數,分數,最高連勝,答對題數,作答題數,正確率,完成時間\r\n"
      + "fraction-runner,\"七年一班,甲\",08,simplify,90,36,4,6,7,86,2026-06-14T06:30:00.000Z",
  );
});

test("正確率由答對與作答題數計算，不採用傳入值", () => {
  const record = createRecord({
    classCode: "QA261230",
    seatNumber: "98",
    mode: "mixed",
    roundSeconds: 60,
    score: 90,
    bestStreak: 6,
    correct: 6,
    answered: 7,
    accuracy: 90,
  });

  assert.equal(record.accuracy, 86);
});

test("舊版紀錄沒有正確率欄位仍可讀取", () => {
  const storage = createStorage({
    [STORAGE_KEY]: JSON.stringify([{
      gameId: "fraction-runner",
      classCode: "701",
      seatNumber: "1",
      mode: "mixed",
      roundSeconds: 60,
      score: 50,
      bestStreak: 3,
      finishedAt: "2026-06-14T06:00:00.000Z",
    }]),
  });

  assert.equal(loadRecords(storage).length, 1);
});
