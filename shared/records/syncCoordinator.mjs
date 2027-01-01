export const DEFAULT_SYNC_BATCH_SIZE = 5;

/**
 * Shared coordinator for uploading pending local records with re-entrancy guard,
 * per-batch cap, and status persistence.
 */
export function createPendingSyncCoordinator({
  loadRecords,
  syncRecord,
  maxBatchSize = DEFAULT_SYNC_BATCH_SIZE,
  onSyncStart = () => {},
  onSyncEnd = () => {},
  onStatus = () => {},
}) {
  let isSyncing = false;

  async function syncPending(isManual = false) {
    if (isSyncing) return { skipped: true, attempted: 0, succeeded: 0 };

    const pendingRecords = loadRecords().filter((record) => record.cloudStatus !== "synced");
    if (pendingRecords.length === 0) {
      if (isManual) onStatus("所有本機紀錄都已同步。");
      return { skipped: false, attempted: 0, succeeded: 0 };
    }

    isSyncing = true;
    onSyncStart();
    let successCount = 0;
    const batch = pendingRecords.slice(0, maxBatchSize);

    try {
      for (const record of batch) {
        if (await syncRecord(record)) successCount += 1;
      }
      if (isManual) {
        onStatus(
          successCount > 0
            ? `補傳完成：已同步 ${successCount} 筆紀錄。`
            : "目前仍無法同步，請確認網路連線後再試。",
        );
      }
      return { skipped: false, attempted: batch.length, succeeded: successCount };
    } finally {
      isSyncing = false;
      onSyncEnd();
    }
  }

  return {
    syncPending,
    isSyncing: () => isSyncing,
  };
}

/**
 * Wires initialization retry and browser online event to trigger pending record sync.
 * Returns a cleanup function to remove the online listener.
 */
export function bindPendingSyncLifecycle({
  coordinator,
  target = globalThis.window,
  autoStart = true,
}) {
  const handleOnline = () => coordinator.syncPending(false);
  if (target && typeof target.addEventListener === "function") {
    target.addEventListener("online", handleOnline);
  }
  if (autoStart) {
    coordinator.syncPending(false);
  }
  return () => {
    if (target && typeof target.removeEventListener === "function") {
      target.removeEventListener("online", handleOnline);
    }
  };
}
