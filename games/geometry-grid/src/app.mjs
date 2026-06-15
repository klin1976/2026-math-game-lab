import { FirebaseNotConfiguredError } from "../../../shared/firebase/firebaseClient.mjs";
import { uploadGameResult } from "../../../shared/records/cloudRecords.mjs";
import { GRID_SIZE, createRound, isCorrectChoice } from "./geometryGridCore.mjs";
import {
  createRecord,
  loadRecords,
  recordsToCsv,
  saveRecord,
  updateRecordCloudStatus,
} from "./localRecords.mjs";

const CELL = 40;
const PADDING = 44;
const SVG_SIZE = 480;
const TOTAL_ROUNDS = 10;

const elements = {
  grid: document.querySelector("#grid"),
  score: document.querySelector("#score"),
  accuracy: document.querySelector("#accuracy"),
  classCode: document.querySelector("#classCodeInput"),
  seatNumber: document.querySelector("#seatNumberInput"),
  startButton: document.querySelector("#startButton"),
  roundLabel: document.querySelector("#roundLabel"),
  topicLabel: document.querySelector("#topicLabel"),
  questionText: document.querySelector("#questionText"),
  choices: document.querySelector("#choices"),
  feedback: document.querySelector("#feedback"),
  nextButton: document.querySelector("#nextButton"),
  recordsList: document.querySelector("#recordsList"),
  recordsStatus: document.querySelector("#recordsStatus"),
  exportRecordsButton: document.querySelector("#exportRecordsButton"),
};

let score = 0;
let roundNumber = 1;
let correct = 0;
let answered = 0;
let topicCounts = createTopicCounts();
let currentRound = null;
let answeredCurrentRound = false;
let playing = false;
let activeRoster = readRoster();
let roundSaved = false;

function startGame() {
  activeRoster = readRoster();
  if (!activeRoster.classCode || !activeRoster.seatNumber) {
    elements.feedback.textContent = "請先輸入班級代碼與座號。";
    (activeRoster.classCode ? elements.seatNumber : elements.classCode).focus();
    return;
  }

  score = 0;
  roundNumber = 1;
  correct = 0;
  answered = 0;
  topicCounts = createTopicCounts();
  playing = true;
  roundSaved = false;
  setSettingsDisabled(true);
  updateStats();
  startRound();
}

function startRound() {
  currentRound = createRound(roundNumber);
  answeredCurrentRound = false;
  countTopic(currentRound.topic);
  elements.roundLabel.textContent = `第 ${roundNumber} / ${TOTAL_ROUNDS} 題`;
  elements.topicLabel.textContent = currentRound.topic;
  elements.questionText.textContent = currentRound.questionText;
  elements.feedback.textContent = "選一個答案吧。";
  elements.feedback.className = "feedback";
  elements.nextButton.disabled = true;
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
  if (!playing || answeredCurrentRound) return;

  answeredCurrentRound = true;
  answered += 1;

  if (isCorrectChoice(currentRound, choice)) {
    correct += 1;
    score += 10;
    button.classList.add("correct");
    elements.feedback.textContent = roundNumber >= TOTAL_ROUNDS ? "答對了，準備結算。" : "答對了！準備挑戰下一題。";
    elements.feedback.className = "feedback good";
  } else {
    button.classList.add("wrong");
    elements.feedback.textContent = `正確答案是 ${currentRound.answerText}。`;
    elements.feedback.className = "feedback bad";
  }

  disableChoices();
  updateStats();

  if (roundNumber >= TOTAL_ROUNDS) {
    window.setTimeout(endGame, 700);
  } else {
    elements.nextButton.disabled = false;
    window.setTimeout(nextRound, 700);
  }
}

function disableChoices() {
  for (const button of elements.choices.querySelectorAll("button")) {
    button.disabled = true;
  }
}

function nextRound() {
  if (!playing || !answeredCurrentRound) return;
  roundNumber += 1;
  startRound();
}

function endGame() {
  if (!playing && roundSaved) return;

  playing = false;
  setSettingsDisabled(false);
  elements.nextButton.disabled = true;
  elements.questionText.textContent = `你得到 ${score} 分，答對 ${correct} / ${answered} 題。`;
  elements.feedback.textContent = "完成一回合，可以再開始下一回合。";
  elements.feedback.className = "feedback good";
  elements.choices.replaceChildren();
  saveRoundRecord();
}

function saveRoundRecord() {
  if (roundSaved) return;

  const record = createRecord({
    classCode: activeRoster.classCode,
    seatNumber: activeRoster.seatNumber,
    totalRounds: TOTAL_ROUNDS,
    score,
    correct,
    answered,
    accuracy: getAccuracy(),
    topicCounts,
  });

  if (!record) return;

  try {
    saveRecord(record);
    roundSaved = true;
    renderRecords();
    syncCloudRecord(record);
  } catch {
    elements.recordsStatus.textContent = "本機瀏覽器暫時無法儲存紀錄。";
  }
}

async function syncCloudRecord(record) {
  try {
    const result = await uploadGameResult(record);
    if (result.ok) {
      updateRecordCloudStatus(record, "synced", result.id);
      renderRecords();
      elements.recordsStatus.textContent = "已同步到教師雲端紀錄。";
      return;
    }

    updateRecordCloudStatus(record, "failed");
    renderRecords();
    elements.recordsStatus.textContent = "已保存在本機，雲端資料格式需要稍後檢查。";
  } catch (error) {
    updateRecordCloudStatus(record, "failed");
    renderRecords();
    elements.recordsStatus.textContent = error instanceof FirebaseNotConfiguredError
      ? "已保存在本機；Firebase 設定完成後可同步到教師雲端紀錄。"
      : "已保存在本機，雲端暫時無法同步。";
  }
}

async function syncPendingRecords() {
  const pendingRecords = loadRecords().filter((record) => record.cloudStatus !== "synced");
  for (const record of pendingRecords.slice(0, 3)) {
    await syncCloudRecord(record);
  }
}

function renderRecords() {
  const records = loadRecords();
  elements.recordsList.replaceChildren();
  elements.exportRecordsButton.disabled = records.length === 0;

  if (records.length === 0) {
    elements.recordsStatus.textContent = "完成一回合後會在這裡留下最近成績。";
    return;
  }

  elements.recordsStatus.textContent = `已保留最近 ${records.length} 筆紀錄。`;
  const fragment = document.createDocumentFragment();

  for (const record of records) {
    const item = document.createElement("li");
    const identity = document.createElement("strong");
    const summary = document.createElement("span");
    const finishedAt = document.createElement("time");

    identity.textContent = `${record.classCode}｜${record.seatNumber} 號`;
    summary.textContent = `${record.score} 分，正確率 ${record.accuracy}%${getCloudStatusText(record)}`;
    finishedAt.dateTime = record.finishedAt;
    finishedAt.textContent = formatDateTime(record.finishedAt);

    item.append(identity, summary, finishedAt);
    fragment.append(item);
  }

  elements.recordsList.append(fragment);
}

function exportRecords() {
  const records = loadRecords();
  if (records.length === 0) return;

  const csv = recordsToCsv(records);
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `幾何方格成績-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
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

function readRoster() {
  const classCode = elements.classCode.value.trim();
  const seatNumber = elements.seatNumber.value.trim();
  elements.classCode.value = classCode;
  elements.seatNumber.value = seatNumber;
  return { classCode, seatNumber };
}

function setSettingsDisabled(disabled) {
  elements.classCode.disabled = disabled;
  elements.seatNumber.disabled = disabled;
  elements.startButton.disabled = disabled;
}

function updateStats() {
  elements.score.textContent = String(score);
  elements.accuracy.textContent = `${getAccuracy()}%`;
}

function getAccuracy() {
  if (!answered) return 0;
  return Math.round((correct / answered) * 100);
}

function createTopicCounts() {
  return { area: 0, perimeter: 0, coordinate: 0 };
}

function countTopic(topic) {
  if (topic === "面積") topicCounts.area += 1;
  else if (topic === "周長") topicCounts.perimeter += 1;
  else topicCounts.coordinate += 1;
}

function getCloudStatusText(record) {
  if (record.cloudStatus === "synced") return "，已同步";
  if (record.cloudStatus === "failed") return "，待同步";
  return "";
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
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

elements.startButton.addEventListener("click", startGame);
elements.nextButton.addEventListener("click", nextRound);
elements.exportRecordsButton.addEventListener("click", exportRecords);

renderRecords();
syncPendingRecords();
updateStats();
elements.nextButton.disabled = true;
elements.feedback.textContent = "輸入班級代碼與座號後開始 10 題挑戰。";
renderGrid(createRound(1).rect);
