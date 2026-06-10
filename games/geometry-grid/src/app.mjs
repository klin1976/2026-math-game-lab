import { GRID_SIZE, createRound, isCorrectChoice } from "./geometryGridCore.mjs";

const CELL = 40;
const PADDING = 44;
const SVG_SIZE = 480;

const elements = {
  grid: document.querySelector("#grid"),
  score: document.querySelector("#score"),
  roundLabel: document.querySelector("#roundLabel"),
  topicLabel: document.querySelector("#topicLabel"),
  questionText: document.querySelector("#questionText"),
  choices: document.querySelector("#choices"),
  feedback: document.querySelector("#feedback"),
  nextButton: document.querySelector("#nextButton"),
};

let score = 0;
let roundNumber = 1;
let currentRound = null;
let answeredCorrectly = false;

function startRound() {
  currentRound = createRound(roundNumber);
  answeredCorrectly = false;
  elements.roundLabel.textContent = `第 ${roundNumber} 題`;
  elements.topicLabel.textContent = currentRound.topic;
  elements.questionText.textContent = currentRound.questionText;
  elements.feedback.textContent = "選一個答案吧。";
  elements.feedback.className = "feedback";
  renderGrid(currentRound.rect);
  renderChoices(currentRound);
}

function renderChoices(round) {
  elements.choices.replaceChildren();
  for (const choice of round.choices) {
    const button = document.createElement("button");
    button.className = "choice-button";
    button.type = "button";
    button.textContent = choice;
    button.addEventListener("click", () => handleChoice(button, choice));
    elements.choices.append(button);
  }
}

function handleChoice(button, choice) {
  if (answeredCorrectly) {
    return;
  }

  if (isCorrectChoice(currentRound, choice)) {
    answeredCorrectly = true;
    score += 10;
    elements.score.textContent = String(score);
    button.classList.add("correct");
    elements.feedback.textContent = "答對了！準備挑戰下一題。";
    elements.feedback.className = "feedback good";
    disableChoices();
    window.setTimeout(nextRound, 700);
  } else {
    button.classList.add("wrong");
    button.disabled = true;
    elements.feedback.textContent = "還差一點，再看一次方格。";
    elements.feedback.className = "feedback bad";
  }
}

function disableChoices() {
  for (const button of elements.choices.querySelectorAll("button")) {
    button.disabled = true;
  }
}

function nextRound() {
  roundNumber += 1;
  startRound();
}

function renderGrid(rect) {
  const svg = elements.grid;
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${SVG_SIZE} ${SVG_SIZE}`);

  const defs = createSvgElement("defs");
  const marker = createSvgElement("marker", {
    id: "arrow",
    viewBox: "0 0 10 10",
    refX: "8",
    refY: "5",
    markerWidth: "6",
    markerHeight: "6",
    orient: "auto-start-reverse",
  });
  marker.append(createSvgElement("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: "#506273" }));
  defs.append(marker);
  svg.append(defs);

  for (let i = 0; i <= GRID_SIZE; i += 1) {
    const pos = PADDING + i * CELL;
    svg.append(createSvgElement("line", lineAttrs(PADDING, pos, PADDING + GRID_SIZE * CELL, pos, "#c8d2dc", 1)));
    svg.append(createSvgElement("line", lineAttrs(pos, PADDING, pos, PADDING + GRID_SIZE * CELL, "#c8d2dc", 1)));
  }

  const axisEnd = PADDING + GRID_SIZE * CELL + 18;
  svg.append(createSvgElement("line", {
    ...lineAttrs(PADDING, PADDING + GRID_SIZE * CELL, axisEnd, PADDING + GRID_SIZE * CELL, "#506273", 3),
    "marker-end": "url(#arrow)",
  }));
  svg.append(createSvgElement("line", {
    ...lineAttrs(PADDING, PADDING + GRID_SIZE * CELL, PADDING, PADDING - 18, "#506273", 3),
    "marker-end": "url(#arrow)",
  }));

  for (let i = 0; i <= GRID_SIZE; i += 1) {
    const xText = createSvgElement("text", {
      x: PADDING + i * CELL,
      y: PADDING + GRID_SIZE * CELL + 28,
      "text-anchor": "middle",
      class: "axis-label",
    });
    xText.textContent = String(i);
    svg.append(xText);

    const yText = createSvgElement("text", {
      x: PADDING - 18,
      y: PADDING + (GRID_SIZE - i) * CELL + 5,
      "text-anchor": "middle",
      class: "axis-label",
    });
    yText.textContent = String(i);
    svg.append(yText);
  }

  const shape = createSvgElement("rect", {
    x: PADDING + rect.x * CELL,
    y: PADDING + (GRID_SIZE - rect.y - rect.height) * CELL,
    width: rect.width * CELL,
    height: rect.height * CELL,
    fill: "#d7e8ff",
    stroke: "#2f80ed",
    "stroke-width": "4",
    rx: "4",
  });
  svg.append(shape);
}

function lineAttrs(x1, y1, x2, y2, stroke, strokeWidth) {
  return { x1, y1, x2, y2, stroke, "stroke-width": strokeWidth };
}

function createSvgElement(name, attrs = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs)) {
    element.setAttribute(key, value);
  }
  return element;
}

elements.nextButton.addEventListener("click", nextRound);
startRound();
