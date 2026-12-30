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

function ensureFourFractionOptions(answerFraction, candidates, random) {
  const seen = new Set();
  const options = [];

  const pushOption = (fraction) => {
    if (!fraction || fraction.denominator <= 0 || fraction.numerator < 0) return false;
    const reduced = makeFraction(fraction.numerator, fraction.denominator);
    const key = formatFraction(reduced);
    if (seen.has(key)) return false;
    seen.add(key);
    options.push({ value: key, label: key });
    return true;
  };

  pushOption(answerFraction);
  for (const candidate of candidates) {
    if (options.length >= 4) break;
    pushOption(candidate);
  }

  const fallbackOffsets = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [2, 1],
    [1, 2],
    [2, 0],
    [3, 1],
    [1, 3],
  ];
  let step = 0;
  while (options.length < 4 && step < fallbackOffsets.length) {
    const [dn, dd] = fallbackOffsets[step];
    const nextN = Math.max(1, answerFraction.numerator + dn);
    const nextD = Math.max(2, answerFraction.denominator + dd);
    pushOption({ numerator: nextN, denominator: nextD });
    step += 1;
  }

  while (options.length < 4) {
    const nextN = answerFraction.numerator + options.length;
    const nextD = answerFraction.denominator + randomInt(1, 5, random);
    pushOption({ numerator: nextN, denominator: nextD });
  }

  return options;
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
  let baseNumerator = randomInt(1, 8, random);
  let baseDenominator = randomInt(baseNumerator + 1, 12, random);
  while (gcd(baseNumerator, baseDenominator) !== 1) {
    baseNumerator = randomInt(1, 8, random);
    baseDenominator = randomInt(baseNumerator + 1, 12, random);
  }

  const multiplier = randomInt(2, 6, random);
  const unsimplified = {
    numerator: baseNumerator * multiplier,
    denominator: baseDenominator * multiplier,
  };
  const answerFraction = makeFraction(unsimplified.numerator, unsimplified.denominator);
  const actualDivisor = Math.round(unsimplified.numerator / answerFraction.numerator);
  const answer = formatFraction(answerFraction);
  const options = ensureFourFractionOptions(answerFraction, [
    { numerator: answerFraction.numerator + 1, denominator: answerFraction.denominator },
    { numerator: answerFraction.numerator, denominator: answerFraction.denominator + 1 },
    { numerator: unsimplified.numerator, denominator: Math.max(2, unsimplified.denominator - actualDivisor) },
    { numerator: Math.max(1, answerFraction.numerator - 1), denominator: answerFraction.denominator },
  ], random);

  return buildQuestion({
    mode: "simplify",
    prompt: `${unsimplified.numerator}/${unsimplified.denominator} 約分後是多少？`,
    answer,
    options,
    explanation: `分子分母同除以最大公因數 ${actualDivisor}，得到 ${answer}。`,
  });
}

function generateAddSubtractQuestion(mode, random) {
  const sameDenominator = mode === "sameDenominator";
  const denominator = randomInt(4, 12, random);
  const leftRaw = { numerator: randomInt(1, denominator - 1, random), denominator };

  let rightRaw;
  if (sameDenominator) {
    rightRaw = { numerator: randomInt(1, denominator - 1, random), denominator };
  } else {
    let rightDenominator = randomInt(3, 10, random);
    let attempts = 0;
    while (
      attempts < 20
      && (rightDenominator === denominator
        || makeFraction(leftRaw.numerator, denominator).denominator
        === makeFraction(randomInt(1, rightDenominator - 1, random), rightDenominator).denominator)
    ) {
      rightDenominator = randomInt(3, 10, random);
      attempts += 1;
    }
    if (rightDenominator === denominator) {
      rightDenominator = denominator === 4 ? 5 : denominator - 1;
    }
    let rightNumerator = randomInt(1, rightDenominator - 1, random);
    if (makeFraction(rightNumerator, rightDenominator).denominator === makeFraction(leftRaw.numerator, denominator).denominator) {
      rightDenominator = rightDenominator === 3 ? 5 : rightDenominator + 1;
      if (rightDenominator === denominator) rightDenominator += 1;
      rightNumerator = 1;
    }
    rightRaw = { numerator: rightNumerator, denominator: rightDenominator };
  }

  const useAddition = random() >= 0.45;
  const shouldSwap = !useAddition && compareFractions(leftRaw, rightRaw) < 0;
  const first = shouldSwap ? rightRaw : leftRaw;
  const second = shouldSwap ? leftRaw : rightRaw;
  const answerFraction = useAddition
    ? addFractions(first, second)
    : subtractFractions(first, second);
  const answer = formatFraction(answerFraction);
  const symbol = useAddition ? "+" : "-";
  const prompt = `${first.numerator}/${first.denominator} ${symbol} ${second.numerator}/${second.denominator} = □`;
  const options = ensureFourFractionOptions(answerFraction, [
    { numerator: answerFraction.numerator + 1, denominator: answerFraction.denominator },
    { numerator: Math.max(1, answerFraction.numerator), denominator: answerFraction.denominator + 1 },
    { numerator: first.numerator + second.numerator, denominator: first.denominator + second.denominator },
    { numerator: Math.max(1, Math.abs(first.numerator - second.numerator)), denominator: first.denominator + second.denominator },
  ], random);

  const explanation = sameDenominator
    ? `分母都是 ${first.denominator}，分子直接${useAddition ? "相加" : "相減"}後約分，結果是 ${answer}。`
    : `先將分母 ${first.denominator} 與 ${second.denominator} 通分，再計算並約分，結果是 ${answer}。`;

  return buildQuestion({
    mode,
    prompt,
    answer,
    options,
    explanation,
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
