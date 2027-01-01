import assert from "node:assert/strict";
import test from "node:test";
import {
  GAME_ID,
  STORAGE_KEY,
  createRecord,
  loadRecords,
  recordsToCsv,
  saveRecord,
} from "../src/localRecords.mjs";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

test("建立小數與百分率成績紀錄並整理題型統計", () => {
  const record = createRecord({
    classCode: " 701 ",
    seatNumber: " 09 ",
    score: 142,
    correct: 8,
    answered: 10,
    accuracy: 80,
    topicCounts: { decimalArithmetic: 4, percentConversion: 3, discount: 3 },
  }, new Date("2027-01-01T12:00:00Z"));

  assert.equal(record.gameId, GAME_ID);
  assert.equal(record.classCode, "701");
  assert.equal(record.seatNumber, "09");
  assert.equal(record.score, 142);
  assert.equal(record.accuracy, 80);
  assert.equal(record.decimalArithmeticCount, 4);
  assert.equal(record.percentConversionCount, 3);
  assert.equal(record.discountCount, 3);
  assert.equal(record.cloudStatus, "pending");
});

test("空班級代碼或座號不建立紀錄", () => {
  assert.equal(createRecord({ classCode: "", seatNumber: "01" }), null);
  assert.equal(createRecord({ classCode: "701", seatNumber: " " }), null);
});

test("localStorage 保存上限 20 筆且壞資料不崩潰", () => {
  const storage = createMemoryStorage();
  for (let i = 1; i <= 21; i += 1) {
    const record = createRecord({
      classCode: "701",
      seatNumber: String(i),
      score: i * 5,
      correct: 5,
      answered: 10,
      accuracy: 50,
      topicCounts: { decimalArithmetic: 4, percentConversion: 3, discount: 3 },
    });
    saveRecord(record, storage);
  }
  const loaded = loadRecords(storage);
  assert.equal(loaded.length, 20);
  assert.equal(loaded[0].seatNumber, "21");

  const csv = recordsToCsv([loaded[0]]);
  assert.match(csv, /小數加減題/);
  assert.match(csv, /decimal-percent/);

  storage.setItem(STORAGE_KEY, "{broken-json");
  assert.deepEqual(loadRecords(storage), []);
});
