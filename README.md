# 2026 數學遊戲

這是數學學習遊戲的主專案。此倉庫作為穩定的專案中心，所有已可玩的遊戲都收斂在 `main`，並以各自的 `games/<game-name>/` 資料夾管理。

## 專案目標

- 建立適合課堂學習與練習的數學遊戲。
- 讓每個遊戲能獨立快速原型化。
- 透過主分支共享專案規則、共用素材與教學筆記。
- 保護學生隱私，只使用班級代碼、組別或座號，不使用真實姓名。

## 分支策略

`main` 用於保存所有已可玩的遊戲與共享專案協調內容。新增功能時使用短期分支，完成後合併回 `main`：

```text
main
feature/<game-name>-<feature>
experiment/<prototype-name>
```

範例：

```text
feature/integer-battle-review-log
feature/fraction-runner-levels
feature/geometry-grid-teacher-mode
experiment/probability-cards
```

## 測試指令

使用 Node.js 22 執行所有單元測試：

```bash
npm test
```

GitHub Actions 會在每次推送到 `main` 時先執行單元測試，通過後只打包公開靜態檔案（`index.html`、`manifest.json`、`sw.js`、`games/`、`teacher/`、`shared/`）部署到 GitHub Pages。

## 目前狀態

GitHub repository：

```text
https://github.com/klin1976/2026-math-game-lab
```

線上發布頁：

```text
https://klin1976.github.io/2026-math-game-lab/
```

目前遊戲與頁面：

- `games/integer-battle/`：整數對戰（支援迷思誘答、開局防呆、錯題回顧、鍵盤 1–4 選答）
- `games/fraction-runner/`：分數跑者（修正約分互質與同／異分母題型、固定 4 選項、錯題回顧）
- `games/geometry-grid/`：幾何方格挑戰（支援題型篩選、SVG 邊長／頂點提示、錯題回顧）
- `teacher/`：教師成績總覽（摘要統計卡片、不重複座號、展開 `details`、座號排序、班級預填連結產生）

## Firebase 雲端成績

- 三個遊戲皆採用本機 `localStorage` 優先，並支援自動同步、手動「重新同步」與網路恢復（`online`）自動補傳至 Firestore `gameResults`。
- 班級代碼統一正規化為大寫，並支援 URL `?class=701A` 預填與記住最近使用的班級代碼。
- 日期篩選與 CSV 匯出檔名皆已改用瀏覽器本地時區（修正 UTC+8 早課漏查問題）。
- `shared/firebase/firebaseConfig.mjs` 已完成正式環境設定，並啟用 Google Auth、教師 allowlist 與 reCAPTCHA Enterprise App Check 強制驗證。
- 詳細設定步驟見 `docs/firebase-setup.md`。
