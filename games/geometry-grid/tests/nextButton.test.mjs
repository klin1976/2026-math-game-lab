import test from "node:test";
import assert from "node:assert/strict";

function createMockElement(tagName, id = "") {
  const listeners = new Map();
  const children = [];
  const attrs = new Map();
  const classSet = new Set();
  const el = {
    tagName: tagName.toUpperCase(),
    id,
    textContent: "",
    value: "",
    disabled: false,
    hidden: false,
    className: "",
    dataset: {},
    style: {},
    children,
    classList: {
      add: (cls) => classSet.add(cls),
      contains: (cls) => classSet.has(cls),
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k),
    addEventListener: (type, fn) => {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    click: () => {
      if (el.disabled) return;
      for (const fn of listeners.get("click") ?? []) fn({ target: el });
    },
    focus: () => {},
    replaceChildren: (...nodes) => {
      children.length = 0;
      children.push(...nodes);
    },
    append: (...nodes) => {
      children.push(...nodes);
    },
    querySelectorAll: (sel) => (sel === "button" ? children.filter((c) => c.tagName === "BUTTON") : []),
    querySelector: (sel) => {
      const match = sel.match(/data-key-index="(\d+)"/);
      if (match) return children.find((c) => c.dataset.keyIndex === match[1]) ?? null;
      return null;
    },
  };
  return el;
}

async function mountApp(caseId, { startTimerId = 1 } = {}) {
  const byId = new Map();
  for (const id of [
    "grid", "score", "accuracy", "classCodeInput", "seatNumberInput", "topicSelect",
    "startButton", "roundLabel", "topicLabel", "questionText", "choices", "feedback",
    "nextButton", "reviewPanel", "reviewList", "recordsList", "recordsStatus",
    "resyncButton", "exportRecordsButton",
  ]) {
    byId.set(`#${id}`, createMockElement("div", id));
  }
  byId.get("#topicSelect").value = "all";

  let nextTimerId = startTimerId;
  const timers = new Map();
  const clearedTimerIds = [];
  const storageData = new Map();

  globalThis.HTMLInputElement = class {};
  globalThis.HTMLSelectElement = class {};
  globalThis.localStorage = {
    getItem: (key) => (storageData.has(key) ? storageData.get(key) : null),
    setItem: (key, value) => storageData.set(key, String(value)),
  };
  globalThis.document = {
    querySelector: (sel) => byId.get(sel) ?? null,
    createElement: (tag) => createMockElement(tag),
    createElementNS: (_ns, tag) => createMockElement(tag),
    createDocumentFragment: () => createMockElement("fragment"),
    addEventListener: () => {},
  };
  globalThis.window = {
    setTimeout: (fn, ms) => {
      const id = nextTimerId++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout: (id) => {
      clearedTimerIds.push(id);
      timers.delete(id);
    },
    addEventListener: () => {},
  };

  const mod = await import(`../src/app.mjs?case=${caseId}`);

  const el = (id) => byId.get(`#${id}`);
  return {
    el,
    timers,
    clearedTimerIds,
    autoAdvanceMs: mod.AUTO_ADVANCE_MS,
    settleDelayMs: mod.SETTLE_DELAY_MS,
    startGame() {
      el("classCodeInput").value = "QA261230";
      el("seatNumberInput").value = "98";
      el("startButton").click();
    },
    answerCurrent(choiceIndex = 0) {
      el("choices").children[choiceIndex].click();
    },
    flushNextTimer() {
      const entry = [...timers.entries()][0];
      assert.ok(entry, "預期應有待執行的自動跳題計時器");
      const [id, timer] = entry;
      timers.delete(id);
      timer.fn();
    },
  };
}

test("幾何方格下一題按鈕：常數為 2500ms，未到 2500ms 不跳題", async () => {
  let now = 0;
  const scheduled = [];
  const app = await mountApp("constant-and-timing");
  assert.equal(app.autoAdvanceMs, 2500);

  app.startGame();
  app.answerCurrent(0);
  assert.equal(app.el("nextButton").disabled, false);
  assert.equal(app.timers.size, 1);

  const [timerId, timer] = [...app.timers.entries()][0];
  scheduled.push({ id: timerId, dueAt: now + timer.ms, fn: timer.fn });
  assert.equal(timer.ms, 2500);

  // 模擬時間前進至 2499ms：尚不應觸發跳題
  now = 2499;
  for (const job of scheduled.filter((item) => item.dueAt <= now)) {
    app.timers.delete(job.id);
    job.fn();
  }
  assert.equal(app.el("roundLabel").textContent, "第 1 / 10 題");

  // 模擬時間前進至 2500ms：觸發自動跳題
  now = 2500;
  for (const job of scheduled.filter((item) => item.dueAt <= now)) {
    app.timers.delete(job.id);
    job.fn();
  }
  assert.equal(app.el("roundLabel").textContent, "第 2 / 10 題");
  assert.equal(app.el("nextButton").disabled, true);
});

test("幾何方格下一題按鈕：初始與作答前停用，作答後啟用且可手動換題並取消舊計時器", async () => {
  const app = await mountApp("manual-next", { startTimerId: 0 });

  assert.equal(app.el("nextButton").disabled, true);

  app.startGame();
  assert.equal(app.el("roundLabel").textContent, "第 1 / 10 題");
  assert.equal(app.el("nextButton").disabled, true);

  app.answerCurrent(0);
  assert.equal(app.el("nextButton").disabled, false);
  assert.equal(app.timers.size, 1);

  const staleTimerCallback = app.timers.get(0).fn;
  assert.equal(app.timers.get(0).ms, 2500);

  app.el("nextButton").click();
  assert.equal(app.el("roundLabel").textContent, "第 2 / 10 題");
  assert.equal(app.el("nextButton").disabled, true);
  assert.equal(app.timers.size, 0);
  assert.deepEqual(app.clearedTimerIds, [0]);

  // 即使舊計時器回呼被意外觸發，也不應再次跳題
  staleTimerCallback();
  assert.equal(app.el("roundLabel").textContent, "第 2 / 10 題");
});

test("幾何方格下一題按鈕：連續點擊只會跳一題", async () => {
  const app = await mountApp("double-click-guard");
  app.startGame();
  app.answerCurrent(0);
  assert.equal(app.el("roundLabel").textContent, "第 1 / 10 題");

  // 連續觸發三次點擊事件，僅第一次生效
  app.el("nextButton").click();
  app.el("nextButton").click();
  app.el("nextButton").click();

  assert.equal(app.el("roundLabel").textContent, "第 2 / 10 題");
  assert.equal(app.el("nextButton").disabled, true);
  assert.equal(app.timers.size, 0);
});

test("幾何方格下一題按鈕：自動跳題仍可用，第 10 題維持停用並進入結算", async () => {
  const app = await mountApp("auto-advance-and-final");
  app.startGame();

  for (let round = 1; round <= 9; round += 1) {
    assert.equal(app.el("roundLabel").textContent, `第 ${round} / 10 題`);
    assert.equal(app.el("nextButton").disabled, true);
    app.answerCurrent(0);
    assert.equal(app.el("nextButton").disabled, false);
    app.flushNextTimer();
  }

  // 第 10 題作答後，下一題按鈕應維持停用，結算計時維持 1100ms
  assert.equal(app.settleDelayMs, 1100);
  assert.equal(app.el("roundLabel").textContent, "第 10 / 10 題");
  assert.equal(app.el("nextButton").disabled, true);
  app.answerCurrent(0);
  assert.equal(app.el("nextButton").disabled, true);
  assert.equal(app.timers.size, 1);

  const [finalTimerId, finalTimer] = [...app.timers.entries()][0];
  assert.equal(finalTimer.ms, 1100);

  let now = 0;
  const scheduled = [{ id: finalTimerId, dueAt: now + finalTimer.ms, fn: finalTimer.fn }];

  // 模擬時間前進至 1099ms：尚不應結算，按鈕維持停用
  now = 1099;
  for (const job of scheduled.filter((item) => item.dueAt <= now)) {
    app.timers.delete(job.id);
    job.fn();
  }
  assert.equal(app.el("roundLabel").textContent, "第 10 / 10 題");
  assert.doesNotMatch(app.el("questionText").textContent, /^你得到 \d+ 分/);
  assert.equal(app.el("nextButton").disabled, true);

  // 模擬時間前進至 1100ms：觸發結算，按鈕維持停用
  now = 1100;
  for (const job of scheduled.filter((item) => item.dueAt <= now)) {
    app.timers.delete(job.id);
    job.fn();
  }
  assert.match(app.el("questionText").textContent, /^你得到 \d+ 分，答對 \d+ \/ 10 題。$/);
  assert.equal(app.el("nextButton").disabled, true);
});
