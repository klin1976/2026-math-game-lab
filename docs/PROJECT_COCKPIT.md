---
project: 2026mathgame
type: project-cockpit
created: 2026-06-10
status: active
repo: "<目前電腦的磁碟機代號>:/我的雲端硬碟/Codex/2026mathgame"
github: https://github.com/klin1976/2026-math-game-lab
pages: https://klin1976.github.io/2026-math-game-lab/
branch: main
updated: 2026-06-15
---

# 2026 數學遊戲專案儀表板

## 目的

這是 2026 數學遊戲主專案。`main` 保留共享規則、文件、協作紀錄，以及所有已可玩的遊戲；新功能使用短期分支開發，完成後合併回 `main`。

## 目前狀態

- 本機專案位置：`<目前電腦的磁碟機代號>:/我的雲端硬碟/Codex/2026mathgame`
- 路徑說明：磁碟機代號依開啟此專案的電腦與 Google Drive 掛載狀態為準，不固定為 `G:`、`I:` 或 `J:`。
- Git 目前分支：`main`
- GitHub repository：`https://github.com/klin1976/2026-math-game-lab`
- GitHub Pages：`https://klin1976.github.io/2026-math-game-lab/`
- GitHub Pages 已透過 Actions workflow 發布成功
- 已建立三個第一版可玩靜態遊戲：`整數對戰`、`分數跑者`、`幾何方格挑戰`
- `分數跑者` 已加入第一版教師設定與本機成績記錄：班級代碼、座號、題型、回合時間、最近 20 筆 localStorage 紀錄與 CSV 匯出。
- `分數跑者` 跑者角色已加入待機與進行中動畫，答對時仍會往終點前進。
- `整數對戰` 已套用同一套教師設定與本機成績記錄模式：班級代碼、座號、難度、運算、回合數、最近 20 筆 localStorage 紀錄與 CSV 匯出。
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
node --test games/integer-battle/tests/integerBattleCore.test.mjs games/integer-battle/tests/localRecords.test.mjs
```

結果：10 項測試全部通過。

2026-06-15 GitHub Pages 部署檔檢查：`分數跑者` 的教師設定、本機紀錄、CSV 匯出與跑者動畫相關 HTML/CSS/JS 均已在線上版本命中。Codex headless browser runtime 在本機沙盒中無法啟動，因此本次以部署檔抓取確認，仍建議 push 後人工開啟頁面看一次互動。

2026-06-14 本機檢查：`http://127.0.0.1:4173/games/fraction-runner/` 回應 HTTP 200。先前 headless Chrome 已可產生桌機與手機截圖，但 Codex 影像檢視工具無法讀取 `C:\tmp` 截圖，因此仍建議人工看一次發布後頁面。

## 最近紀錄

- 2026-06-15：`整數對戰` 新增教師設定、本機成績記錄與 CSV 匯出；資料只使用班級代碼與座號，不記錄姓名。
- 2026-06-15：確認 GitHub Pages 上 `分數跑者` 的教師設定、本機紀錄、CSV 匯出與跑者動畫部署檔均存在。
- 2026-06-15：`整數對戰` 核心與本機紀錄測試 10 項全部通過，準備提交並推送到 GitHub。
- 2026-06-14：`分數跑者` 新增教師設定、本機成績記錄與 CSV 匯出；資料只使用班級代碼與座號，不記錄姓名。
- 2026-06-14：`分數跑者` 跑者角色加入待機與跑步動畫，修正角色看起來不會動的問題。
- 2026-06-14：完整測試 22 項全部通過，準備提交並推送到 GitHub。
- 2026-06-11：將專案儀表板路徑改為動態磁碟機代號寫法，避免固定在單一電腦的掛載位置。
- 2026-06-10：GitHub Pages 已發布成功，入口頁與三個遊戲網址已記錄。

## 未解事項

- Firebase、教師端集中管理與跨裝置同步尚未導入。
- 發布到 GitHub Pages 後，建議再手動開啟 `整數對戰` 確認本機紀錄、CSV 匯出與手機版版面。
- `幾何方格挑戰` 尚未套用本機成績記錄模式；它目前比較偏無限練習，若要導入需先設計回合結束條件。

## 下次開工建議

1. 查看 GitHub Pages 發布後的 `整數對戰`，確認教師設定、本機紀錄、CSV 匯出與手機版版面。
2. 評估是否替 `幾何方格挑戰` 設計回合制，讓它也能接上本機成績記錄模式。
3. 再決定是否規劃 Firebase / Firestore 作為跨裝置同步的第二階段。
