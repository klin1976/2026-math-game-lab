import test from "node:test";
import assert from "node:assert/strict";

import { createLocalRecordsStore } from "./localRecordsStore.mjs";
import {
  bindPendingSyncLifecycle,
  createPendingSyncCoordinator,
} from "./syncCoordinator.mjs";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

function createTestStore() {
  return createLocalRecordsStore({
    gameId: "geometry-grid",
    storageKey: "test.sync.v1",
    maxRecords: 20,
    csvColumns: [["遊戲", "gameId"]],
    isRecord: (r) => r?.gameId === "geometry-grid" && typeof r.finishedAt === "string",
  });
}

function makeRecord(seatNumber, finishedAt, cloudStatus = "pending") {
  return {
    gameId: "geometry-grid",
    classCode: "QA270101",
    seatNumber: String(seatNumber),
    score: 80,
    finishedAt,
    cloudStatus,
    cloudId: "",
  };
}

test("離線補傳整合：傳輸失敗保留 pending/failed，恢復後補傳變為 synced", async () => {
  const storage = createMemoryStorage();
  const store = createTestStore();
  const target = makeRecord(1, "2027-01-01T01:00:00.000Z", "pending");
  store.saveRecord(target, storage);

  let isOnline = false;
  let uploadCalls = 0;
  const statuses = [];

  const coordinator = createPendingSyncCoordinator({
    loadRecords: () => store.loadRecords(storage),
    syncRecord: async (record) => {
      uploadCalls += 1;
      if (!isOnline) {
        store.updateRecordCloudStatus(record, "failed", "", storage);
        return false;
      }
      store.updateRecordCloudStatus(record, "synced", `cloud-${record.seatNumber}`, storage);
      return true;
    },
    onStatus: (msg) => statuses.push(msg),
  });

  // 離線狀態：失敗後保留於待補傳集合（狀態 failed）
  const firstRun = await coordinator.syncPending(true);
  assert.deepEqual(firstRun, { skipped: false, attempted: 1, succeeded: 0 });
  assert.equal(uploadCalls, 1);
  assert.equal(store.loadRecords(storage)[0].cloudStatus, "failed");
  assert.equal(statuses.at(-1), "目前仍無法同步，請確認網路連線後再試。");

  // 恢復連線：補傳成功並退出待補傳集合
  isOnline = true;
  const secondRun = await coordinator.syncPending(true);
  assert.deepEqual(secondRun, { skipped: false, attempted: 1, succeeded: 1 });
  assert.equal(uploadCalls, 2);
  assert.equal(store.loadRecords(storage)[0].cloudStatus, "synced");
  assert.equal(store.loadRecords(storage)[0].cloudId, "cloud-1");
  assert.equal(statuses.at(-1), "補傳完成：已同步 1 筆紀錄。");

  // 全部同步後再觸發，不應再上傳
  const thirdRun = await coordinator.syncPending(true);
  assert.deepEqual(thirdRun, { skipped: false, attempted: 0, succeeded: 0 });
  assert.equal(uploadCalls, 2);
  assert.equal(statuses.at(-1), "所有本機紀錄都已同步。");
});

test("離線補傳整合：併發重複觸發時防重入不重複送出，且遵守每批上限 5 筆", async () => {
  const storage = createMemoryStorage();
  const store = createTestStore();
  for (let i = 1; i <= 7; i += 1) {
    store.saveRecord(makeRecord(i, `2027-01-01T0${i}:00:00.000Z`, "pending"), storage);
  }

  let releaseFirst;
  const firstUploadStarted = new Promise((resolve) => {
    releaseFirst = resolve;
  });
  let uploadCalls = 0;

  const coordinator = createPendingSyncCoordinator({
    loadRecords: () => store.loadRecords(storage),
    maxBatchSize: 5,
    syncRecord: async (record) => {
      uploadCalls += 1;
      if (uploadCalls === 1) {
        await firstUploadStarted;
      }
      store.updateRecordCloudStatus(record, "synced", `doc-${record.seatNumber}`, storage);
      return true;
    },
  });

  const runA = coordinator.syncPending(false);
  const runB = await coordinator.syncPending(false);
  assert.deepEqual(runB, { skipped: true, attempted: 0, succeeded: 0 });
  assert.equal(coordinator.isSyncing(), true);

  releaseFirst();
  const resultA = await runA;
  assert.deepEqual(resultA, { skipped: false, attempted: 5, succeeded: 5 });
  assert.equal(uploadCalls, 5);
  assert.equal(coordinator.isSyncing(), false);

  const remaining = store.loadRecords(storage).filter((r) => r.cloudStatus !== "synced");
  assert.equal(remaining.length, 2);
});

test("離線補傳整合：初始化自動讀取 pending 並綁定 online 事件觸發補傳", async () => {
  const storage = createMemoryStorage();
  const store = createTestStore();
  store.saveRecord(makeRecord(9, "2027-01-01T09:00:00.000Z", "pending"), storage);

  let isOnline = false;
  let attempts = 0;
  const listeners = new Map();
  const fakeWindow = {
    addEventListener: (event, fn) => listeners.set(event, fn),
    removeEventListener: (event) => listeners.delete(event),
  };

  const coordinator = createPendingSyncCoordinator({
    loadRecords: () => store.loadRecords(storage),
    syncRecord: async (record) => {
      attempts += 1;
      if (!isOnline) {
        store.updateRecordCloudStatus(record, "failed", "", storage);
        return false;
      }
      store.updateRecordCloudStatus(record, "synced", "online-doc", storage);
      return true;
    },
  });

  const cleanup = bindPendingSyncLifecycle({
    coordinator,
    target: fakeWindow,
    autoStart: true,
  });

  // 等待初始化自動補傳完成
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(attempts, 1);
  assert.equal(store.loadRecords(storage)[0].cloudStatus, "failed");

  // 模擬瀏覽器觸發 online 事件恢復連線
  isOnline = true;
  assert.equal(typeof listeners.get("online"), "function");
  await listeners.get("online")();

  assert.equal(attempts, 2);
  assert.equal(store.loadRecords(storage)[0].cloudStatus, "synced");
  assert.equal(store.loadRecords(storage)[0].cloudId, "online-doc");

  cleanup();
  assert.equal(listeners.has("online"), false);
});
