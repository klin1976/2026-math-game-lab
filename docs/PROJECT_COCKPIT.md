---
project: 2026mathgame
type: project-cockpit
created: 2026-06-10
status: active
repo: "<目前電腦的磁碟機代號>:/我的雲端硬碟/Codex/2026mathgame"
github: https://github.com/klin1976/2026-math-game-lab
pages: https://klin1976.github.io/2026-math-game-lab/
branch: main
updated: 2026-06-11
---

# 2026 數學遊戲專案儀表板

## 目的

這是 2026 數學遊戲主專案。`main` 保留共享規則、文件、協作紀錄，以及所有已可玩的遊戲；新功能使用短期分支開發，完成後合併回 `main`。

## 目前狀態

- 本機專案位置：`<目前電腦的磁碟機代號>:/我的雲端硬碟/Codex/2026mathgame`
- 路徑說明：磁碟機代號依開啟此專案的電腦與 Google Drive 掛載狀態為準，不固定為 `G:` 或 `I:`。
- Git 目前分支：`main`
- GitHub repository：`https://github.com/klin1976/2026-math-game-lab`
- GitHub Pages：`https://klin1976.github.io/2026-math-game-lab/`
- GitHub Pages 已透過 Actions workflow 發布成功
- 已建立三個第一版可玩靜態遊戲：`整數對戰`、`分數跑者`、`幾何方格挑戰`
- 專案文件、前端使用者介面文字、測試描述與 `.gitignore` 註解皆以正體中文撰寫
- 目前沒有後端程式或資料庫結構
- 是否使用 Firebase 尚未決定

## 專案規則

- 不把學生真實姓名、聯絡資料、密碼、API 金鑰或權杖放進倉庫。
- 課堂資料使用班級代碼、組別或座號。
- 每個遊戲資料夾專注一個遊戲。
- `main` 維持為穩定的專案中心。

## 分支策略

```text
main                                  共享專案中心與所有可玩遊戲
feature/<game-name>-<feature>          短期功能開發
experiment/<short-name>                暫時原型
```

不長期維護 `game/<game-name>` 分支；若某遊戲未來要獨立成產品，再另行拆分 repository。

## 發布設定

- Workflow：`發布 GitHub Pages`
- Workflow 檔案：`.github/workflows/deploy-pages.yml`
- 觸發：push 到 `main`，或手動 `workflow_dispatch`
- Pages build type：`workflow`
- 發布根目錄：專案根目錄 `.`

## 遊戲網址

- 入口頁：`https://klin1976.github.io/2026-math-game-lab/`
- 整數對戰：`https://klin1976.github.io/2026-math-game-lab/games/integer-battle/`
- 分數跑者：`https://klin1976.github.io/2026-math-game-lab/games/fraction-runner/`
- 幾何方格挑戰：`https://klin1976.github.io/2026-math-game-lab/games/geometry-grid/`

## 本次驗證

```powershell
node --test games/integer-battle/tests/integerBattleCore.test.mjs games/fraction-runner/tests/fractionCore.test.mjs games/geometry-grid/tests/geometryGridCore.test.mjs
```

結果：17 項測試全部通過。

發布後 URL 檢查：入口頁與三個遊戲頁皆回應 HTTP 200。

2026-06-10 收工檢查：Git 工作區乾淨，`main` 與 `origin/main` 無本機差異；本次未新增程式碼變更，未重新執行測試。

## 最近紀錄

- 2026-06-11：將專案儀表板路徑改為動態磁碟機代號寫法，避免固定在單一電腦的 `G:` 或 `I:` 掛載位置。
- 2026-06-10：完成開工與收工同步；確認目前分支為 `main`、工作區乾淨。
- 2026-06-10：GitHub Pages 已發布成功，入口頁與三個遊戲網址已記錄。

## 未解事項

- 內建瀏覽器自動化仍受本機 Windows 沙盒限制，尚未完成視覺冒煙測試。
- 尚未決定是否加入 Firebase、教師模式或成績記錄。

## 下次開工建議

1. 用瀏覽器手動點開三個遊戲頁，確認視覺與互動體驗。
2. 規劃第一個短期功能分支，例如 `feature/fraction-runner-levels`。
3. 視課堂需求決定是否加入教師模式或成績記錄。
