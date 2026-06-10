export const MODES = Object.freeze({
  mixed: "綜合練習",
  compare: "分數比較",
  simplify: "約分",
  sameDenominator: "同分母加減",
  differentDenominator: "異分母加減",
});

export function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

export function makeFraction(numerator, denominator) {
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
    throw new TypeError("分子與分母必須是整數。");
  }
  if (denominator === 0) {
    throw new RangeError("分母不可為 0。");
  }

  const sign = denominator < 0 ? -1 : 1;
  const divisor = gcd(numerator, denominator);
  return {
    numerator: (numerator / divisor) * sign,
    denominator: Math.abs(denominator / divisor),
  };
}

export function addFractions(left, right) {
  return makeFraction(
    left.numerator * right.denominator + right.numerator * left.denominator,
    left.denominator * right.denominator,
  );
}

export function subtractFractions(left, right) {
  return makeFraction(
    left.numerator * right.denominator - right.numerator * left.denominator,
    left.denominator * right.denominator,
  );
}

export function compareFractions(left, right) {
  const value = left.numerator * right.denominator - right.numerator * left.denominator;
  if (value > 0) return 1;
  if (value < 0) return -1;
  return 0;
}

export function formatFraction(fraction) {
  if (fraction.denominator === 1) {
    return String(fraction.numerator);
  }
  return `${fraction.numerator}/${fraction.denominator}`;
}

export function areFractionsEqual(left, right) {
  const a = makeFraction(left.numerator, left.denominator);
  const b = makeFraction(right.numerator, right.denominator);
  return a.numerator === b.numerator && a.denominator === b.denominator;
}

export function parseFractionText(text) {
  const trimmed = String(text).trim();
  if (/^-?\d+$/.test(trimmed)) {
    return makeFraction(Number(trimmed), 1);
  }

  const match = trimmed.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
  if (!match) {
    throw new Error("答案格式需為整數或 a/b。");
  }
  return makeFraction(Number(match[1]), Number(match[2]));
}

function randomInt(min, max, random) {
  return Math.floor(random() * (max - min + 1)) + min;
}

function shuffle(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function uniqueOptions(options) {
  const seen = new Set();
  return options.filter((option) => {
    const key = option.value;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildQuestion({ mode, prompt, answer, options, explanation }) {
  return {
    mode,
    typeLabel: MODES[mode],
    prompt,
    answer,
    options,
    explanation,
  };
}

export function generateCompareQuestion(random = Math.random) {
  const left = makeFraction(randomInt(1, 9, random), randomInt(2, 12, random));
  const right = makeFraction(randomInt(1, 9, random), randomInt(2, 12, random));
  const comparison = compareFractions(left, right);
  const answer = comparison > 0 ? ">" : comparison < 0 ? "<" : "=";
  const leftCross = left.numerator * right.denominator;
  const rightCross = right.numerator * left.denominator;

  return buildQuestion({
    mode: "compare",
    prompt: `${formatFraction(left)} □ ${formatFraction(right)}`,
    answer,
    options: ["<", "=", ">"].map((value) => ({ value, label: value })),
    explanation: `交叉相乘：${leftCross} 和 ${rightCross}，所以答案是 ${answer}。`,
  });
}

export function generateSimplifyQuestion(random = Math.random) {
  const baseNumerator = randomInt(1, 8, random);
  const baseDenominator = randomInt(baseNumerator + 1, 12, random);
  const multiplier = randomInt(2, 6, random);
  const unsimplified = {
    numerator: baseNumerator * multiplier,
    denominator: baseDenominator * multiplier,
  };
  const answerFraction = makeFraction(unsimplified.numerator, unsimplified.denominator);
  const answer = formatFraction(answerFraction);
  const options = uniqueOptions([
    { value: answer, label: answer },
    { value: formatFraction(makeFraction(baseNumerator + 1, baseDenominator)), label: formatFraction(makeFraction(baseNumerator + 1, baseDenominator)) },
    { value: formatFraction(makeFraction(baseNumerator, baseDenominator + 1)), label: formatFraction(makeFraction(baseNumerator, baseDenominator + 1)) },
    { value: formatFraction(makeFraction(unsimplified.numerator, unsimplified.denominator - multiplier)), label: formatFraction(makeFraction(unsimplified.numerator, unsimplified.denominator - multiplier)) },
  ]);

  return buildQuestion({
    mode: "simplify",
    prompt: `${unsimplified.numerator}/${unsimplified.denominator} 約分後是多少？`,
    answer,
    options,
    explanation: `分子分母同除以 ${multiplier}，得到 ${answer}。`,
  });
}

function generateAddSubtractQuestion(mode, random) {
  const sameDenominator = mode === "sameDenominator";
  const denominator = randomInt(4, 12, random);
  const left = makeFraction(randomInt(1, denominator - 1, random), denominator);
  const rightDenominator = sameDenominator ? denominator : randomInt(3, 10, random);
  const right = makeFraction(randomInt(1, rightDenominator - 1, random), rightDenominator);
  const useAddition = random() >= 0.45;
  const shouldSwap = !useAddition && compareFractions(left, right) < 0;
  const first = shouldSwap ? right : left;
  const second = shouldSwap ? left : right;
  const answerFraction = useAddition
    ? addFractions(first, second)
    : subtractFractions(first, second);
  const answer = formatFraction(answerFraction);
  const symbol = useAddition ? "+" : "-";
  const prompt = `${formatFraction(first)} ${symbol} ${formatFraction(second)} = □`;
  const options = uniqueOptions([
    { value: answer, label: answer },
    { value: formatFraction(makeFraction(answerFraction.numerator + 1, answerFraction.denominator)), label: formatFraction(makeFraction(answerFraction.numerator + 1, answerFraction.denominator)) },
    { value: formatFraction(makeFraction(Math.max(1, answerFraction.numerator), answerFraction.denominator + 1)), label: formatFraction(makeFraction(Math.max(1, answerFraction.numerator), answerFraction.denominator + 1)) },
    { value: formatFraction(makeFraction(first.numerator + second.numerator, first.denominator + second.denominator)), label: formatFraction(makeFraction(first.numerator + second.numerator, first.denominator + second.denominator)) },
  ]);

  return buildQuestion({
    mode,
    prompt,
    answer,
    options,
    explanation: `先通分或整理分母，再計算並約分，結果是 ${answer}。`,
  });
}

export function generateQuestion(mode = "mixed", random = Math.random) {
  const usableMode = MODES[mode] ? mode : "mixed";
  const pool = usableMode === "mixed"
    ? ["compare", "simplify", "sameDenominator", "differentDenominator"]
    : [usableMode];
  const selected = pool[randomInt(0, pool.length - 1, random)];
  const question = selected === "compare"
    ? generateCompareQuestion(random)
    : selected === "simplify"
      ? generateSimplifyQuestion(random)
      : generateAddSubtractQuestion(selected, random);

  return {
    ...question,
    options: shuffle(question.options, random),
  };
}

export function isCorrectAnswer(question, selectedValue) {
  if (["<", "=", ">"].includes(question.answer)) {
    return selectedValue === question.answer;
  }
  return areFractionsEqual(parseFractionText(selectedValue), parseFractionText(question.answer));
}
