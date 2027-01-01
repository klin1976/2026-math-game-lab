/**
 * Shared WebAudio synthesizer for classroom math games.
 * No external audio files required. Silently degrades when WebAudio or localStorage is unavailable.
 */

export const SOUND_STORAGE_KEY = "math-game-lab.soundEnabled";
export const STREAK_SOUND_THRESHOLD = 3;

const SOUND_EVENTS = new Set(["correct", "wrong", "streak", "finish"]);

/**
 * Pure event selection for answer feedback.
 * Streak sound takes priority over regular correct sound to avoid overlapping audio.
 */
export function resolveAnswerSoundEvent({ correct, streak = 0 } = {}) {
  if (!correct) return "wrong";
  return Number(streak) >= STREAK_SOUND_THRESHOLD ? "streak" : "correct";
}

function readSoundEnabled(storage) {
  if (!storage || typeof storage.getItem !== "function") return true;
  try {
    const raw = storage.getItem(SOUND_STORAGE_KEY);
    if (raw === null || raw === undefined || raw === "") return true;
    return raw !== "false" && raw !== "0";
  } catch {
    return true;
  }
}

function writeSoundEnabled(storage, enabled) {
  if (!storage || typeof storage.setItem !== "function") return;
  try {
    storage.setItem(SOUND_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function getDefaultAudioContextClass() {
  return globalThis.AudioContext || globalThis.webkitAudioContext || null;
}

function playToneSequence(ctx, notes) {
  const now = Number(ctx.currentTime) || 0;
  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type ?? "sine";
    osc.frequency.setValueAtTime(note.freq, now + note.start);

    const end = now + note.start + note.duration;
    gain.gain.setValueAtTime(0.0001, now + note.start);
    gain.gain.exponentialRampToValueAtTime(note.gain ?? 0.08, now + note.start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + note.start);
    osc.stop(end + 0.02);
  }
}

const EVENT_TONES = Object.freeze({
  correct: [
    { freq: 523.25, start: 0, duration: 0.09, type: "sine", gain: 0.07 },
    { freq: 659.25, start: 0.08, duration: 0.14, type: "sine", gain: 0.08 },
  ],
  wrong: [
    { freq: 240, start: 0, duration: 0.12, type: "triangle", gain: 0.08 },
    { freq: 190, start: 0.1, duration: 0.18, type: "triangle", gain: 0.07 },
  ],
  streak: [
    { freq: 523.25, start: 0, duration: 0.08, type: "triangle", gain: 0.07 },
    { freq: 659.25, start: 0.07, duration: 0.08, type: "triangle", gain: 0.08 },
    { freq: 783.99, start: 0.14, duration: 0.18, type: "triangle", gain: 0.09 },
  ],
  finish: [
    { freq: 523.25, start: 0, duration: 0.1, type: "sine", gain: 0.08 },
    { freq: 659.25, start: 0.1, duration: 0.1, type: "sine", gain: 0.08 },
    { freq: 783.99, start: 0.2, duration: 0.1, type: "sine", gain: 0.08 },
    { freq: 1046.5, start: 0.3, duration: 0.26, type: "sine", gain: 0.09 },
  ],
});

export function createSoundManager({
  storage = globalThis.localStorage,
  AudioContextClass = getDefaultAudioContextClass(),
} = {}) {
  let enabled = readSoundEnabled(storage);
  let audioCtx = null;

  function ensureContext() {
    if (audioCtx) {
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        try {
          const maybePromise = audioCtx.resume();
          if (maybePromise && typeof maybePromise.catch === "function") {
            maybePromise.catch(() => {});
          }
        } catch {
          // Ignore resume errors
        }
      }
      return audioCtx;
    }

    if (typeof AudioContextClass !== "function") return null;
    try {
      audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        const maybePromise = audioCtx.resume();
        if (maybePromise && typeof maybePromise.catch === "function") {
          maybePromise.catch(() => {});
        }
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function isEnabled() {
    return enabled;
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    writeSoundEnabled(storage, enabled);
    if (enabled) ensureContext();
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function play(eventName) {
    if (!enabled || !SOUND_EVENTS.has(eventName)) return false;
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      playToneSequence(ctx, EVENT_TONES[eventName]);
      return true;
    } catch {
      return false;
    }
  }

  function playAnswer({ correct, streak = 0 } = {}) {
    return play(resolveAnswerSoundEvent({ correct, streak }));
  }

  function playFinish() {
    return play("finish");
  }

  function bindToggleButton(button) {
    if (!button) return () => {};
    const updateLabel = () => {
      button.setAttribute("aria-pressed", enabled ? "true" : "false");
      button.textContent = enabled ? "音效：開" : "音效：關";
    };
    const handleClick = () => {
      toggle();
      updateLabel();
    };
    updateLabel();
    button.addEventListener("click", handleClick);
    return () => button.removeEventListener("click", handleClick);
  }

  return {
    isEnabled,
    setEnabled,
    toggle,
    play,
    playAnswer,
    playFinish,
    bindToggleButton,
  };
}

let sharedSoundManager = null;

export function getSharedSoundManager() {
  if (!sharedSoundManager) {
    sharedSoundManager = createSoundManager();
  }
  return sharedSoundManager;
}
