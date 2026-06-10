# 2026 數學遊戲 - 代理協作規則

## 專案角色

此倉庫是數學學習遊戲的主專案。所有已可玩的遊戲應收斂在 `main`，並以 `games/<game-name>/` 資料夾彼此隔離。

`main` 是穩定的專案中心，用於共享文件、專案規則、可重用素材、跨遊戲慣例，以及所有已可玩的遊戲版本。

## Obsidian 專案儀表板

專案開工與收工時，請使用這份 Obsidian 筆記作為上下文：

```text
2026Codex/2026mathgame/PROJECT_COCKPIT.md
```

當專案狀態改變時，請同步更新 repo 內的 `docs/PROJECT_COCKPIT.md` 與 Obsidian 筆記。

## GitHub Repository

此專案的 GitHub repository：

```text
https://github.com/klin1976/2026-math-game-lab
```

只有在使用者明確要求時才 commit、push 或建立 GitHub 相關設定。

## 課堂隱私規則

- 不提交學生真實姓名、私人聯絡資料、API 金鑰、權杖、密碼或正式環境憑證。
- 學生相關測試資料只使用班級代碼、組別或座號。
- 範例資料必須是虛構且小量的資料。
- 本機祕密資料只能放在已忽略的 `.env` 檔案中。

## 開發規則

- 編輯前先檢查現有專案內容。
- 變更範圍應限制在目前功能分支、目標遊戲資料夾或正在更新的共享專案檔案。
- 優先交付小而可玩的增量，不做大型未完成重寫。
- 新增遊戲時，請記錄遊戲目標、目標數學概念、操作方式與預期學習成效。
- 當遊戲邏輯、計分、隨機出題或答案檢查改變時，請加入聚焦的測試或驗證紀錄。
- 使用者介面文字應讓學生與教師容易理解；避免在應用程式內放入不必要的功能說明。

## 分支模式

- `main`：穩定的專案中心與共享慣例。
- `feature/<game-name>-<feature>`：針對某個遊戲或共享功能的短期開發分支。
- `experiment/<short-name>`：可刪除或升級的暫時原型分支。

功能分支合併回 `main` 前，請摘要：

- 數學主題與目標年級範圍
- 遊戲循環
- 教師控制項或報表功能
- 已知限制
- 已完成的測試或手動驗證

## 遊戲資料夾規則

- 每個可玩的遊戲放在 `games/<game-name>/`。
- 每個遊戲應保留自己的 `README.md`、`index.html`、`styles.css`、`src/` 與 `tests/`。
- 修改單一遊戲時，優先只碰該遊戲資料夾；跨遊戲共用規則或文件才修改 repo 根目錄與 `docs/`。
- 不長期維護 `game/<game-name>` 分支；若某遊戲未來要獨立成產品，再另行拆分 repository。

## 建議專案結構

當專案開始成長時，可使用此結構：

```text
docs/
  PROJECT_COCKPIT.md
  game-ideas.md
shared/
  assets/
  math/
games/
  <game-name>/
```

只有在真正需要時才建立資料夾。
