export const GRID_SIZE = 10;

export const TOPIC_FILTERS = Object.freeze({
  all: "綜合題型",
  area: "面積",
  perimeter: "周長",
  coordinate: "座標",
});

const TOPICS = [
  {
    id: "area",
    group: "area",
    label: "面積",
    makeQuestion: (rect) => ({
      topic: "面積",
      hintType: "dimensions",
      text: "藍色長方形的面積是多少平方格？",
      answer: rect.width * rect.height,
      unit: "平方格",
      explanation: `長 ${rect.width} × 寬 ${rect.height} = ${rect.width * rect.height} 平方格。`,
    }),
  },
  {
    id: "perimeter",
    group: "perimeter",
    label: "周長",
    makeQuestion: (rect) => ({
      topic: "周長",
      hintType: "dimensions",
      text: "藍色長方形的周長是多少格長？",
      answer: 2 * (rect.width + rect.height),
      unit: "格長",
      explanation: `(${rect.width} + ${rect.height}) × 2 = ${2 * (rect.width + rect.height)} 格長。`,
    }),
  },
  {
    id: "topRight",
    group: "coordinate",
    label: "座標",
    makeQuestion: (rect) => ({
      topic: "座標",
      hintType: "topRight",
      targetPoint: { x: rect.x + rect.width, y: rect.y + rect.height },
      text: "藍色長方形右上角的座標是哪一個？",
      answer: `(${rect.x + rect.width}, ${rect.y + rect.height})`,
      unit: "",
      explanation: `左下角 (${rect.x}, ${rect.y}) 向右 ${rect.width}、向上 ${rect.height}，右上角是 (${rect.x + rect.width}, ${rect.y + rect.height})。`,
    }),
  },
  {
    id: "bottomLeft",
    group: "coordinate",
    label: "座標",
    makeQuestion: (rect) => ({
      topic: "座標",
      hintType: "bottomLeft",
      targetPoint: { x: rect.x, y: rect.y },
      text: "藍色長方形左下角的座標是哪一個？",
      answer: `(${rect.x}, ${rect.y})`,
      unit: "",
      explanation: `左下角對準橫軸 x = ${rect.x}、縱軸 y = ${rect.y}，座標為 (${rect.x}, ${rect.y})。`,
    }),
  },
];

export function createSeededRandom(seed = Date.now()) {
  let state = Math.abs(Math.trunc(seed)) || 1;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

export function randomInt(min, max, random = Math.random) {
  return Math.floor(random() * (max - min + 1)) + min;
}

export function createRectangle(random = Math.random) {
  const width = randomInt(2, 5, random);
  const height = randomInt(2, 5, random);
  const x = randomInt(0, GRID_SIZE - width - 1, random);
  const y = randomInt(0, GRID_SIZE - height - 1, random);
  return { x, y, width, height };
}

export function makeChoices(answer, unit, random = Math.random) {
  const choices = new Set([formatAnswer(answer, unit)]);

  if (typeof answer === "number") {
    const offsets = [-4, -2, -1, 1, 2, 3, 4, 6];
    while (choices.size < 4) {
      const offset = offsets[randomInt(0, offsets.length - 1, random)];
      const candidate = Math.max(1, answer + offset);
      choices.add(formatAnswer(candidate, unit));
    }
  } else {
    const match = answer.match(/\((\d+), (\d+)\)/);
    const baseX = Number(match?.[1] ?? 0);
    const baseY = Number(match?.[2] ?? 0);
    while (choices.size < 4) {
      const candidateX = clamp(baseX + randomInt(-2, 2, random), 0, GRID_SIZE);
      const candidateY = clamp(baseY + randomInt(-2, 2, random), 0, GRID_SIZE);
      choices.add(`(${candidateX}, ${candidateY})`);
    }
  }

  return shuffle([...choices], random);
}

export function createRound(roundNumber = 1, random = Math.random, topicFilter = "all") {
  const rect = createRectangle(random);
  const pool = topicFilter && topicFilter !== "all"
    ? TOPICS.filter((item) => item.group === topicFilter)
    : TOPICS;
  const usablePool = pool.length ? pool : TOPICS;
  const topic = usablePool[(roundNumber - 1) % usablePool.length];
  const question = topic.makeQuestion(rect);
  return {
    roundNumber,
    rect,
    topic: question.topic,
    hintType: question.hintType,
    targetPoint: question.targetPoint ?? null,
    questionText: question.text,
    explanation: question.explanation,
    answerText: formatAnswer(question.answer, question.unit),
    choices: makeChoices(question.answer, question.unit, random),
  };
}

export function isCorrectChoice(round, choiceText) {
  return round.answerText === choiceText;
}

export function formatAnswer(answer, unit = "") {
  return unit ? `${answer} ${unit}` : String(answer);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function shuffle(items, random) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const target = randomInt(0, index, random);
    [next[index], next[target]] = [next[target], next[index]];
  }
  return next;
}
