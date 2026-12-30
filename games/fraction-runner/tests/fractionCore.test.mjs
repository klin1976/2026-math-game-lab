import test from "node:test";
import assert from "node:assert/strict";

import {
  addFractions,
  areFractionsEqual,
  compareFractions,
  formatFraction,
  generateQuestion,
  isCorrectAnswer,
  makeFraction,
  parseFractionText,
  subtractFractions,
} from "../src/fractionCore.mjs";

test("分數會自動約分並整理負號", () => {
  assert.deepEqual(makeFraction(8, 12), { numerator: 2, denominator: 3 });
  assert.deepEqual(makeFraction(3, -9), { numerator: -1, denominator: 3 });
});

test("分數比較使用等值分數也能正確判斷", () => {
  assert.equal(compareFractions(makeFraction(1, 2), makeFraction(2, 3)), -1);
  assert.equal(compareFractions(makeFraction(3, 4), makeFraction(6, 8)), 0);
  assert.equal(compareFractions(makeFraction(5, 6), makeFraction(3, 5)), 1);
});

test("同分母與異分母加減會回傳最簡分數", () => {
  assert.deepEqual(addFractions(makeFraction(1, 6), makeFraction(1, 3)), {
    numerator: 1,
    denominator: 2,
  });
  assert.deepEqual(subtractFractions(makeFraction(5, 8), makeFraction(1, 4)), {
    numerator: 3,
    denominator: 8,
  });
});

test("文字答案可以解析整數與分數", () => {
  assert.deepEqual(parseFractionText("2/4"), { numerator: 1, denominator: 2 });
  assert.deepEqual(parseFractionText("3"), { numerator: 3, denominator: 1 });
  assert.equal(formatFraction(makeFraction(6, 3)), "2");
});

test("作答檢查接受等值分數", () => {
  const question = {
    answer: "1/2",
  };

  assert.equal(isCorrectAnswer(question, "2/4"), true);
  assert.equal(isCorrectAnswer(question, "3/4"), false);
});

test("產生的題目包含題型、題幹、答案與選項", () => {
  const question = generateQuestion("sameDenominator", () => 0.7);

  assert.equal(question.mode, "sameDenominator");
  assert.equal(question.typeLabel, "同分母加減");
  assert.match(question.prompt, /□/);
  assert.ok(question.answer.length > 0);
  assert.ok(question.options.length >= 3);
  assert.ok(question.options.some((option) => option.value === question.answer));
});

test("約分題詳解使用實際最大公因數且選項固定四個不重複", () => {
  for (let i = 0; i < 40; i += 1) {
    const q = generateQuestion("simplify");
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options.map((o) => o.value)).size, 4);
    const match = q.prompt.match(/^(\d+)\/(\d+)/);
    const answerMatch = q.answer.match(/^(\d+)\/(\d+)$/);
    assert.ok(match && answerMatch);
    const actualDivisor = Number(match[1]) / Number(answerMatch[1]);
    assert.ok(Number.isInteger(actualDivisor) && actualDivisor >= 2);
    assert.ok(q.explanation.includes(String(actualDivisor)));
  }
});

test("同分母與異分母題型特徵正確且固定四個選項", () => {
  for (let i = 0; i < 40; i += 1) {
    const same = generateQuestion("sameDenominator");
    const sameMatch = same.prompt.match(/^\d+\/(\d+)\s+[+-]\s+\d+\/(\d+)/);
    assert.ok(sameMatch, same.prompt);
    assert.equal(sameMatch[1], sameMatch[2]);
    assert.equal(same.options.length, 4);

    const diff = generateQuestion("differentDenominator");
    const diffMatch = diff.prompt.match(/^\d+\/(\d+)\s+[+-]\s+\d+\/(\d+)/);
    assert.ok(diffMatch, diff.prompt);
    assert.notEqual(diffMatch[1], diffMatch[2]);
    assert.equal(diff.options.length, 4);
  }
});
