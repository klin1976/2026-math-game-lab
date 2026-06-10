import { generateQuestion, isCorrectAnswer } from "./fractionCore.mjs";

const scoreEl = document.querySelector("#score");
const streakEl = document.querySelector("#streak");
const timeLeftEl = document.querySelector("#timeLeft");
const modeSelect = document.querySelector("#modeSelect");
const startButton = document.querySelector("#startButton");
const resetButton = document.querySelector("#resetButton");
const runner = document.querySelector("#runner");
const questionType = document.querySelector("#questionType");
const questionText = document.querySelector("#questionText");
const answersEl = document.querySelector("#answers");
const feedbackEl = document.querySelector("#feedback");
const explanationEl = document.querySelector("#explanation");

const ROUND_SECONDS = 60;
const MAX_PROGRESS = 9;

let score = 0;
let streak = 0;
let progress = 0;
let timeLeft = ROUND_SECONDS;
let timerId = null;
let currentQuestion = null;
let playing = false;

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
  playing = false;
  stopTimer();
  startButton.disabled = false;
  modeSelect.disabled = false;
  questionType.textContent = "本回合結束";
  questionText.textContent = `你得到 ${score} 分，最高連勝 ${streak} 題。`;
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
  progress = 0;
  timeLeft = ROUND_SECONDS;
  currentQuestion = null;
  playing = false;
  startButton.disabled = false;
  modeSelect.disabled = false;
  questionType.textContent = "選擇題型後按開始";
  questionText.textContent = "準備好了嗎？";
  clearAnswers();
  setFeedback("選對答案，跑者就會往終點前進。");
  updateStats();
}

function startGame() {
  score = 0;
  streak = 0;
  progress = 0;
  timeLeft = ROUND_SECONDS;
  playing = true;
  startButton.disabled = true;
  modeSelect.disabled = true;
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

startButton.addEventListener("click", startGame);
resetButton.addEventListener("click", resetGame);
resetGame();
