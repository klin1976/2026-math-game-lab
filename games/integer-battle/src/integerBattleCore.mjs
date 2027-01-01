export const LEVELS = {
  easy: { min: -9, max: 9, damage: 12, penalty: 6 },
  normal: { min: -15, max: 15, damage: 15, penalty: 9 },
  boss: { min: -25, max: 25, damage: 18, penalty: 12 },
};

export const OPERATIONS = {
  add: {
    symbol: "+",
    solve: (a, b) => a + b,
  },
  subtract: {
    symbol: "-",
    solve: (a, b) => a - b,
  },
  multiply: {
    symbol: "×",
    solve: (a, b) => a * b,
  },
};

export function createInitialState(options = {}) {
  const totalRounds = sanitizeTotalRounds(options.totalRounds ?? 10);
  const level = LEVELS[options.level] ? options.level : "easy";
  const operations = sanitizeOperations(options.operations);

  return {
    level,
    operations,
    totalRounds,
    round: 1,
    score: 0,
    streak: 0,
    correct: 0,
    answered: 0,
    playerHealth: 100,
    rivalHealth: 100,
    isOver: false,
    result: null,
  };
}

export function sanitizeTotalRounds(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 10;
  return Math.min(20, Math.max(5, Math.round(numeric / 5) * 5));
}

export function sanitizeOperations(operations = ["add", "subtract"]) {
  const clean = [...new Set(operations)].filter((operation) => OPERATIONS[operation]);
  return clean.length ? clean : ["add"];
}

export function makeQuestion(state, rng = Math.random, previousText = "") {
  const level = LEVELS[state.level] ?? LEVELS.easy;
  const operationKey = pick(state.operations, rng);
  const operation = OPERATIONS[operationKey];

  let a = randomInt(level.min, level.max, rng);
  let b = randomInt(level.min, level.max, rng);
  let text = `${formatInteger(a)} ${operation.symbol} ${formatInteger(b)}`;

  let attempts = 0;
  while (previousText && text === previousText && attempts < 10) {
    a = randomInt(level.min, level.max, rng);
    b = randomInt(level.min, level.max, rng);
    text = `${formatInteger(a)} ${operation.symbol} ${formatInteger(b)}`;
    attempts += 1;
  }

  const answer = operation.solve(a, b);
  return {
    a,
    b,
    operation: operationKey,
    symbol: operation.symbol,
    answer,
    text,
    explanation: buildExplanation(a, b, operationKey, answer),
    choices: buildChoices(a, b, operationKey, answer, level, rng),
  };
}

export function buildExplanation(a, b, operationKey, answer) {
  const left = formatInteger(a);
  const right = formatInteger(b);
  if (operationKey === "add") {
    if (a < 0 && b < 0) return `兩負數相加，符號為負，數字相加：${left} + ${right} = ${answer}。`;
    if (a < 0 || b < 0) return `異號數相加，取絕對值較大者的符號，並相減兩數絕對值：${left} + ${right} = ${answer}。`;
    return `兩數相加：${left} + ${right} = ${answer}。`;
  }
  if (operationKey === "subtract") {
    if (b < 0) return `減去負數等於加上它的相反數：${left} - ${right} = ${left} + ${-b} = ${answer}。`;
    return `減去正數等同加上負數：${left} - ${right} = ${answer}。`;
  }
  if (operationKey === "multiply") {
    if (a === 0 || b === 0) return `任何整數乘以 0 都等於 0：${left} × ${right} = 0。`;
    if ((a < 0 && b < 0) || (a > 0 && b > 0)) return `同號相乘得正：${left} × ${right} = ${answer}。`;
    return `異號相乘得負：${left} × ${right} = ${answer}。`;
  }
  return `${left} ${OPERATIONS[operationKey]?.symbol ?? ""} ${right} = ${answer}。`;
}

export function applyAnswer(state, question, selectedAnswer) {
  if (state.isOver) return state;

  const level = LEVELS[state.level] ?? LEVELS.easy;
  const isCorrect = Number(selectedAnswer) === question.answer;
  const nextStreak = isCorrect ? state.streak + 1 : 0;
  const comboBonus = isCorrect ? Math.min(12, Math.floor(nextStreak / 3) * 3) : 0;
  const rivalDamage = isCorrect ? level.damage + comboBonus : 0;
  const playerDamage = isCorrect ? 0 : level.penalty;
  const nextAnswered = state.answered + 1;
  const nextCorrect = state.correct + (isCorrect ? 1 : 0);
  const nextRivalHealth = clamp(state.rivalHealth - rivalDamage, 0, 100);
  const nextPlayerHealth = clamp(state.playerHealth - playerDamage, 0, 100);
  const reachedRoundLimit = nextAnswered >= state.totalRounds;
  const defeatedRival = nextRivalHealth <= 0;
  const defeatedPlayer = nextPlayerHealth <= 0;
  const isOver = reachedRoundLimit || defeatedRival || defeatedPlayer;

  return {
    ...state,
    streak: nextStreak,
    correct: nextCorrect,
    answered: nextAnswered,
    round: Math.min(state.totalRounds, nextAnswered + 1),
    score: state.score + (isCorrect ? 100 + comboBonus * 5 : 0),
    playerHealth: nextPlayerHealth,
    rivalHealth: nextRivalHealth,
    isOver,
    result: isOver
      ? getBattleResult({ defeatedRival, defeatedPlayer, correct: nextCorrect, answered: nextAnswered })
      : null,
  };
}

export function getAccuracy(state) {
  if (!state.answered) return 0;
  return Math.round((state.correct / state.answered) * 100);
}

export function getBattleResult({ defeatedRival, defeatedPlayer, correct, answered }) {
  if (defeatedRival && !defeatedPlayer) return "victory";
  if (defeatedPlayer && !defeatedRival) return "defeat";
  return correct / Math.max(1, answered) >= 0.7 ? "victory" : "defeat";
}

function buildChoices(a, b, operationKey, answer, level, rng) {
  const choices = new Set([answer]);
  const misconceptionCandidates = [];

  if (answer !== 0) {
    misconceptionCandidates.push(-answer);
  }
  if (operationKey === "add") {
    misconceptionCandidates.push(a - b, -a + b, -a - b);
  } else if (operationKey === "subtract") {
    misconceptionCandidates.push(a + b, b - a, -a - b);
  } else if (operationKey === "multiply") {
    misconceptionCandidates.push(answer + a, answer - b, a + b);
  }

  for (const candidate of shuffle(misconceptionCandidates, rng)) {
    if (choices.size >= 4) break;
    if (Number.isInteger(candidate)) choices.add(candidate);
  }

  const spread = Math.max(6, Math.round((level.max - level.min) / 2));
  const offsets = [-10, -5, -3, -2, -1, 1, 2, 3, 5, 10];
  while (choices.size < 4) {
    const nearby = answer + pick(offsets, rng);
    const randomNearby = answer + randomInt(-spread, spread, rng);
    choices.add(rng() > 0.45 ? nearby : randomNearby);
  }

  return shuffle([...choices], rng);
}

function randomInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick(items, rng) {
  return items[Math.floor(rng() * items.length)];
}

function shuffle(items, rng) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatInteger(value) {
  return value < 0 ? `(${value})` : String(value);
}
