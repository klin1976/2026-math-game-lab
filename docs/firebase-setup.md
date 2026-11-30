# Firebase 設定手冊

此專案已接好前端程式、Firestore rules、indexes 與教師頁；正式同步前仍需在 Firebase Console 完成專案設定。

## 1. 建立 Firebase 專案

1. Firebase project 顯示名稱：`2026-math-game-lab`。
2. 實際 Project ID：`math-game-lab`。
3. Web app：`2026 Math Game Lab Web`。
4. Web app config 已填入 `shared/firebase/firebaseConfig.mjs`。
5. Firestore Database 已可用，rules/indexes 已部署到 `math-game-lab`。
6. 啟用 Authentication 的 Google provider。
7. Web app 已在 Firebase App Check 註冊 Fraud Defense（reCAPTCHA Enterprise），網站金鑰已填入 `appCheckSiteKey`。

## 2. 部署 Firestore 設定

```powershell
firebase deploy --only firestore
```

目前已成功部署到 `math-game-lab`。之後修改 `firestore.rules` 或 `firestore.indexes.json` 後，再重新執行此命令。

## 3. 建立教師 allowlist

已在 Firestore 建立文件：

```text
teachers/klin1007@gmail.com
```

文件內容可先使用：

```json
{
  "role": "teacher"
}
```

只有 allowlist 內的 Google 帳號能讀取 `gameResults`。目前已加入 `klin1007@gmail.com`。

## 4. GitHub Pages App Check

在 Google Cloud Fraud Defense 的網站評分金鑰中設定允許網域：

```text
klin1976.github.io
```

前端使用 `ReCaptchaEnterpriseProvider`。在 GitHub Pages 確認 App Check 權杖交換成功，並驗證教師登入、班級篩選及三款遊戲的成績同步後，再啟用強制驗證。

## 5. 驗收

1. 在三個遊戲各完成一回合。
2. 確認本機最近成績有新增紀錄。
3. Firebase 設定完成後，確認紀錄同步到 Firestore `gameResults`。
4. 使用教師 allowlist 帳號開啟 `/teacher/`。
5. 測試班級、遊戲、日期篩選與 CSV 匯出。

## 6. 本機 Firestore 權限測試

從 repo 根目錄執行。需要 Node.js 22 與 Java 21。

```powershell
Push-Location tests/firestore
npm ci
Pop-Location
npx --yes firebase-tools@14.10.1 emulators:exec --only firestore --project demo-math-game-rules "node --test tests/firestore/rules.emulator.mjs"
```

測試會載入 repo 的 `firestore.rules`，以虛構資料驗證三款遊戲寫入、拒絕不合規寫入、拒絕非教師讀取，以及授權教師依班級查詢。Firestore Emulator 不檢查正式環境的複合索引或 App Check 強制驗證。
