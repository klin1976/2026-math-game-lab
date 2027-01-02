import { generateQuestion, isCorrectAnswer } from "./fractionCore.mjs";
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

const scoreEl = document.querySelector("#score");
const streakEl = document.querySelector("#streak");
const timeLeftEl = document.querySelector("#timeLeft");
const classCodeInput = document.querySelector("#classCodeInput");
const seatNumberInput = document.querySelector("#seatNumberInput");
const modeSelect = document.querySelector("#modeSelect");
const roundSecondsSelect = document.querySelector("#roundSecondsSelect");
const startButton = document.querySelector("#startButton");
const dailyButton = document.querySelector("#dailyButton");
const resetButton = document.querySelector("#resetButton");
const soundToggle = document.querySelector("#soundToggle");
const sound = getSharedSoundManager();
const runner = document.querySelector("#runner");
const questionType = document.querySelector("#questionType");
const questionText = document.querySelector("#questionText");
const answersEl = document.querySelector("#answers");
const feedbackEl = document.querySelector("#feedback");
const explanationEl = document.querySelector("#explanation");
const reviewPanel = document.querySelector("#reviewPanel");
const reviewList = document.querySelector("#reviewList");
const recordsList = document.querySelector("#recordsList");
const recordsStatus = document.querySelector("#recordsStatus");
const resyncButton = document.querySelector("#resyncButton");
const exportRecordsButton = document.querySelector("#exportRecordsButton");

const DEFAULT_ROUND_SECONDS = 60;
const MAX_PROGRESS = 9;

let score = 0;
let streak = 0;
let bestStreak = 0;
let progress = 0;
let timeLeft = DEFAULT_ROUND_SECONDS;
let timerId = null;
let pendingTimeoutId = null;
let currentQuestion = null;
let playing = false;
let roundSaved = false;
let wrongItems = [];
let answeredCount = 0;
let correctCount = 0;
let activeMode = "mixed";
let activeRoundSeconds = DEFAULT_ROUND_SECONDS;
let activeRng = Math.random;
let activeChallengeMode = null;
let activeDailyDate = null;

function clearPendingTimeout() {
  if (pendingTimeoutId) {
    window.clearTimeout(pendingTimeoutId);
    pendingTimeoutId = null;
  }
}

function updateStats() {
  scoreEl.textContent = score;
  streakEl.textContent = streak;
  timeLeftEl.textContent = timeLeft;
  runner.style.setProperty("--runner-x", `${Math.min(progress, MAX_PROGRESS) * 9.2}%`);
}

function setFeedback(message, explanation = "") {
  feedbackEl.textContent = message;
  explanationEl.textContent = explanation;
}

function clearAnswers() {
  answersEl.replaceChildren();
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function renderReview() {
  if (!reviewPanel || !reviewList) return;
  reviewList.replaceChildren();
  if (wrongItems.length === 0) {
    reviewPanel.hidden = true;
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const item of wrongItems) {
    const li = document.createElement("li");
    const title = document.createElement("strong");
    const detail = document.createElement("span");
    title.textContent = `${item.prompt}（你選：${item.selected}，正解：${item.answer}）`;
    detail.textContent = item.explanation;
    li.append(title, detail);
    fragment.append(li);
  }
  reviewList.append(fragment);
  reviewPanel.hidden = false;
}

function endRound() {
  if (!playing && roundSaved) return;

  clearPendingTimeout();
  playing = false;
  setUpdatePromptSuppressed(false);
  updateRunnerMotion();
  stopTimer();
  setSettingsDisabled(false);
  saveRoundRecord();
  renderReview();
  sound.playFinish();
  questionType.textContent = "本回合結束";
  questionText.textContent = `你得到 ${score} 分，答對 ${correctCount} / ${answeredCount} 題，正確率 ${getAccuracy()}%，最高連勝 ${bestStreak} 題。`;
  clearAnswers();
  setFeedback("按開始可以再跑一回合。", "換一種題型練習，看看能不能更快抵達終點。");
}

function renderQuestion() {
  currentQuestion = generateQuestion(activeMode, activeRng);
  questionType.textContent = activeChallengeMode === "daily"
    ? `每日挑戰（${activeDailyDate}）｜${currentQuestion.typeLabel}`
    : currentQuestion.typeLabel;
  questionText.textContent = currentQuestion.prompt;
  clearAnswers();

  currentQuestion.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    button.textContent = option.label;
    button.dataset.value = option.value;
    button.dataset.keyIndex = String(index + 1);
    button.setAttribute("aria-label", `選項 ${index + 1}：${option.label}`);
    button.addEventListener("click", () => handleAnswer(button));
    answersEl.append(button);
  });
}

function handleAnswer(button) {
  if (!playing || !currentQuestion) return;

  const selectedValue = button.dataset.value;
  const correct = isCorrectAnswer(currentQuestion, selectedValue);
  answeredCount += 1;
  if (correct) correctCount += 1;
  const answerButtons = [...answersEl.querySelectorAll("button")];
  for (const answerButton of answerButtons) {
    answerButton.disabled = true;
    if (answerButton.dataset.value === currentQuestion.answer) {
      answerButton.classList.add("correct");
    }
  }

  if (correct) {
    score += 10 + streak * 2;
    streak += 1;
    bestStreak = Math.max(bestStreak, streak);
    progress += 1;
    button.classList.add("correct");
    setFeedback("✓ 答對了，往前衝！", currentQuestion.explanation);
    sound.playAnswer({ correct: true, streak });
  } else {
    streak = 0;
    progress = Math.max(0, progress - 1);
    button.classList.add("wrong");
    wrongItems.push({
      prompt: currentQuestion.prompt,
      selected: selectedValue,
      answer: currentQuestion.answer,
      explanation: currentQuestion.explanation,
    });
    setFeedback(`✕ 再想一次，正確答案是 ${currentQuestion.answer}。`, currentQuestion.explanation);
    sound.playAnswer({ correct: false, streak: 0 });
  }

  updateStats();
  clearPendingTimeout();

  if (progress >= MAX_PROGRESS) {
    pendingTimeoutId = window.setTimeout(() => {
      pendingTimeoutId = null;
      endRound();
    }, 650);
    return;
  }

  pendingTimeoutId = window.setTimeout(() => {
    pendingTimeoutId = null;
    if (playing) renderQuestion();
  }, 850);
}

function resetGame() {
  clearPendingTimeout();
  stopTimer();
  score = 0;
  streak = 0;
  bestStreak = 0;
  progress = 0;
  wrongItems = [];
  answeredCount = 0;
  correctCount = 0;
  activeMode = modeSelect.value;
  activeRoundSeconds = getSelectedRoundSeconds();
  activeRng = Math.random;
  activeChallengeMode = null;
  activeDailyDate = null;
  timeLeft = activeRoundSeconds;
  currentQuestion = null;
  playing = false;
  setUpdatePromptSuppressed(false);
  roundSaved = false;
  if (reviewPanel) reviewPanel.hidden = true;
  updateRunnerMotion();
  setSettingsDisabled(false);
  questionType.textContent = "選擇題型後按開始";
  questionText.textContent = "準備好了嗎？";
  clearAnswers();
  setFeedback("選對答案，跑者就會往終點前進。（支援鍵盤 1–4 選答、Enter 開始）");
  updateStats();
}

function startGame({ daily = false } = {}) {
  const classCode = normalizeClassCode(classCodeInput.value);
  const seatNumber = normalizeSeatNumber(seatNumberInput.value);

  if (!classCode || !seatNumber) {
    setFeedback("請先輸入班級代碼與座號。", "第一版只記錄班級代碼與座號，不記錄姓名。");
    (classCode ? seatNumberInput : classCodeInput).focus();
    return;
  }

  classCodeInput.value = classCode;
  seatNumberInput.value = seatNumber;
  saveLastClassCode(classCode);
  clearPendingTimeout();
  if (daily) {
    const settings = DAILY_SETTINGS["fraction-runner"];
    const dailySession = createDailyRng({ gameId: "fraction-runner" });
    activeMode = settings.mode;
    activeRoundSeconds = settings.roundSeconds;
    activeRng = dailySession.rng;
    activeChallengeMode = "daily";
    activeDailyDate = dailySession.dailyDate;
    modeSelect.value = settings.mode;
    roundSecondsSelect.value = String(settings.roundSeconds);
  } else {
    activeMode = modeSelect.value;
    activeRoundSeconds = getSelectedRoundSeconds();
    activeRng = Math.random;
    activeChallengeMode = null;
    activeDailyDate = null;
  }
  score = 0;
  streak = 0;
  bestStreak = 0;
  progress = 0;
  wrongItems = [];
  answeredCount = 0;
  correctCount = 0;
  timeLeft = activeRoundSeconds;
  playing = true;
  setUpdatePromptSuppressed(true);
  roundSaved = false;
  if (reviewPanel) reviewPanel.hidden = true;
  updateRunnerMotion();
  setSettingsDisabled(true);
  setFeedback(
    daily ? `每日挑戰開始（${activeDailyDate}），固定綜合練習 ${activeRoundSeconds} 秒！` : "比賽開始，選出正確答案！",
  );
  updateStats();
  renderQuestion();

  stopTimer();
  timerId = window.setInterval(() => {
    timeLeft -= 1;
    updateStats();
    if (timeLeft <= 0) {
      endRound();
    }
  }, 1000);
}

function updateRunnerMotion() {
  runner.classList.toggle("is-running", playing);
}

function setSettingsDisabled(disabled) {
  startButton.disabled = disabled;
  if (dailyButton) dailyButton.disabled = disabled;
  classCodeInput.disabled = disabled;
  seatNumberInput.disabled = disabled;
  modeSelect.disabled = disabled;
  roundSecondsSelect.disabled = disabled;
}

function getSelectedRoundSeconds() {
  const seconds = Number(roundSecondsSelect.value);
  return [30, 60, 90].includes(seconds) ? seconds : DEFAULT_ROUND_SECONDS;
}

function saveRoundRecord() {
  if (roundSaved) return;

  const record = createRecord({
    classCode: classCodeInput.value,
    seatNumber: seatNumberInput.value,
    mode: activeMode,
    roundSeconds: activeRoundSeconds,
    score,
    bestStreak,
    correct: correctCount,
    answered: answeredCount,
    ...(activeChallengeMode === "daily" ? { challengeMode: "daily", dailyDate: activeDailyDate } : {}),
  });

  if (!record) return;

  try {
    saveRecord(record);
    roundSaved = true;
    renderRecords();
    syncCloudRecord(record);
  } catch {
    recordsStatus.textContent = "本機瀏覽器暫時無法儲存紀錄。";
  }
}

async function syncCloudRecord(record) {
  try {
    const result = await uploadGameResult(record);
    if (result.ok) {
      updateRecordCloudStatus(record, "synced", result.id);
      renderRecords();
      recordsStatus.textContent = "已同步到教師雲端紀錄。";
      return true;
    }

    updateRecordCloudStatus(record, "failed");
    renderRecords();
    recordsStatus.textContent = "已保存在本機，雲端資料格式需要稍後檢查。";
    return false;
  } catch (error) {
    updateRecordCloudStatus(record, "failed");
    renderRecords();
    recordsStatus.textContent = error instanceof FirebaseNotConfiguredError
      ? "已保存在本機；Firebase 設定完成後可同步到教師雲端紀錄。"
      : "已保存在本機，雲端暫時無法同步。";
    return false;
  }
}

const pendingSync = createPendingSyncCoordinator({
  loadRecords,
  syncRecord: syncCloudRecord,
  onSyncStart: () => {
    if (resyncButton) resyncButton.disabled = true;
  },
  onSyncEnd: () => {
    if (resyncButton) {
      const hasPending = loadRecords().some((record) => record.cloudStatus !== "synced");
      resyncButton.disabled = !hasPending;
    }
  },
  onStatus: (message) => {
    recordsStatus.textContent = message;
  },
});

function syncPendingRecords(isManual = false) {
  return pendingSync.syncPending(isManual);
}

function renderRecords() {
  const records = loadRecords();
  recordsList.replaceChildren();
  exportRecordsButton.disabled = records.length === 0;
  const hasPending = records.some((record) => record.cloudStatus !== "synced");
  if (resyncButton) resyncButton.disabled = pendingSync.isSyncing() || !hasPending;

  if (records.length === 0) {
    recordsStatus.textContent = "完成一回合後會在這裡留下紀錄。";
    return;
  }

  recordsStatus.textContent = `已保留最近 ${records.length} 筆紀錄。`;
  const fragment = document.createDocumentFragment();

  for (const record of records) {
    const item = document.createElement("li");
    const identity = document.createElement("strong");
    const summary = document.createElement("span");
    const finishedAt = document.createElement("time");

    identity.textContent = `${record.classCode}｜${record.seatNumber} 號`;
    const accuracyText = record.answered > 0 ? `，答對 ${record.correct} / ${record.answered} 題，正確率 ${record.accuracy}%` : "";
    const dailyText = record.challengeMode === "daily" && record.dailyDate ? `，每日挑戰（${record.dailyDate}）` : "";
    summary.textContent = `${getModeLabel(record.mode)}，${record.roundSeconds} 秒，${record.score} 分${accuracyText}，最高連勝 ${record.bestStreak}${dailyText}${getCloudStatusText(record)}`;
    finishedAt.dateTime = record.finishedAt;
    finishedAt.textContent = formatDateTimeTw(record.finishedAt);

    item.append(identity, summary, finishedAt);
    fragment.append(item);
  }

  recordsList.append(fragment);
}

function getCloudStatusText(record) {
  if (record.cloudStatus === "synced") return "，已同步";
  if (record.cloudStatus === "failed") return "，待同步";
  return "";
}

function exportRecords() {
  const records = loadRecords();
  if (records.length === 0) return;
  downloadCsvFile(`分數跑者成績-${formatLocalDateKey()}.csv`, recordsToCsv(records));
}

function getAccuracy() {
  if (!answeredCount) return 0;
  return Math.round((correctCount / answeredCount) * 100);
}

function getModeLabel(mode) {
  return [...modeSelect.options].find((option) => option.value === mode)?.textContent ?? mode;
}

const handleKeydown = createGameKeydownHandler({
  getState: () => ({
    canAnswer: playing && Boolean(currentQuestion),
    canStart: !playing,
    canNext: false,
  }),
  onStart: () => startGame({ daily: false }),
  onChoice: (index) => {
    const button = answersEl.querySelector(`button[data-key-index="${index + 1}"]`);
    if (button && !button.disabled) button.click();
  },
});

sound.bindToggleButton(soundToggle);
startButton.addEventListener("click", () => startGame({ daily: false }));
if (dailyButton) dailyButton.addEventListener("click", () => startGame({ daily: true }));
resetButton.addEventListener("click", resetGame);
roundSecondsSelect.addEventListener("change", () => {
  if (!playing) {
    timeLeft = getSelectedRoundSeconds();
    updateStats();
  }
});
if (resyncButton) resyncButton.addEventListener("click", () => syncPendingRecords(true));
exportRecordsButton.addEventListener("click", exportRecords);
document.addEventListener("keydown", handleKeydown);

const prefilledClass = readPrefilledClassCode();
if (prefilledClass) classCodeInput.value = prefilledClass;

renderRecords();
bindPendingSyncLifecycle({ coordinator: pendingSync, target: window, autoStart: true });
resetGame();

initPwaUpdates("../../sw.js");
