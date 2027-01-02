import {
  computeClassSummary,
  formatRecordFields,
  listGameResults,
  observeTeacherAuth,
  recordsToCsv,
  signInTeacher,
  signOutTeacher,
} from "../../shared/records/cloudRecords.mjs";
import { FirebaseNotConfiguredError } from "../../shared/firebase/firebaseClient.mjs";
import {
  downloadCsvFile,
  formatDateTimeTw,
  formatLocalDateKey,
  normalizeClassCode,
  readPrefilledClassCode,
} from "../../shared/records/recordUtils.mjs";
import { initPwaUpdates } from "../../shared/pwa/updateClient.mjs";
import { buildTeacherReportCsv } from "./recordCsv.mjs";
import { formatMetricValue, summarizeByGame } from "./recordSummary.mjs";

const elements = {
  authStatus: document.querySelector("#authStatus"),
  signInButton: document.querySelector("#signInButton"),
  signOutButton: document.querySelector("#signOutButton"),
  classCodeFilter: document.querySelector("#classCodeFilter"),
  gameFilter: document.querySelector("#gameFilter"),
  challengeModeFilter: document.querySelector("#challengeModeFilter"),
  dateFromFilter: document.querySelector("#dateFromFilter"),
  dateToFilter: document.querySelector("#dateToFilter"),
  refreshButton: document.querySelector("#refreshButton"),
  exportButton: document.querySelector("#exportButton"),
  shareBar: document.querySelector("#shareBar"),
  shareLabel: document.querySelector("#shareLabel"),
  copyFractionLink: document.querySelector("#copyFractionLink"),
  copyIntegerLink: document.querySelector("#copyIntegerLink"),
  copyGeometryLink: document.querySelector("#copyGeometryLink"),
  copyDecimalLink: document.querySelector("#copyDecimalLink"),
  summaryCards: document.querySelector("#summaryCards"),
  summaryTotal: document.querySelector("#summaryTotal"),
  summarySeats: document.querySelector("#summarySeats"),
  summaryAvgScore: document.querySelector("#summaryAvgScore"),
  summaryPerformance: document.querySelector("#summaryPerformance"),
  weaknessSection: document.querySelector("#weaknessSection"),
  weaknessGrid: document.querySelector("#weaknessGrid"),
  reportCountNote: document.querySelector("#reportCountNote"),
  exportReportButton: document.querySelector("#exportReportButton"),
  sortSelect: document.querySelector("#sortSelect"),
  status: document.querySelector("#status"),
  recordsBody: document.querySelector("#recordsBody"),
};

let currentUser = null;
let currentRecords = [];

const prefilledClass = readPrefilledClassCode();
if (prefilledClass) {
  elements.classCodeFilter.value = prefilledClass;
}
updateShareBar();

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
    renderSummary();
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

elements.classCodeFilter.addEventListener("input", updateShareBar);
elements.refreshButton.addEventListener("click", refreshRecords);
elements.exportButton.addEventListener("click", exportRecords);
if (elements.exportReportButton) {
  elements.exportReportButton.addEventListener("click", exportClassReport);
}
if (elements.sortSelect) elements.sortSelect.addEventListener("change", renderRecords);
if (elements.challengeModeFilter) {
  elements.challengeModeFilter.addEventListener("change", () => {
    const filtered = getFilteredRecords();
    renderSummary(computeClassSummary(filtered));
    renderRecords();
  });
}

if (elements.copyFractionLink) {
  elements.copyFractionLink.addEventListener("click", () => copyGameLink("fraction-runner", "分數跑者"));
}
if (elements.copyIntegerLink) {
  elements.copyIntegerLink.addEventListener("click", () => copyGameLink("integer-battle", "整數對戰"));
}
if (elements.copyGeometryLink) {
  elements.copyGeometryLink.addEventListener("click", () => copyGameLink("geometry-grid", "幾何方格挑戰"));
}
if (elements.copyDecimalLink) {
  elements.copyDecimalLink.addEventListener("click", () => copyGameLink("decimal-percent", "小數與百分率"));
}

function updateShareBar() {
  if (!elements.shareBar) return;
  const code = normalizeClassCode(elements.classCodeFilter.value);
  elements.shareBar.hidden = !code;
  if (code && elements.shareLabel) {
    elements.shareLabel.textContent = `班級 ${code} 預填連結：`;
  }
}

async function copyGameLink(gameId, label) {
  const code = normalizeClassCode(elements.classCodeFilter.value);
  if (!code) return;
  const url = new URL(`../games/${gameId}/?class=${encodeURIComponent(code)}`, window.location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    elements.status.classList.remove("bad");
    elements.status.textContent = `已複製「${label}」班級 ${code} 連結：${url}`;
  } catch {
    elements.status.textContent = `請手動複製連結：${url}`;
  }
}

async function refreshRecords() {
  if (!currentUser) return;

  const normalizedClass = normalizeClassCode(elements.classCodeFilter.value);
  elements.classCodeFilter.value = normalizedClass;
  updateShareBar();

  elements.status.classList.remove("bad");
  elements.status.textContent = "讀取雲端成績中...";
  setControlsDisabled(true);

  try {
    currentRecords = await listGameResults(readFilters());
    const filtered = getFilteredRecords();
    const summary = computeClassSummary(filtered);
    renderSummary(summary);
    renderRecords();
    if (currentRecords.length >= 500) {
      elements.status.textContent = `已載入 ${currentRecords.length} 筆（達單次查詢上限 500 筆，建議縮小日期或班級範圍）。`;
    } else {
      elements.status.textContent = filtered.length
        ? `已載入 ${filtered.length} 筆成績。`
        : "目前篩選條件下沒有成績。";
    }
  } catch (error) {
    currentRecords = [];
    renderSummary();
    renderRecords();
    handleError(error);
  } finally {
    setControlsDisabled(false);
  }
}

function getFilteredRecords() {
  const challengeFilter = elements.challengeModeFilter?.value ?? "";
  if (challengeFilter === "daily") {
    return currentRecords.filter((record) => record.challengeMode === "daily");
  }
  if (challengeFilter === "normal") {
    return currentRecords.filter((record) => record.challengeMode !== "daily");
  }
  return currentRecords;
}

function renderSummary(summary = computeClassSummary(getFilteredRecords())) {
  if (!elements.summaryCards) return;
  elements.summaryCards.hidden = summary.totalCount === 0;
  elements.summaryTotal.textContent = String(summary.totalCount);
  elements.summarySeats.textContent = String(summary.distinctSeats);
  elements.summaryAvgScore.textContent = String(summary.avgScore);

  const parts = [];
  if (summary.avgAccuracy !== null) parts.push(`正確率 ${summary.avgAccuracy}%`);
  if (summary.topStreak !== null) parts.push(`連勝 ${summary.topStreak}`);
  elements.summaryPerformance.textContent = parts.length ? parts.join(" / ") : "—";

  renderGameSummary();
}

function renderGameSummary() {
  if (!elements.weaknessSection || !elements.weaknessGrid) return;
  const filtered = getFilteredRecords();
  const gameSummaries = summarizeByGame(filtered);
  elements.weaknessGrid.replaceChildren();
  elements.weaknessSection.hidden = gameSummaries.length === 0;
  if (elements.reportCountNote) {
    elements.reportCountNote.textContent = `目前篩選共 ${filtered.length} 筆`;
  }
  if (elements.exportReportButton) {
    elements.exportReportButton.disabled = filtered.length === 0 || !currentUser;
  }
  if (gameSummaries.length === 0) return;

  const fragment = document.createDocumentFragment();
  for (const item of gameSummaries) {
    const card = document.createElement("article");
    card.className = "weakness-card";

    const title = document.createElement("h3");
    title.textContent = item.gameLabel;

    const meta = document.createElement("p");
    meta.className = "weakness-metrics";
    meta.textContent = `筆數：${item.count}（每日 ${item.dailyCount ?? 0} 筆）｜平均正確率：${formatMetricValue(item.avgAccuracy, "%")}（計算 ${item.accuracyCount} 筆）｜平均分數：${formatMetricValue(item.avgScore)}（計算 ${item.scoreCount} 筆）`;

    const note = document.createElement("p");
    note.className = "weakness-limit";
    note.textContent = item.topicNote;

    card.append(title, meta, note);
    fragment.append(card);
  }
  elements.weaknessGrid.append(fragment);
}

function getSortedRecords() {
  const mode = elements.sortSelect?.value ?? "newest";
  const copy = [...getFilteredRecords()];
  if (mode === "seat") {
    copy.sort((a, b) => {
      const classDiff = String(a.classCode ?? "").localeCompare(String(b.classCode ?? ""), "zh-Hant");
      if (classDiff !== 0) return classDiff;
      return String(a.seatNumber ?? "").localeCompare(String(b.seatNumber ?? ""), "en", { numeric: true });
    });
  }
  return copy;
}

function renderRecords() {
  elements.recordsBody.replaceChildren();
  const rows = getSortedRecords();
  elements.exportButton.disabled = rows.length === 0 || !currentUser;

  const fragment = document.createDocumentFragment();
  for (const record of rows) {
    const formatted = formatRecordFields(record);
    const row = document.createElement("tr");
    for (const value of [
      formatted.gameLabel,
      formatted.challengeModeLabel,
      formatted.classCode,
      formatted.seatNumber,
      formatted.score,
      formatted.performance,
      formatted.modeOrLevel,
      formatted.detailText,
      formatted.roundStats,
      formatted.resultLabel,
      formatDateTimeTw(formatted.finishedAtIso),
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
  const code = normalizeClassCode(elements.classCodeFilter.value);
  const suffix = code ? `-${code}` : "";
  downloadCsvFile(`教師成績總覽${suffix}-${formatLocalDateKey()}.csv`, recordsToCsv(getSortedRecords()));
}

function exportClassReport() {
  if (currentRecords.length === 0) return;
  const code = normalizeClassCode(elements.classCodeFilter.value);
  const suffix = code ? `-${code}` : "";
  downloadCsvFile(`班級報表${suffix}-${formatLocalDateKey()}.csv`, buildTeacherReportCsv(getSortedRecords()));
}

function readFilters() {
  return {
    classCode: normalizeClassCode(elements.classCodeFilter.value),
    gameId: elements.gameFilter.value,
    dateFrom: elements.dateFromFilter.value,
    dateTo: elements.dateToFilter.value,
  };
}

function setControlsDisabled(disabled) {
  elements.classCodeFilter.disabled = disabled;
  elements.gameFilter.disabled = disabled;
  if (elements.challengeModeFilter) elements.challengeModeFilter.disabled = disabled;
  elements.dateFromFilter.disabled = disabled;
  elements.dateToFilter.disabled = disabled;
  elements.refreshButton.disabled = disabled;
  if (elements.sortSelect) elements.sortSelect.disabled = disabled;
  elements.exportButton.disabled = disabled || currentRecords.length === 0;
  if (elements.exportReportButton) {
    elements.exportReportButton.disabled = disabled || currentRecords.length === 0;
  }
}

function handleError(error) {
  elements.status.classList.add("bad");
  if (error instanceof FirebaseNotConfiguredError) {
    elements.status.textContent = "Firebase 尚未設定，請先填入 shared/firebase/firebaseConfig.mjs。";
    return;
  }

  const code = error?.code ?? "";
  if (code === "auth/popup-blocked") {
    elements.status.textContent = "登入視窗被瀏覽器封鎖，請允許彈出視窗後再按一次「Google 登入」。";
  } else if (code === "auth/popup-closed-by-user") {
    elements.status.textContent = "已取消 Google 登入，請再試一次。";
  } else if (code === "permission-denied") {
    elements.status.textContent = "目前帳號沒有教師查詢權限（permission-denied），請確認教師 allowlist。";
  } else if (code === "failed-precondition") {
    elements.status.textContent = "查詢缺少對應的 Firestore 複合索引（failed-precondition），請部署 firestore.indexes.json。";
  } else if (code === "unauthenticated") {
    elements.status.textContent = "登入狀態已失效或 App Check 驗證失敗，請重新登入。";
  } else {
    elements.status.textContent = `無法讀取雲端成績${code ? `（${code}）` : ""}，請確認網路、Firebase 設定與教師 allowlist。`;
  }
}

initPwaUpdates("../sw.js");
