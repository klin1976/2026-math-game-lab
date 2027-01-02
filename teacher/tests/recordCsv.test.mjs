import assert from "node:assert/strict";
import test from "node:test";
import { UTF8_BOM, buildTeacherReportCsv } from "../src/recordCsv.mjs";

test("空資料仍輸出合法 UTF-8 BOM CSV 與兩段表頭", () => {
  const csv = buildTeacherReportCsv([]);
  assert.ok(csv.startsWith(UTF8_BOM));
  assert.match(csv, /各遊戲彙總/);
  assert.match(csv, /遊戲,筆數,每日挑戰筆數,平均正確率\(%\),正確率計算筆數,平均分數,分數計算筆數,題型統計限制/);
  assert.match(csv, /成績明細/);
  assert.match(csv, /遊戲,挑戰模式,班級代碼,座號,分數,表現,題型／難度,細節,作答／答對,結果,完成時間/);
});

test("先輸出各遊戲彙總再輸出明細，且與 recordSummary 一致", () => {
  const csv = buildTeacherReportCsv([
    {
      gameId: "decimal-percent",
      classCode: "701",
      seatNumber: "01",
      score: 120,
      finishedAtIso: "2027-01-01T10:00:00.000Z",
      details: {
        totalRounds: 10,
        correct: 8,
        answered: 10,
        accuracy: 80,
        topicCounts: { decimalArithmetic: 4, percentConversion: 3, discount: 3 },
      },
    },
    {
      gameId: "decimal-percent",
      classCode: "701",
      seatNumber: "02",
      score: 160,
      finishedAtIso: "2027-01-01T10:05:00.000Z",
      details: {
        totalRounds: 10,
        correct: 10,
        answered: 10,
        accuracy: 100,
        topicCounts: { decimalArithmetic: 4, percentConversion: 3, discount: 3 },
      },
    },
  ]);

  const summaryIndex = csv.indexOf("各遊戲彙總");
  const detailIndex = csv.indexOf("成績明細");
  assert.ok(summaryIndex >= 0 && detailIndex > summaryIndex);
  assert.match(csv, /小數與百分率,2,0,90,2,140,2,/);
  assert.match(csv, /小數與百分率,一般,701,01,120,正確率 80%,固定十題,小4\/百3\/折3,8\/10,80%,2027-01-01T10:00:00.000Z/);
});

test("處理逗號、雙引號、換行與公式起始字元防護", () => {
  const csv = buildTeacherReportCsv([
    {
      gameId: "fraction-runner",
      classCode: "=SUM(A1:A2)",
      seatNumber: "01,\"A\"\n2",
      score: 50,
      finishedAtIso: "2027-01-01T10:00:00.000Z",
      details: {
        mode: "mixed",
        roundSeconds: 60,
        bestStreak: 3,
      },
    },
  ]);

  assert.match(csv, /'=SUM\(A1:A2\)/);
  assert.match(csv, /"01,""A""\n2"/);
});
