/**
 * Core question generator and scoring helpers for 小數與百分率 (decimal-percent).
 * Uses integer scaling (hundredths / cents) to prevent floating-point inaccuracies.
 */

export const TOTAL_ROUNDS = 10;
export const TOPIC_DISTRIBUTION = Object.freeze({
  decimalArithmetic: 4,
  percentConversion: 3,
  discount: 3,
});

export const TOPIC_LABELS = Object.freeze({
  decimalArithmetic: "小數加減",
  percentConversion: "小數與百分率換算",
  discount: "折扣情境",
});

export function formatScaled(value, scale = 100) {
  if (scale === 1) return String(value);
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  const intPart = Math.floor(abs / scale);
  const fracPart = abs % scale;
  if (fracPart === 0) return `${sign}${intPart}`;
  const digits = String(scale).length - 1;
  const fracText = String(fracPart).padStart(digits, "0").replace(/0+$/, "");
  return `${sign}${intPart}.${fracText}`;
}

export function formatCurrency(amount) {
  return `${amount} 元`;
}

export function formatPercent(percentInt) {
  return `${percentInt}%`;
}

export function formatDiscountLabel(percentOff) {
  // e.g. percentOff = 20 -> pay 80% -> "打 8 折"
  // e.g. percentOff = 15 -> pay 85% -> "打 85 折"
  const payPercent = 100 - percentOff;
  return payPercent % 10 === 0 ? `打 ${payPercent / 10} 折` : `打 ${payPercent} 折`;
}

function randomInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick(items, rng) {
  return items[Math.floor(rng() * items.length)];
}

function shuffle(items, rng) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildUniqueScaledChoices(correctScaled, candidateScaledList, formatFn, rng, { minScaled = 0, stepFallback = 10 } = {}) {
  const seen = new Set([correctScaled]);
  const values = [correctScaled];

  for (const candidate of shuffle(candidateScaledList, rng)) {
    if (values.length >= 4) break;
    if (Number.isInteger(candidate) && candidate >= minScaled && !seen.has(candidate)) {
      seen.add(candidate);
      values.push(candidate);
    }
  }

  let offset = stepFallback;
  while (values.length < 4) {
    for (const candidate of [correctScaled + offset, correctScaled - offset]) {
      if (values.length >= 4) break;
      if (candidate >= minScaled && !seen.has(candidate)) {
        seen.add(candidate);
        values.push(candidate);
      }
    }
    offset += stepFallback;
  }

  return shuffle(values, rng).map((scaledValue) => ({
    value: scaledValue,
    label: formatFn(scaledValue),
  }));
}

export function createDecimalArithmeticQuestion(rng = Math.random) {
  const isAdd = rng() < 0.5;
  // Scale by 100 (two decimal places, e.g. 125 => 1.25)
  let a;
  let b;
  if (isAdd) {
    a = randomInt(12, 899, rng);
    b = randomInt(15, 799, rng);
    // Avoid both being exact integers too often
    if (a % 100 === 0) a += 25;
    if (b % 100 === 0) b += 5;
  } else {
    a = randomInt(150, 999, rng);
    b = randomInt(25, a - 10, rng);
    if (a % 100 === 0) a += 20;
    if (b % 100 === 0) b += 35;
  }

  const answerScaled = isAdd ? a + b : a - b;
  const aText = formatScaled(a, 100);
  const bText = formatScaled(b, 100);
  const answerText = formatScaled(answerScaled, 100);
  const symbol = isAdd ? "+" : "-";

  const candidates = [
    answerScaled + 10,
    answerScaled - 10,
    answerScaled + 100,
    answerScaled - 100,
    answerScaled + 1,
    answerScaled - 1,
    isAdd ? Math.abs(a - b) : a + b,
  ];

  const options = buildUniqueScaledChoices(
    answerScaled,
    candidates,
    (v) => formatScaled(v, 100),
    rng,
    { minScaled: 1, stepFallback: 10 },
  );

  return {
    topic: "decimalArithmetic",
    topicLabel: TOPIC_LABELS.decimalArithmetic,
    questionText: `${aText} ${symbol} ${bText} = ？`,
    answerValue: answerScaled,
    answerText,
    options,
    explanation: `將小數點對齊，同位${isAdd ? "相加" : "相減"}：${aText} ${symbol} ${bText} = ${answerText}。`,
  };
}

export function createPercentConversionQuestion(rng = Math.random) {
  const mode = rng() < 0.5 ? "decimalToPercent" : "percentToDecimal";
  // Integer percent from 5 to 125 (excluding 100 too often? allow common and non-trivial)
  const commonPercents = [5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 65, 75, 80, 85, 90, 95];
  const percent = rng() < 0.7 ? pick(commonPercents, rng) : randomInt(1, 99, rng);
  // 1% = 0.01 = 1/100 so scaled by 100 equals `percent`
  const decimalText = formatScaled(percent, 100);
  const percentText = formatPercent(percent);

  if (mode === "decimalToPercent") {
    const candidates = [
      percent * 10,
      Math.max(1, Math.round(percent / 10)),
      percent + 10,
      percent - 10,
      100 - percent,
      percent + 5,
      percent - 5,
    ];
    const options = buildUniqueScaledChoices(
      percent,
      candidates,
      (v) => formatPercent(v),
      rng,
      { minScaled: 1, stepFallback: 5 },
    );

    return {
      topic: "percentConversion",
      topicLabel: TOPIC_LABELS.percentConversion,
      subtype: mode,
      questionText: `把小數 ${decimalText} 換算成百分率是多少？`,
      answerValue: percent,
      answerText: percentText,
      options,
      explanation: `小數換成百分率要乘以 100%：${decimalText} × 100% = ${percentText}。`,
    };
  }

  const candidates = [
    percent * 10,
    Math.max(1, Math.round(percent / 10)),
    percent + 10,
    percent - 10,
    100 - percent,
    percent + 5,
    percent - 5,
  ];
  const options = buildUniqueScaledChoices(
    percent,
    candidates,
    (v) => formatScaled(v, 100),
    rng,
    { minScaled: 1, stepFallback: 5 },
  );

  return {
    topic: "percentConversion",
    topicLabel: TOPIC_LABELS.percentConversion,
    subtype: mode,
    questionText: `把百分率 ${percentText} 換算成小數是多少？`,
    answerValue: percent,
    answerText: decimalText,
    options,
    explanation: `百分率換成小數要除以 100：${percentText} = ${percent} ÷ 100 = ${decimalText}。`,
  };
}

export function createDiscountQuestion(rng = Math.random) {
  const items = ["文具組", "故事書", "背包", "水壺", "運動鞋", "桌遊", "鉛筆盒", "繪本"];
  const item = pick(items, rng);
  // Original price chosen so price * percentOff / 100 is always an exact integer (multiple of 20 or 100)
  const priceOptions = [100, 120, 160, 200, 240, 300, 320, 360, 400, 480, 500, 600, 800, 1000];
  const discountOptions = [10, 15, 20, 25, 30, 40, 50];
  let price = pick(priceOptions, rng);
  let percentOff = pick(discountOptions, rng);
  // Guarantee exact integer discount amount
  while ((price * percentOff) % 100 !== 0) {
    price = pick(priceOptions, rng);
    percentOff = pick(discountOptions, rng);
  }

  const discountAmount = (price * percentOff) / 100;
  const finalPrice = price - discountAmount;
  const discountLabel = formatDiscountLabel(percentOff);
  const askDiscountAmount = rng() < 0.5;

  const answerValue = askDiscountAmount ? discountAmount : finalPrice;
  const answerText = formatCurrency(answerValue);

  const candidates = [
    askDiscountAmount ? finalPrice : discountAmount, // Common misconception: swapping discount amount & final price
    answerValue + 10,
    answerValue - 10,
    answerValue + 20,
    answerValue - 20,
    Math.round(price * 0.1),
    Math.round(price * 0.5),
  ];

  const options = buildUniqueScaledChoices(
    answerValue,
    candidates,
    (v) => formatCurrency(v),
    rng,
    { minScaled: 1, stepFallback: 10 },
  );

  if (askDiscountAmount) {
    return {
      topic: "discount",
      topicLabel: TOPIC_LABELS.discount,
      subtype: "discountAmount",
      originalPrice: price,
      percentOff,
      discountAmount,
      finalPrice,
      questionText: `原價 ${price} 元的${item}${discountLabel}，請問「折扣金額（省下多少錢）」是多少？`,
      answerValue,
      answerText,
      options,
      explanation: `${discountLabel}代表便宜 ${percentOff}%，折扣金額 = ${price} × ${percentOff}% = ${discountAmount} 元（折後價格為 ${finalPrice} 元）。`,
    };
  }

  return {
    topic: "discount",
    topicLabel: TOPIC_LABELS.discount,
    subtype: "finalPrice",
    originalPrice: price,
    percentOff,
    discountAmount,
    finalPrice,
    questionText: `原價 ${price} 元的${item}${discountLabel}，請問「折後價格（實付多少錢）」是多少？`,
    answerValue,
    answerText,
    options,
    explanation: `${discountLabel}代表付原價的 ${100 - percentOff}%，折後價格 = ${price} × ${100 - percentOff}% = ${finalPrice} 元（省下 ${discountAmount} 元）。`,
  };
}

export function createDeck(rng = Math.random) {
  const questions = [];
  for (let i = 0; i < TOPIC_DISTRIBUTION.decimalArithmetic; i += 1) {
    questions.push(createDecimalArithmeticQuestion(rng));
  }
  for (let i = 0; i < TOPIC_DISTRIBUTION.percentConversion; i += 1) {
    questions.push(createPercentConversionQuestion(rng));
  }
  for (let i = 0; i < TOPIC_DISTRIBUTION.discount; i += 1) {
    questions.push(createDiscountQuestion(rng));
  }
  return shuffle(questions, rng);
}

export function isCorrectOption(question, selectedValue) {
  return Number(selectedValue) === question?.answerValue;
}

export function calculateScoreGain(previousStreak) {
  const safeStreak = Number.isInteger(previousStreak) && previousStreak > 0 ? previousStreak : 0;
  return 10 + safeStreak * 2;
}
