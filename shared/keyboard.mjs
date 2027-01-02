/**
 * Shared accessible keyboard handling for math games.
 * - Keys 1-4 select answer choices (0-based index 0..3) only when answerable.
 * - Enter starts a game or advances to the next round, without double-firing on native buttons/links.
 * - Ignores IME composition, held-key repeat, modifier keys, and editable inputs.
 * - Leaves Escape untouched (existing behavior preserved).
 */

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);
const NATIVE_ACTIVATABLE_TAGS = new Set(["BUTTON", "A"]);

export function getTargetTagName(target) {
  if (!target || typeof target.tagName !== "string") return "";
  return target.tagName.toUpperCase();
}

export function isEditableTarget(target) {
  if (!target) return false;
  if (target.isContentEditable) return true;
  if (EDITABLE_TAGS.has(getTargetTagName(target))) return true;
  if (typeof globalThis.HTMLInputElement === "function" && target instanceof globalThis.HTMLInputElement) {
    return true;
  }
  if (typeof globalThis.HTMLSelectElement === "function" && target instanceof globalThis.HTMLSelectElement) {
    return true;
  }
  if (typeof globalThis.HTMLTextAreaElement === "function" && target instanceof globalThis.HTMLTextAreaElement) {
    return true;
  }
  return false;
}

export function isNativeActivatableTarget(target) {
  if (!target) return false;
  return NATIVE_ACTIVATABLE_TAGS.has(getTargetTagName(target));
}

export function shouldIgnoreKeyEvent(event) {
  if (!event) return true;
  if (event.isComposing || event.keyCode === 229) return true;
  if (event.repeat) return true;
  if (event.ctrlKey || event.metaKey || event.altKey) return true;
  if (isEditableTarget(event.target)) return true;
  return false;
}

/**
 * Pure resolver returning an action descriptor or null:
 * - { type: "choice", index: 0..3 }
 * - { type: "next" }
 * - { type: "start" }
 */
export function resolveGameKeyAction(event, {
  canAnswer = false,
  canNext = false,
  canStart = false,
} = {}) {
  if (shouldIgnoreKeyEvent(event)) return null;

  const key = event.key;
  if (key === "Escape") return null;

  if (key === "Enter") {
    if (isNativeActivatableTarget(event.target)) return null;
    if (canNext) return { type: "next" };
    if (canStart) return { type: "start" };
    return null;
  }

  if (canAnswer && typeof key === "string" && /^[1-4]$/.test(key)) {
    return { type: "choice", index: Number(key) - 1 };
  }

  return null;
}

/**
 * Builds a DOM keydown listener wired to game state and callbacks.
 */
export function createGameKeydownHandler({
  getState,
  onChoice,
  onStart,
  onNext,
}) {
  return function handleGameKeydown(event) {
    const state = typeof getState === "function" ? getState() : {};
    const action = resolveGameKeyAction(event, state);
    if (!action) return false;

    if (typeof event.preventDefault === "function") {
      event.preventDefault();
    }

    if (action.type === "choice" && typeof onChoice === "function") {
      onChoice(action.index, event);
      return true;
    }
    if (action.type === "next" && typeof onNext === "function") {
      onNext(event);
      return true;
    }
    if (action.type === "start" && typeof onStart === "function") {
      onStart(event);
      return true;
    }
    return false;
  };
}
