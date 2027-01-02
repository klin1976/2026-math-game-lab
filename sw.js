// 每次發版請務必 bump CACHE_NAME 版本號（例如 v2 -> v3），避免瀏覽器繼續使用舊快取。
const CACHE_NAME = "math-game-lab-shell-v3";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./shared/dailyChallenge.mjs",
  "./shared/keyboard.mjs",
  "./shared/audio/soundManager.mjs",
  "./shared/pwa/updatePolicy.mjs",
  "./shared/pwa/updateClient.mjs",
  "./shared/pwa/updateBanner.css",
  "./shared/records/recordUtils.mjs",
  "./shared/records/localRecordsStore.mjs",
  "./shared/records/cloudRecords.mjs",
  "./shared/records/syncCoordinator.mjs",
  "./shared/firebase/firebaseConfig.mjs",
  "./shared/firebase/firebaseClient.mjs",
  "./games/fraction-runner/index.html",
  "./games/fraction-runner/styles.css",
  "./games/fraction-runner/src/app.mjs",
  "./games/fraction-runner/src/fractionCore.mjs",
  "./games/fraction-runner/src/localRecords.mjs",
  "./games/integer-battle/index.html",
  "./games/integer-battle/styles.css",
  "./games/integer-battle/src/app.mjs",
  "./games/integer-battle/src/integerBattleCore.mjs",
  "./games/integer-battle/src/localRecords.mjs",
  "./games/geometry-grid/index.html",
  "./games/geometry-grid/styles.css",
  "./games/geometry-grid/src/app.mjs",
  "./games/geometry-grid/src/geometryGridCore.mjs",
  "./games/geometry-grid/src/localRecords.mjs",
  "./games/decimal-percent/index.html",
  "./games/decimal-percent/styles.css",
  "./games/decimal-percent/src/app.mjs",
  "./games/decimal-percent/src/decimalPercentCore.mjs",
  "./games/decimal-percent/src/localRecords.mjs",
  "./teacher/index.html",
  "./teacher/styles.css",
  "./teacher/src/app.mjs",
  "./teacher/src/recordSummary.mjs",
  "./teacher/src/recordCsv.mjs",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).catch(() => {}),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
