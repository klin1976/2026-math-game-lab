import assert from "node:assert/strict";
import test from "node:test";
import {
  TOPIC_DISTRIBUTION,
  TOTAL_ROUNDS,
  calculateScoreGain,
  createDecimalArithmeticQuestion,
  createDeck,
  createDiscountQuestion,
  createPercentConversionQuestion,
  formatScaled,
  isCorrectOption,
} from "../src/decimalPercentCore.mjs";
import { createRecord } from "../src/localRecords.mjs";

function makeSeededRng(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function parseNumericLabel(label) {
  const cleaned = String(label).replace(/[%\s元]/g, "");
  return Number(cleaned);
}

test("每局固定 10 題且題型分布符合 4/3/3", () => {
  const rng = makeSeededRng(42);
  const deck = createDeck(rng);
  assert.equal(deck.length, TOTAL_ROUNDS);
  assert.equal(TOTAL_ROUNDS, 10);

  const counts = deck.reduce((acc, q) => {
    acc[q.topic] = (acc[q.topic] ?? 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(counts, { ...TOPIC_DISTRIBUTION });
});

test("所有題目選項恰為 4 個、數值不重複（含 0.5 與 0.50 等值）且正解唯一", () => {
  const rng = makeSeededRng(2027);
  for (let round = 0; round < 30; round += 1) {
    const deck = createDeck(rng);
    for (const q of deck) {
      assert.equal(q.options.length, 4);
      const numericValues = q.options.map((opt) => parseNumericLabel(opt.label));
      assert.equal(new Set(numericValues).size, 4, `選項數值重複：${q.questionText} => ${JSON.stringify(q.options)}`);
      const matching = q.options.filter((opt) => isCorrectOption(q, opt.value));
      assert.equal(matching.length, 1, `正解不唯一：${q.questionText}`);
      assert.equal(matching[0].label, q.answerText);
    }
  }
});

test("小數加減逐題獨立驗算（避免浮點誤差）", () => {
  const rng = makeSeededRng(99);
  for (let i = 0; i < 40; i += 1) {
    const q = createDecimalArithmeticQuestion(rng);
    const match = q.questionText.match(/^(\d+(?:\.\d+)?)\s([+-])\s(\d+(?:\.\d+)?)\s=\s？$/);
    assert.ok(match, `題幹格式錯誤：${q.questionText}`);
    const [, aStr, op, bStr] = match;
    const toHundredths = (str) => {
      const [intPart, fracPart = ""] = str.split(".");
      return Number(intPart) * 100 + Number(fracPart.padEnd(2, "0"));
    };
    const expected = op === "+"
      ? toHundredths(aStr) + toHundredths(bStr)
      : toHundredths(aStr) - toHundredths(bStr);
    assert.equal(q.answerValue, expected);
    assert.equal(q.answerText, formatScaled(expected, 100));
  }
});

test("百分率換算題獨立驗算（雙向換算一致）", () => {
  const rng = makeSeededRng(777);
  for (let i = 0; i < 40; i += 1) {
    const q = createPercentConversionQuestion(rng);
    if (q.subtype === "decimalToPercent") {
      const match = q.questionText.match(/小數\s(\d+(?:\.\d+)?)\s/);
      assert.ok(match);
      const expectedPercent = Math.round(Number(match[1]) * 100);
      assert.equal(q.answerValue, expectedPercent);
      assert.equal(q.answerText, `${expectedPercent}%`);
    } else {
      const match = q.questionText.match(/百分率\s(\d+)%\s/);
      assert.ok(match);
      const expectedScaled = Number(match[1]);
      assert.equal(q.answerValue, expectedScaled);
      assert.equal(Number(q.answerText), expectedScaled / 100);
    }
  }
});

test("折扣題明確區分折扣金額與折後價格，且兩者總和等於原價", () => {
  const rng = makeSeededRng(31415);
  let sawDiscountAmount = false;
  let sawFinalPrice = false;
  for (let i = 0; i < 40; i += 1) {
    const q = createDiscountQuestion(rng);
    assert.equal(q.discountAmount + q.finalPrice, q.originalPrice);
    assert.equal(q.discountAmount, (q.originalPrice * q.percentOff) / 100);
    if (q.subtype === "discountAmount") {
      sawDiscountAmount = true;
      assert.match(q.questionText, /折扣金額/);
      assert.equal(q.answerValue, q.discountAmount);
    } else {
      sawFinalPrice = true;
      assert.match(q.questionText, /折後價格/);
      assert.equal(q.answerValue, q.finalPrice);
    }
  }
  assert.ok(sawDiscountAmount, "應包含折扣金額題型");
  assert.ok(sawFinalPrice, "應包含折後價格題型");
});

test("計分公式與理論最高分符合 10 題連勝 190 分", () => {
  let total = 0;
  for (let streak = 0; streak < TOTAL_ROUNDS; streak += 1) {
    total += calculateScoreGain(streak);
  }
  assert.equal(total, 190);
});

test("鎖定小數與百分率預設 totalRounds=10、4/3/3 分布與滿分 190 紀錄", () => {
  assert.equal(TOTAL_ROUNDS, 10);
  assert.deepEqual(TOPIC_DISTRIBUTION, {
    decimalArithmetic: 4,
    percentConversion: 3,
    discount: 3,
  });
  const record = createRecord({
    classCode: "701",
    seatNumber: "12",
    score: 190,
    correct: 10,
    answered: 10,
    accuracy: 100,
    topicCounts: { decimalArithmetic: 4, percentConversion: 3, discount: 3 },
  });
  assert.equal(record.totalRounds, 10);
  assert.equal(record.score, 190);
  assert.deepEqual(record.topicCounts, {
    decimalArithmetic: 4,
    percentConversion: 3,
    discount: 3,
  });
});
