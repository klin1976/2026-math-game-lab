import assert from "node:assert/strict";
import test from "node:test";

import {
  createGameKeydownHandler,
  resolveGameKeyAction,
} from "./keyboard.mjs";

test("1-4 僅在可作答時對應選項索引 0..3", () => {
  assert.deepEqual(resolveGameKeyAction({ key: "1", target: { tagName: "BODY" } }, { canAnswer: true }), { type: "choice", index: 0 });
  assert.deepEqual(resolveGameKeyAction({ key: "4", target: { tagName: "DIV" } }, { canAnswer: true }), { type: "choice", index: 3 });
  assert.equal(resolveGameKeyAction({ key: "1", target: { tagName: "BODY" } }, { canAnswer: false }), null);
  assert.equal(resolveGameKeyAction({ key: "5", target: { tagName: "BODY" } }, { canAnswer: true }), null);
});

test("輸入框、選單、組字中、修飾鍵與長按 repeat 均不攔截", () => {
  const canAll = { canAnswer: true, canNext: true, canStart: true };
  assert.equal(resolveGameKeyAction({ key: "1", target: { tagName: "INPUT" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "Enter", target: { tagName: "INPUT" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "2", target: { tagName: "SELECT" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "3", target: { tagName: "TEXTAREA" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "4", target: { tagName: "DIV", isContentEditable: true } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "1", isComposing: true, target: { tagName: "BODY" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "1", keyCode: 229, target: { tagName: "BODY" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "1", repeat: true, target: { tagName: "BODY" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "1", ctrlKey: true, target: { tagName: "BODY" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "1", metaKey: true, target: { tagName: "BODY" } }, canAll), null);
  assert.equal(resolveGameKeyAction({ key: "1", altKey: true, target: { tagName: "BODY" } }, canAll), null);
});

test("Enter 優先下一題其次開始，且在 button/a 上不攔截以避免重複觸發", () => {
  assert.deepEqual(
    resolveGameKeyAction({ key: "Enter", target: { tagName: "BODY" } }, { canNext: true, canStart: true }),
    { type: "next" },
  );
  assert.deepEqual(
    resolveGameKeyAction({ key: "Enter", target: { tagName: "BODY" } }, { canNext: false, canStart: true }),
    { type: "start" },
  );
  assert.equal(
    resolveGameKeyAction({ key: "Enter", target: { tagName: "BUTTON" } }, { canNext: true, canStart: true }),
    null,
  );
  assert.equal(
    resolveGameKeyAction({ key: "Enter", target: { tagName: "A" } }, { canNext: true, canStart: true }),
    null,
  );
  assert.equal(
    resolveGameKeyAction({ key: "Escape", target: { tagName: "BODY" } }, { canAnswer: true, canNext: true, canStart: true }),
    null,
  );
});

test("createGameKeydownHandler 呼叫對應 callback 並 preventDefault", () => {
  const calls = [];
  let prevented = 0;
  const handler = createGameKeydownHandler({
    getState: () => ({ canAnswer: true, canNext: false, canStart: false }),
    onChoice: (index) => calls.push(["choice", index]),
    onNext: () => calls.push(["next"]),
    onStart: () => calls.push(["start"]),
  });

  const handled = handler({
    key: "2",
    target: { tagName: "BODY" },
    preventDefault: () => { prevented += 1; },
  });
  assert.equal(handled, true);
  assert.equal(prevented, 1);
  assert.deepEqual(calls, [["choice", 1]]);

  const ignored = handler({
    key: "Enter",
    target: { tagName: "BUTTON" },
    preventDefault: () => { prevented += 1; },
  });
  assert.equal(ignored, false);
  assert.equal(prevented, 1);
});
