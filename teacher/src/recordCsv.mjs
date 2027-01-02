import { formatRecordFields } from "../../shared/records/cloudRecords.mjs";
import { escapeCsvCell } from "../../shared/records/recordUtils.mjs";
import { formatMetricValue, summarizeByGame } from "./recordSummary.mjs";

export const UTF8_BOM = "\ufeff";

const SUMMARY_HEADERS = Object.freeze([
  "遊戲",
  "筆數",
  "每日挑戰筆數",
  "平均正確率(%)",
  "正確率計算筆數",
  "平均分數",
  "分數計算筆數",
  "題型統計限制",
]);

const DETAIL_COLUMNS = Object.freeze([
  ["遊戲", "gameLabel"],
  ["挑戰模式", "challengeModeLabel"],
  ["班級代碼", "classCode"],
  ["座號", "seatNumber"],
  ["分數", "score"],
  ["表現", "performance"],
  ["題型／難度", "modeOrLevel"],
  ["細節", "detailText"],
  ["作答／答對", "roundStats"],
  ["結果", "resultLabel"],
  ["完成時間", "finishedAtIso"],
]);

function rowToCsv(cells) {
  return cells.map((cell) => escapeCsvCell(cell)).join(",");
}

/**
 * Build a UTF-8 BOM CSV class report containing:
 * 1) Per-game summary section (reusing summarizeByGame)
 * 2) Blank separator line
 * 3) Detail rows section
 *
 * Uses escapeCsvCell to handle commas, quotes, newlines, and formula-injection prefixes.
 */
export function buildTeacherReportCsv(records = []) {
  const list = Array.isArray(records) ? records : [];
  const summaries = summarizeByGame(list);

  const lines = [
    rowToCsv(["各遊戲彙總"]),
    rowToCsv(SUMMARY_HEADERS),
    ...summaries.map((item) => rowToCsv([
      item.gameLabel,
      item.count,
      item.dailyCount ?? 0,
      formatMetricValue(item.avgAccuracy),
      item.accuracyCount,
      formatMetricValue(item.avgScore),
      item.scoreCount,
      item.topicNote,
    ])),
    "",
    rowToCsv(["成績明細"]),
    rowToCsv(DETAIL_COLUMNS.map(([header]) => header)),
    ...list.map((record) => {
      const formatted = formatRecordFields(record);
      return rowToCsv(DETAIL_COLUMNS.map(([, key]) => formatted[key]));
    }),
  ];

  return `${UTF8_BOM}${lines.join("\r\n")}`;
}
