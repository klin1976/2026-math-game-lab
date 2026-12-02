---
project: 2026mathgame
type: project-cockpit
created: 2026-06-10
status: active
repo: "<目前電腦的磁碟機代號>:/我的雲端硬碟/Codex/2026mathgame"
github: https://github.com/klin1976/2026-math-game-lab
pages: https://klin1976.github.io/2026-math-game-lab/
branch: main
updated: 2026-12-02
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
- 三個遊戲已接上第一階段 Firebase 雲端成績骨架：本機紀錄優先、Firestore 同步、教師頁查詢與 CSV 匯出。
- `幾何方格挑戰` 已改為固定 10 題回合，並加入教師設定、本機成績紀錄、CSV 匯出與雲端同步狀態。
- 前端由 GitHub Pages 提供，雲端成績儲存在 Firestore `gameResults`。
- Firebase project display name：`2026-math-game-lab`；實際 Project ID：`math-game-lab`。
- Firebase Web app config 已填入 `shared/firebase/firebaseConfig.mjs`；Firestore rules/indexes 已部署到 `math-game-lab`。
- 教師 allowlist 已建立：`teachers/klin1007@gmail.com`，`role = "teacher"`。
- Firebase Authentication 已啟用 Google 登入，OAuth 授權網域已加入 `klin1976.github.io`。
- Firestore 已啟用 `gameResults` 集合複合索引（`classCode` 升冪、`finishedAtIso` 降冪，索引 ID `CICAgOi3kJAK`）。本機定義已補入 `firestore.indexes.json`。
- Firebase Web App 已註冊 reCAPTCHA Enterprise（Fraud Defense）。Cloud Firestore 與 Authentication 均已啟用 App Check 強制驗證。前端修正已隨提交 `d25dac1` 發布至 GitHub Pages。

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

### 2026-12-02 分數跑者課前檢查發布

- 課前以授課裝置開啟遊戲，確認可選「異分母加減」與「60 秒」。若找不到原分頁，在目前瀏覽器開新分頁並進入正式站。 [分數跑者正式站](https://klin1976.github.io/2026-math-game-lab/games/fraction-runner/)
- 用有教師權限的 Google 帳號登入，確認教師頁顯示「登出」且「查詢」可操作。若仍顯示「尚未登入」，再按一次「Google 登入」，完成帳號選擇後回到教師頁確認。若仍無法查詢，先在觀察表記下座號與遊戲頁的最近成績，待登入恢復後核對。 [教師成績總覽](https://klin1976.github.io/2026-math-game-lab/teacher/)
- 只包含 `trial-guide.md` 的提交 `362f8e9` 已推送至 `main`，GitHub Pages 部署成功。線上教學文件回傳 HTTP 200，與提交逐位元組一致，且已確認可看到課前檢查與 Google 登入重試步驟。 [部署紀錄](https://github.com/klin1976/2026-math-game-lab/actions/runs/46795091159) · [線上教學文件](https://klin1976.github.io/2026-math-game-lab/games/fraction-runner/teaching/trial-guide.md)

### 2026-12-02 分數跑者課前演練

- 使用虛構班級 `QAFR261202`、座號 `96` 在正式站選「異分母加減」完成一局 60 秒，得到 **70 分、最高連勝 5 題**。遊戲頁顯示成績已同步到教師雲端紀錄。 [分數跑者正式站](https://klin1976.github.io/2026-math-game-lab/games/fraction-runner/)
- 教師頁依班級 `QAFR261202`、遊戲「分數跑者」及日期 `2026-12-02` 篩選，查到 1 筆成績。匯出 CSV 後讀回確認僅有 1 筆，遊戲、班級、座號、分數與最高連勝都與教師頁一致。 [教師成績總覽](https://klin1976.github.io/2026-math-game-lab/teacher/)
- 原先開啟的遊戲分頁未出現在可接手的分頁清單中。重新開啟正式站後，選擇題型、作答、結算與同步都順利完成。
- 教師頁第一次 Google 登入未完成，畫面顯示無法讀取雲端成績。再點一次「Google 登入」後成功，接著查詢與匯出皆正常。

### 2026-12-02 分數跑者試玩教材發布

- 10 分鐘小班試玩使用「異分母加減」，每人完成一局 60 秒。教學流程包含學生操作、課中觀察、教師頁成績核對與離場題補練判斷。 [格式化教學流程](https://github.com/klin1976/2026-math-game-lab/blob/5f282a9fa1fcc350899ac645f948ad0477b08494/games/fraction-runner/teaching/trial-guide.md) · [Pages Markdown 原檔](https://klin1976.github.io/2026-math-game-lab/games/fraction-runner/teaching/trial-guide.md)
- 教師觀察表為單頁 A4 橫式，每張可依座號記錄 8 位學生的分數、最高連勝、同步狀態、課中錯例、離場題與補練安排。 [下載教師觀察表](https://klin1976.github.io/2026-math-game-lab/games/fraction-runner/teaching/observation-sheet.pdf)
- 提交 `5f282a9` 的 GitHub Pages 部署成功。Pages 的教學原檔與觀察表連結均回傳 HTTP 200，兩份下載檔案都與提交逐位元組一致。GitHub 的格式化教學頁也已確認有可點選的觀察表連結。 [部署紀錄](https://github.com/klin1976/2026-math-game-lab/actions/runs/46779792815)

### 2026-12-01 GitHub Pages 發布 `8902bd4`

- 推送至 `main` 後，首次部署回報找不到 `github-pages` artifact。GitHub API 事後查得到同名且未過期的 artifact，可能是部署步驟查詢時尚未可見。 [首次失敗紀錄](https://github.com/klin1976/2026-math-game-lab/actions/runs/46555831202)
- 手動重新觸發 GitHub Pages workflow，確認同一提交 `8902bd4` 部署成功。 [重新部署成功紀錄](https://github.com/klin1976/2026-math-game-lab/actions/runs/46555935414)
- 部署後逐位元組比對，兩份線上文件均回傳 HTTP 200，且各自與 `8902bd4` 內的對應檔案一致。 [專案駕駛艙](https://klin1976.github.io/2026-math-game-lab/docs/PROJECT_COCKPIT.md) · [Firebase 設定手冊](https://klin1976.github.io/2026-math-game-lab/docs/firebase-setup.md)

### 2026-11-30 Firestore Emulator 權限測試

本機 Firestore Emulator **6 項全數通過**，既有 Node.js 單元測試 **36 項全數通過**。

| 權限測試 | 結果 |
| --- | --- |
| 未登入的分數跑者新增合規成績 | 通過 |
| 未登入的整數對戰新增合規成績 | 通過 |
| 未登入的幾何方格挑戰新增合規成績 | 通過 |
| 遊戲端寫入負分遭拒 | 通過 |
| 未登入與已登入非教師皆無法讀取單筆或依班級查詢 | 通過 |
| 授權教師只查到指定班級的三筆成績，依完成時間由新到舊排序 | 通過 |

使用 Node.js 22、Java 21，從 repo 根目錄執行下列 PowerShell 指令。Emulator 在 `127.0.0.1:8180` 啟動，使用本機 demo 專案與虛構資料。

```powershell
Push-Location tests/firestore
npm ci
Pop-Location
npx --yes firebase-tools@14.10.1 emulators:exec --only firestore --project demo-math-game-rules "node --test tests/firestore/rules.emulator.mjs"
$mathTests = rg --files -g '*.test.mjs' games shared
node --test @mathTests
```

測試載入 repo 的 `firestore.rules`。正式環境的複合索引與 App Check 強制驗證沿用 GitHub Pages 的實測結果。

### 2026-11-30 GitHub Pages 重新部署

- `0ad6133` 的首次部署中，artifact 上傳步驟成功，但部署步驟回報找不到 `github-pages`。事後透過 GitHub API 查到同一次執行的 artifact，名稱正確且尚未過期。推測部署查詢時，上傳完成的 artifact 尚未可見，GitHub 未確認此次執行的根因。 [失敗紀錄](https://github.com/klin1976/2026-math-game-lab/actions/runs/46336522969) · [同類問題追蹤](https://github.com/actions/deploy-pages/issues/451)
- 從 `main` 手動觸發全新的 workflow 執行，確認部署的提交仍是 `0ad6133`，執行結果為成功。 [成功紀錄](https://github.com/klin1976/2026-math-game-lab/actions/runs/46337292554)
- 部署後下載兩個線上檔案，均回傳 HTTP 200，且與 `0ad6133` 中的對應檔案逐位元組一致。 [專案駕駛艙](https://klin1976.github.io/2026-math-game-lab/docs/PROJECT_COCKPIT.md) · [Firestore 索引定義](https://klin1976.github.io/2026-math-game-lab/firestore.indexes.json)

2026-11-30 在 App Check 強制驗證啟用後重測。Authentication 拒絕未帶有效 App Check 權杖的請求（HTTP 401）。在 GitHub Pages 登出後重新以 Google 登入教師頁成功，三款遊戲各完成一局，遊戲端均顯示已同步。教師頁依虛構班級 `QAEN261130` 篩選，成功查到座號 `97` 的三筆新成績。

| 遊戲 | 分數 | 表現 |
| --- | ---: | --- |
| 整數對戰 | 100 | 正確率 10% |
| 分數跑者 | 10 | 最高連勝 1 |
| 幾何方格挑戰 | 20 | 正確率 20% |

```powershell
node --test games/fraction-runner/tests/fractionCore.test.mjs games/fraction-runner/tests/localRecords.test.mjs games/integer-battle/tests/integerBattleCore.test.mjs games/integer-battle/tests/localRecords.test.mjs games/geometry-grid/tests/geometryGridCore.test.mjs games/geometry-grid/tests/localRecords.test.mjs shared/records/cloudRecords.test.mjs
```

結果：36 項測試全部通過。

2026-06-15 GitHub Pages 部署檔檢查：`分數跑者` 的教師設定、本機紀錄、CSV 匯出與跑者動畫相關 HTML/CSS/JS 均已在線上版本命中。Codex headless browser runtime 在本機沙盒中無法啟動，因此本次以部署檔抓取確認，仍建議 push 後人工開啟頁面看一次互動。

2026-06-14 本機檢查：`http://127.0.0.1:4173/games/fraction-runner/` 回應 HTTP 200。先前 headless Chrome 已可產生桌機與手機截圖，但 Codex 影像檢視工具無法讀取 `C:\tmp` 截圖，因此仍建議人工看一次發布後頁面。

## 最近紀錄

- 2026-12-02 隨 `362f8e9` 發布分數跑者課前檢查與 Google 登入重試步驟，並完成 Pages 線上文件驗證。

- 2026-12-02 完成分數跑者課前演練。虛構班級 `QAFR261202` 的 96 號成績已同步，教師頁查詢與 CSV 匯出驗證通過。

- 2026-12-02 已發布分數跑者 10 分鐘異分母加減試玩流程與教師觀察表，並完成 `5f282a9` 的線上教材開啟及下載驗證。

- 2026-12-01：Firestore Emulator 測試、設定和文件已隨 `8902bd4` 推送至 `main`。GitHub Pages 重新部署後完成線上文件比對，本次發布未執行 Firebase 部署。

- 2026-11-30：新增 Firestore Emulator 權限測試，6 項權限測試與 36 項既有單元測試均通過。重跑步驟記於本駕駛艙與 `docs/firebase-setup.md`。

- 2026-11-30：新增 OAuth 授權網域，修復 Firestore 班級篩選缺少複合索引的問題，並用 `QA261130` 核對篩選與 CSV 匯出。
- 2026-11-30：修正 Web App 未註冊 App Check 導致的 HTTP 400，切換至 reCAPTCHA Enterprise，啟用兩項服務的強制驗證並完成 `QAEN261130` 正式站重測。

- 2026-06-15：三個遊戲加入 Firebase 雲端成績同步骨架，新增共用 Firebase client、cloud record payload、Firestore rules/indexes、教師成績總覽頁。
- 2026-06-15：`幾何方格挑戰` 改為固定 10 題回合，加入教師設定、本機成績紀錄、CSV 匯出與雲端同步狀態。
- 2026-06-15：新增 `docs/firebase-setup.md`，記錄 Firebase Console、Firestore、Auth、App Check 與教師 allowlist 設定步驟。
- 2026-06-15：`整數對戰` 新增教師設定、本機成績記錄與 CSV 匯出；資料只使用班級代碼與座號，不記錄姓名。
- 2026-06-15：確認 GitHub Pages 上 `分數跑者` 的教師設定、本機紀錄、CSV 匯出與跑者動畫部署檔均存在。
- 2026-06-15：`整數對戰` 核心與本機紀錄測試 10 項全部通過，準備提交並推送到 GitHub。
- 2026-06-14：`分數跑者` 新增教師設定、本機成績記錄與 CSV 匯出；資料只使用班級代碼與座號，不記錄姓名。
- 2026-06-14：`分數跑者` 跑者角色加入待機與跑步動畫，修正角色看起來不會動的問題。
- 2026-06-14：完整測試 22 項全部通過，準備提交並推送到 GitHub。
- 2026-06-11：將專案儀表板路徑改為動態磁碟機代號寫法，避免固定在單一電腦的掛載位置。
- 2026-06-10：GitHub Pages 已發布成功，入口頁與三個遊戲網址已記錄。

## 未解事項


## 下次開工建議

1. 若 Pages 再次回報找不到 artifact，先查該次執行的 artifact 名稱與狀態，再視結果觸發新的 workflow 執行。
