import {
  getPerformanceText,
  listGameResults,
  observeTeacherAuth,
  recordsToCsv,
  signInTeacher,
  signOutTeacher,
} from "../../shared/records/cloudRecords.mjs";
import { FirebaseNotConfiguredError } from "../../shared/firebase/firebaseClient.mjs";

const elements = {
  authStatus: document.querySelector("#authStatus"),
  signInButton: document.querySelector("#signInButton"),
  signOutButton: document.querySelector("#signOutButton"),
  classCodeFilter: document.querySelector("#classCodeFilter"),
  gameFilter: document.querySelector("#gameFilter"),
  dateFromFilter: document.querySelector("#dateFromFilter"),
  dateToFilter: document.querySelector("#dateToFilter"),
  refreshButton: document.querySelector("#refreshButton"),
  exportButton: document.querySelector("#exportButton"),
  status: document.querySelector("#status"),
  recordsBody: document.querySelector("#recordsBody"),
};

let currentUser = null;
let currentRecords = [];

setControlsDisabled(true);
observeTeacherAuth((user) => {
  currentUser = user;
  elements.authStatus.textContent = user ? user.email : "尚未登入";
  elements.signInButton.hidden = Boolean(user);
  elements.signOutButton.hidden = !user;
  setControlsDisabled(!user);

  if (user) {
    refreshRecords();
  } else {
    currentRecords = [];
    renderRecords();
    elements.status.textContent = "登入後可以查看雲端成績。";
  }
}).catch(handleError);

elements.signInButton.addEventListener("click", async () => {
  try {
    await signInTeacher();
  } catch (error) {
    handleError(error);
  }
});

elements.signOutButton.addEventListener("click", async () => {
  try {
    await signOutTeacher();
  } catch (error) {
    handleError(error);
  }
});

elements.refreshButton.addEventListener("click", refreshRecords);
elements.exportButton.addEventListener("click", exportRecords);

async function refreshRecords() {
  if (!currentUser) return;

  elements.status.classList.remove("bad");
  elements.status.textContent = "讀取雲端成績中...";
  setControlsDisabled(true);

  try {
    currentRecords = await listGameResults(readFilters());
    renderRecords();
    elements.status.textContent = currentRecords.length
      ? `已載入 ${currentRecords.length} 筆成績。`
      : "目前篩選條件下沒有成績。";
  } catch (error) {
    currentRecords = [];
    renderRecords();
    handleError(error);
  } finally {
    setControlsDisabled(false);
  }
}

function renderRecords() {
  elements.recordsBody.replaceChildren();
  elements.exportButton.disabled = currentRecords.length === 0 || !currentUser;

  const fragment = document.createDocumentFragment();
  for (const record of currentRecords) {
    const row = document.createElement("tr");
    for (const value of [
      getGameLabel(record.gameId),
      record.classCode,
      record.seatNumber,
      record.score,
      getPerformanceText(record),
      formatDateTime(record.finishedAtIso),
    ]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    fragment.append(row);
  }

  elements.recordsBody.append(fragment);
}

function exportRecords() {
  if (currentRecords.length === 0) return;

  const csv = recordsToCsv(currentRecords);
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `教師成績總覽-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function readFilters() {
  return {
    classCode: elements.classCodeFilter.value.trim(),
    gameId: elements.gameFilter.value,
    dateFrom: elements.dateFromFilter.value,
    dateTo: elements.dateToFilter.value,
  };
}

function setControlsDisabled(disabled) {
  elements.classCodeFilter.disabled = disabled;
  elements.gameFilter.disabled = disabled;
  elements.dateFromFilter.disabled = disabled;
  elements.dateToFilter.disabled = disabled;
  elements.refreshButton.disabled = disabled;
  elements.exportButton.disabled = disabled || currentRecords.length === 0;
}

function handleError(error) {
  elements.status.classList.add("bad");
  if (error instanceof FirebaseNotConfiguredError) {
    elements.status.textContent = "Firebase 尚未設定，請先填入 shared/firebase/firebaseConfig.mjs。";
    return;
  }
  elements.status.textContent = "無法讀取雲端成績，請確認 Firebase 設定、教師 allowlist 與權限規則。";
}

function getGameLabel(gameId) {
  return {
    "fraction-runner": "分數跑者",
    "integer-battle": "整數對戰",
    "geometry-grid": "幾何方格挑戰",
  }[gameId] ?? gameId;
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value ?? "";
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}
