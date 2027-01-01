import test from "node:test";
import assert from "node:assert/strict";

import { formatMetricValue, summarizeByGame } from "../src/recordSummary.mjs";

test("教師弱點統計：空資料回傳空陣列且格式化不產生 NaN", () => {
  assert.deepEqual(summarizeByGame([]), []);
  assert.deepEqual(summarizeByGame(null), []);
  assert.equal(formatMetricValue(null, "%"), "—");
  assert.equal(formatMetricValue(Number.NaN, "%"), "—");
  assert.equal(formatMetricValue(0, "%"), "0%");
});

test("教師弱點統計：多遊戲分組且各自獨立計算筆數與平均", () => {
  const result = summarizeByGame([
    { gameId: "geometry-grid", score: 80, details: { accuracy: 80 } },
    { gameId: "geometry-grid", score: 100, details: { accuracy: 100 } },
    { gameId: "integer-battle", score: 600, details: { accuracy: 70 } },
    { gameId: "fraction-runner", score: 90, details: { answered: 5, correct: 4, accuracy: 80 } },
  ]);

  assert.equal(result.length, 3);
  assert.equal(result[0].gameId, "fraction-runner");
  assert.equal(result[0].count, 1);
  assert.equal(result[0].avgScore, 90);
  assert.equal(result[0].avgAccuracy, 80);
  assert.equal(result[0].accuracyCount, 1);

  assert.equal(result[1].gameId, "integer-battle");
  assert.equal(result[1].count, 1);
  assert.equal(result[1].avgScore, 600);
  assert.equal(result[1].avgAccuracy, 70);

  assert.equal(result[2].gameId, "geometry-grid");
  assert.equal(result[2].count, 2);
  assert.equal(result[2].avgScore, 90);
  assert.equal(result[2].avgAccuracy, 90);
  assert.equal(result[2].accuracyCount, 2);
  assert.match(result[2].topicNote, /無法可靠彙總/);
});

test("教師弱點統計：缺正確率不當零、零正確率須納入平均", () => {
  const result = summarizeByGame([
    // 分數跑者舊紀錄無 answered/accuracy：應排除正確率平均
    { gameId: "fraction-runner", score: 60, details: { bestStreak: 4 } },
    // 分數跑者 answered = 0：應排除正確率平均
    { gameId: "fraction-runner", score: 0, details: { answered: 0, accuracy: 0 } },
    // 有效 0% 正確率：必須納入平均
    { gameId: "fraction-runner", score: 10, details: { answered: 5, correct: 0, accuracy: 0 } },
    // 有效 100% 正確率：與 0% 平均應為 50%
    { gameId: "fraction-runner", score: 100, details: { answered: 5, correct: 5, accuracy: 100 } },
  ]);

  assert.equal(result.length, 1);
  assert.equal(result[0].count, 4);
  assert.equal(result[0].accuracyCount, 2);
  assert.equal(result[0].avgAccuracy, 50);
  assert.equal(result[0].scoreCount, 4);
  assert.equal(result[0].avgScore, 43);
});

test("教師弱點統計：無效分數不產生 NaN，且無有效分數時回傳 null", () => {
  const result = summarizeByGame([
    { gameId: "integer-battle", score: "abc", details: { accuracy: 0 } },
    { gameId: "integer-battle", score: Number.NaN, details: { accuracy: null } },
    { gameId: "integer-battle", score: undefined, details: {} },
  ]);

  assert.equal(result.length, 1);
  assert.equal(result[0].count, 3);
  assert.equal(result[0].scoreCount, 0);
  assert.equal(result[0].avgScore, null);
  assert.equal(formatMetricValue(result[0].avgScore), "—");
  assert.equal(result[0].accuracyCount, 1);
  assert.equal(result[0].avgAccuracy, 0);
  assert.equal(formatMetricValue(result[0].avgAccuracy, "%"), "0%");
});
