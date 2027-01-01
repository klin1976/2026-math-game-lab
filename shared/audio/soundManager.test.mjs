import assert from "node:assert/strict";
import test from "node:test";
import {
  SOUND_STORAGE_KEY,
  createSoundManager,
  resolveAnswerSoundEvent,
} from "./soundManager.mjs";

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
  };
}

function createFakeAudioContext() {
  const played = [];
  let resumed = 0;
  class FakeAudioContext {
    constructor() {
      this.currentTime = 0;
      this.state = "suspended";
      this.destination = {};
    }
    resume() {
      resumed += 1;
      this.state = "running";
      return Promise.resolve();
    }
    createOscillator() {
      const osc = {
        type: "sine",
        frequency: { setValueAtTime(freq, time) { osc.freq = freq; osc.startAt = time; } },
        connect() {},
        start() {},
        stop(end) { played.push({ freq: osc.freq, type: osc.type, startAt: osc.startAt, stopAt: end }); },
      };
      return osc;
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      };
    }
  }
  return {
    FakeAudioContext,
    getPlayed: () => played,
    getResumed: () => resumed,
  };
}

test("音效事件選擇：答錯播放 wrong，連勝達門檻時優先播放 streak 不疊音", () => {
  assert.equal(resolveAnswerSoundEvent({ correct: false, streak: 0 }), "wrong");
  assert.equal(resolveAnswerSoundEvent({ correct: false, streak: 5 }), "wrong");
  assert.equal(resolveAnswerSoundEvent({ correct: true, streak: 1 }), "correct");
  assert.equal(resolveAnswerSoundEvent({ correct: true, streak: 2 }), "correct");
  assert.equal(resolveAnswerSoundEvent({ correct: true, streak: 3 }), "streak");
  assert.equal(resolveAnswerSoundEvent({ correct: true, streak: 7 }), "streak");
});

test("音效開關預設開啟並寫入共用 localStorage key，重新建立會保留狀態", () => {
  const storage = createMemoryStorage();
  const { FakeAudioContext } = createFakeAudioContext();

  const manager1 = createSoundManager({ storage, AudioContextClass: FakeAudioContext });
  assert.equal(manager1.isEnabled(), true);

  manager1.setEnabled(false);
  assert.equal(storage.getItem(SOUND_STORAGE_KEY), "false");

  const manager2 = createSoundManager({ storage, AudioContextClass: FakeAudioContext });
  assert.equal(manager2.isEnabled(), false);
  assert.equal(manager2.play("correct"), false);
});

test("無 AudioContext 或 AudioContext 建構失敗時靜默降級不 throw", () => {
  const storage = createMemoryStorage();
  const noCtxManager = createSoundManager({ storage, AudioContextClass: null });
  assert.doesNotThrow(() => noCtxManager.play("correct"));
  assert.equal(noCtxManager.play("correct"), false);

  const throwingCtx = class {
    constructor() {
      throw new Error("Audio blocked");
    }
  };
  const failManager = createSoundManager({ storage, AudioContextClass: throwingCtx });
  assert.doesNotThrow(() => failManager.playAnswer({ correct: true, streak: 3 }));
  assert.equal(failManager.playFinish(), false);
});

test("啟用時播放會建立並恢復 AudioContext，並依事件產生音符且不重複疊播", () => {
  const storage = createMemoryStorage();
  const { FakeAudioContext, getPlayed, getResumed } = createFakeAudioContext();
  const manager = createSoundManager({ storage, AudioContextClass: FakeAudioContext });

  assert.equal(manager.playAnswer({ correct: true, streak: 4 }), true);
  assert.ok(getResumed() >= 1);
  // streak 事件只有 3 個音符（不會疊加 correct 的 2 個音符）
  assert.equal(getPlayed().length, 3);
});
