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

不建議長期維護 `game/<game-name>` 分支；這個專案是數學遊戲教學庫，使用單一主分支搭配短期功能分支會更容易維護、測試與部署。

## 遊戲筆記建議格式

每個遊戲資料夾請加入一份簡短筆記，回答下列問題：

- 這個遊戲練習哪一個數學概念？
- 適合哪個年級或學習程度？
- 核心遊戲循環是什麼？
- 遊戲如何檢查答案或計分？
- 教師應該能調整哪些設定？
- 已完成哪些手動或自動測試？

## 目前狀態

本專案於 2026-06-10 初始化，作為 2026 數學遊戲工作的主倉庫。

GitHub repository：

```text
https://github.com/klin1976/2026-math-game-lab
```

線上發布頁：

```text
https://klin1976.github.io/2026-math-game-lab/
```

目前遊戲資料夾：

```text
games/integer-battle/
games/fraction-runner/
games/geometry-grid/
```

目前三個遊戲都已有第一個可玩靜態版本。

## Firebase 雲端成績

專案已加入第一階段 Firebase 整合骨架：

- 三個遊戲會先保留 localStorage 本機成績，再嘗試同步到 Firestore。
- 教師頁位於 `teacher/`，使用 Google 登入讀取雲端成績。
- Firebase Web config 尚需填入 `shared/firebase/firebaseConfig.mjs`。
- 詳細設定步驟見 `docs/firebase-setup.md`。

## 下一步

在本機執行各遊戲靜態頁面：

```text
games/integer-battle/index.html
games/fraction-runner/index.html
games/geometry-grid/index.html
```
