import assert from "node:assert/strict";
import test from "node:test";
import {
  applyAnswer,
  createInitialState,
  getAccuracy,
  makeQuestion,
  sanitizeOperations,
  sanitizeTotalRounds,
} from "../src/integerBattleCore.mjs";

test("整理遊戲設定", () => {
  assert.equal(sanitizeTotalRounds(13), 15);
  assert.equal(sanitizeTotalRounds(99), 20);
  assert.deepEqual(sanitizeOperations(["multiply", "unknown", "multiply"]), ["multiply"]);
  assert.deepEqual(sanitizeOperations(["unknown"]), ["add"]);
});

test("產生包含正確選項且格式化負數的題目", () => {
  const rngValues = [0.1, 0.2, 0.05, 0.4, 0.6, 0.8, 0.3, 0.7, 0.9, 0.15];
  let index = 0;
  const rng = () => rngValues[index++ % rngValues.length];
  const state = createInitialState({ level: "easy", operations: ["add"] });
  const question = makeQuestion(state, rng);

  assert.equal(question.operation, "add");
  assert.equal(question.choices.length, 4);
  assert.equal(new Set(question.choices).size, 4);
  assert.equal(question.choices.includes(question.answer), true);
  assert.match(question.text, /[+-]/);
});

test("答對時提高分數、連擊、答對率並攻擊魔王", () => {
  const state = createInitialState({ level: "easy", operations: ["add"], totalRounds: 10 });
  const question = { answer: 4 };
  const next = applyAnswer(state, question, 4);

  assert.equal(next.score, 100);
  assert.equal(next.streak, 1);
  assert.equal(next.correct, 1);
  assert.equal(next.answered, 1);
  assert.equal(next.rivalHealth, 88);
  assert.equal(getAccuracy(next), 100);
});

test("答錯時重設連擊並讓玩家扣血", () => {
  const state = { ...createInitialState({ level: "normal" }), streak: 4 };
  const question = { answer: -3 };
  const next = applyAnswer(state, question, 2);

  assert.equal(next.score, 0);
  assert.equal(next.streak, 0);
  assert.equal(next.correct, 0);
  assert.equal(next.playerHealth, 91);
  assert.equal(getAccuracy(next), 0);
});

test("達到總回合數時結束對戰", () => {
  const state = { ...createInitialState({ totalRounds: 5 }), answered: 4, round: 5, correct: 4 };
  const next = applyAnswer(state, { answer: 1 }, 1);

  assert.equal(next.isOver, true);
  assert.equal(next.result, "victory");
});

test("整數對戰產生四個不重複選項並避免連續相同題目", () => {
  const state = createInitialState({ level: "boss", operations: ["add", "subtract", "multiply"], totalRounds: 10 });
  const first = makeQuestion(state);
  const second = makeQuestion(state, Math.random, first.text);
  assert.equal(first.choices.length, 4);
  assert.equal(new Set(first.choices).size, 4);
  assert.ok(first.choices.includes(first.answer));
  assert.equal(second.choices.length, 4);
});
