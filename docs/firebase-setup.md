# Firebase 設定手冊

此專案已接好前端程式、Firestore rules、indexes 與教師頁；正式同步前仍需在 Firebase Console 完成專案設定。

## 1. 建立 Firebase 專案

1. Firebase project 顯示名稱：`2026-math-game-lab`。
2. 實際 Project ID：`math-game-lab`。
3. Web app：`2026 Math Game Lab Web`。
4. Web app config 已填入 `shared/firebase/firebaseConfig.mjs`。
5. Firestore Database 已可用，rules/indexes 已部署到 `math-game-lab`。
6. 啟用 Authentication 的 Google provider。
7. App Check 已使用 reCAPTCHA v3，site key 已填入 `appCheckSiteKey`。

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

App Check 設定中加入允許網域：

```text
klin1976.github.io
```

App Check site key 已填入 repo。正式啟用 enforcement 前，建議先觀察 App Check request 是否正常。

## 5. 驗收

1. 在三個遊戲各完成一回合。
2. 確認本機最近成績有新增紀錄。
3. Firebase 設定完成後，確認紀錄同步到 Firestore `gameResults`。
4. 使用教師 allowlist 帳號開啟 `/teacher/`。
5. 測試班級、遊戲、日期篩選與 CSV 匯出。
