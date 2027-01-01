import test from "node:test";
import assert from "node:assert/strict";

import { buildExplanation, createInitialState, makeQuestion } from "../src/integerBattleCore.mjs";

test("整數對戰題目包含非空解說文字，符合錯題回顧四項需求", () => {
  const state = createInitialState({
    level: "normal",
    operations: ["add", "subtract", "multiply"],
    totalRounds: 10,
  });

  for (let i = 0; i < 12; i += 1) {
    const question = makeQuestion(state);
    assert.ok(typeof question.text === "string" && question.text.length > 0);
    assert.ok(Number.isInteger(question.answer));
    assert.ok(typeof question.explanation === "string" && question.explanation.length > 0);
    assert.ok(question.explanation.includes(String(question.answer)));
  }
});

test("整數對戰解說涵蓋減去負數與乘法符號規則", () => {
  const subNeg = buildExplanation(-3, -5, "subtract", 2);
  assert.match(subNeg, /相反數/);
  assert.match(subNeg, /= 2/);

  const mulSameNeg = buildExplanation(-4, -3, "multiply", 12);
  assert.match(mulSameNeg, /同號相乘得正/);

  const mulDiff = buildExplanation(-4, 3, "multiply", -12);
  assert.match(mulDiff, /異號相乘得負/);

  const mulZero = buildExplanation(0, -7, "multiply", 0);
  assert.match(mulZero, /0/);
});
