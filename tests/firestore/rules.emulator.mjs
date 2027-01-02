import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query,
  serverTimestamp, setDoc, where,
} from "firebase/firestore";
import { buildGameResultPayload } from "../../shared/records/cloudRecords.mjs";

const projectId = "demo-math-game-rules";
const classCode = "EM-701";
const teacherEmail = "teacher@example.test";
const rounds = { totalRounds: 10, correct: 7, answered: 10, accuracy: 70 };
const results = [
  { gameId: "fraction-runner", score: 40, mode: "mixed", roundSeconds: 30, bestStreak: 3, correct: 6, answered: 7 },
  { gameId: "integer-battle", score: 700, level: "normal", operations: "add", result: "victory", ...rounds },
  { gameId: "geometry-grid", score: 70, topicCounts: { area: 3, perimeter: 3, coordinate: 4 }, ...rounds },
  { gameId: "decimal-percent", score: 130, topicCounts: { decimalArithmetic: 4, percentConversion: 3, discount: 3 }, ...rounds },
];

let env;

function payload(result, minute, code = classCode) {
  return buildGameResultPayload({
    ...result,
    classCode: code,
    seatNumber: "07",
    finishedAt: new Date(Date.UTC(2026, 5, 15, 8, minute)).toISOString(),
  }, serverTimestamp());
}

function classResults(db) {
  return query(
    collection(db, "gameResults"),
    where("classCode", "==", classCode),
    orderBy("finishedAtIso", "desc"),
    limit(500),
  );
}

before(async () => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", /^127\.0\.0\.1:\d+$/, "Start the local Firestore Emulator before running this suite.");
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: await readFile(new URL("../../firestore.rules", import.meta.url), "utf8") },
  });
  await env.clearFirestore();
});

after(async () => {
  await env?.cleanup();
});

for (const [minute, result] of results.entries()) {
  test(`未登入遊戲端可新增 ${result.gameId} 的合規成績`, async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(setDoc(doc(db, "gameResults", result.gameId), payload(result, minute)));
  });
}

test("拒絕遊戲端寫入負分", async () => {
  const db = env.unauthenticatedContext().firestore();
  const invalid = { ...payload(results[0], 0), score: -1 };
  await assertFails(setDoc(doc(db, "gameResults", "invalid-score"), invalid));
});

test("拒絕超過各遊戲合理上限的分數", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, "gameResults", "geo-overcap"), { ...payload(results[2], 1), score: 121 }));
  await assertFails(setDoc(doc(db, "gameResults", "dec-overcap"), { ...payload(results[3], 2), score: 221 }));
  await assertFails(setDoc(doc(db, "gameResults", "int-overcap"), { ...payload(results[1], 3), score: 2001 }));
  await assertFails(setDoc(doc(db, "gameResults", "frac-overcap"), { ...payload(results[0], 4), score: 50001 }));
});

test("拒絕 accuracy 與 correct/answered 不一致的成績", async () => {
  const db = env.unauthenticatedContext().firestore();
  const base = payload(results[2], 5);
  const inconsistent = {
    ...base,
    details: { ...base.details, correct: 7, answered: 10, accuracy: 90 },
  };
  await assertFails(setDoc(doc(db, "gameResults", "inconsistent-accuracy"), inconsistent));
});

test("相容舊格式 fraction-runner（缺少 correct/answered/accuracy）", async () => {
  const db = env.unauthenticatedContext().firestore();
  const legacy = {
    schemaVersion: 1,
    gameId: "fraction-runner",
    classCode,
    seatNumber: "08",
    score: 50,
    finishedAtIso: new Date(Date.UTC(2026, 5, 15, 8, 6)).toISOString(),
    createdAt: serverTimestamp(),
    source: "github-pages",
    details: {
      mode: "mixed",
      roundSeconds: 60,
      bestStreak: 4,
    },
  };
  await assertSucceeds(setDoc(doc(db, "gameResults", "legacy-fraction"), legacy));
});

test("每日挑戰合法配對可寫入，配對缺失或格式錯誤遭拒絕", async () => {
  const db = env.unauthenticatedContext().firestore();
  const base = payload(results[3], 7);
  await assertSucceeds(setDoc(doc(db, "gameResults", "daily-valid"), {
    ...base,
    challengeMode: "daily",
    dailyDate: "2027-01-02",
  }));
  await assertFails(setDoc(doc(db, "gameResults", "daily-missing-date"), {
    ...base,
    challengeMode: "daily",
  }));
  await assertFails(setDoc(doc(db, "gameResults", "daily-missing-mode"), {
    ...base,
    dailyDate: "2027-01-02",
  }));
  await assertFails(setDoc(doc(db, "gameResults", "daily-bad-mode"), {
    ...base,
    challengeMode: "weekly",
    dailyDate: "2027-01-02",
  }));
  await assertFails(setDoc(doc(db, "gameResults", "daily-bad-date"), {
    ...base,
    challengeMode: "daily",
    dailyDate: "2027/01/02",
  }));
});

test("未登入與已登入非教師皆無法讀取單筆或依班級查詢", async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "gameResults", "read-check"), payload(results[0], 3));
  });
  const anonymous = env.unauthenticatedContext().firestore();
  const student = env.authenticatedContext("student", { email: "student@example.test" }).firestore();
  for (const db of [anonymous, student]) {
    await assertFails(getDocFromServer(doc(db, "gameResults", "read-check")));
    await assertFails(getDocsFromServer(classResults(db)));
  }
});

test("授權教師只查到指定班級的成績，並依完成時間倒序排列", async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "teachers", teacherEmail), { role: "teacher" });
  });
  const game = env.unauthenticatedContext().firestore();
  for (const [minute, result] of results.entries()) {
    await setDoc(doc(game, "gameResults", result.gameId), payload(result, minute));
  }
  await setDoc(doc(game, "gameResults", "another-class"), payload(results[0], 3, "EM-702"));

  const teacher = env.authenticatedContext("teacher", { email: teacherEmail }).firestore();
  const snapshot = await assertSucceeds(getDocsFromServer(classResults(teacher)));
  assert.deepEqual(snapshot.docs.map((result) => result.id), results.map((result) => result.gameId).reverse());
  assert.ok(snapshot.docs.every((result) => result.data().classCode === classCode));
});
