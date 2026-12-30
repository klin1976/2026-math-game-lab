import test from "node:test";
import assert from "node:assert/strict";
import {
  GRID_SIZE,
  createRectangle,
  createRound,
  createSeededRandom,
  formatAnswer,
  isCorrectChoice,
  makeChoices,
} from "../src/geometryGridCore.mjs";

test("產生的長方形會完整留在方格範圍內", () => {
  const random = createSeededRandom(123);

  for (let count = 0; count < 50; count += 1) {
    const rect = createRectangle(random);
    assert.ok(rect.width >= 2);
    assert.ok(rect.height >= 2);
    assert.ok(rect.x >= 0);
    assert.ok(rect.y >= 0);
    assert.ok(rect.x + rect.width < GRID_SIZE);
    assert.ok(rect.y + rect.height < GRID_SIZE);
  }
});

test("面積題會使用長乘以寬作為答案", () => {
  const random = createSeededRandom(7);
  const round = createRound(1, random);
  const expected = round.rect.width * round.rect.height;

  assert.equal(round.topic, "面積");
  assert.equal(round.answerText, `${expected} 平方格`);
  assert.equal(isCorrectChoice(round, round.answerText), true);
});

test("周長題會使用兩倍長寬和作為答案", () => {
  const random = createSeededRandom(11);
  const round = createRound(2, random);
  const expected = 2 * (round.rect.width + round.rect.height);

  assert.equal(round.topic, "周長");
  assert.equal(round.answerText, `${expected} 格長`);
});

test("座標題會依照題型回傳正確頂點", () => {
  const randomTopRight = createSeededRandom(19);
  const topRightRound = createRound(3, randomTopRight);
  assert.equal(
    topRightRound.answerText,
    `(${topRightRound.rect.x + topRightRound.rect.width}, ${topRightRound.rect.y + topRightRound.rect.height})`,
  );

  const randomBottomLeft = createSeededRandom(23);
  const bottomLeftRound = createRound(4, randomBottomLeft);
  assert.equal(bottomLeftRound.answerText, `(${bottomLeftRound.rect.x}, ${bottomLeftRound.rect.y})`);
});

test("選項會包含唯一正解並產生四個選項", () => {
  const choices = makeChoices(18, "平方格", createSeededRandom(31));

  assert.equal(choices.length, 4);
  assert.equal(new Set(choices).size, 4);
  assert.ok(choices.includes("18 平方格"));
});

test("答案格式會在有單位時加上單位", () => {
  assert.equal(formatAnswer(12, "格長"), "12 格長");
  assert.equal(formatAnswer("(2, 3)", ""), "(2, 3)");
});

test("幾何方格支援依題型篩選並提供詳解與提示資訊", () => {
  const areaRound = createRound(1, Math.random, "area");
  const perimeterRound = createRound(2, Math.random, "perimeter");
  const coordRound = createRound(1, Math.random, "coordinate");

  assert.equal(areaRound.topic, "面積");
  assert.equal(areaRound.hintType, "dimensions");
  assert.ok(areaRound.explanation.includes("×"));

  assert.equal(perimeterRound.topic, "周長");
  assert.equal(perimeterRound.hintType, "dimensions");

  assert.equal(coordRound.topic, "座標");
  assert.ok(coordRound.targetPoint);
});
