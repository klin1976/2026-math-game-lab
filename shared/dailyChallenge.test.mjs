import assert from "node:assert/strict";
import test from "node:test";

import {
  DAILY_SETTINGS,
  createDailyRng,
  extractDailyFields,
  getTaipeiDateString,
  isValidDailyDate,
} from "./dailyChallenge.mjs";
import { buildGameResultPayload } from "./records/cloudRecords.mjs";
import { generateQuestion as generateFractionQuestion } from "../games/fraction-runner/src/fractionCore.mjs";
import { createInitialState, makeQuestion as makeIntegerQuestion } from "../games/integer-battle/src/integerBattleCore.mjs";
import { createRound as createGeometryRound } from "../games/geometry-grid/src/geometryGridCore.mjs";
import { createDeck as createDecimalDeck } from "../games/decimal-percent/src/decimalPercentCore.mjs";

test("getTaipeiDateString 依 Asia/Taipei 時區計算日期", () => {
  // 2027-01-01T15:59:59Z -> 2027-01-01 23:59:59+08:00
  assert.equal(getTaipeiDateString("2027-01-01T15:59:59.000Z"), "2027-01-01");
  // 2027-01-01T16:00:00Z -> 2027-01-02 00:00:00+08:00
  assert.equal(getTaipeiDateString("2027-01-01T16:00:00.000Z"), "2027-01-02");
  assert.equal(isValidDailyDate("2027-01-02"), true);
  assert.equal(isValidDailyDate("2027/01/02"), false);
});

test("createDailyRng 同日同種子、隔日不同序列", () => {
  const day1A = createDailyRng({ gameId: "fraction-runner", date: "2027-01-02" });
  const day1B = createDailyRng({ gameId: "fraction-runner", date: "2027-01-02" });
  const day2 = createDailyRng({ gameId: "fraction-runner", date: "2027-01-03" });

  const seq1A = Array.from({ length: 10 }, () => day1A.rng());
  const seq1B = Array.from({ length: 10 }, () => day1B.rng());
  const seq2 = Array.from({ length: 10 }, () => day2.rng());

  assert.deepEqual(seq1A, seq1B);
  assert.notDeepEqual(seq1A, seq2);
});

test("fraction-runner 每日種子：同日同題序與選項、隔日不同", () => {
  const runDay = (date) => {
    const { rng } = createDailyRng({ gameId: "fraction-runner", date });
    const mode = DAILY_SETTINGS["fraction-runner"].mode;
    return Array.from({ length: 8 }, () => generateFractionQuestion(mode, rng));
  };
  assert.deepEqual(runDay("2027-01-02"), runDay("2027-01-02"));
  assert.notDeepEqual(runDay("2027-01-02"), runDay("2027-01-03"));
});

test("integer-battle 每日種子：同日同題序與選項、隔日不同", () => {
  const runDay = (date) => {
    const { rng } = createDailyRng({ gameId: "integer-battle", date });
    const state = createInitialState(DAILY_SETTINGS["integer-battle"]);
    const questions = [];
    let prev = "";
    for (let i = 0; i < state.totalRounds; i += 1) {
      const q = makeIntegerQuestion(state, rng, prev);
      questions.push(q);
      prev = q.text;
    }
    return questions;
  };
  assert.deepEqual(runDay("2027-01-02"), runDay("2027-01-02"));
  assert.notDeepEqual(runDay("2027-01-02"), runDay("2027-01-03"));
});

test("geometry-grid 每日種子：同日同題序與選項、隔日不同", () => {
  const runDay = (date) => {
    const { rng } = createDailyRng({ gameId: "geometry-grid", date });
    const settings = DAILY_SETTINGS["geometry-grid"];
    return Array.from({ length: settings.totalRounds }, (_, i) =>
      createGeometryRound(i + 1, rng, settings.topicFilter));
  };
  assert.deepEqual(runDay("2027-01-02"), runDay("2027-01-02"));
  assert.notDeepEqual(runDay("2027-01-02"), runDay("2027-01-03"));
});

test("decimal-percent 每日種子：同日同題序與選項、隔日不同", () => {
  const runDay = (date) => {
    const { rng } = createDailyRng({ gameId: "decimal-percent", date });
    return createDecimalDeck(rng);
  };
  assert.deepEqual(runDay("2027-01-02"), runDay("2027-01-02"));
  assert.notDeepEqual(runDay("2027-01-02"), runDay("2027-01-03"));
});

test("extractDailyFields 與 buildGameResultPayload 只在合法配對時加入每日欄位", () => {
  assert.deepEqual(extractDailyFields({}), {});
  assert.deepEqual(extractDailyFields({ challengeMode: "daily" }), {});
  assert.deepEqual(extractDailyFields({ dailyDate: "2027-01-02" }), {});
  assert.deepEqual(extractDailyFields({ challengeMode: "weekly", dailyDate: "2027-01-02" }), {});
  assert.deepEqual(extractDailyFields({ challengeMode: "daily", dailyDate: "2027/01/02" }), {});
  assert.deepEqual(extractDailyFields({ challengeMode: "daily", dailyDate: "2027-01-02" }), {
    challengeMode: "daily",
    dailyDate: "2027-01-02",
  });

  const normalPayload = buildGameResultPayload({
    gameId: "decimal-percent",
    classCode: "701",
    seatNumber: "05",
    totalRounds: 10,
    score: 100,
    correct: 8,
    answered: 10,
    accuracy: 80,
    topicCounts: { decimalArithmetic: 4, percentConversion: 3, discount: 3 },
  });
  assert.equal("challengeMode" in normalPayload, false);
  assert.equal("dailyDate" in normalPayload, false);

  const dailyPayload = buildGameResultPayload({
    gameId: "decimal-percent",
    classCode: "701",
    seatNumber: "05",
    totalRounds: 10,
    score: 100,
    correct: 8,
    answered: 10,
    accuracy: 80,
    topicCounts: { decimalArithmetic: 4, percentConversion: 3, discount: 3 },
    challengeMode: "daily",
    dailyDate: "2027-01-02",
  });
  assert.equal(dailyPayload.challengeMode, "daily");
  assert.equal(dailyPayload.dailyDate, "2027-01-02");
});
