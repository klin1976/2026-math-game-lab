import { generateQuestion, isCorrectAnswer } from "./fractionCore.mjs";
import { FirebaseNotConfiguredError } from "../../../shared/firebase/firebaseClient.mjs";
import { uploadGameResult } from "../../../shared/records/cloudRecords.mjs";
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
const resetButton = document.querySelector("#resetButton");
const runner = document.querySelector("#runner");
const questionType = document.querySelector("#questionType");
const questionText = document.querySelector("#questionText");
const answersEl = document.querySelector("#answers");
const feedbackEl = document.querySelector("#feedback");
const explanationEl = document.querySelector("#explanation");
const recordsList = document.querySelector("#recordsList");
const recordsStatus = document.querySelector("#recordsStatus");
const exportRecordsButton = document.querySelector("#exportRecordsButton");

const DEFAULT_ROUND_SECONDS = 60;
const MAX_PROGRESS = 9;

let score = 0;
let streak = 0;
let bestStreak = 0;
let progress = 0;
let timeLeft = DEFAULT_ROUND_SECONDS;
let timerId = null;
let currentQuestion = null;
let playing = false;
let roundSaved = false;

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

function endRound() {
  if (!playing && roundSaved) return;

  playing = false;
  updateRunnerMotion();
  stopTimer();
  setSettingsDisabled(false);
  saveRoundRecord();
  questionType.textContent = "本回合結束";
  questionText.textContent = `你得到 ${score} 分，最高連勝 ${bestStreak} 題。`;
  clearAnswers();
  setFeedback("按開始可以再跑一回合。", "換一種題型練習，看看能不能更快抵達終點。");
}

function renderQuestion() {
  currentQuestion = generateQuestion(modeSelect.value);
  questionType.textContent = currentQuestion.typeLabel;
  questionText.textContent = currentQuestion.prompt;
  clearAnswers();

  for (const option of currentQuestion.options) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    button.textContent = option.label;
    button.dataset.value = option.value;
    button.addEventListener("click", () => handleAnswer(button));
    answersEl.append(button);
  }
}

function handleAnswer(button) {
  if (!playing || !currentQuestion) return;

  const selectedValue = button.dataset.value;
  const correct = isCorrectAnswer(currentQuestion, selectedValue);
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
    setFeedback("答對了，往前衝！", currentQuestion.explanation);
  } else {
    streak = 0;
    progress = Math.max(0, progress - 1);
    button.classList.add("wrong");
    setFeedback(`再想一次，正確答案是 ${currentQuestion.answer}。`, currentQuestion.explanation);
  }

  updateStats();

  if (progress >= MAX_PROGRESS) {
    window.setTimeout(endRound, 650);
    return;
  }

  window.setTimeout(() => {
    if (playing) renderQuestion();
  }, 850);
}

function resetGame() {
  stopTimer();
  score = 0;
  streak = 0;
  bestStreak = 0;
  progress = 0;
  timeLeft = getSelectedRoundSeconds();
  currentQuestion = null;
  playing = false;
  roundSaved = false;
  updateRunnerMotion();
  setSettingsDisabled(false);
  questionType.textContent = "選擇題型後按開始";
  questionText.textContent = "準備好了嗎？";
  clearAnswers();
  setFeedback("選對答案，跑者就會往終點前進。");
  updateStats();
}

function startGame() {
  const classCode = classCodeInput.value.trim();
  const seatNumber = seatNumberInput.value.trim();

  if (!classCode || !seatNumber) {
    setFeedback("請先輸入班級代碼與座號。", "第一版只記錄班級代碼與座號，不記錄姓名。");
    (classCode ? seatNumberInput : classCodeInput).focus();
    return;
  }

  classCodeInput.value = classCode;
  seatNumberInput.value = seatNumber;
  score = 0;
  streak = 0;
  bestStreak = 0;
  progress = 0;
  timeLeft = getSelectedRoundSeconds();
  playing = true;
  roundSaved = false;
  updateRunnerMotion();
  setSettingsDisabled(true);
  setFeedback("比賽開始，選出正確答案！");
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
    mode: modeSelect.value,
    roundSeconds: getSelectedRoundSeconds(),
    score,
    bestStreak,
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
      return;
    }

    updateRecordCloudStatus(record, "failed");
    renderRecords();
    recordsStatus.textContent = "已保存在本機，雲端資料格式需要稍後檢查。";
  } catch (error) {
    updateRecordCloudStatus(record, "failed");
    renderRecords();
    recordsStatus.textContent = error instanceof FirebaseNotConfiguredError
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
  recordsList.replaceChildren();
  exportRecordsButton.disabled = records.length === 0;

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
    summary.textContent = `${getModeLabel(record.mode)}，${record.roundSeconds} 秒，${record.score} 分，最高連勝 ${record.bestStreak}${getCloudStatusText(record)}`;
    finishedAt.dateTime = record.finishedAt;
    finishedAt.textContent = formatDateTime(record.finishedAt);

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

  const csv = recordsToCsv(records);
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `分數跑者成績-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function getModeLabel(mode) {
  return [...modeSelect.options].find((option) => option.value === mode)?.textContent ?? mode;
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

startButton.addEventListener("click", startGame);
resetButton.addEventListener("click", resetGame);
roundSecondsSelect.addEventListener("change", () => {
  if (!playing) {
    timeLeft = getSelectedRoundSeconds();
    updateStats();
  }
});
exportRecordsButton.addEventListener("click", exportRecords);

renderRecords();
syncPendingRecords();
resetGame();
