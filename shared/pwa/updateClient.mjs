import {
  createUpdatePromptState,
  dismissCurrentUpdate,
  markReloaded,
  markUpdateAccepted,
  registerWaitingWorker,
  setPromptSuppressed,
  shouldReloadOnControllerChange,
  shouldShowUpdatePrompt,
} from "./updatePolicy.mjs";

const BANNER_ID = "pwa-update-banner";

function ensureBannerElements(doc) {
  let banner = doc.getElementById(BANNER_ID);
  if (banner) {
    return {
      banner,
      actionButton: banner.querySelector("[data-pwa-update-action]"),
      dismissButton: banner.querySelector("[data-pwa-update-dismiss]"),
    };
  }

  banner = doc.createElement("aside");
  banner.id = BANNER_ID;
  banner.className = "pwa-update-banner";
  banner.setAttribute("role", "status");
  banner.setAttribute("aria-live", "polite");
  banner.hidden = true;

  const text = doc.createElement("span");
  text.className = "pwa-update-text";
  text.textContent = "有新版，點此更新";

  const actions = doc.createElement("div");
  actions.className = "pwa-update-actions";

  const actionButton = doc.createElement("button");
  actionButton.type = "button";
  actionButton.className = "pwa-update-button";
  actionButton.dataset.pwaUpdateAction = "true";
  actionButton.textContent = "立即更新";

  const dismissButton = doc.createElement("button");
  dismissButton.type = "button";
  dismissButton.className = "pwa-update-dismiss";
  dismissButton.dataset.pwaUpdateDismiss = "true";
  dismissButton.setAttribute("aria-label", "關閉更新提示");
  dismissButton.textContent = "稍後";

  actions.append(actionButton, dismissButton);
  banner.append(text, actions);
  doc.body.append(banner);

  return { banner, actionButton, dismissButton };
}

let sharedController = null;

export function createPwaUpdateController({
  swUrl,
  nav = globalThis.navigator,
  win = globalThis.window,
  doc = globalThis.document,
} = {}) {
  let state = createUpdatePromptState();
  let refreshing = false;
  let bound = false;
  let bannerRefs = null;
  let waitingVersionSeq = 0;

  function render() {
    if (!doc?.body) return;
    if (!bannerRefs) {
      bannerRefs = ensureBannerElements(doc);
      bannerRefs.actionButton.addEventListener("click", applyUpdate);
      bannerRefs.dismissButton.addEventListener("click", dismiss);
    }
    bannerRefs.banner.hidden = !shouldShowUpdatePrompt(state);
    bannerRefs.actionButton.disabled = state.isUpdating;
  }

  function handleWaitingWorker(worker, { hasController } = {}) {
    if (!worker) return;
    const controllerExists = hasController ?? Boolean(nav?.serviceWorker?.controller);
    if (!controllerExists) return;
    waitingVersionSeq += 1;
    const versionId = `${worker.scriptURL || swUrl}#${waitingVersionSeq}`;
    state = registerWaitingWorker(state, worker, {
      hasController: controllerExists,
      versionId,
    });
    render();
  }

  function applyUpdate() {
    if (!state.waitingWorker || state.isUpdating) return;
    state = markUpdateAccepted(state);
    render();
    try {
      state.waitingWorker.postMessage({ type: "SKIP_WAITING" });
    } catch {
      state = { ...state, isUpdating: false };
      render();
    }
  }

  function dismiss() {
    state = dismissCurrentUpdate(state);
    render();
  }

  function setUpdatePromptSuppressed(suppressed) {
    state = setPromptSuppressed(state, suppressed);
    render();
  }

  function register() {
    if (!nav?.serviceWorker || typeof nav.serviceWorker.register !== "function") {
      return Promise.resolve(null);
    }

    if (!bound) {
      bound = true;
      nav.serviceWorker.addEventListener?.("controllerchange", () => {
        if (refreshing) return;
        if (!shouldReloadOnControllerChange(state, { userInitiated: state.isUpdating })) {
          return;
        }
        refreshing = true;
        state = markReloaded(state);
        win?.location?.reload?.();
      });
    }

    return nav.serviceWorker.register(swUrl)
      .then((registration) => {
        if (registration?.waiting && nav.serviceWorker.controller) {
          handleWaitingWorker(registration.waiting, { hasController: true });
        }

        registration?.addEventListener?.("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && nav.serviceWorker.controller) {
              handleWaitingWorker(installing, { hasController: true });
            }
          });
        });

        return registration;
      })
      .catch(() => null);
  }

  return {
    register,
    applyUpdate,
    dismiss,
    setUpdatePromptSuppressed,
    getState: () => ({ ...state }),
  };
}

export function initPwaUpdates(swUrl) {
  if (!sharedController) {
    sharedController = createPwaUpdateController({ swUrl });
    sharedController.register();
  }
  return sharedController;
}

export function setUpdatePromptSuppressed(suppressed) {
  if (!sharedController) return;
  sharedController.setUpdatePromptSuppressed(suppressed);
}
