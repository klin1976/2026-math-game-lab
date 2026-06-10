import {
  applyAnswer,
  createInitialState,
  getAccuracy,
  makeQuestion,
  sanitizeOperations,
  sanitizeTotalRounds,
} from "./integerBattleCore.mjs";

const elements = {
  shell: document.querySelector(".game-shell"),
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
};

let state = createInitialState(readSettings());
let currentQuestion = makeQuestion(state);
let isPaused = false;

render();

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

[...elements.levelInputs, ...elements.operationInputs, elements.roundCount].forEach((input) => {
  input.addEventListener("change", () => {
    elements.roundCountValue.textContent = sanitizeTotalRounds(elements.roundCount.value);
    startNewGame();
  });
});

function answerQuestion(selectedAnswer, button) {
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
  state = createInitialState(readSettings());
  currentQuestion = makeQuestion(state);
  isPaused = false;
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
