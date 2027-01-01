/**
 * Pure policy helpers for PWA Service Worker update prompts.
 * Designed to be unit-tested without browser globals.
 */

export function createUpdatePromptState() {
  return {
    pendingVersion: null,
    dismissedVersion: null,
    suppressed: false,
    hasReloaded: false,
    waitingWorker: null,
    isUpdating: false,
  };
}

/**
 * Determine whether an installed worker represents an update (not a first install).
 * First install occurs when there is no active controller yet.
 */
export function isUpdateAvailable({ hasController, waitingWorker } = {}) {
  return Boolean(hasController && waitingWorker);
}

/**
 * Derive a stable identifier for a waiting Service Worker instance so dismissing
 * the banner hides it only for that version and allows future updates to prompt again.
 */
export function getWorkerVersionId(worker, fallback = "pending-update") {
  if (!worker) return "";
  if (typeof worker.scriptURL === "string" && worker.scriptURL) {
    return worker.scriptURL;
  }
  return fallback;
}

/**
 * Decide whether the update banner should currently be visible.
 */
export function shouldShowUpdatePrompt(state) {
  if (!state || !state.waitingWorker || !state.pendingVersion) return false;
  if (state.suppressed) return false;
  if (state.isUpdating) return false;
  if (state.dismissedVersion && state.dismissedVersion === state.pendingVersion) {
    return false;
  }
  return true;
}

/**
 * Decide whether the page should reload when controllerchange fires.
 * Prevents reload loops and avoids auto-reloading when the user has not accepted
 * the update or while updates are suppressed during active gameplay.
 */
export function shouldReloadOnControllerChange(state, { userInitiated = false } = {}) {
  if (!state) return false;
  if (state.hasReloaded) return false;
  if (state.suppressed && !userInitiated) return false;
  return Boolean(userInitiated || state.isUpdating);
}

/**
 * Apply a detected waiting worker to the state.
 */
export function registerWaitingWorker(state, worker, { hasController = true, versionId = "" } = {}) {
  if (!isUpdateAvailable({ hasController, waitingWorker: worker })) {
    return state;
  }
  const nextVersion = versionId || getWorkerVersionId(worker);
  const isNewVersion = nextVersion !== state.pendingVersion;
  return {
    ...state,
    waitingWorker: worker,
    pendingVersion: nextVersion,
    dismissedVersion: isNewVersion ? null : state.dismissedVersion,
  };
}

/**
 * Dismiss the prompt for the current waiting version only.
 */
export function dismissCurrentUpdate(state) {
  if (!state?.pendingVersion) return state;
  return {
    ...state,
    dismissedVersion: state.pendingVersion,
  };
}

/**
 * Toggle suppression (e.g., while a game round is actively in progress).
 */
export function setPromptSuppressed(state, suppressed) {
  return {
    ...state,
    suppressed: Boolean(suppressed),
  };
}

/**
 * Mark that the user explicitly requested applying the waiting update.
 */
export function markUpdateAccepted(state) {
  if (!state?.waitingWorker) return state;
  return {
    ...state,
    isUpdating: true,
  };
}

/**
 * Mark that the page has already reloaded for this session to prevent loops.
 */
export function markReloaded(state) {
  return {
    ...state,
    hasReloaded: true,
  };
}
