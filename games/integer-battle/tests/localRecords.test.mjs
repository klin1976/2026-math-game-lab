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

test("建立整數對戰成績時整理班級與座號", () => {
  const record = createRecord({
    classCode: " 701 ",
    seatNumber: " 12 ",
    level: "normal",
    operations: ["add", "subtract"],
    totalRounds: 15,
    score: 520,
    correct: 7,
    answered: 9,
    accuracy: 78,
    result: "victory",
  }, new Date("2026-06-15T06:00:00.000Z"));

  assert.equal(record.classCode, "701");
  assert.equal(record.seatNumber, "12");
  assert.equal(record.operations, "add+subtract");
  assert.equal(record.finishedAt, "2026-06-15T06:00:00.000Z");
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
      score: index,
    }, new Date(`2026-06-15T06:${String(index).padStart(2, "0")}:00.000Z`));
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
    level: "boss",
    operations: ["add", "multiply"],
    totalRounds: 20,
    score: 900,
    correct: 9,
    answered: 10,
    accuracy: 90,
    result: "victory",
  }, new Date("2026-06-15T06:30:00.000Z"));

  const csv = recordsToCsv([record]);
  assert.equal(
    csv,
    "遊戲,班級代碼,座號,難度,題型,回合數,分數,答對題數,作答題數,正確率,結果,完成時間\r\n"
      + "integer-battle,\"七年一班,甲\",08,boss,add+multiply,20,900,9,10,90,victory,2026-06-15T06:30:00.000Z",
  );
});
