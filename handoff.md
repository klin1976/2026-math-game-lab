# 2026-math-game-lab 待辦交接文件

日期：2027-01-01（Asia/Taipei）
分工（使用者指定）：Codex 出計畫（gpt-6.1-sol／medium）→ agy 實作（gemini-helium-medium／medium）→ 臭芋頭驗收退修（最多三輪）→ Codex 結案確認
工作副本：`~/workspace/math-game-workflow/repo`（git init，baseline commit 5e0e20a，內容等同 main ef8ad84）
邊界：只動工作副本；不部署；不改 firestore.rules；不改其他遊戲；不做本機多出的 next_steps 文件與 styles.css 修改；每段紀錄逐項對事實，不寫超出證據的敘述。
流程調整（2027-01-01 使用者補充指定）：模型協作透過 GitHub，交接文件 handoff.md 放 repo 根目錄；建立分支 `feat/geometry-next-button-cockpit`（從 main ef8ad84），每階段 commit 並 push 到該分支；最後開 PR（base main），停在 PR 不合併、不部署，等使用者拍板。

## 任務（只做這三項）

1. **幾何方格挑戰「下一題」按鈕全程停用修復**：2026-12-30 QA 發現按鈕停用但自動跳題可用。先查程式碼找根因（`games/geometry-grid/`），最小修復，不改其他遊戲行為；補聚焦測試或驗證紀錄。
2. **補記 `docs/PROJECT_COCKPIT.md`**：加入 2026-12-30 驗證段落與最近紀錄，`updated` 改 2027-01-01。事實如下（不得誇大）：
   - 27 檔更新推送 d7a9402；workflow 78897db（先跑測試通過才打包公開靜態檔部署 Pages，內部檔未公開，`/firestore.rules` 回 404）
   - 三款 QA（虛構班級 QA261230／座號 98、每款故意答錯 1 題）：整數對戰 805 分、7/8、正確率 88%；幾何方格挑戰 90 分、9/10、90%；分數跑者 90 分、實際 6/7；錯題回顧與雲端同步正常；幾何「下一題」按鈕全程停用但自動跳題可用；離線補傳未測
   - 分數跑者原本未記錄作答／答對題數與正確率；修復後測試 46/46、推送 ef8ad84；使用者部署新版 Firestore rules（released rules）；正式站 QA 136 分、答對 8/9、正確率 89%、最高連勝 8、同步正常
   - 教師總覽篩選 QA261230 共 4 筆與預期相符；摘要平均分數 280、平均正確率 89%、最高連勝 8；CSV 表頭與 4 列逐筆一致
   - Firestore Rules Emulator：Muse VM 多輪嘗試（Java 21 JRE/JDK、Java 25、firebase-tools 14.10.1 與最新版、Node 22/24、移除 proxy）皆在 loadFirestoreRules 回 http2 exception，6 項未真正執行，判定 VM Emulator 環境問題；**待使用者 Windows 本機重跑，尚未通過**——cockpit 必須誠實標待驗證，不可寫已通過
   - 本機 git 超長路徑坑（Google 雲端硬碟深層路徑加 Codex checkpoint 參照，Filename too long）與 `subst X:` 短路徑映射解法可簡記
3. **離線補傳評估**：只評估現有程式碼與測試是否已覆蓋；已有覆蓋註明證據；若無且可用聚焦單元測試補上則補；否則列為未測，不硬做。

## 驗收標準（臭芋頭驗收，硬證據）

- `git diff` 逐檔檢查，變更只在任務範圍內
- `npm test`（repo 根目錄）全數通過，數字寫入驗收紀錄
- 幾何修復有聚焦測試或可重現驗證，根因說明對得上程式碼
- cockpit 內容逐項對上方事實，Emulator 標待驗證、未寫已通過，`updated: 2027-01-01`
- 離線補傳結論有程式碼／測試證據，或誠實列未測
- 不合格退回 agy 修，最多三輪

## Codex 計畫

產出：2027-01-01，Codex gpt-6.1-sol／medium，耗時約 47 秒，5,607 tokens。限制：Codex 讀檔工具無法啟動（code-mode host 缺失），未能讀取 handoff.md 或查核 repo 現況，計畫依任務摘要制定，根因與既有測試覆蓋均標待確認，不宣稱已驗證。計畫要點：

- **開工前**：agy 先讀 handoff.md、適用的 AGENTS.md、docs/PROJECT_COCKPIT.md、games/geometry-grid/、shared/records/ 與各遊戲 tests/；記錄分支與既有未提交變更；不 commit／push／部署。Obsidian 筆記同步不在本次範圍，列待辦。
- **任務一（按鈕修復）**：根因假設為按鈕初始停用後缺少解除停用的狀態更新，或啟用條件與實際遊戲狀態不一致，待程式確認。從按鈕 HTML、disabled 指派、事件綁定與狀態更新函式追蹤開始／答對／答錯／換題／結束流程；對照自動跳題路徑是否同入口、計時器是否可能重複觸發。改法：在既有狀態更新位置修正啟用條件或遺漏呼叫，最小變更；保留自動跳題，手動點擊與待執行自動跳題衝突時沿用現有取消機制，必要時補最小防重入；不可直接移除所有停用條件。測試：應可操作狀態下按鈕可用、點擊只前進一題、需停用狀態仍停用、自動跳題仍可用、手動換題後不被舊計時器再次換題；單元測試無法涵蓋 DOM 時補可重現驗證紀錄。
- **任務二（離線補傳評估）**：先盤點不預設缺陷。讀 shared/records/ 暫存／補傳觸發／成功移除／失敗保留流程與各遊戲接入方式；搜尋測試逐項對照實際斷言（測試名稱或模擬呼叫本身不算覆蓋證據）。已覆蓋記錄測試檔路徑、案例名稱、驗證行為與執行結果；缺覆蓋且可 mock 隔離者補聚焦單元測試（失敗保留、恢復補傳、成功移除；重複／併發依程式契約評估）；需大幅重構或外部環境者明列未測。明確區分 mock 單元測試、瀏覽器離線驗證與 Emulator 驗證，不得互相替代。
- **任務三（cockpit 補記）**：對照 handoff 與 cockpit 找缺漏；歷史驗證事實與本次新增驗證分開記錄，不回填。updated 改 2027-01-01；Emulator 明確標「待使用者本機重跑；尚未通過」。
- **執行順序**：讀交接與現況 → 重現按鈕問題並最小修復 → 離線補傳盤點 → 以實際結果更新 cockpit → 檢查 diff 與驗收清單。
- **風險**：誤解按鈕啟用時機、手動與自動跳題重複執行、把單元測試誤記為真實離線或 Emulator 驗證通過。
- **自我檢查清單**：根因已記錄且修復限幾何方格；下一題可用且只換一題、自動跳題正常；聚焦測試或可重現驗證已補；離線補傳覆蓋有證據、缺口已補測或明列未測；updated 2027-01-01、2026-12-30 段落與最近紀錄補齊；Emulator 標待重跑未通過；diff 無其他遊戲／firestore.rules／無關變更；未 commit／push／部署、無敏感資料。

## agy 實作紀錄

產出：2027-01-01，agy gemini-helium-medium／medium，耗時約 2 分 8 秒。agy 回報要點（驗收者已逐項核對，見驗收紀錄）：

- **按鈕根因**：基準程式碼並未遺漏解除停用。`handleChoice()` 在第 1–9 題作答後有執行 `elements.nextButton.disabled = false`，但同時啟動 1100ms 自動跳題計時器，到時 `nextRound()` → `startRound()` 重新停用；初始、作答前、第 10 題作答後與結算皆停用。因此正常遊玩僅作答後 1.1 秒內啟用，與 QA「全程停用」觀察相符（啟用窗口短）。
- **修復（邊界防呆兩處，保留 1100ms 自動跳題）**：`clearPendingTimeout()` 改 `pendingTimeoutId !== null`（避免 timer ID 為 0 漏清）；`nextRound()` 補 `roundNumber >= TOTAL_ROUNDS` 防護。新增 `games/geometry-grid/tests/nextButton.test.mjs` 2 項 DOM mock＋假計時器測試。
- **離線補傳**：原有覆蓋 0 項（既有測試僅 payload、CSV、摘要、createRecord 預設 pending、上限 20 筆、壞 JSON）；補傳流程分散在各遊戲 `app.mjs` 的 `syncPendingRecords()`。新增 `shared/records/cloudRecords.test.mjs` 1 項 `updateRecordCloudStatus` 狀態契約測試（failed 保留待補傳、synced 寫 cloudId 並退出待補傳、僅更新符合紀錄、非法狀態正規化 pending），未改共用補傳執行邏輯。
- **cockpit**：updated 改 2027-01-01，2026-12-30 歷史事實與 2027-01-01 本次紀錄分開補記，Emulator 標待使用者 Windows 本機重跑、尚未通過。
- **測試**：agy 回報基準 46/46、完成後 49/49。
- **未測**：Emulator 待本機重跑；真實瀏覽器離線補傳端對端；各遊戲 app.mjs 補傳整合（Firebase SDK 呼叫、window.online、重新同步按鈕、isSyncing 防重入、每批 5 筆）；真實瀏覽器按鈕視覺體驗（僅 DOM mock）；Obsidian 筆記未同步。

## 驗收紀錄

### 第 1 輪（2027-01-01，臭芋頭驗收）

硬證據：
- `git status`：變更僅 4 檔——`docs/PROJECT_COCKPIT.md`（+30/-1）、`games/geometry-grid/src/app.mjs`（+2/-2）、`shared/records/cloudRecords.test.mjs`（+61）、新增 `games/geometry-grid/tests/nextButton.test.mjs`。未動其他遊戲、firestore.rules。
- `npm test`（repo 根目錄，驗收者親跑）：49 tests／49 pass／0 fail。nextButton 單檔親跑 2/2 pass。
- 程式碼核對：`handleChoice()` 第 1–9 題作答後確有 `nextButton.disabled = false` 並啟動 1100ms 計時器，`startRound()` 重新停用，根因說明與程式碼相符；兩處防呆 diff 如 agy 回報。
- cockpit diff 逐項對事實：d7a9402／78897db／QA 數字／ef8ad84／46/46／教師總覽 4 筆與摘要／CSV／subst X: 皆正確；Emulator 明標待使用者 Windows 本機重跑、尚未通過，未寫已通過；updated 2027-01-01。
- 離線補傳：`syncPendingRecords` 確存在於三款遊戲 app.mjs；新增測試驗證 updateRecordCloudStatus 狀態契約，整合與端對端未測已誠實列明。

結論：第 1 輪通過，0 退修。保留決策點：按鈕僅啟用 1.1 秒屬既有設計，若教學上希望學生有更長時間手動按下一題，需使用者決定是否調整自動跳題秒數，本次未改行為。

### 第 2 輪（流程調整後文字修正）

因使用者指定改走 GitHub 分支協作，cockpit 內「僅於本機工作副本、尚未 commit／push」敘述將與分支實況不符，退回 agy 修正為分支／PR 待合併敘述，其餘內容不動。agy（gemini-helium-medium／medium，約 19 秒）改 cockpit 4 行敘述為分支 `feat/geometry-next-button-cockpit`、PR 待使用者拍板合併、尚未合併 main、尚未部署；驗收者核對 diff 與 grep，npm test 親跑 49/49。第 2 輪通過。註：cockpit「已開 PR」敘述於推送當下尚未開 PR，PR 於本文件推送後隨即建立，最終狀態相符。

## Codex 結案確認

產出：2027-01-01，Codex gpt-6.1-sol／medium，耗時約 17 秒，7,898 tokens。結案依據：Codex 讀檔工具無法啟動，未獨立讀檔、核對 diff 或重跑測試，判定依據驗收者提供的兩輪驗收證據（npm test 49/49、nextButton 2/2、cockpit 事實核對）。

- **結案判定：有條件通過。** 程式修復、聚焦單元測試與文件更新可結案；真實離線補傳及 Emulator 驗證尚未完成。
- 下一題按鈕：通過。根因為按鈕只在自動跳題前啟用 1.1 秒，並非漏解除停用；計時器清除判斷與最後一題防護已修，保留自動跳題，2 項 DOM mock 測試驗證換題及結算。
- 離線補傳：盤點與最低測試要求通過。從零覆蓋補上 1 項狀態契約單元測試，app.mjs 整合、真實瀏覽器離線流程及 Emulator 明列未測；不能據此宣稱離線補傳端對端通過。
- Cockpit：通過。更新日期、2026-12-30 事實段落及最近紀錄補齊，Emulator 標待使用者 Windows 本機重跑、尚未通過。
- 範圍與交付邊界：依證據通過。差異僅任務範圍檔案，未改其他遊戲或 firestore.rules；PR 以 main 為 base，停在不合併、不部署。
- 剩餘風險與待使用者決定：按鈕僅啟用 1.1 秒的既有互動仍在，是否延長自動跳題時間待使用者決定；真實離線補傳、瀏覽器整合及 Emulator 仍待驗證；PR 合併由使用者拍板，本結論不代表核准合併或部署。

## GitHub 協作紀錄

- 分支 `feat/geometry-next-button-cockpit` 從 main（ef8ad84）建立。
- 第 1 個 commit `5d45bc8c35293e7376304ae3921a6f37d7cfe679`：handoff.md、docs/PROJECT_COCKPIT.md、games/geometry-grid/src/app.mjs、games/geometry-grid/tests/nextButton.test.mjs、shared/records/cloudRecords.test.mjs。
- 本節（Codex 結案）寫入後再 push 一次 handoff.md，隨後開 PR（base main）停下，不合併、不部署，等使用者拍板。

---

# 本輪交接：六項改進（2027-01-01）

上一輪結案摘要：PR #1 已由使用者拍板合併 main（merge commit 9af4a44）並部署，正式站幾何方格驗證正常。本輪分支 `feat/six-improvements` 從 main 9af4a44 建立，基準測試 49/49（驗收者親跑）。最後開 PR（base main）停下，不合併、不部署，等使用者拍板。

## 本輪任務（六項）

1. **幾何下一題手動＋自動並行**：自動跳題 1100ms→2500ms；作答後按鈕啟用可點、點擊立刻跳且取消計時防重複；最後一題結算不變；補聚焦測試。
2. **離線補傳端對端驗證**：盤點 shared/records 與三款 app.mjs 補傳觸發（pending、online 事件、重開頁面重試）；可自動化者補整合測試（mock 失敗→pending→恢復→synced）；真實瀏覽器斷網無法 VM 自動化則誠實列未測並寫手動驗證步驟；缺口可最小修復，大改只記錄。
3. **三款錯題回顧一致化**：盤點三款（題目／你選／正解／解說），缺項補齊，已齊列證據不改，補聚焦測試。
4. **手機版面與觸控**：三款與教師頁 CSS 靜態檢查修正（media query、按鈕約 44px、溢出、橫向捲動），不改視覺大方向；真機未測誠實標明並附實測清單。
5. **教師總覽班級弱點統計**：既有查詢結果加彙總（各遊戲筆數、平均正確率只算有正確率者、平均分數；題型資料足夠才彙總弱點，否則遊戲層級並註明）；純前端、不改 Firestore 結構/rules；彙總抽可測函式補單元測試（空資料、舊紀錄無正確率）。
6. **本機 next_steps 與 styles.css 補推評估**：檔案不在副本、使用者未提供，標「待使用者提供檔案」，寫卡點與收到後評估步驟，不阻塞其他五項。

邊界：不改 firestore.rules、不改雲端結構、不部署、不合併 PR；Emulator 待使用者本機跑、尚未通過；不編造試玩感想。

## Codex 計畫（本輪）

產出：2027-01-01，Codex gpt-6.1-sol／medium，耗時約 58 秒，6,840 tokens。限制：Codex 讀檔工具仍無法啟動（code-mode host 缺失），未獨立查核程式碼，計畫依任務摘要制定，根因與覆蓋待執行者確認。

- **執行順序**：確認基準與既有變更 → 盤點第 2、3 項程式現況 → 實作 1 → 2 → 3 → 5 → 4，各項聚焦驗證 → 完整 npm test、檢查 diff → handoff 記錄 → 開 PR 不合併不部署。
- **第 1 項**：延遲改 2500ms；手動跳題先取消計時再切題；切題／重開清除殘留計時；最小防重入；保留最後一題結算。驗收：作答後按鈕可用、點擊只前進一題、2499ms 未跳／2500ms 前進、手動後原計時不再前進、連點只前進一次、最後一題回歸測試。風險：舊題計時操作新題狀態。
- **第 2 項**：盤點寫入／pending 保存／補傳入口／online 事件／初始化重試／狀態更新；mock 測試失敗→pending→恢復→synced、初始化讀 pending、online 觸發；優先現有模組邊界，必要時抽最小可測協調函式，大重構記錄缺口。驗收：三款盤點證據、失敗不遺失、重複觸發不重複雲端紀錄、測試覆蓋接線而非只重測狀態契約、新增測試被 npm test 收錄。未測處理：明列真實斷網未測，附手動步驟（載入→斷網→完成確認 pending→恢復確認 synced→pending 重開頁與重複重試查只有一筆）。
- **第 3 項**：三款回顧欄位矩陣（題目／你選／正解／解說、渲染位置、資料來源）；已完整列證據保留、缺項補齊；舊資料缺欄位給明確缺值文字不補造。驗收：三款四項可取得，覆蓋一筆錯題、全對、欄位缺失。
- **第 4 項**：檢查 viewport、media query、固定寬度、flex/grid 收縮、長文字、表格溢出；觸控區補至約 44×44 CSS px；320/375/390/768px 寬度檢查；寬表格局部捲動。驗收：無整頁非預期橫向捲動、內容不裁切、長文字可換行；無真機時區分「靜態檢查完成」與「實際顯示未測」，附 iOS Safari／Android Chrome 直橫向、200% 放大、長題目、連續點擊、結算回顧、教師寬表格實測清單。
- **第 5 項**：確認欄位、正確率單位、分數尺度、題型完整度；抽純函式依遊戲算筆數／平均正確率／平均分數；正確率只採有效資料、0 須納入、缺值不當零；題型足夠才統計作答／錯誤／錯誤率並顯示樣本數，不足顯示遊戲層級與限制。驗收：單元測試空資料、多遊戲、缺正確率、零正確率、無效分數；無資料顯示「—」不出現 NaN；彙總隨篩選更新並標明來自目前查詢結果（有上限一併說明）；不同滿分尺度不合併平均。風險：舊格式與單位差異無法辨識者排除並揭露。
- **第 6 項**：handoff 標待使用者提供，列所需資料（next_steps 完整檔案／路徑、styles.css 所屬遊戲與完整檔案或 diff、來源版本）；收到後比對路徑與分支差異、與本輪 CSS 重疊、隱私檢查、驗證後提納入建議；不宣稱已評估，不阻塞 PR。
- **收尾**：完整 npm test 記錄實際數字；diff 確認未改 firestore.rules／雲端結構／部署設定；handoff 記錄狀態、檔案、測試、手動步驟、未測項、第 6 項卡點；Emulator 維持待使用者本機執行、尚未通過。

## agy 實作紀錄（本輪）

產出：2027-01-01，agy（Gemini Helium Medium）。邊界確認：未改 `firestore.rules`、未改雲端資料結構、未 commit／push／部署。

### 1. 幾何下一題手動＋自動並行（2500ms）
- **做法**：於 `games/geometry-grid/src/app.mjs` 抽出並匯出常數 `AUTO_ADVANCE_MS = 2500` 與 `SETTLE_DELAY_MS = 1100`；第 1–9 題自動跳題改為 `2500ms`，第 10 題自動結算維持 `1100ms`（不變）；保留 `handleChoice()` 作答後啟用 `nextButton`、`nextRound()` 既有 `clearPendingTimeout()` 與 `answeredCurrentRound` 防重入（`startRound()` 重設 `answeredCurrentRound = false`）、第 10 題按鈕維持停用並進入結算。
- **測試**：擴充 `games/geometry-grid/tests/nextButton.test.mjs` 至 4 項測試，涵蓋 `AUTO_ADVANCE_MS === 2500` 與 2499ms 未跳／2500ms 跳題、手動點擊跳題並取消原計時（含舊回呼不再跳）、連續點擊三次只跳一題、第 10 題維持停用並於 1100ms 觸發結算（`SETTLE_DELAY_MS === 1100`，1099ms 未結算、1100ms 結算）。

### 2. 離線補傳盤點、最小修復與整合測試
- **盤點證據**：三款遊戲 `app.mjs`（`games/geometry-grid/src/app.mjs`、`games/fraction-runner/src/app.mjs`、`games/integer-battle/src/app.mjs`）原本皆已有 `syncPendingRecords`（每批上限 5 筆）、`isSyncing` 防重入、`window.addEventListener("online", ...)`、初始化呼叫 `syncPendingRecords(false)` 與手動補傳按鈕。**缺口**：三處重複撰寫協調邏輯且難以整合測試；`finally` 區塊無條件把 `resyncButton` / `resyncRecords` 設為 `disabled = false`（即使所有紀錄已同步）。
- **最小修復**：新增 `shared/records/syncCoordinator.mjs` 抽出 `createPendingSyncCoordinator` 與 `bindPendingSyncLifecycle`；三款 `app.mjs` 改接共用 helper，並在 `onSyncEnd` 依 `hasPending` 決定補傳按鈕啟停；`games/integer-battle/src/app.mjs` 並將初始化 `renderRecords()` 與 `bindPendingSyncLifecycle(...)` 移至 `pendingSync` 宣告後避免 TDZ。
- **測試**：新增 `shared/records/syncCoordinator.test.mjs`（3 項整合測試：mock 傳輸失敗保留 `failed`／恢復後 `synced`、併發重複觸發防重入且遵守每批上限 5 筆、初始化自動讀取 pending 並綁定 `online` 事件觸發補傳）；更新 `package.json` 的 `test` script 為 `node --test shared/records/*.test.mjs games/*/tests/*.test.mjs teacher/tests/*.test.mjs` 確保收錄。
- **真實斷網手動驗證步驟（未測）**：載入任一遊戲 → DevTools 切 Offline → 完成一局確認紀錄顯示「待同步」且存於 localStorage → 切回 Online 等待自動觸發或按「重新同步」確認變為「已同步」→ 離線留有待補傳紀錄時重開頁面並連續點擊重試，確認教師總覽僅有一筆。

### 3. 三款錯題回顧一致化
- **盤點矩陣（題目／你選／正解／解說）**：
  - `games/geometry-grid/src/app.mjs`（`wrongItems.push` / `renderReview`）：`questionText` / `selected` / `answer` / `explanation` — **四項皆齊備**，全用 `textContent`，未修改。
  - `games/fraction-runner/src/app.mjs`（`wrongItems.push` / `renderReview`）：`prompt` / `selected` / `answer` / `explanation` — **四項皆齊備**，全用 `textContent`，未修改。
  - `games/integer-battle/src/app.mjs` + `integerBattleCore.mjs`：**缺「解說」**（`makeQuestion()` 未產生 `explanation`，`renderReview()` 僅輸出算式與你選／正解）。
- **修復**：於 `games/integer-battle/src/integerBattleCore.mjs` 新增純函式 `buildExplanation(a, b, operationKey, answer)` 並在 `makeQuestion()` 回傳 `explanation`；`games/integer-battle/src/app.mjs` 於 `wrongItems.push` 補入 `explanation` 並以 `strong` + `span`（全用 `textContent`）統一呈現四項，缺值時顯示明確缺值文字。
- **測試**：新增 `games/integer-battle/tests/review.test.mjs`（2 項測試驗證題目包含非空解說與減去負數／乘法符號規則）。

### 4. 手機版面與觸控 CSS（靜態檢查與修正）
- **盤點**：三款遊戲與 `teacher/index.html` 皆已有 `<meta name="viewport" content="width=device-width, initial-scale=1">`；四份 `styles.css` 皆已有 `* { box-sizing: border-box; }`。
- **修正選擇器清單**（保留既有視覺風格）：
  - `games/geometry-grid/styles.css`：`html, body`（`max-width: 100%; overflow-x: clip`）、`.home-link`（桌機與 `@media (max-width: 520px)` 均 `min-height: 44px; min-width: 44px`）、`.stage` / `.teacher-panel`（`minmax(0, ...)` 防 320px 溢出）、`h2` / `.choice-button` / `.feedback` / `.records-list strong, span, time`（`overflow-wrap: anywhere`）、`.setting-card input, .setting-card select`（補齊 select 樣式與 `min-height: 44px; max-width: 100%`）、`.records-heading`（`flex-wrap: wrap`）、`.export-button`（`min-height: 44px; min-width: 44px`）。
  - `games/fraction-runner/styles.css`：`html, body`（`max-width: 100%; overflow-x: clip`）、`.home-link`（桌機與 `@media (max-width: 460px)` 均 `min-height: 44px; min-width: 44px`）、`input, select`（`min-height: 44px; max-width: 100%`）、`button`（`min-height: 44px; min-width: 44px`）、`.question-card h2` / `.answer-button` / `.feedback-panel p` / `.records-status`（`overflow-wrap: anywhere`）。
  - `games/integer-battle/styles.css`：`html, body`（`max-width: 100%; overflow-x: clip`）、`.home-link`（桌機與 `@media (max-width: 560px)` 均 `min-height: 44px; min-width: 44px`）、`.feedback` / `.question` / `.records-list strong, span, time`（`overflow-wrap: anywhere`，`.question` 加 `max-width: 100%`）、`.roster-panel input` / `.segmented span` / `.toggle span`（`min-height: 44px`）、`.secondary-button`（`min-height: 44px; min-width: 44px`）。
  - `teacher/styles.css`：`html, body`（`max-width: 100%; overflow-x: clip`）、`.home-link`（`min-height: 44px; min-width: 44px`）、`input, select`（`min-height: 44px; max-width: 100%`）、`button`（`min-height: 44px; min-width: 44px`）、`.table-wrap`（`max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch`）、新增 `.weakness-section` / `.weakness-header` / `.weakness-grid` / `.weakness-card` / `.weakness-metrics` / `.weakness-limit` 與 `@media (max-width: 980px)` 單欄規則。

### 5. 教師總覽弱點統計
- **做法**：新增純函式模組 `teacher/src/recordSummary.mjs`（`summarizeByGame`、`formatMetricValue`），依 `gameId` 分組計算筆數、平均正確率（只納入有效且 0–100 的數字，**`0` 納入**，排除缺值與分數跑者 `answered <= 0` 的舊資料）、平均分數（只算有效非負有限數字，無有效資料回傳 `null` 顯示 `"—"` 不出現 `NaN`）、各自計算筆數。
- **題型限制說明**：現有雲端紀錄無逐題對錯資料（`geometry-grid` 的 `details.topicCounts` 僅記錄出題數無答對數；`fraction-runner` 與 `integer-battle` 僅記錄回合設定），因此不強行計算題型錯誤率，於 UI 明確提供遊戲層級彙總並註明限制及「來自目前篩選查詢結果（單次查詢上限 500 筆）」。
- **UI**：更新 `teacher/index.html` 與 `teacher/src/app.mjs`（`renderGameSummary()`，全用 `document.createElement` 與 `textContent`），隨既有篩選查詢結果同步更新。
- **測試**：新增 `teacher/tests/recordSummary.test.mjs`（4 項測試：空資料、多遊戲分組、缺正確率不當零且零正確率納入、無效分數不 NaN）。

### 6. 本機 next_steps 與 styles.css 補推評估（卡點）
- **狀態**：**待使用者提供檔案**（不阻塞本輪 1–5 項）。
- **卡點**：`2026_math_game_lab_next_steps.md` 與待比對的 `styles.css` 不在本工作副本內，目前無法查核其內容與差異。
- **需使用者提供**：
  1. `2026_math_game_lab_next_steps.md` 完整檔案與預計放置路徑。
  2. 該份 `styles.css` 所屬遊戲或頁面路徑（例如 `games/<name>/styles.css` 或 `teacher/styles.css`）、完整檔案內容或 diff、來源版本／修改說明。
- **收到後評估步驟**：比對路徑與 `feat/six-improvements` 分支差異 → 檢查與本輪第 4 項 CSS 修正的重疊處 → 執行課堂隱私檢查 → 通過驗證後再決定納入建議。

### 變更檔案清單
- 修改：`games/geometry-grid/src/app.mjs`、`games/geometry-grid/styles.css`、`games/geometry-grid/tests/nextButton.test.mjs`、`games/fraction-runner/src/app.mjs`、`games/fraction-runner/styles.css`、`games/integer-battle/src/app.mjs`、`games/integer-battle/src/integerBattleCore.mjs`、`games/integer-battle/styles.css`、`package.json`、`teacher/index.html`、`teacher/src/app.mjs`、`teacher/styles.css`、`handoff.md`
- 新增：`shared/records/syncCoordinator.mjs`、`shared/records/syncCoordinator.test.mjs`、`games/integer-battle/tests/review.test.mjs`、`teacher/src/recordSummary.mjs`、`teacher/tests/recordSummary.test.mjs`

### 測試結果
- 基準（修改前親跑）：`npm test` → 49 tests／49 pass／0 fail
- 完成後（修改後親跑）：`npm test` → **60 tests／60 pass／0 fail／0 skipped／1145.89ms**

### 未測清單
- **真實瀏覽器離線補傳端對端**：尚未在真實瀏覽器切斷／恢復網路驗證（已補上 `syncCoordinator.test.mjs` mock 整合測試與上方手動驗證步驟）。
- **真機手機／平板實測**：僅完成 CSS 靜態檢查與修正，未於實機驗證（待測：iOS Safari／Android Chrome 直橫向、320/375/390/768px、200% 放大、長題目換行、連續點擊、結算回顧、教師寬表格橫向滑動）。
- **Firestore Rules Emulator**：維持待使用者 Windows 本機重跑，**尚未通過**。
- **第 6 項檔案比對評估**：待使用者提供 `2026_math_game_lab_next_steps.md` 與對應 `styles.css`。

## 驗收紀錄（本輪，臭芋頭）

### 第 1 輪：退修 1 處
- agy 實作（gemini-helium-medium／medium，約 2 分 28 秒）回報 60/60。驗收者逐檔 diff＋親跑 npm test 60/60（基準 49/49，新增 11 項：nextButton 擴充、syncCoordinator 3、integer review 2、recordSummary 4 等）。
- 退修：幾何第 10 題自動結算被改為 2500ms，與任務「最後一題結算行為不變」及 Codex 計畫「保留結算時機」不符。退回 agy 改回 SETTLE_DELAY_MS=1100（第 1–9 題維持 AUTO_ADVANCE_MS=2500），測試補 1099ms 未結算／1100ms 結算，handoff 敘述同步修正。agy 退修約 26 秒。
- 退修後驗收者親跑 npm test 60/60 pass；grep 確認 AUTO_ADVANCE_MS=2500、SETTLE_DELAY_MS=1100 分別用於跳題與結算。
- 逐項核對：第 1 項常數與測試涵蓋 2499/2500、手動取消計時、連點只跳一題、結算時機；第 2 項三款 app.mjs 皆改接共用 syncCoordinator（online 綁定與初始化重試由 bindPendingSyncLifecycle 處理，原行為保留），整合測試 3 項覆蓋失敗保留→恢復、併發防重入與每批 5 筆、初始化＋online；真實瀏覽器斷網未測（手動步驟見實作紀錄）。第 3 項整數對戰補 buildExplanation 與回顧解說（textContent），分數跑者與幾何原已四項齊全未改；無未跳脫 innerHTML 新增。第 4 項四份 CSS 皆有 44px 觸控尺寸、overflow-x clip、overflow-wrap，靜態檢查完成，真機未測。第 5 項 recordSummary 純函式（正確率 0 納入、缺值排除、無效分數不 NaN、題型限制註明），teacher 彙總隨查詢結果更新、標明上限 500 筆與尺度判讀；測試 4 項。第 6 項標待使用者提供檔案，未編造差異。
- diff 範圍：13 檔修改＋5 檔新增（review.test、syncCoordinator 與其測試、recordSummary、teacher/tests/recordSummary.test），未改 firestore.rules、雲端結構、部署設定。
- 結論：第 1 輪退修後通過。未測：真實斷網補傳、真機版面、Emulator（待使用者本機）、第 6 項檔案比對。

## Codex 結案（本輪）

產出：2027-01-01，Codex gpt-6.1-sol／medium，耗時約 22 秒，3,976 tokens。實作 commit `e87c9aa` 已 push 至 `feat/six-improvements`（先前核准逾時，使用者回覆「再推一次」後重推成功）。

**結論：有條件通過。** 可作為分支實作交付結案；尚不能視為完整環境驗收通過或已上線。

- 第 1 項：結算時機偏差已修正（第 1–9 題 2500ms、第 10 題 1100ms，1099/1100ms 邊界測試）。Codex 指出摘要未明列手動取消計時／防連點個別結果；驗收者補註：`nextButton.test.mjs` 4 項測試實際涵蓋手動點擊取消原計時與連點三次只跳一題，npm test 60/60 親跑通過。
- 第 2 項：共用同步協調器＋3 項 mock 整合測試；真實瀏覽器斷網未測，不得宣稱實際離線補傳已通過。
- 第 3 項：整數對戰補解說（textContent），另兩款原已四項齊全，新增 review 測試 2 項。
- 第 4 項：四份 CSS 44px 與溢出處理屬靜態改善證據；真機未測。
- 第 5 項：recordSummary 純函式＋4 項測試，彙總標上限 500 筆，不代表完整歷史。
- 第 6 項：待使用者提供檔案，不阻塞結案，未編造。
- 整體 60/60（基準 49/49），未改 firestore.rules／雲端結構／部署設定；尚未合併或部署。
- 剩餘風險：真實斷網、手機真機、Windows 本機 Emulator（不得記為通過）仍待驗證。
- 依據限制：Codex 未獨立讀檔、檢查 diff 或重跑測試（讀檔工具無法啟動），依原計畫與驗收證據摘要判定。
