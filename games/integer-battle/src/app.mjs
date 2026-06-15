import {
  applyAnswer,
  createInitialState,
  getAccuracy,
  makeQuestion,
  sanitizeOperations,
  sanitizeTotalRounds,
} from "./integerBattleCore.mjs";
import { FirebaseNotConfiguredError } from "../../../shared/firebase/firebaseClient.mjs";
import { uploadGameResult } from "../../../shared/records/cloudRecords.mjs";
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
  pause: document.querySelector("#pause"),
  log: document.querySelector("#battle-log"),
  recordsList: document.querySelector("#records-list"),
  recordsStatus: document.querySelector("#records-status"),
  exportRecords: document.querySelector("#export-records"),
};

let state = createInitialState(readSettings());
let currentQuestion = makeQuestion(state);
let isPaused = false;
let hasSavedRecord = false;
let activeRoster = readRoster();

render();
renderRecords();
syncPendingRecords();

elements.answerButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (isPaused || state.isOver) return;
    answerQuestion(Number(button.textContent), button);
  });
});

elements.newGame.addEventListener("click", () => {
  startNewGame();
});

elements.pause.addEventListener("click", () => {
  isPaused = !isPaused;
  elements.shell.classList.toggle("is-paused", isPaused);
  elements.pause.setAttribute("aria-label", isPaused ? "繼續" : "暫停");
  elements.pause.title = isPaused ? "繼續" : "暫停";
  elements.pause.querySelector("span").textContent = isPaused ? "▶" : "Ⅱ";
  updateAnswerAvailability();
});

elements.exportRecords.addEventListener("click", exportRecords);

[...elements.levelInputs, ...elements.operationInputs, elements.roundCount].forEach((input) => {
  input.addEventListener("change", () => {
    elements.roundCountValue.textContent = sanitizeTotalRounds(elements.roundCount.value);
    startNewGame();
  });
});

function answerQuestion(selectedAnswer, button) {
  if (state.answered === 0) {
    activeRoster = readRoster();
  }

  const wasCorrect = selectedAnswer === currentQuestion.answer;
  state = applyAnswer(state, currentQuestion, selectedAnswer);

  button.classList.add(wasCorrect ? "correct" : "wrong");
  elements.feedback.classList.toggle("bad", !wasCorrect);
  elements.feedback.textContent = wasCorrect ? "命中！" : `正確答案是 ${currentQuestion.answer}`;
  appendLog(wasCorrect, selectedAnswer);
  renderStats();
  updateAnswerAvailability(true);

  window.setTimeout(() => {
    elements.answerButtons.forEach((answerButton) => {
      answerButton.classList.remove("correct", "wrong");
    });

    if (state.isOver) {
      renderGameOver();
      return;
    }

    currentQuestion = makeQuestion(state);
    renderQuestion();
    updateAnswerAvailability();
  }, 520);
}

function startNewGame() {
  activeRoster = readRoster();
  state = createInitialState(readSettings());
  currentQuestion = makeQuestion(state);
  isPaused = false;
  hasSavedRecord = false;
  elements.shell.classList.remove("is-paused");
  elements.pause.setAttribute("aria-label", "暫停");
  elements.pause.title = "暫停";
  elements.pause.querySelector("span").textContent = "Ⅱ";
  elements.feedback.classList.remove("bad");
  elements.feedback.textContent = "準備開始";
  elements.log.replaceChildren();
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
  const classCode = elements.classCode.value.trim();
  const seatNumber = elements.seatNumber.value.trim();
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
    elements.answerButtons[index].textContent = choice;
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

function renderGameOver() {
  const won = state.result === "victory";
  elements.feedback.classList.toggle("bad", !won);
  elements.feedback.textContent = won ? "勝利！" : "挑戰失敗";
  elements.question.textContent = `${state.correct} / ${state.answered}`;
  elements.combo.textContent = `正確率 ${getAccuracy(state)}%`;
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
  elements.exportRecords.disabled = records.length === 0;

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
    summary.textContent = `${getLevelLabel(record.level)}，${getOperationsLabel(record.operations)}，${record.score} 分，正確率 ${record.accuracy}%${getCloudStatusText(record)}`;
    finishedAt.dateTime = record.finishedAt;
    finishedAt.textContent = formatDateTime(record.finishedAt);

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

  const csv = recordsToCsv(records);
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `整數對戰成績-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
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

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-Hant", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
