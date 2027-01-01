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

  await import(`../src/app.mjs?case=${caseId}`);

  const el = (id) => byId.get(`#${id}`);
  return {
    el,
    timers,
    clearedTimerIds,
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
  assert.equal(app.timers.get(0).ms, 1100);

  app.el("nextButton").click();
  assert.equal(app.el("roundLabel").textContent, "第 2 / 10 題");
  assert.equal(app.el("nextButton").disabled, true);
  assert.equal(app.timers.size, 0);
  assert.deepEqual(app.clearedTimerIds, [0]);

  // 即使舊計時器回呼被意外觸發，也不應再次跳題
  staleTimerCallback();
  assert.equal(app.el("roundLabel").textContent, "第 2 / 10 題");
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

  // 第 10 題作答後，下一題按鈕應維持停用，計時器觸發結算
  assert.equal(app.el("roundLabel").textContent, "第 10 / 10 題");
  assert.equal(app.el("nextButton").disabled, true);
  app.answerCurrent(0);
  assert.equal(app.el("nextButton").disabled, true);
  app.flushNextTimer();

  assert.match(app.el("questionText").textContent, /^你得到 \d+ 分，答對 \d+ \/ 10 題。$/);
  assert.equal(app.el("nextButton").disabled, true);
});
