import { getSharedSoundManager } from "../../../shared/audio/soundManager.mjs";
import { DAILY_SETTINGS, createDailyRng } from "../../../shared/dailyChallenge.mjs";
import { FirebaseNotConfiguredError } from "../../../shared/firebase/firebaseClient.mjs";
import { createGameKeydownHandler } from "../../../shared/keyboard.mjs";
import { initPwaUpdates, setUpdatePromptSuppressed } from "../../../shared/pwa/updateClient.mjs";
import { uploadGameResult } from "../../../shared/records/cloudRecords.mjs";
import {
  bindPendingSyncLifecycle,
  createPendingSyncCoordinator,
} from "../../../shared/records/syncCoordinator.mjs";
import {
  downloadCsvFile,
  formatDateTimeTw,
  formatLocalDateKey,
  normalizeClassCode,
  normalizeSeatNumber,
  readPrefilledClassCode,
  saveLastClassCode,
} from "../../../shared/records/recordUtils.mjs";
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
export const AUTO_ADVANCE_MS = 2500;
export const SETTLE_DELAY_MS = 1100;

const elements = {
  grid: document.querySelector("#grid"),
  score: document.querySelector("#score"),
  accuracy: document.querySelector("#accuracy"),
  classCode: document.querySelector("#classCodeInput"),
  seatNumber: document.querySelector("#seatNumberInput"),
  topicSelect: document.querySelector("#topicSelect"),
  startButton: document.querySelector("#startButton"),
  dailyButton: document.querySelector("#dailyButton"),
  soundToggle: document.querySelector("#soundToggle"),
  roundLabel: document.querySelector("#roundLabel"),
  topicLabel: document.querySelector("#topicLabel"),
  questionText: document.querySelector("#questionText"),
  choices: document.querySelector("#choices"),
  feedback: document.querySelector("#feedback"),
  nextButton: document.querySelector("#nextButton"),
  reviewPanel: document.querySelector("#reviewPanel"),
  reviewList: document.querySelector("#reviewList"),
  recordsList: document.querySelector("#recordsList"),
  recordsStatus: document.querySelector("#recordsStatus"),
  resyncButton: document.querySelector("#resyncButton"),
  exportRecordsButton: document.querySelector("#exportRecordsButton"),
};

const sound = getSharedSoundManager();
let score = 0;
let streak = 0;
let roundNumber = 1;
let correct = 0;
let answered = 0;
let topicCounts = createTopicCounts();
let currentRound = null;
let answeredCurrentRound = false;
let playing = false;
let activeRoster = readRoster();
let roundSaved = false;
let pendingTimeoutId = null;
let wrongItems = [];
let activeTopicFilter = "all";
let activeRng = Math.random;
let activeChallengeMode = null;
let activeDailyDate = null;

function clearPendingTimeout() {
  if (pendingTimeoutId !== null) {
    window.clearTimeout(pendingTimeoutId);
    pendingTimeoutId = null;
  }
}

function startGame({ daily = false } = {}) {
  activeRoster = readRoster();
  if (!activeRoster.classCode || !activeRoster.seatNumber) {
    elements.feedback.textContent = "請先輸入班級代碼與座號。";
    (activeRoster.classCode ? elements.seatNumber : elements.classCode).focus();
    return;
  }

  saveLastClassCode(activeRoster.classCode);
  clearPendingTimeout();
  if (daily) {
    const settings = DAILY_SETTINGS["geometry-grid"];
    const dailySession = createDailyRng({ gameId: "geometry-grid" });
    activeTopicFilter = settings.topicFilter;
    activeRng = dailySession.rng;
    activeChallengeMode = "daily";
    activeDailyDate = dailySession.dailyDate;
    if (elements.topicSelect) elements.topicSelect.value = settings.topicFilter;
  } else {
    activeTopicFilter = elements.topicSelect?.value ?? "all";
    activeRng = Math.random;
    activeChallengeMode = null;
    activeDailyDate = null;
  }
  score = 0;
  streak = 0;
  roundNumber = 1;
  correct = 0;
  answered = 0;
  wrongItems = [];
  topicCounts = createTopicCounts();
  playing = true;
  setUpdatePromptSuppressed(true);
  roundSaved = false;
  if (elements.reviewPanel) elements.reviewPanel.hidden = true;
  setSettingsDisabled(true);
  updateStats();
  startRound();
}

function startRound() {
  clearPendingTimeout();
  currentRound = createRound(roundNumber, activeRng, activeTopicFilter);
  answeredCurrentRound = false;
  countTopic(currentRound.topic);
  elements.roundLabel.textContent = `第 ${roundNumber} / ${TOTAL_ROUNDS} 題`;
  elements.topicLabel.textContent = activeChallengeMode === "daily"
    ? `每日挑戰（${activeDailyDate}）｜${currentRound.topic}`
    : currentRound.topic;
  elements.questionText.textContent = currentRound.questionText;
  elements.feedback.textContent = "選一個答案吧。（支援鍵盤 1–4 選答）";
  elements.feedback.className = "feedback";
  elements.nextButton.disabled = true;
  renderGrid(currentRound.rect);
  renderChoices(currentRound);
}

function renderChoices(round) {
  elements.choices.replaceChildren();
  round.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.className = "choice-button";
    button.type = "button";
    button.dataset.keyIndex = String(index + 1);
    button.setAttribute("aria-label", `選項 ${index + 1}：${choice}`);
    button.textContent = choice;
    button.addEventListener("click", () => handleChoice(button, choice));
    elements.choices.append(button);
  });
}

function handleChoice(button, choice) {
  if (!playing || answeredCurrentRound) return;

  answeredCurrentRound = true;
  answered += 1;

  if (isCorrectChoice(currentRound, choice)) {
    correct += 1;
    score += 10;
    streak += 1;
    button.classList.add("correct");
    elements.feedback.textContent = roundNumber >= TOTAL_ROUNDS
      ? `✓ 答對了！${currentRound.explanation}`
      : `✓ 答對了！${currentRound.explanation}`;
    elements.feedback.className = "feedback good";
    sound.playAnswer({ correct: true, streak });
  } else {
    streak = 0;
    button.classList.add("wrong");
    wrongItems.push({
      questionText: currentRound.questionText,
      selected: choice,
      answer: currentRound.answerText,
      explanation: currentRound.explanation,
    });
    renderGrid(currentRound.rect, currentRound);
    elements.feedback.textContent = `✕ 正確答案是 ${currentRound.answerText}。${currentRound.explanation}`;
    elements.feedback.className = "feedback bad";
    sound.playAnswer({ correct: false, streak: 0 });
  }

  disableChoices();
  updateStats();
  clearPendingTimeout();

  if (roundNumber >= TOTAL_ROUNDS) {
    pendingTimeoutId = window.setTimeout(() => {
      pendingTimeoutId = null;
      endGame();
    }, SETTLE_DELAY_MS);
  } else {
    elements.nextButton.disabled = false;
    pendingTimeoutId = window.setTimeout(() => {
      pendingTimeoutId = null;
      nextRound();
    }, AUTO_ADVANCE_MS);
  }
}

function disableChoices() {
  for (const button of elements.choices.querySelectorAll("button")) {
    button.disabled = true;
  }
}

function nextRound() {
  if (!playing || !answeredCurrentRound || roundNumber >= TOTAL_ROUNDS) return;
  clearPendingTimeout();
  roundNumber += 1;
  startRound();
}

function renderReview() {
  if (!elements.reviewPanel || !elements.reviewList) return;
  elements.reviewList.replaceChildren();
  if (wrongItems.length === 0) {
    elements.reviewPanel.hidden = true;
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const item of wrongItems) {
    const li = document.createElement("li");
    const title = document.createElement("strong");
    const detail = document.createElement("span");
    title.textContent = `${item.questionText}（你選：${item.selected}，正解：${item.answer}）`;
    detail.textContent = item.explanation;
    li.append(title, detail);
    fragment.append(li);
  }
  elements.reviewList.append(fragment);
  elements.reviewPanel.hidden = false;
}

function endGame() {
  if (!playing && roundSaved) return;

  clearPendingTimeout();
  playing = false;
  setUpdatePromptSuppressed(false);
  setSettingsDisabled(false);
  elements.nextButton.disabled = true;
  elements.questionText.textContent = `你得到 ${score} 分，答對 ${correct} / ${answered} 題。`;
  elements.feedback.textContent = "完成一回合，可以再開始下一回合。";
  elements.feedback.className = "feedback good";
  elements.choices.replaceChildren();
  sound.playFinish();
  renderReview();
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
    ...(activeChallengeMode === "daily" ? { challengeMode: "daily", dailyDate: activeDailyDate } : {}),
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
      return true;
    }

    updateRecordCloudStatus(record, "failed");
    renderRecords();
    elements.recordsStatus.textContent = "已保存在本機，雲端資料格式需要稍後檢查。";
    return false;
  } catch (error) {
    updateRecordCloudStatus(record, "failed");
    renderRecords();
    elements.recordsStatus.textContent = error instanceof FirebaseNotConfiguredError
      ? "已保存在本機；Firebase 設定完成後可同步到教師雲端紀錄。"
      : "已保存在本機，雲端暫時無法同步。";
    return false;
  }
}

const pendingSync = createPendingSyncCoordinator({
  loadRecords,
  syncRecord: syncCloudRecord,
  onSyncStart: () => {
    if (elements.resyncButton) elements.resyncButton.disabled = true;
  },
  onSyncEnd: () => {
    if (elements.resyncButton) {
      const hasPending = loadRecords().some((record) => record.cloudStatus !== "synced");
      elements.resyncButton.disabled = !hasPending;
    }
  },
  onStatus: (message) => {
    elements.recordsStatus.textContent = message;
  },
});

function syncPendingRecords(isManual = false) {
  return pendingSync.syncPending(isManual);
}

function renderRecords() {
  const records = loadRecords();
  elements.recordsList.replaceChildren();
  elements.exportRecordsButton.disabled = records.length === 0;
  const hasPending = records.some((record) => record.cloudStatus !== "synced");
  if (elements.resyncButton) elements.resyncButton.disabled = pendingSync.isSyncing() || !hasPending;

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
    const dailyText = record.challengeMode === "daily" && record.dailyDate ? `，每日挑戰（${record.dailyDate}）` : "";
    summary.textContent = `${record.score} 分，正確率 ${record.accuracy}%${dailyText}${getCloudStatusText(record)}`;
    finishedAt.dateTime = record.finishedAt;
    finishedAt.textContent = formatDateTimeTw(record.finishedAt);

    item.append(identity, summary, finishedAt);
    fragment.append(item);
  }

  elements.recordsList.append(fragment);
}

function exportRecords() {
  const records = loadRecords();
  if (records.length === 0) return;
  downloadCsvFile(`幾何方格成績-${formatLocalDateKey()}.csv`, recordsToCsv(records));
}

function renderGrid(rect, hintRound = null) {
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

  const rectX = PADDING + rect.x * CELL;
  const rectY = PADDING + (GRID_SIZE - rect.y - rect.height) * CELL;
  const rectW = rect.width * CELL;
  const rectH = rect.height * CELL;

  const shape = createSvgElement("rect", {
    x: rectX,
    y: rectY,
    width: rectW,
    height: rectH,
    fill: "#d7e8ff",
    stroke: "#2f80ed",
    "stroke-width": "4",
    rx: "4",
  });
  svg.append(shape);

  if (hintRound?.hintType === "dimensions") {
    const widthLabel = createSvgElement("text", {
      x: rectX + rectW / 2,
      y: Math.max(PADDING - 8, rectY - 8),
      "text-anchor": "middle",
      fill: "#b83232",
      "font-size": "15",
      "font-weight": "700",
    });
    widthLabel.textContent = `長 ${rect.width}`;
    svg.append(widthLabel);

    const heightLabel = createSvgElement("text", {
      x: rectX + rectW + 24,
      y: rectY + rectH / 2 + 5,
      "text-anchor": "middle",
      fill: "#b83232",
      "font-size": "15",
      "font-weight": "700",
    });
    heightLabel.textContent = `寬 ${rect.height}`;
    svg.append(heightLabel);
  } else if (hintRound?.targetPoint) {
    const px = PADDING + hintRound.targetPoint.x * CELL;
    const py = PADDING + (GRID_SIZE - hintRound.targetPoint.y) * CELL;
    svg.append(createSvgElement("circle", {
      cx: px,
      cy: py,
      r: 8,
      fill: "#b83232",
      stroke: "#ffffff",
      "stroke-width": "2",
    }));
  }
}

function readRoster() {
  const classCode = normalizeClassCode(elements.classCode.value);
  const seatNumber = normalizeSeatNumber(elements.seatNumber.value);
  elements.classCode.value = classCode;
  elements.seatNumber.value = seatNumber;
  return { classCode, seatNumber };
}

function setSettingsDisabled(disabled) {
  elements.classCode.disabled = disabled;
  elements.seatNumber.disabled = disabled;
  if (elements.topicSelect) elements.topicSelect.disabled = disabled;
  elements.startButton.disabled = disabled;
  if (elements.dailyButton) elements.dailyButton.disabled = disabled;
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

const handleKeydown = createGameKeydownHandler({
  getState: () => ({
    canAnswer: playing && !answeredCurrentRound,
    canNext: playing && answeredCurrentRound && roundNumber < TOTAL_ROUNDS,
    canStart: !playing,
  }),
  onStart: () => startGame({ daily: false }),
  onNext: nextRound,
  onChoice: (index) => {
    const button = elements.choices.querySelector(`button[data-key-index="${index + 1}"]`);
    if (button && !button.disabled) button.click();
  },
});

sound.bindToggleButton(elements.soundToggle);
elements.startButton.addEventListener("click", () => startGame({ daily: false }));
if (elements.dailyButton) elements.dailyButton.addEventListener("click", () => startGame({ daily: true }));
elements.nextButton.addEventListener("click", nextRound);
if (elements.resyncButton) elements.resyncButton.addEventListener("click", () => syncPendingRecords(true));
elements.exportRecordsButton.addEventListener("click", exportRecords);
document.addEventListener("keydown", handleKeydown);

const prefilledClass = readPrefilledClassCode();
if (prefilledClass) elements.classCode.value = prefilledClass;

renderRecords();
bindPendingSyncLifecycle({ coordinator: pendingSync, target: window, autoStart: true });
updateStats();
elements.nextButton.disabled = true;
elements.feedback.textContent = "輸入班級代碼與座號後開始 10 題挑戰。（支援鍵盤 1–4 選答）";
renderGrid(createRound(1).rect);

initPwaUpdates("../../sw.js");
