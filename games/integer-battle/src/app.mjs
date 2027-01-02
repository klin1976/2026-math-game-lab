import {
  applyAnswer,
  createInitialState,
  getAccuracy,
  makeQuestion,
  sanitizeOperations,
  sanitizeTotalRounds,
} from "./integerBattleCore.mjs";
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
import {
  createRecord,
  loadRecords,
  recordsToCsv,
  saveRecord,
  updateRecordCloudStatus,
} from "./localRecords.mjs";

const elements = {
  shell: document.querySelector(".game-shell"),
  classCode: document.querySelector("#class-code"),
  seatNumber: document.querySelector("#seat-number"),
  question: document.querySelector("#question"),
  feedback: document.querySelector("#feedback"),
  combo: document.querySelector("#combo"),
  answerButtons: [...document.querySelectorAll("[data-answer-index]")],
  score: document.querySelector("#score"),
  streak: document.querySelector("#streak"),
  accuracy: document.querySelector("#accuracy"),
  roundLabel: document.querySelector("#round-label"),
  roundFill: document.querySelector("#round-fill"),
  playerHealth: document.querySelector("#player-health"),
  rivalHealth: document.querySelector("#rival-health"),
  levelInputs: [...document.querySelectorAll("input[name='level']")],
  operationInputs: [...document.querySelectorAll(".toggle input")],
  roundCount: document.querySelector("#round-count"),
  roundCountValue: document.querySelector("#round-count-value"),
  newGame: document.querySelector("#new-game"),
  dailyGame: document.querySelector("#daily-game"),
  pause: document.querySelector("#pause"),
  soundToggle: document.querySelector("#sound-toggle"),
  log: document.querySelector("#battle-log"),
  reviewPanel: document.querySelector("#review-panel"),
  reviewList: document.querySelector("#review-list"),
  recordsList: document.querySelector("#records-list"),
  recordsStatus: document.querySelector("#records-status"),
  resyncRecords: document.querySelector("#resync-records"),
  exportRecords: document.querySelector("#export-records"),
};

let state = createInitialState(readSettings());
const sound = getSharedSoundManager();
let currentQuestion = makeQuestion(state);
let isPaused = false;
let hasSavedRecord = false;
let activeRoster = readRoster();
let pendingTimeoutId = null;
let wrongItems = [];
let activeRng = Math.random;
let activeChallengeMode = null;
let activeDailyDate = null;

const prefilledClass = readPrefilledClassCode();
if (prefilledClass) {
  elements.classCode.value = prefilledClass;
  activeRoster = readRoster();
}

function clearPendingTimeout() {
  if (pendingTimeoutId) {
    window.clearTimeout(pendingTimeoutId);
    pendingTimeoutId = null;
  }
}

render();

elements.answerButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (isPaused || state.isOver) return;
    answerQuestion(Number(button.textContent), button);
  });
});

elements.newGame.addEventListener("click", () => {
  startNewGame({ daily: false });
});

if (elements.dailyGame) {
  elements.dailyGame.addEventListener("click", () => {
    startNewGame({ daily: true });
  });
}

elements.pause.addEventListener("click", () => {
  isPaused = !isPaused;
  elements.shell.classList.toggle("is-paused", isPaused);
  elements.pause.setAttribute("aria-label", isPaused ? "繼續" : "暫停");
  elements.pause.title = isPaused ? "繼續" : "暫停";
  elements.pause.querySelector("span").textContent = isPaused ? "▶" : "Ⅱ";
  updateAnswerAvailability();
});

if (elements.resyncRecords) {
  elements.resyncRecords.addEventListener("click", () => syncPendingRecords(true));
}
elements.exportRecords.addEventListener("click", exportRecords);
document.addEventListener("keydown", handleKeydown);

[...elements.levelInputs, ...elements.operationInputs, elements.roundCount].forEach((input) => {
  input.addEventListener("change", () => {
    elements.roundCountValue.textContent = sanitizeTotalRounds(elements.roundCount.value);
    startNewGame();
  });
});

function answerQuestion(selectedAnswer, button) {
  if (state.answered === 0) {
    activeRoster = readRoster();
    if (!activeRoster.classCode || !activeRoster.seatNumber) {
      elements.feedback.classList.add("bad");
      elements.feedback.textContent = "請先輸入班級代碼與座號再開始作答。";
      (activeRoster.classCode ? elements.seatNumber : elements.classCode).focus();
      return;
    }
    saveLastClassCode(activeRoster.classCode);
  }

  const wasCorrect = selectedAnswer === currentQuestion.answer;
  state = applyAnswer(state, currentQuestion, selectedAnswer);
  if (state.answered === 1 && !state.isOver) {
    setUpdatePromptSuppressed(true);
  }
  sound.playAnswer({ correct: wasCorrect, streak: state.streak });

  button.classList.add(wasCorrect ? "correct" : "wrong");
  elements.feedback.classList.toggle("bad", !wasCorrect);
  elements.feedback.textContent = wasCorrect ? "✓ 命中！" : `✕ 正確答案是 ${currentQuestion.answer}`;
  if (!wasCorrect) {
    wrongItems.push({
      text: currentQuestion.text,
      selected: selectedAnswer,
      answer: currentQuestion.answer,
      explanation: currentQuestion.explanation ?? "暫無解說",
    });
  }
  appendLog(wasCorrect, selectedAnswer);
  renderStats();
  updateAnswerAvailability(true);
  clearPendingTimeout();

  pendingTimeoutId = window.setTimeout(() => {
    pendingTimeoutId = null;
    elements.answerButtons.forEach((answerButton) => {
      answerButton.classList.remove("correct", "wrong");
    });

    if (state.isOver) {
      renderGameOver();
      return;
    }

    currentQuestion = makeQuestion(state, activeRng, currentQuestion.text);
    renderQuestion();
    updateAnswerAvailability();
  }, 520);
}

function startNewGame({ daily = false } = {}) {
  clearPendingTimeout();
  activeRoster = readRoster();
  if (activeRoster.classCode) saveLastClassCode(activeRoster.classCode);
  if (daily) {
    const settings = DAILY_SETTINGS["integer-battle"];
    const dailySession = createDailyRng({ gameId: "integer-battle" });
    activeRng = dailySession.rng;
    activeChallengeMode = "daily";
    activeDailyDate = dailySession.dailyDate;
    state = createInitialState({
      level: settings.level,
      operations: [...settings.operations],
      totalRounds: settings.totalRounds,
    });
    elements.levelInputs.forEach((input) => { input.checked = input.value === settings.level; });
    elements.operationInputs.forEach((input) => { input.checked = settings.operations.includes(input.value); });
    elements.roundCount.value = String(settings.totalRounds);
  } else {
    activeRng = Math.random;
    activeChallengeMode = null;
    activeDailyDate = null;
    state = createInitialState(readSettings());
  }
  currentQuestion = makeQuestion(state, activeRng);
  isPaused = false;
  setUpdatePromptSuppressed(false);
  hasSavedRecord = false;
  wrongItems = [];
  if (elements.reviewPanel) elements.reviewPanel.hidden = true;
  elements.shell.classList.remove("is-paused");
  elements.pause.setAttribute("aria-label", "暫停");
  elements.pause.title = "暫停";
  elements.pause.querySelector("span").textContent = "Ⅱ";
  elements.feedback.classList.remove("bad");
  elements.feedback.textContent = daily
    ? `每日挑戰開始（${activeDailyDate}）：普通難度、加減 10 題`
    : "準備開始（支援鍵盤 1–4 選答）";
  elements.log.replaceChildren();
  elements.answerButtons.forEach((answerButton) => {
    answerButton.classList.remove("correct", "wrong");
  });
  render();
}

function readSettings() {
  const level = elements.levelInputs.find((input) => input.checked)?.value ?? "easy";
  const operations = sanitizeOperations(
    elements.operationInputs.filter((input) => input.checked).map((input) => input.value),
  );

  elements.operationInputs.forEach((input) => {
    input.checked = operations.includes(input.value);
  });

  return {
    level,
    operations,
    totalRounds: sanitizeTotalRounds(elements.roundCount.value),
  };
}

function readRoster() {
  const classCode = normalizeClassCode(elements.classCode.value);
  const seatNumber = normalizeSeatNumber(elements.seatNumber.value);
  elements.classCode.value = classCode;
  elements.seatNumber.value = seatNumber;
  return { classCode, seatNumber };
}

function render() {
  elements.roundCountValue.textContent = state.totalRounds;
  renderQuestion();
  renderStats();
  updateAnswerAvailability();
}

function renderQuestion() {
  elements.question.textContent = currentQuestion.text;
  elements.combo.textContent = `連擊 x${state.streak}`;
  currentQuestion.choices.forEach((choice, index) => {
    const button = elements.answerButtons[index];
    button.textContent = choice;
    button.setAttribute("aria-label", `選項 ${index + 1}：${choice}`);
  });
}

function renderStats() {
  elements.score.textContent = state.score;
  elements.streak.textContent = state.streak;
  elements.accuracy.textContent = `${getAccuracy(state)}%`;
  elements.roundLabel.textContent = `${state.round} / ${state.totalRounds}`;
  elements.roundFill.style.width = `${Math.min(100, (state.answered / state.totalRounds) * 100)}%`;
  elements.playerHealth.style.width = `${state.playerHealth}%`;
  elements.rivalHealth.style.width = `${state.rivalHealth}%`;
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
    const questionText = item.text ?? "未記錄題目";
    const selectedText = item.selected ?? "未記錄作答";
    const answerText = item.answer ?? "未記錄正解";
    const explanationText = item.explanation || "暫無解說";
    title.textContent = `${questionText}（你選：${selectedText}，正解：${answerText}）`;
    detail.textContent = explanationText;
    li.append(title, detail);
    fragment.append(li);
  }
  elements.reviewList.append(fragment);
  elements.reviewPanel.hidden = false;
}

function renderGameOver() {
  setUpdatePromptSuppressed(false);
  sound.playFinish();
  const won = state.result === "victory";
  elements.feedback.classList.toggle("bad", !won);
  elements.feedback.textContent = won ? "勝利！" : "挑戰失敗";
  elements.question.textContent = `${state.correct} / ${state.answered}`;
  elements.combo.textContent = `正確率 ${getAccuracy(state)}%`;
  renderReview();
  saveGameRecord();
  updateAnswerAvailability(true);
}

function updateAnswerAvailability(forceDisabled = false) {
  elements.answerButtons.forEach((button) => {
    button.disabled = forceDisabled || isPaused || state.isOver;
  });
}

function appendLog(wasCorrect, selectedAnswer) {
  const item = document.createElement("li");
  item.textContent = `${currentQuestion.text} = ${selectedAnswer} ${wasCorrect ? "答對" : `，答案 ${currentQuestion.answer}`}`;
  elements.log.prepend(item);

  while (elements.log.children.length > 8) {
    elements.log.lastElementChild.remove();
  }
}

function saveGameRecord() {
  if (hasSavedRecord) return;
  hasSavedRecord = true;

  const record = createRecord({
    classCode: activeRoster.classCode,
    seatNumber: activeRoster.seatNumber,
    level: state.level,
    operations: state.operations,
    totalRounds: state.totalRounds,
    score: state.score,
    correct: state.correct,
    answered: state.answered,
    accuracy: getAccuracy(state),
    result: state.result,
    ...(activeChallengeMode === "daily" ? { challengeMode: "daily", dailyDate: activeDailyDate } : {}),
  });

  if (!record) {
    elements.recordsStatus.textContent = "輸入班級代碼與座號後，下一局會自動留下成績。";
    return;
  }

  try {
    saveRecord(record);
  } catch {
    elements.recordsStatus.textContent = "本機瀏覽器暫時無法儲存紀錄。";
    return;
  }

  renderRecords();
  syncCloudRecord(record);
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
    if (elements.resyncRecords) elements.resyncRecords.disabled = true;
  },
  onSyncEnd: () => {
    if (elements.resyncRecords) {
      const hasPending = loadRecords().some((record) => record.cloudStatus !== "synced");
      elements.resyncRecords.disabled = !hasPending;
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
  elements.exportRecords.disabled = records.length === 0;
  const hasPending = records.some((record) => record.cloudStatus !== "synced");
  if (elements.resyncRecords) elements.resyncRecords.disabled = pendingSync.isSyncing() || !hasPending;

  if (records.length === 0) {
    elements.recordsStatus.textContent = "完成一局後會在這裡留下最近成績。";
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
    summary.textContent = `${getLevelLabel(record.level)}，${getOperationsLabel(record.operations)}，${record.score} 分，正確率 ${record.accuracy}%${dailyText}${getCloudStatusText(record)}`;
    finishedAt.dateTime = record.finishedAt;
    finishedAt.textContent = formatDateTimeTw(record.finishedAt);

    item.append(identity, summary, finishedAt);
    fragment.append(item);
  }

  elements.recordsList.append(fragment);
}

function getCloudStatusText(record) {
  if (record.cloudStatus === "synced") return "，已同步";
  if (record.cloudStatus === "failed") return "，待同步";
  return "";
}

function exportRecords() {
  const records = loadRecords();
  if (records.length === 0) return;
  downloadCsvFile(`整數對戰成績-${formatLocalDateKey()}.csv`, recordsToCsv(records));
}

function getLevelLabel(level) {
  return {
    easy: "簡單",
    normal: "普通",
    boss: "魔王",
  }[level] ?? level;
}

function getOperationsLabel(operations) {
  return String(operations)
    .split("+")
    .map((operation) => ({
      add: "加法",
      subtract: "減法",
      multiply: "乘法",
    }[operation] ?? operation))
    .join("、");
}

const handleKeydown = createGameKeydownHandler({
  getState: () => ({
    canAnswer: !isPaused && !state.isOver,
    canStart: state.isOver,
    canNext: false,
  }),
  onStart: () => startNewGame({ daily: false }),
  onChoice: (index) => {
    const button = elements.answerButtons[index];
    if (button && !button.disabled) button.click();
  },
});

sound.bindToggleButton(elements.soundToggle);
initPwaUpdates("../../sw.js");

renderRecords();
bindPendingSyncLifecycle({ coordinator: pendingSync, target: window, autoStart: true });
