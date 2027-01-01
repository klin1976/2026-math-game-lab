import assert from "node:assert/strict";
import test from "node:test";
import {
  createUpdatePromptState,
  dismissCurrentUpdate,
  isUpdateAvailable,
  markReloaded,
  markUpdateAccepted,
  registerWaitingWorker,
  setPromptSuppressed,
  shouldReloadOnControllerChange,
  shouldShowUpdatePrompt,
} from "./updatePolicy.mjs";

test("首次安裝（無 controller）不視為新版更新", () => {
  assert.equal(isUpdateAvailable({ hasController: false, waitingWorker: {} }), false);
  const state = registerWaitingWorker(createUpdatePromptState(), { scriptURL: "/sw.js" }, { hasController: false });
  assert.equal(shouldShowUpdatePrompt(state), false);
  assert.equal(state.waitingWorker, null);
});

test("已有 controller 且出現 waiting worker 時顯示提示", () => {
  const worker = { scriptURL: "/sw.js?v=2", postMessage() {} };
  const state = registerWaitingWorker(createUpdatePromptState(), worker, {
    hasController: true,
    versionId: "v2",
  });
  assert.equal(isUpdateAvailable({ hasController: true, waitingWorker: worker }), true);
  assert.equal(shouldShowUpdatePrompt(state), true);
});

test("關閉橫幅後同一版本不再重複提示，但新版出現時會再提示", () => {
  const workerV2 = { scriptURL: "/sw.js", postMessage() {} };
  let state = registerWaitingWorker(createUpdatePromptState(), workerV2, {
    hasController: true,
    versionId: "v2",
  });
  state = dismissCurrentUpdate(state);
  assert.equal(shouldShowUpdatePrompt(state), false);

  state = registerWaitingWorker(state, workerV2, {
    hasController: true,
    versionId: "v2",
  });
  assert.equal(shouldShowUpdatePrompt(state), false);

  const workerV3 = { scriptURL: "/sw.js", postMessage() {} };
  state = registerWaitingWorker(state, workerV3, {
    hasController: true,
    versionId: "v3",
  });
  assert.equal(shouldShowUpdatePrompt(state), true);
});

test("遊戲進行中暫緩提示，解除後恢復提示", () => {
  const worker = { scriptURL: "/sw.js", postMessage() {} };
  let state = registerWaitingWorker(createUpdatePromptState(), worker, {
    hasController: true,
    versionId: "v2",
  });
  state = setPromptSuppressed(state, true);
  assert.equal(shouldShowUpdatePrompt(state), false);

  state = setPromptSuppressed(state, false);
  assert.equal(shouldShowUpdatePrompt(state), true);
});

test("controllerchange 僅在使用者點擊更新後 reload 一次，避免迴圈與作答中打擾", () => {
  const worker = { scriptURL: "/sw.js", postMessage() {} };
  let state = registerWaitingWorker(createUpdatePromptState(), worker, {
    hasController: true,
    versionId: "v2",
  });

  // 未點擊更新不 reload
  assert.equal(shouldReloadOnControllerChange(state), false);

  // 作答中非使用者觸發不 reload
  state = setPromptSuppressed(state, true);
  assert.equal(shouldReloadOnControllerChange(state), false);

  // 使用者點擊更新後允許 reload 一次
  state = setPromptSuppressed(state, false);
  state = markUpdateAccepted(state);
  assert.equal(shouldShowUpdatePrompt(state), false);
  assert.equal(shouldReloadOnControllerChange(state), true);

  state = markReloaded(state);
  assert.equal(shouldReloadOnControllerChange(state), false);
  assert.equal(shouldReloadOnControllerChange(state, { userInitiated: true }), false);
});
