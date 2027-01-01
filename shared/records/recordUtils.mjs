export const LAST_CLASS_CODE_KEY = "math-game-lab.lastClassCode";

export function normalizeText(value) {
  return String(value ?? "").trim();
}

export function normalizeClassCode(value) {
  return normalizeText(value).toUpperCase();
}

export function normalizeSeatNumber(value) {
  return normalizeText(value);
}

export function normalizeOptionalText(value) {
  const text = normalizeText(value);
  return text || "";
}

export function normalizeCloudStatus(value) {
  return ["pending", "synced", "failed"].includes(value) ? value : "pending";
}

export function normalizePositiveInteger(value, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

export function normalizeNonNegativeInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : 0;
}

export function normalizePercent(value) {
  return Math.min(100, Math.max(0, normalizeNonNegativeInteger(value)));
}

export function toIsoString(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

/**
 * Prevent CSV formula injection (Excel/Sheets) while escaping commas, quotes, and newlines.
 */
export function escapeCsvCell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 */
export function formatLocalDateKey(date = new Date()) {
  const target = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(target.getTime())) return formatLocalDateKey(new Date());
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, "0");
  const day = String(target.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Converts a YYYY-MM-DD date string in local timezone to an ISO UTC boundary string.
 */
export function getLocalDateBoundaryIso(dateStr, boundary = "start") {
  const match = String(dateStr ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = boundary === "end"
    ? new Date(year, month, day, 23, 59, 59, 999)
    : new Date(year, month, day, 0, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function formatDateTimeTw(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value ?? "");
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function readPrefilledClassCode(search = globalThis.location?.search ?? "", storage = globalThis.localStorage) {
  try {
    const params = new URLSearchParams(search);
    const fromQuery = normalizeClassCode(params.get("class") ?? params.get("classCode") ?? "");
    if (fromQuery) {
      saveLastClassCode(fromQuery, storage);
      return fromQuery;
    }
  } catch {
    // Ignore malformed query string
  }

  try {
    return normalizeClassCode(storage?.getItem(LAST_CLASS_CODE_KEY) ?? "");
  } catch {
    return "";
  }
}

export function saveLastClassCode(classCode, storage = globalThis.localStorage) {
  const normalized = normalizeClassCode(classCode);
  if (!normalized || !storage) return;
  try {
    storage.setItem(LAST_CLASS_CODE_KEY, normalized);
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function downloadCsvFile(filename, csvText) {
  const content = String(csvText ?? "");
  const blob = new Blob(content.startsWith("\ufeff") ? [content] : ["\ufeff", content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
