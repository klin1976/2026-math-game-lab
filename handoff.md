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

---

# 五項新增交接（2027-01-01 20:51 使用者選「上面幾項一起做」）

分工：Codex 出計畫（gpt-6.1-sol／medium）→ agy 實作（gemini-helium-medium／medium）→ 臭芋頭驗收退修（最多三輪）→ Codex 結案確認。分支 `feat/five-improvements`（從 main 602ac4d 建立）。邊界：開 PR 停下、不合併、不部署、等使用者拍板；不改雲端資料結構（firestore.rules 驗證除外）；rules 部署由使用者本機執行，合併後需部署 rules 才生效；第 6、7 項建議（無障礙補強、每日挑戰）不在本輪。歷史章節保留不刪。

## Codex 計畫（五項新增）

產出：2027-01-01，Codex gpt-6.1-sol／medium，耗時約 59 秒。限制：Codex 讀檔工具無法啟動（code-mode host 缺失），未讀取專案檔案、未執行測試，計畫依任務摘要制定，既有計分公式、紀錄欄位、accuracy 單位等需實作前由 agy／驗收者對程式碼確認，不宣稱已驗證。

以下計畫以 `2026-math-game-lab` 的 `feat/five-improvements` 分支為範圍，僅規劃、不實作、不合併、不部署；不包含第 6、7 項。

**限制：本次未讀取專案檔案、未執行測試。** 下列現況依你提供的摘要；新增模組名稱為建議，既有計分公式、紀錄欄位、accuracy 單位及教師查詢方式，需在實作前確認。`60/60` 是你提供的測試基準，並非本次驗證結果。

## 執行順序

1. **確認既有契約**：整理三款遊戲的計分公式、紀錄欄位、舊格式、同步流程、教師統計方式及 SW 註冊位置。
2. **PWA 更新流程**：先建立共用更新機制，再接首頁、教師頁及三款遊戲。
3. **共用音效**：完成可測核心及瀏覽器介面，接入三款遊戲。
4. **第四款遊戲**：沿用既有紀錄與同步契約，整合更新提示及音效。
5. **Firestore rules**：四款遊戲計分都確定後，一次制定合理上限與相容規則。
6. **教師統計及 CSV**：納入新遊戲，確保畫面與匯出使用同一份彙整邏輯。
7. **整體驗收與交付**：執行單元測試、可用的 Emulator 與瀏覽器驗證，逐項標示實測及未測範圍。

每項完成後先跑相關測試；整合完成再跑完整 `npm test`。

## 1. PWA 新版更新提示

**步驟**

1. 盤點所有 SW 註冊處，抽成共用註冊與更新提示流程。
2. 移除 install 階段無條件 `skipWaiting()`；改由使用者點擊更新後，傳送訊息給 waiting worker。
3. 處理兩種情況：載入頁面時已存在 waiting worker，以及開頁後才偵測到更新；首次安裝不顯示新版提示。
4. 首頁、教師頁可提示；遊戲進行中暫緩，回首頁或結算後顯示，並提供關閉按鈕。
5. 點擊後等待新 worker 接管，再 reload；防止重複點擊、重複監聽及重新整理迴圈。
6. 將固定 `v1` 改為明確的版本識別，建立每次發版更新版本的規約；新快取準備成功後才清理本專案的舊快取。
7. 抽出提示時機、狀態轉換及更新動作，透過注入瀏覽器介面測試。

**預計檔案**

- `sw.js`
- 新增 `shared/pwa/updatePolicy.mjs`
- 新增 `shared/pwa/updateClient.mjs`
- 新增共用橫幅樣式及測試
- 根目錄 `index.html`、其入口腳本
- 三款既有遊戲及新遊戲的 `src/app.mjs`、必要的 HTML
- `teacher/index.html`、`teacher/src/app.mjs`
- `package.json`：納入新增測試路徑

**驗收標準**

- waiting worker 出現後，允許提示的頁面顯示「有新版，點此更新」。
- 遊戲作答中不突然提示或重新整理；結算後可提示。
- 關閉橫幅後，同一 waiting 版本不立即重複打擾。
- 點擊更新後，新 worker 接管並只重新整理一次。
- 首次安裝、無 SW 支援、註冊失敗均不影響主要功能。
- 單元測試通過；**真實 SW 更新流程須另外驗證，未跑不得寫成已通過。**

**風險與相容性**

- GitHub Pages 子路徑須正確處理 scope 與資源 URL。
- 多分頁更新及舊頁面搭配新資源是主要風險；更新提示需監聽 waiting 狀態變化，資源變更須維持過渡相容。
- 舊版 SW 現有的快取策略可能影響首次導入，需特別測試「現行版升級至新版」。

## 2. 成績合理性驗證

**步驟**

1. 依實際程式建立四款遊戲的「題數／回合數、單題分數、連勝與額外加分、理論總分」表。
2. 依理論上限加入明確且寬鬆的容許量；不憑摘要任意指定上限。
3. 盤點目前及舊格式，區分必填與選填欄位，保留合法舊紀錄。
4. 加強既有欄位的型別、字串長度、數值範圍；不新增必要的雲端欄位。
5. 當 `correct`、`answered`、`accuracy` 齊全時，檢查：
   - 計數為合理整數，且 `0 ≤ correct ≤ answered`。
   - accuracy 符合既有單位與精度。
   - 使用乘法上下界判斷四捨五入容差，另處理 `answered = 0`。
6. 補正常、邊界、異常與舊格式案例，包含四款遊戲最高合法分數。

**預計檔案**

- `firestore.rules`
- `tests/firestore/rules.emulator.mjs`
- 現有測試／部署說明文件，補上執行方式與限制

**驗收標準**

- 正常紀錄、合法最高分與既有舊格式可寫入。
- 明顯超分、負值、錯誤型別、過長欄位及不一致的正確率遭拒絕。
- 四捨五入邊界不誤擋，零作答情況有明確規則。
- 不改雲端資料結構。
- **Emulator 未執行時明確標示；rules 由使用者本機部署。**

**風險與相容性**

- 舊格式缺欄位時，只檢查能成立的條件；已有欄位若型別錯誤，不因舊格式相容而放行。
- Rules 可攔截明顯不合理資料，但不能證明前端送來的成績確實來自遊戲過程。
- 不以限制未知欄位的方式意外破壞現有寫入，除非盤點後確認相容。

## 3. 第四款遊戲：小數與百分率

**步驟**

1. 沿用既有遊戲的班級代碼、座號、紀錄格式及同步介面。
2. 建立獨立出題核心，固定每局 10 題；建議類型分布為：
   
   | 類型 | 題數 |
   |---|---:|
   | 小數加減 | 4 |
   | 小數與百分率換算 | 3 |
   | 折扣情境 | 3 |

   題序隨機，難度依既有命名契約設定，測試固定每局分布。
3. 使用整數縮放計算小數與金額，避免浮點誤差；統一答案格式，排除 `0.5` 與 `0.50` 這類等值重複選項。
4. 建立唯一正解及合理干擾選項；折扣題清楚區分「折扣金額」與「折後價格」。
5. 完成作答、計分、正確率、結算及錯題回顧；回顧包含題目、你選、正解、解說。
6. 接本機紀錄與 `shared/records/syncCoordinator.mjs`，沿用既有重試及去重方式。
7. 加入首頁入口、教師遊戲名稱與弱點分類、SW 快取清單。
8. 接共用更新提示、音效；主要觸控目標至少 `44 × 44 CSS px`。

**預計檔案**

- 新增 `games/decimal-percent/index.html`
- 新增 `games/decimal-percent/styles.css`
- 新增 `games/decimal-percent/src/app.mjs`
- 新增 `games/decimal-percent/src/decimalPercentCore.mjs`
- 新增 `games/decimal-percent/src/localRecords.mjs`
- 新增 `games/decimal-percent/tests/*.test.mjs`
- 首頁入口及相關樣式／腳本
- `teacher/src/recordSummary.mjs`、`teacher/src/app.mjs` 及相關測試
- `sw.js`
- 共用紀錄工具中確實存在的遊戲識別映射，僅在需要時修改

**驗收標準**

- 每局恰好 10 題，類型及難度分布符合規格。
- 每題恰有一個正解，選項無文字或數值等價的重複。
- 逐類使用獨立預期值驗算，涵蓋進退位、百分率換算與折扣邊界。
- 錯題回顧內容與實際選擇一致。
- 離線可玩並保存紀錄；恢復連線後沿用既有機制同步。
- 教師統計可辨識第四款遊戲及弱點。
- 手機畫面無主要操作遮擋，觸控目標達標。

**風險與相容性**

- 新遊戲只能使用既有資料結構可表達的欄位；若弱點分類依賴固定列舉，須同步更新映射。
- 出題測試需驗證數學結果，避免只重複呼叫實作公式。
- 本項包含指定的觸控尺寸；不延伸為第 6 項全面無障礙改造。

## 4. 共用音效

**步驟**

1. 建立 WebAudio 合成的答對、答錯、連勝及結算短音效。
2. 將播放時機與音訊建立分開，AudioContext 於使用者互動時才建立／恢復。
3. 四款遊戲使用同一個開關與 localStorage key；首次預設開啟。
4. 定義連勝與答對音效的播放優先序，避免重複疊音。
5. 無 AudioContext、恢復失敗或 localStorage 不可用時靜默降級。
6. 使用假的音訊介面測試事件選擇、設定保存、開關及失敗處理。

**預計檔案**

- 新增 `shared/audio/soundManager.mjs`
- 新增 `shared/audio/soundManager.test.mjs`
- 四款遊戲的 `src/app.mjs`、`index.html`、必要樣式
- `sw.js`：納入共用資源
- `package.json`：納入測試路徑

**驗收標準**

- 四種事件與開關行為一致，設定跨重新載入及遊戲保留。
- 關閉後不再播放；快速作答不造成持續疊音。
- 不支援或播放失敗時，遊戲照常進行。
- 單元測試通過；實際聽感及手機音訊解鎖另做瀏覽器驗收。

**風險與相容性**

- 行動瀏覽器可能暫停 AudioContext，需在後續操作時恢復。
- 預設開啟仍須遵守瀏覽器的使用者互動限制。

## 5. 教師班級報表 CSV

**步驟**

1. 沿用 `recordSummary.mjs`，讓畫面及匯出共用彙整結果。
2. 匯出範圍對齊目前班級與篩選條件，包含四款遊戲。
3. 同一 CSV 先輸出各遊戲筆數、平均正確率、平均分數，再輸出紀錄明細；欄位以既有資料為準。
4. 明確定義缺值處理與平均值分母，不將缺漏數值視為零。
5. 抽出純 CSV 產生函式，處理逗號、雙引號、換行、中文及空資料。
6. 使用 UTF-8 BOM 改善試算表中文辨識；文字欄位處理公式起始字元，避免被當成公式。
7. 在教師弱點統計區加入匯出按鈕、筆數及必要的載入狀態。

**預計檔案**

- `teacher/src/recordSummary.mjs`
- 新增 `teacher/src/recordCsv.mjs`
- `teacher/src/app.mjs`
- `teacher/index.html`、現有教師頁樣式
- `teacher/tests/recordSummary.test.mjs`
- 新增 `teacher/tests/recordCsv.test.mjs`
- `sw.js`：納入新增模組

**驗收標準**

- 四款遊戲彙整值與畫面一致，明細筆數正確。
- 空資料可輸出有欄名的合法 CSV，並清楚顯示零筆。
- 特殊字元、換行、中文及公式起始文字均正確處理。
- 新增第四款遊戲不影響舊紀錄匯出。

**風險與相容性**

- 若教師頁採分頁或限制查詢筆數，須確認匯出是否取得完整篩選結果；無法完整取得時明示範圍。
- 各遊戲平均分數分開列示，避免不同計分尺度混合解讀。
- 舊格式缺失欄位留空，依既有顯示規則呈現。

## 整體驗收與交付

- 更新測試指令，涵蓋新增的 PWA、音效及 CSV 模組測試。
- 跑完整 `npm test`，確認原有測試及新增測試結果；不預先承諾總數。
- 驗證四款遊戲的本機保存、同步、教師統計與 CSV 串接。
- 以隔離測試環境驗證 SW 更新及離線流程；不為測試進行正式部署。
- 交付變更清單、計分上限推導、測試結果及未測項目。
- **分別列出「單元測試」「Firestore Emulator」「真實 SW 流程」「手機實機／音效聽感」的執行狀態；任一項未測都如實標註。**

## agy 實作紀錄（五項新增）

產出：2027-01-01，agy gemini-helium-medium／medium，耗時約 3 分 9 秒（退修約 18 秒）。要點（驗收者逐項核對見下）：

1. **PWA 更新提示**：`sw.js` CACHE_NAME bump v2（註解明示每次發版 bump）、移除 install 無條件 skipWaiting、message 收到 SKIP_WAITING 才 skipWaiting、快取清單補新遊戲與新共用模組；新增 `shared/pwa/updatePolicy.mjs`（純函式判斷）、`updateClient.mjs`（waiting 偵測、橫幅、點擊更新、controllerchange 單次 reload、`setUpdatePromptSuppressed`）、`updateBanner.css`（按鈕 ≥44px）；首頁、教師頁、四款遊戲皆接入，作答中 suppressed、結算後解除。測試 5 項。
2. **rules 合理性**：分數上限 fraction-runner 50000（answered≤200 理論最高 41800）、integer-battle totalRounds×200（每題≤160）、geometry-grid 120（理論 100）、decimal-percent 220（理論 190）；`isConsistentAccuracy` 整數乘法檢查 ±1 容忍；字串長度限制；舊格式缺 correct/answered/accuracy 相容；新增 `validDecimalPercentDetails()`。Emulator 測試檔新增超上限拒絕、accuracy 不一致拒絕、舊格式接受、decimal-percent 合規案例。
3. **第四款小數與百分率**：`games/decimal-percent/`（index/styles/app/core/localRecords/tests/README），10 題分布小數加減 4／百分率換算 3／折扣 3，整數縮放計算、選項數值不重複、正解唯一、錯題回顧四項、syncCoordinator 同步、首頁入口、教師統計與篩選納入、44px 觸控。core 測試 6 項、localRecords 3 項。
4. **音效**：`shared/audio/soundManager.mjs` WebAudio 合成 correct/wrong/streak/finish、localStorage 共用 key 預設開、四款開關按鈕、無 AudioContext 靜默降級、連勝 ≥3 優先 streak。測試 4 項。package.json 納入 shared/pwa、shared/audio 測試路徑。
5. **教師 CSV**：`teacher/src/recordCsv.mjs` 純函式（BOM、彙總＋明細、跳脫、空資料、公式字元防護），弱點統計區加匯出按鈕與筆數提示，recordUtils 避免重複 BOM。測試 3 項。

未測（誠實標）：Firestore Emulator 未實跑；真實 SW 更新流程未實測；手機實機版面與音效聽感未測；教師頁登入查詢與 CSV 下載端對端未測。**合併後須由使用者本機部署 firestore.rules 才生效**；部署前舊 rules 不認得 decimal-percent gameId，新遊戲雲端紀錄會被拒並留本機待補傳，部署後可補傳。

## 驗收紀錄（五項新增，臭芋頭）

- 第 1 輪退修：教師頁 `teacher/src/app.mjs` import 路徑誤寫 `../shared/pwa/updateClient.mjs`（解析為不存在的 teacher/shared/，教師頁模組載入會失敗），退 agy 改 `../../shared/...` 後通過。
- 硬證據：親跑 `npm test` **81/81**（基準 60/60，新增 21 項）；全 repo 相對 import/href/src 解析檢查 0 壞連結；全部非測試 .mjs `node --check` 通過。
- 新遊戲抽查：5000 局 createDeck，分布恆 4/3/3、選項恆 4 個不重複、正解恆唯一；小數加減以題面獨立驗算、折扣以原價×折扣率獨立驗算、百分率換算抽查，0 錯誤；滿分連勝總分 190 與 rules 上限 220 相容。
- rules 相容性：以 buildGameResultPayload 產生四款滿分正常紀錄，欄位與 details 形狀對照新 rules 逐項相符（decimal-percent answered=10、topicCounts 三鍵總和 10）；舊格式 fraction 缺三欄仍放行（Emulator 案例已寫、未實跑）。
- diff 範圍：16 檔修改＋新增 decimal-percent/shared-audio/shared-pwa/recordCsv 等，未動 ConversationRecord 兩檔、未改雲端資料結構。

## Codex 結案確認（五項新增）

產出：2027-01-01，Codex gpt-6.1-sol／medium，耗時約 15 秒，6,964 tokens。限制：Codex 未讀檔、未執行測試，依驗收證據判定。

**結案結論：有條件通過。** 可依現有證據合併，但尚不能視為部署與實機驗收全部完成。理由：測試 60→81 全過、首輪 import 錯誤已修正、全 repo import 無壞連結；新遊戲 5000 局抽查與獨立驗算無錯誤；四款滿分 payload 與新 rules 相符且舊格式相容；33 檔未動 ConversationRecord、未改雲端結構。仍缺 Emulator、真實 SW 更新、手機與音效聽感、教師頁端對端驗證，不足無條件通過。

合併後注意：使用者須本機部署 `firestore.rules`（建議先部署 rules 再發布前端，縮短新遊戲紀錄無法上傳空窗）；部署前新遊戲紀錄遭舊 rules 拒絕留本機待補傳，部署後確認補傳成功；補驗 PWA 更新流程、手機操作與音效、教師 CSV 下載，並以 Emulator 驗證合法寫入／不合理拒絕／舊格式相容。

停在 PR 不合併、不部署，等使用者拍板。

---

## 2027-01-02 三項新增（每日挑戰／無障礙／小數題數查證）

分支 `feat/daily-a11y-unify`（from main 5831b40）。使用者選三項一起做。停在 PR 不合併不部署。

### 事實依據（臭芋頭查證）
- npm test 基準 81/81；四款遊戲已上線。
- firestore.rules top-level hasOnly 固定欄位、details 各遊戲 hasOnly；每日標記需新增選填欄位並改 rules，部署由使用者本機執行（先部署 rules 再發布前端）。
- decimal-percent `TOTAL_ROUNDS=10` 本來就是 10 題、分布 4/3/3、滿分 190、rules 上限 220；昨晚瀏覽器回報進度 1/12 疑誤讀（座號 placeholder 為 12），本項以補測試鎖定為主。

### Codex 計畫（gpt-6.1-sol／medium，約 61 秒，10,042 tokens；讀檔工具無法啟動，依任務摘要制定）
1. 每日挑戰：四款各加每日入口；Asia/Taipei 日期 YYYY-MM-DD、開始時固定本局日期（跨午夜不改）；種子含日期+gameId+出題版本，固定 PRNG，每日路徑抽題/數值/選項排列全用同一可重現亂數；每日模式固定難度題數題型；紀錄 top-level 新增選填 challengeMode="daily" 與 dailyDate 配對出現，一般/歷史紀錄缺省視為一般，不挪用 fraction mode；rules 允許欄位+配對驗證；教師統計一般/每日篩選與日期；部署先 rules 後前端。
2. 無障礙：1-4 對應選項順序只在可作答時生效、選項顯示數字；Enter 開始/下一題避免與原生按鈕重複觸發；Esc 沿用現況不新增破壞性操作；輸入框/組字/修飾鍵/長按重複不攔截；focus-visible、Tab 順序、換題焦點；原生語意+live announcement；回饋加 ✓答對/✕答錯文字圖示。
3. 小數題數：核對 TOTAL_ROUNDS/生成/進度/結束/紀錄，補測試鎖定 10 題 4/3/3 滿分 190 totalRounds=10；rules 上限 220 保留；1/12 無法重現只能記錄不能宣稱修復。

### 驗收標準
- 同日同遊戲同版本不同裝置題序/數值/選項順序相同；隔日不同；局中跨日不改題與紀錄日期；一般模式不變；舊格式與合法每日紀錄可寫、配對缺失/錯誤型別拒絕（rules 測試案例）；教師可區分每日。
- 四款鍵盤可完成開始/作答/下一題/結算邏輯測試；輸入框不誤觸；焦點可見；正誤不只靠顏色。
- 小數 10 題分布與滿分測試鎖定；npm test 全過（基準 81）。
- 未測：真實 Firestore、Emulator、螢幕閱讀器、真機。

### 狀態
- [x] Codex 計畫
- [x] agy 實作
- [ ] 臭芋頭驗收
- [ ] Codex 結案
- [ ] PR

### agy 實作紀錄（2027-01-02 三項新增）
產出：2027-01-02，agy（Gemini Helium Medium）。邊界確認：未 commit／push、未部署、未修改 `ConversationRecord.md` 與 `ConversationRecord.txt`。

#### 1. 每日挑戰
- **共用模組**：新增 `shared/dailyChallenge.mjs`
  - `getTaipeiDateString(now)`：以 `Asia/Taipei` 時區與 `Intl.DateTimeFormat().formatToParts` 產生 `YYYY-MM-DD`。
  - `hashSeedString(input)`（FNV-1a 32-bit）與 `mulberry32(seed)` 固定 PRNG。
  - `createDailyRng({ gameId, date, now, version })`：以 `YYYY-MM-DD:gameId:version` 產生可重現種子與 RNG，開局時鎖定本局日期（跨午夜不改變）。
  - `DAILY_SETTINGS`：固定每日設定（`fraction-runner` 固定 `mode: "mixed"` / `roundSeconds: 60`；`integer-battle` 固定 `level: "normal"` / `operations: ["add", "subtract"]` / `totalRounds: 10`；`geometry-grid` 固定 `topicFilter: "all"` / `totalRounds: 10`；`decimal-percent` 固定 `totalRounds: 10`）。
  - `extractDailyFields(input)`：僅在 `challengeMode === "daily"` 且 `dailyDate` 符合 `YYYY-MM-DD` 時回傳配對欄位；一般／舊紀錄不加這兩欄。
- **四款遊戲出題與入口**：
  - 檢查四個 core 皆已支援注入 `rng`／`random`（預設 `Math.random`），無需改動核心出題邏輯：`fractionCore.generateQuestion(mode, random)`、`integerBattleCore.makeQuestion(state, rng, prev)`、`geometryGridCore.createRound(roundNumber, random, topicFilter)`、`decimalPercentCore.createDeck(rng)`。
  - 四款遊戲 `index.html` 各新增「每日挑戰」按鈕（`#dailyButton` / `#daily-game`），`src/app.mjs` 每日模式套用固定設定與 `activeRng = dailySession.rng`，並只在每日模式將 `{ challengeMode: "daily", dailyDate }` 傳入 `createRecord(...)`；本機紀錄列表會顯示「每日挑戰（YYYY-MM-DD）」。
- **紀錄、教師統計與 CSV**：
  - 四款 `localRecords.mjs`：`createRecord` 僅每日模式附加兩欄；`isRecord` 接受「兩欄皆缺省」或「兩欄配對合法」。
  - `shared/records/cloudRecords.mjs`：`buildGameResultPayload` top-level 僅每日模式附加 `challengeMode` / `dailyDate`；`formatRecordFields` 輸出 `challengeModeLabel`（`每日（YYYY-MM-DD）` 或 `一般`）；`CSV_COLUMNS` 新增「挑戰模式」。
  - `teacher/src/recordSummary.mjs`：各遊戲彙總新增 `dailyCount`。
  - `teacher/src/recordCsv.mjs`：彙總表新增「每日挑戰筆數」，明細表新增「挑戰模式」。
  - `teacher/index.html`、`teacher/src/app.mjs`：新增純前端「挑戰模式」篩選（全部／一般／每日挑戰），表格新增「挑戰模式」欄，彙總卡片顯示 `每日 N 筆`。
- **Firestore Rules 與 Emulator 測試**：
  - `firestore.rules`：`hasOnlyAllowedTopLevelFields()` 新增 `'challengeMode'` 與 `'dailyDate'`；新增 `hasValidDailyFields()` 驗證配對存在性（同時缺省，或同時存在且 `challengeMode == 'daily'`、`dailyDate` 符合 `^\d{4}-\d{2}-\d{2}$`），舊紀錄相容。
  - `tests/firestore/rules.emulator.mjs`：新增每日挑戰合法配對可寫入，以及缺 `dailyDate`、缺 `challengeMode`、非 `daily` 值、錯誤日期格式遭拒絕的測試案例。
  - **部署提醒**：合併後須由使用者本機先部署新版 `firestore.rules` 再發布前端；部署前舊 rules 會拒絕包含每日兩欄的新紀錄（會留本機待補傳，部署後可補傳）。
- **離線快取**：`sw.js` 納入 `./shared/dailyChallenge.mjs`、`./shared/keyboard.mjs`，`CACHE_NAME` bump 至 `math-game-lab-shell-v3`。

#### 2. 無障礙（鍵盤與視覺回饋）
- **共用模組**：新增 `shared/keyboard.mjs`（`shouldIgnoreKeyEvent`、`resolveGameKeyAction`、`createGameKeydownHandler`）。
  - 1–4 僅在 `canAnswer` 時對應選項索引 `0..3`；輸入框（`INPUT`/`TEXTAREA`/`SELECT`/contentEditable）、IME 組字（`isComposing` 或 `keyCode === 229`）、修飾鍵（`ctrl`/`meta`/`alt`）、長按 `repeat` 皆不攔截。
  - `Enter` 優先觸發下一題、其次開始；焦點在 `BUTTON` 或 `A` 上時不攔截，避免與原生按鈕點擊重複觸發。
  - `Escape` 沿用現況不攔截。
- **四款遊戲接入**：
  - 全部 `app.mjs` 改用 `createGameKeydownHandler`。
  - 選項按鈕皆具 `data-key-index="1".."4"`，以 CSS `::before` 顯示數字提示徽章，並補 `aria-label`（不更動整數對戰 `button.textContent` 數值解析）。
  - 補齊 `:focus-visible` 明顯焦點外框樣式。
  - 回饋區具 `role="status"` 與 `aria-live="polite"`；答對訊息加 `✓ `、答錯訊息加 `✕ ` 文字圖示，不單靠顏色分辨。

#### 3. 小數題數鎖定
- 未改動 `games/decimal-percent/src/decimalPercentCore.mjs` 出題邏輯（`TOTAL_ROUNDS` 原已為 10，分布 4/3/3、滿分 190、rules 上限 220）。
- 於 `games/decimal-percent/tests/decimalPercentCore.test.mjs` 新增鎖定測試：`TOTAL_ROUNDS === 10`、`TOPIC_DISTRIBUTION` 為 `{ decimalArithmetic: 4, percentConversion: 3, discount: 3 }`、`createRecord` 預設 `totalRounds === 10` 與滿分 `190`。

#### 變更檔案清單
- **新增**：`shared/dailyChallenge.mjs`、`shared/dailyChallenge.test.mjs`、`shared/keyboard.mjs`、`shared/keyboard.test.mjs`
- **修改**：`package.json`、`sw.js`、`firestore.rules`、`tests/firestore/rules.emulator.mjs`、`shared/records/cloudRecords.mjs`、`shared/records/cloudRecords.test.mjs`、`games/fraction-runner/index.html`、`games/fraction-runner/styles.css`、`games/fraction-runner/src/app.mjs`、`games/fraction-runner/src/localRecords.mjs`、`games/integer-battle/index.html`、`games/integer-battle/styles.css`、`games/integer-battle/src/app.mjs`、`games/integer-battle/src/localRecords.mjs`、`games/geometry-grid/index.html`、`games/geometry-grid/styles.css`、`games/geometry-grid/src/app.mjs`、`games/geometry-grid/src/localRecords.mjs`、`games/decimal-percent/index.html`、`games/decimal-percent/styles.css`、`games/decimal-percent/src/app.mjs`、`games/decimal-percent/src/localRecords.mjs`、`games/decimal-percent/tests/decimalPercentCore.test.mjs`、`teacher/index.html`、`teacher/src/app.mjs`、`teacher/src/recordCsv.mjs`、`teacher/src/recordSummary.mjs`、`teacher/tests/recordCsv.test.mjs`、`handoff.md`

#### 測試結果
- 基準：`npm test` → 81 tests／81 pass／0 fail
- 完成後：`npm test` → **93 tests／93 pass／0 fail／0 skipped／1959.72ms**（新增 12 項：`dailyChallenge` 7 項、`keyboard` 4 項、`decimalPercentCore` 鎖定測試 1 項；`package.json` 已納入 `shared/*.test.mjs`）
- 語法檢查：修改／新增之 `.mjs` 檔案全數通過 `node --check`。

#### 未測清單
- **Firestore Emulator**：新增每日挑戰配對案例尚未實跑，維持待使用者本機執行。
- **真實 Firestore 讀寫與教師頁端對端登入查詢／CSV 下載**：未測。
- **螢幕閱讀器（NVDA/VoiceOver）與真機鍵盤／觸控實測**：未測。
- **瀏覽器 1/12 進度回報**：無法重現（`TOTAL_ROUNDS` 與進度文字皆為 10），未宣稱修復。
- **Firestore rules 部署**：尚未部署，合併前／發布前端前須由使用者本機執行部署。

### 臭芋頭驗收（第 1 輪通過，0 退修）
- diff 29 檔修改＋新增 dailyChallenge/keyboard 與測試，未改 ConversationRecord、出題核心邏輯未動。
- 親跑 npm test **93/93**（基準 81/81，新增 12 項）。
- 種子抽查：同日同遊戲 rng 序列一致、隔日不同；getTaipeiDateString(2027-01-01T16:30Z)=2027-01-02 正確。
- 全 repo 相對 import 解析 0 壞連結；rules hasValidDailyFields 配對驗證、舊紀錄缺省相容。
- 未測：Emulator、真實 Firestore、螢幕閱讀器、真機鍵盤。

### Codex 結案確認（gpt-6.1-sol／medium，約 16 秒；未獨立讀檔，依驗收證據判定）
- **有條件通過**：三項實作完成、93/93、首輪驗收無退修；每日挑戰待使用者先部署 rules 再發布前端、Emulator 案例已補未執行、真實 Firestore 與螢幕閱讀器/真機未驗，不得視為上線驗收完成。小數題數鎖定通過。
- 狀態：計畫 4578e6a、實作 bdf1aa1、結案本 commit；開 PR 停下不合併不部署。
