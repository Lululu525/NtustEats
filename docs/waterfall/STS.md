# NTUST Eats 台科學餐 — 軟體測試規格書（STS）

| 項目 | 內容 |
|---|---|
| 文件版本 | v0.6（v0.3 期末審查稿＋7.6 節 12/24 main 重跑結果＋5.2 節驗收預跑狀態） |
| 依據 | `docs/waterfall/SRS.md` v1.2（待簽核）、`docs/waterfall/SDS.md` v1.2、`docs/change-requests/CR-01`～`CR-11` |
| 受測項目 | `src/core/` 核心商業邏輯；另規劃原型介面、整合與正式環境驗收 |
| 測試框架 | Vitest 3（單元測試）、@vitest/coverage-v8（覆蓋率）、StrykerJS 9（突變測試） |
| 執行方式 | `npm ci && npm test`；GitHub Actions `.github/workflows/test.yml` 在每個 PR 自動執行 |
| 狀態 | 已審查 |

## 1. 目的與範圍

本文件定義 NTUST Eats 的測試案例、需求追溯及期末驗收標準，以 SRS v1.2 期末修訂稿為對照依據（尚未凍結）。第 5.1 節為既有 `src/core/` 自動化單元測試；第 5.2 節為期末功能、介面、整合及非功能需求的待執行驗收案例。CR-10 店家營收對帳／撥款屬 v1.2 Future Scope，保留歷史核心測試但不列為本版必要交付。既有測試通過不代表正式環境或全部需求驗收完成。

## 2. 測試方法

- **單元測試**：每個測試只呼叫 `src/core` 的純函式，不依賴瀏覽器與 localStorage。
- **邊界值**：時間（09:59／10:00:00、12:50／12:51）、容量（14／15 筆）、餘額（剛好等於、差 1 元）、停權（1／2 次、5／6 次、相隔 30 天）。
- **測試品質**：除了覆蓋率，另以 Stryker 突變測試檢查測試是否能抓到程式被改錯（期末 slide 7）。
- **作者分開**：`tests/agent/` 為 agent 起草的測試（即使人有修改也算 agent-written）；`tests/human/` 為組員親手寫的測試。兩者分開計算覆蓋率與突變分數。作者以實際撰寫來源而非分支或路徑名稱判定。
- **驗收測試**：依 v1.2 需求，以合成帳號／訂單／交易資料執行介面操作、角色越權、負載、整合及安全驗證；保留預期、實際結果、環境、commit SHA、執行者及證據。模擬身分與付款需標示，不能替代正式服務驗收。
- **結果定義**：通過＝已有該範圍執行證據；待測＝已規劃但尚無結果；阻塞＝缺正式服務、部署或必要環境；歷史＝舊需求或舊版本的實際結果，不代表 v1.2 已符合。

## 3. 通過標準

- 所有測試通過（CI 綠燈）才能 merge。
- 本組暫定核心模組 statements 覆蓋率 ≥ 90%、突變分數 ≥ 85%；此為本組暫定門檻，非教授指定值。依 agent／human 分開執行及記錄。
- v1.2 驗收需依每一需求的預期結果逐項判定；未測、阻塞、需求待決或僅部分覆蓋不得標示整體通過。

## 4. 測試環境

原測試環境：Node.js 22、Vitest 3.2、StrykerJS 9.6；GitHub Actions `ubuntu-latest`。本次結果對應 Vitest 3.2.7、ntust-eats@0.7.0、工作區 `/workspaces/NtustEats`；完整 commit SHA 與原始測試輸出須附於最終執行紀錄。

## 5. 測試案例

### 5.1 自動化核心測試（既有案例與額外分支案例）

原本 102 個編號案例的通過結果保留；CR-10 為歷史／未來功能測試，TC-14-01 僅驗證舊版線上付款規則。TC-12-08 是獨立分支所提供的新增測試結果，尚不計入 main 的 106 項全跑。

| TC 編號 | 需求 | 測試內容 | 自動化測試（檔案） | 作者 | 結果 |
|---|---|---|---|---|---|
| TC-CR02-01 | CR-02 | 學年度：8 月 1 日起算新學年 | `misc.agent.test.js` | agent | 通過 |
| TC-CR02-02 | CR-02 | 解析學號：學制、入學年、系所、年級 | `misc.agent.test.js` | agent | 通過 |
| TC-CR02-03 | CR-02 | 格式、學制、系所錯誤分別回報 | `misc.agent.test.js` | agent | 通過 |
| TC-CR02-04 | CR-02 | 身分證字號檢查碼（僅檢查碼，非正式身分驗證） | `misc.agent.test.js` | agent | 原紀錄通過；期望值待確認 |
| TC-CR10-01 | CR-10 | 已完成與放鳥轉待撥款；未完成的仍在學校代收；退款與已撥款不計 | `misc.agent.test.js` | agent | 通過 |
| TC-CR10-02 | CR-10 | 撥款單：每店一張，扣手續費，訂單標記撥款單號 | `misc.agent.test.js` | agent | 通過 |
| TC-CR10-03 | CR-10 | 手續費預設 0%，序號預設從 1 開始 | `misc.agent.test.js` | agent | 通過 |
| TC-CR10-04 | CR-10 | 對帳：儲值 − 儲值卡付款 ＋ 退款 ＝ 餘額合計；LINE Pay 不影響 | `misc.agent.test.js` | agent | 通過 |
| TC-01-01 | FR-01 | 校內師生以校內價計 | `pricing.agent.test.js` | agent | 通過 |
| TC-02-01 | FR-02 | 校外人士以校外價計 | `pricing.agent.test.js` | agent | 通過 |
| TC-02-02 | FR-02 | 菜單上每個品項都有校內價與校外價，且校外價不低於校內價 | `pricing.agent.test.js` | agent | 通過 |
| TC-07-01 | FR-07 | 小碗酸辣湯可加在泰刻便當 | `pricing.agent.test.js` | agent | 通過 |
| TC-07-02 | FR-07 | 沒有加購群組的主品項不能加購 | `pricing.agent.test.js` | agent | 通過 |
| TC-07-03 | FR-07 | 不屬於該群組的加購品不能加 | `pricing.agent.test.js` | agent | 通過 |
| TC-07-04 | FR-07 | 加購金額算進主品項，數量一起乘 | `pricing.agent.test.js` | agent | 通過 |
| TC-07-05 | FR-07 | 移除主品項時加購一併移除 | `pricing.agent.test.js` | agent | 通過 |
| TC-08-01 | FR-08 | 沒選湯底不能加入 | `pricing.agent.test.js` | agent | 通過 |
| TC-08-02 | FR-08 | 火鍋料任選 4 個：3 樣與 5 樣都不行，剛好 4 樣才行 | `pricing.agent.test.js` | agent | 通過 |
| TC-08-03 | FR-08 | 同一樣火鍋料不能重複選 | `pricing.agent.test.js` | agent | 通過 |
| TC-08-04 | FR-08 | 不用任選 4 個時，至少要點一樣單點 | `pricing.agent.test.js` | agent | 通過 |
| TC-08-05 | FR-08 | 任選 4 個以一組計價（校內 25／校外 30），單點另計 | `pricing.agent.test.js` | agent | 通過 |
| TC-08-06 | FR-08 | 不足 4 樣時不收任選 4 個的錢 | `pricing.agent.test.js` | agent | 通過 |
| TC-09-01 | FR-09 | 09:59 買美式送厚片一份 | `promo.agent.test.js` | agent | 通過 |
| TC-09-02 | FR-09 | 10:00:00 整（含）起不送 | `promo.agent.test.js` | agent | 通過 |
| TC-09-03 | FR-09 | 09:59:59 仍適用 | `promo.agent.test.js` | agent | 通過 |
| TC-09-04 | FR-09 | 買熱壓土司送烏瓦紅茶 | `promo.agent.test.js` | agent | 通過 |
| TC-09-05 | FR-09 | 兩種優惠可同享，各送一份 | `promo.agent.test.js` | agent | 通過 |
| TC-09-06 | FR-09 | 同一種優惠每筆訂單限贈一份：買 3 杯美式＋1 杯鮮奶茶仍只送 1 份厚片 | `promo.agent.test.js` | agent | 通過 |
| TC-09-07 | FR-09 | 熱壓土司買 2 份也只送 1 杯紅茶 | `promo.agent.test.js` | agent | 通過 |
| TC-09-08 | FR-09 | 買其他品項不送；沒有促銷設定的店回傳空陣列 | `promo.agent.test.js` | agent | 通過 |
| TC-11-01 | FR-11 | 依店家拆成多筆，各店明細不混在一起 | `pricing.agent.test.js` | agent | 通過 |
| TC-11-02 | FR-11 | 空購物車沒有訂單 | `pricing.agent.test.js` | agent | 通過 |
| TC-12-01 | FR-12 | 最早時段 = 現在 + 備餐時間，往上取整到 10 分鐘 | `slots.agent.test.js` | agent | 通過 |
| TC-12-02 | FR-12 | 剛好整點時不再往後推 | `slots.agent.test.js` | agent | 通過 |
| TC-12-03 | FR-12 | 備餐時間可由店家設定 | `slots.agent.test.js` | agent | 通過 |
| TC-12-04 | FR-12 | 每格 10 分鐘，最後一格須整格落在營業時間內 | `slots.agent.test.js` | agent | 通過 |
| TC-12-05 | FR-12 | 營業前點餐，從開店時間開始 | `slots.agent.test.js` | agent | 通過 |
| TC-12-06 | FR-12 | 最多列 12 格，可跨午晚兩段 | `slots.agent.test.js` | agent | 通過 |
| TC-12-07 | FR-12 | 打烊後沒有時段 | `slots.agent.test.js` | agent | 通過 |
| TC-12-08 | FR-12 | 營業區間 11:00–13:30、當前 11:00、備餐 10 分鐘、容量 15；呼叫 slotsFor，預期第一個時段為 11:10（670 分鐘） | `tests/agent/slots.extra.agent.test.js`（test/human-slots 分支） | agent（程式碼標示 AGENT-WRITTEN: ChatGPT） | 單獨執行 1/1 通過；main 全跑未確認 |
| TC-13-01 | FR-13 | 有效訂單達容量時該格顯示已滿 | `slots.agent.test.js` | agent | 通過 |
| TC-13-02 | FR-13 | 14 筆時仍可選 | `slots.agent.test.js` | agent | 通過 |
| TC-13-03 | FR-13 | 取消、拒絕的訂單釋放名額 | `slots.agent.test.js` | agent | 通過 |
| TC-13-04 | FR-13 | 只計同店、同時段、同一天 | `slots.agent.test.js` | agent | 通過 |
| TC-13-05 | FR-13 | 放鳥與已完成仍占名額 | `slots.agent.test.js` | agent | 通過 |
| TC-13-06 | FR-13, NFR-02 | 批次模擬兩筆預約爭最後一個名額：只有一筆成立 | `slots.agent.test.js` | agent | 原紀錄通過；真實併發待測 |
| TC-13-07 | FR-13 | 多筆預約批次模擬不超收 | `slots.agent.test.js` | agent | 原紀錄通過；真實併發待測 |
| TC-13-08 | FR-13 | 不同店各自計算容量 | `slots.agent.test.js` | agent | 通過 |
| TC-14-01 | FR-14, CR-06 | 舊 CR-06 線上付款：校內師生可用校園儲值卡或 LINE Pay；校外人士只能 LINE Pay | `misc.agent.test.js` | agent | 歷史紀錄通過；v1.2 現場付款與店家設定待驗收 |
| TC-15-01 | FR-15 | 正常流程：待接單 → 已接單 → 可取餐 → 已完成 | `order.agent.test.js` | agent | 通過 |
| TC-15-02 | FR-15 | 不能跳過狀態（待接單不能直接可取餐） | `order.agent.test.js` | agent | 通過 |
| TC-15-03 | FR-15, CR-11 | CR-11：學生不能自己把訂單設為完成 | `order.agent.test.js` | agent | 通過 |
| TC-15-04 | FR-15 | 終止狀態不能再變更 | `order.agent.test.js` | agent | 通過 |
| TC-15-05 | FR-15 | 狀態變更不會改到原本的物件 | `order.agent.test.js` | agent | 通過 |
| TC-15-06 | FR-15 | 狀態變更時記錄時間與操作者（稽核） | `order.agent.test.js` | agent | 通過 |
| TC-15-07 | FR-15 | 沒有 history 欄位的舊訂單也能變更 | `order.agent.test.js` | agent | 通過 |
| TC-16-01 | FR-16 | 接單前可拒單，須選原因 | `order.agent.test.js` | agent | 通過 |
| TC-16-02 | FR-16 | 拒絕已付款訂單時依原付款方式全額退款 | `order.agent.test.js` | agent | 通過 |
| TC-16-03 | FR-16 | 接單後不能拒單 | `order.agent.test.js` | agent | 通過 |
| TC-16-04 | FR-16 | 學生不能拒單 | `order.agent.test.js` | agent | 通過 |
| TC-18-01 | FR-18, CR-11 | 掃描本店可取餐的 QR Code 核對成功 | `order.agent.test.js` | agent | 通過 |
| TC-18-02 | FR-18, CR-11 | 輸入 4 碼號碼核對成功（大小寫、前後空白都可） | `order.agent.test.js` | agent | 通過 |
| TC-18-03 | FR-18, CR-11 | 其他店的訂單不能核對 | `order.agent.test.js` | agent | 通過 |
| TC-18-04 | FR-18, CR-11 | 還沒可取餐、已取過餐都不能核對 | `order.agent.test.js` | agent | 通過 |
| TC-18-05 | FR-18, CR-11 | 不是台科學餐的 QR Code、格式錯誤、查無訂單 | `order.agent.test.js` | agent | 通過 |
| TC-18-06 | FR-18, CR-11 | 付款尚未確認成功的訂單不能完成取餐 | `order.agent.test.js` | agent | 通過 |
| TC-19-01 | FR-19 | 接單前可取消，並以校園儲值卡退款 | `order.agent.test.js` | agent | 通過 |
| TC-19-02 | FR-19 | 接單後不能線上取消 | `order.agent.test.js` | agent | 通過 |
| TC-19-03 | FR-19 | 店家不能替學生取消 | `order.agent.test.js` | agent | 通過 |
| TC-19-04 | FR-19 | 不會重複退款；未付款的訂單沒有退款 | `order.agent.test.js` | agent | 通過 |
| TC-19-05 | FR-19 | 取消或拒單退回原校園儲值卡，只退一次 | `wallet.agent.test.js` | agent | 通過 |
| TC-20-01 | FR-20, CR-08 | 時段結束 30 分鐘後才算放鳥（12:10 時段 → 12:50 之後） | `order.agent.test.js` | agent | 原紀錄通過；v1.2 滿 30 分鐘的精確邊界待驗證 |
| TC-20-02 | FR-20, CR-08 | 只有可取餐的訂單會被標記 | `order.agent.test.js` | agent | 通過 |
| TC-20-03 | FR-20, CR-08 | 系統排程與店家都可標記未取餐；學生不行 | `order.agent.test.js` | agent | 通過 |
| TC-20-04 | FR-20, CR-08 | 放鳥不退款 | `order.agent.test.js` | agent | 通過 |
| TC-20-05 | FR-20, CR-08 | CR-08：店家可把未取餐更正回可取餐，之後仍要核對才完成 | `order.agent.test.js` | agent | 通過 |
| TC-21-01 | FR-21 | 只放鳥 1 次不停權 | `suspension.agent.test.js` | agent | 通過 |
| TC-21-02 | FR-21 | 連續 30 天內 2 次 → 從第 2 次起停權 14 天 | `suspension.agent.test.js` | agent | 通過 |
| TC-21-03 | FR-21 | 兩次相隔超過 30 天不停權 | `suspension.agent.test.js` | agent | 通過 |
| TC-21-04 | FR-21 | 已觸發停權的紀錄不重複計入：第 3 次放鳥不會再停權 | `suspension.agent.test.js` | agent | 通過 |
| TC-21-05 | FR-21 | 第 3、4 次在 30 天內 → 再停權 14 天 | `suspension.agent.test.js` | agent | 通過 |
| TC-21-06 | FR-21 | 累積 6 次 → 永久停用線上點餐，不因時間經過而恢復 | `suspension.agent.test.js` | agent | 通過 |
| TC-21-07 | FR-21 | 累積 5 次不會永久停用 | `suspension.agent.test.js` | agent | 通過 |
| TC-21-08 | FR-21 | 紀錄順序不影響結果 | `suspension.agent.test.js` | agent | 通過 |
| TC-24-00 | FR-24 | 只有校內師生有校園儲值卡 | `wallet.agent.test.js` | agent | 通過 |
| TC-24-01 | FR-24 | 儲值成功後增加餘額並建立紀錄 | `wallet.agent.test.js` | agent | 通過 |
| TC-24-02 | FR-24 | 同一筆儲值交易不重複入帳 | `wallet.agent.test.js` | agent | 通過 |
| TC-24-03 | FR-24 | 儲值金額必須大於 0 | `wallet.agent.test.js` | agent | 通過 |
| TC-25-01 | FR-25 | 紀錄新到舊，含類型、金額、交易後餘額 | `wallet.agent.test.js` | agent | 通過 |
| TC-26-01 | FR-26 | 餘額剛好等於金額可以付款 | `wallet.agent.test.js` | agent | 通過 |
| TC-26-02 | FR-26 | 同一筆訂單不能重複扣款 | `wallet.agent.test.js` | agent | 通過 |
| TC-27-01 | FR-27 | 餘額不足時拒絕、不扣任何金額，並告知差額 | `wallet.agent.test.js` | agent | 通過 |
| TC-28-01 | FR-28 | 失敗、取消、逾時都不增加餘額 | `wallet.agent.test.js` | agent | 通過 |
| TC-28-02 | FR-28 | 逾時後收到有效的成功確認，只入帳一次 | `wallet.agent.test.js` | agent | 通過 |
| TC-29-01 | FR-29 | 5 分鐘內確認成功 → 已付款、訂單成立 | `misc.agent.test.js` | agent | 通過 |
| TC-29-02 | FR-29 | 付款失敗或取消 → 訂單不成立、釋放名額 | `misc.agent.test.js` | agent | 通過 |
| TC-29-03 | FR-29 | 結果未確認：5 分鐘內保留名額，超過就釋放並轉付款待處理 | `misc.agent.test.js` | agent | 通過 |
| TC-29-04 | FR-29 | 逾時後才確認已扣款 → 訂單不成立，啟動全額退款 | `misc.agent.test.js` | agent | 通過 |
| TC-29-05 | FR-29, NFR-09 | NFR-09：未通過驗證的成功結果不算付款 | `misc.agent.test.js` | agent | 通過 |
| TC-30-01 | FR-30 | 永久停權者可退回剩餘餘額，餘額扣除並留紀錄 | `wallet.agent.test.js` | agent | 通過 |
| TC-30-02 | FR-30 | 沒有永久停權不能申請 | `wallet.agent.test.js` | agent | 通過 |
| TC-30-03 | FR-30 | 退回金額不能超過餘額、不能是 0 | `wallet.agent.test.js` | agent | 通過 |
| TC-30-04 | FR-30 | 同一筆退回申請不重複處理 | `wallet.agent.test.js` | agent | 通過 |

main 原 agent 測試套件 102 個編號案例及 4 個輔助測試，共 106 項通過；TC-12-08 為其他分支的單項結果，獨立記錄。

### 5.2 期末驗收案例（v1.2 對照表）

以下為待執行的測試規格，不是測試通過紀錄。12/24 agent 已在原型上預跑其中 11 案（#178 部署後重跑：8 通過、3 部分通過），結果與給組員的人工執行表見 [`docs/final/acceptance/README.md`](../final/acceptance/README.md)。下表「目前狀態」會註明 agent 預跑結果，但 **agent 預跑不算人工驗收**；人工執行並留下執行者與證據前，這些案例仍是「人工待測」。執行前確認需求、角色、環境及測試資料；每次執行均留存實際結果及證據。AT 編號與自動化 TC 編號分開，不計入現有 106 項測試。

| 驗收案例 | 需求 | 前置條件與測試步驟 | 預期結果 | 目前狀態 |
|---|---|---|---|---|
| AT-01 | FR-01、NFR-07 | 以合成學號／教職員編號及合成身分證資料測正確、錯誤格式、校務成功／失敗；檢查儲存與日誌 | 僅正式授權驗證成功認定校內價；模擬明確標示；不保存原始身分證字號 | 正式校務服務阻塞；模擬與隱私檢查待測 |
| AT-02 | FR-02 | 使用合成手機測簡訊正確、錯誤、逾時及未驗證 | 僅有效一次性驗證碼成功才正式註冊；校外價正確 | 正式簡訊服務阻塞；模擬待測 |
| AT-03 | FR-03、BR-13 | 總務處建立／修改／停用店家與員工、設定時段；嘗試改菜單、處理訂單、查帳戶或審核帳務 | 合法操作成功；越權一律拒絕且資料不變 | 待測 |
| AT-04 | FR-04 | 按店家清單、分類抽查菜單中文／英文、適用價格與標籤 | 每家核准範圍的資料欄位正確；v1.2 正文 FR-04 為 17 家、1.2 節仍列 4 家，範圍未凍結前分開記錄 | agent 預跑通過（12/24，見 acceptance）；待確認範圍、人工待測 |
| AT-05 | FR-05、BR-13 | 自家店新增、改價、分類、下架；另一店與總務處嘗試修改；顧客端刷新計時 | 合法操作在 60 秒內反映；跨店及總務處更新拒絕 | 待測 |
| AT-06 | FR-06 | 店家將可售品項設為售完；顧客端計時；既有購物車含該品項後嘗試付款 | 5 秒內顯示售完且不能加入；結帳須再次檢查，提示移除並阻止售完品下單 | agent 預跑通過（12/24，見 acceptance）；人工待測 |
| AT-07 | FR-07、FR-08、FR-09 | 在原型操作加購、移除主品、麻辣燙 3／4／5 樣；09:59:59 與 10:00:00 送出符合雙促銷訂單 | 加購從屬；任選恰好 4 樣；兩種優惠獨立且各限一份，10:00:00 不贈送；UI 金額與 core 一致 | agent 預跑通過（12/24，見 acceptance）；人工待測 |
| AT-08 | FR-11 | 購物車含兩家品項且已有一筆未完成訂單；另以停權帳號送出 | 正常帳號依店拆單、不同訂單號且可再次結帳；停權或其他限制仍阻擋 | agent 預跑部分通過（12/24，見 acceptance）；人工待測 |
| AT-09 | FR-12、FR-13 | 原型查選取餐時段：11:00＋10 分鐘、整點、營業邊界、容量 14/15；取消與拒單後重查 | 11:10 為首格；僅營業內完整時段、滿額不可選、取消或拒絕釋放容量 | agent 預跑通過（12/24，見 acceptance）；人工待測 |
| AT-10 | FR-14、FR-15 | 店家分別開啟現金、悠遊卡、LINE Pay、校園儲值卡；不同身分跨店選擇付款；測現場未付款訂單與店家確認收款 | 僅顯示店家啟用且身分符合方式；每店選一種；現場訂單未付款且製作狀態獨立；收款後才已付款；訂單資訊完整 | 待測；真實金流阻塞 |
| AT-11 | FR-15、FR-18、CR-11 | 店家依序接單、可取餐，嘗試未付款 QR／4 碼、已付款、跨店、重複取餐與顧客自助完成 | 必須本店、可取餐、已付款才可完成；顧客不可自行完成，跨店、未付款及重複操作拒絕 | agent 預跑通過（12/24，見 acceptance）；人工待測 |
| AT-12 | FR-16、FR-19 | 接單前拒單／取消已付款訂單、接單後取消、重複退款通知；分別以儲值卡與 LINE Pay 測試 | 拒單記原因、通知及釋放名額；接單後取消拒絕；原付款全額退款一次，交易及退款狀態正確 | 正式 LINE Pay 阻塞；模擬待測 |
| AT-13 | FR-17 | 可取餐時測已授權及未授權／不支援 Web Push | 授權者 10 秒內收到推播；未授權時訂單頁顯示最新狀態 | 待測；真實推播需環境 |
| AT-14 | FR-20 | 取餐時段結束後未滿 30 分鐘、剛滿 30 分鐘；本店更正、跨店更正、重複更正及原逾時事件再處理 | 僅符合可取餐及滿 30 分鐘條件才放鳥；本店更正回可取餐，保留時間、操作者、原因；無重複扣減或同一事件自動重標；符合新條件可重新建立有效紀錄 | agent 預跑通過（12/24，見 acceptance）；人工待測 |
| AT-15 | FR-21 | 建立 30 天內 2 次、累計 6 次等有效紀錄；更正一筆觸發紀錄；測停權期滿、重複計入、站內與 Email 通知 | 14 天短期、6 次永久停權；更正後依仍有效紀錄重算及維持／恢復權限；保留歷史及餘額；通知正確 | agent 預跑通過（12/24，見 acceptance）；人工待測 |
| AT-16 | FR-22、FR-23 | 建立多店、日期、10 分鐘時段的取消及放鳥資料；管理者篩選後匯出 CSV | 報表依篩選正確統計；CSV 與報表一致；非授權者不得讀取 | agent 預跑部分通過（12/24，見 acceptance）；人工待測 |
| AT-17 | FR-24、FR-25、FR-26、FR-27、FR-28 | 帳務人員設定實體據點及線上儲值；模擬成功／失敗／取消／逾時／重複確認；查本人交易；測足額與不足扣款、永久停權儲值 | 有效成功且每筆只入帳／扣款一次；失敗不增加餘額；不足不扣款並顯示差額與其他方式；交易日期、類別、金額、餘額正確，停權者不得新增儲值 | 正式儲值服務阻塞；模擬與權限待測 |
| AT-18 | FR-29 | 付款確認 5 分鐘內成功、失敗／取消、逾時及逾時後確認扣款；檢查名額、店家佇列和退款 | 成功正式成立；失敗／取消釋放；5 分鐘逾時標示付款待處理、不得製作；逾時後成功啟動全額退款 | 正式金流阻塞；模擬待測 |
| AT-19 | FR-30、BR-13 | 永久停權者申請餘額退回，測非永久停權、超餘額、重複申請及 FinanceStaff／總務處審核權限 | 只有符合資格者可申請；授權帳務人員審核，總務處拒絕；金額合法、成功扣除一次並留紀錄 | 待測 |
| AT-20 | NFR-01 | 正式 API 環境以 800 位同時在線使用者進行菜單查詢負載測試 | 菜單 API p95 ≤ 1 秒，附負載設定與原始統計 | 阻塞（無正式後端） |
| AT-21 | FR-13、NFR-02 | 正式 API 併發送出：時段剩一名額，兩個或更多獨立請求同時建立訂單；量測 API 回應 | 成功筆數不超過剩餘名額，0 筆超收，拒絕者可重選；送出訂單 API p95 ≤ 1.5 秒 | 阻塞（無正式後端） |
| AT-22 | NFR-03 | 正式部署以監測工具記錄 10:30–14:00、16:30–20:00 的服務可用性及樣本期間 | 指定時段可用率 ≥ 99.5%，附監測期間與原始紀錄 | 阻塞（缺正式監測環境） |
| AT-23 | NFR-04 | 五位使用者從開啟 App 至送出一筆單店訂單，依統一任務計時 | 五人完成時間中位數 ≤ 60 秒，保留各自去識別化時間 | 待測 |
| AT-24 | NFR-05 | 切換繁體中文／英文，檢查主要畫面文字與色彩對比 | 兩語系完整、對比符合 WCAG 2.1 AA，留檢測結果 | agent 預跑部分通過（12/24，見 acceptance）；人工待測 |
| AT-25 | NFR-06 | 檢查全站 HTTPS、QR token 產生規格與不可預測性、依 ASVS Level 1 執行檢查表 | HTTPS、隨機 token ≥128 bits、ASVS Level 1 通過並附證據 | 正式環境阻塞；可執行項目待測 |
| AT-26 | NFR-07 | 檢查合成資料的瀏覽器儲存、資料庫、日誌、店家端及去識別化流程 | 禁止保存原身分證字號，店家僅可見訂單號與姓名遮罩；滿 1 年訂單個資去識別化，金流留存依核准政策 | 正式資料庫阻塞；原型與角色檢查待測 |
| AT-27 | NFR-08 | 由授權設定介面調整容量、備餐、促銷、放鳥門檻，觀察下一筆對應流程 | 不修改程式即可更新並生效，保留設定前後紀錄 | agent 預跑通過（12/24，見 acceptance）；人工待測 |
| AT-28 | NFR-09 | 第三方支付簽章有效／無效、重複交易 ID、故障注入模擬交易紀錄寫入失敗、帳戶本人／FinanceStaff／總務處／店家權限測試 | 無效或重複交易不得入帳扣款；任一步失敗整筆回滾；僅本人及必要授權帳務人員可查詢 | 阻塞（正式金流與資料庫未介接） |

## 6. 需求追溯（SRS v1.2 → 測試案例）

既有 TC 為核心自動化證據；AT 為待執行的驗收規格。FR-10 已無新版需求，不另造案例。需求追溯不等同已驗收。

| 需求 | 既有 TC | 驗收案例 AT | 覆蓋與驗收說明 |
|---|---|---|---|
| FR-01 | TC-01-01、TC-CR02-01、TC-CR02-02、TC-CR02-03、TC-CR02-04 | AT-01 | v1.2 已改為學號／教職員編號及身分證字號；僅基本格式／校內價邏輯，真實校務驗證及隱私未驗收。 |
| FR-02 | TC-02-01、TC-02-02 | AT-02 | 現有校外價邏輯通過；v1.2 正式手機簡訊驗證未驗收，原型免登入不等同正式需求。 |
| FR-03 | —（未自動化） | AT-03 | 未自動化；店家、人員、營業時段與角色權限待測。 |
| FR-04 | —（未自動化） | AT-04 | 未自動化；FR-04 為 17 家店，但 1.2 節四家店與擴充範圍待核准，需先統一基準再驗收。 |
| FR-05 | —（未自動化） | AT-05 | 未自動化；新增、改價、下架及 1 分鐘同步與角色權限待測。 |
| FR-06 | —（未自動化） | AT-06 | 未自動化；5 秒售完同步及結帳重查待測。 |
| FR-07 | TC-07-01、TC-07-02、TC-07-03、TC-07-04、TC-07-05 | AT-07 | 核心加購規則通過；原型接線與功能待驗收。 |
| FR-08 | TC-08-01、TC-08-02、TC-08-03、TC-08-04、TC-08-05、TC-08-06 | AT-07 | 核心組合規則通過；原型待驗收。 |
| FR-09 | TC-09-01、TC-09-02、TC-09-03、TC-09-04、TC-09-05、TC-09-06、TC-09-07、TC-09-08 | AT-07 | 核心促銷規則通過；原型時間、贈品與金額待驗收。 |
| FR-11 | TC-11-01、TC-11-02 | AT-08 | 核心拆單、空購物車已測；v1.2 已有未完成訂單仍可結帳及停權限制待驗收。 |
| FR-12 | TC-12-01、TC-12-02、TC-12-03、TC-12-04、TC-12-05、TC-12-06、TC-12-07、TC-12-08（分支） | AT-09 | 核心時段邏輯已測；TC-12-08 為分支單項結果，UI 待驗收。 |
| FR-13 | TC-13-01、TC-13-02、TC-13-03、TC-13-04、TC-13-05、TC-13-06、TC-13-07、TC-13-08 | AT-09、AT-21 | 核心容量及批次模擬通過；真實併發、API 與 UI 待驗收。 |
| FR-14 | TC-14-01 | AT-10 | TC-14-01 是舊 CR-06 線上付款規則；v1.2 保留現場／線上付款及店家設定，僅部分覆蓋。 |
| FR-29 | TC-29-01、TC-29-02、TC-29-03、TC-29-04、TC-29-05 | AT-18 | 核心付款結果、5 分鐘及退款邏輯已測；真實支付簽章、名額和佇列整合待驗收。 |
| FR-15 | TC-15-01、TC-15-02、TC-15-03、TC-15-04、TC-15-05、TC-15-06、TC-15-07 | AT-10、AT-11 | 核心狀態轉換已測；現場付款獨立狀態與店家收款操作待驗收。 |
| FR-16 | TC-16-01、TC-16-02、TC-16-03、TC-16-04 | AT-12 | 核心拒單／退款規則已測；真實支付退款、通知及權限待驗收。 |
| FR-17 | —（未自動化） | AT-13 | 未自動化；真實 Web Push 與訂單頁替代通知待測。 |
| FR-18 | TC-18-01、TC-18-02、TC-18-03、TC-18-04、TC-18-05、TC-18-06 | AT-11 | 核心 QR／4 碼、已付款條件已測；原型端到端待驗收。 |
| FR-19 | TC-19-01、TC-19-02、TC-19-03、TC-19-04、TC-19-05 | AT-12 | 核心取消／儲值卡退款已測；真實支付及退款紀錄待驗收。 |
| FR-20 | TC-20-01、TC-20-02、TC-20-03、TC-20-04、TC-20-05 | AT-14 | 既有放鳥及更正核心已測；v1.2 滿 30 分鐘、跨店、重複更正、原事件防重及稽核待驗收。 |
| FR-21 | TC-21-01、TC-21-02、TC-21-03、TC-21-04、TC-21-05、TC-21-06、TC-21-07、TC-21-08 | AT-15 | 核心短期及永久停權已測；v1.2 有效紀錄重算、權限恢復、通知及原型待驗收。 |
| FR-22 | —（未自動化） | AT-16 | 未自動化；分店、日期、時段報表統計待測。 |
| FR-23 | —（未自動化） | AT-16 | 未自動化；CSV 與報表一致性及授權待測。 |
| FR-24 | TC-24-00、TC-24-01、TC-24-02、TC-24-03 | AT-17 | 核心儲值及冪等已測；實體及線上渠道、授權與永久停權儲值阻擋待驗收。 |
| FR-25 | TC-25-01 | AT-17 | 核心交易紀錄已測；本人查詢與角色隔離待驗收。 |
| FR-26 | TC-26-01、TC-26-02 | AT-17 | 核心足額扣款及冪等已測；正式交易原子性待驗收。 |
| FR-27 | TC-27-01 | AT-17 | 核心餘額不足已測；UI 提示及其他付款方式待驗收。 |
| FR-28 | TC-28-01、TC-28-02 | AT-17 | 核心失敗、逾時及晚到確認已測；正式金流待驗收。 |
| FR-30 | TC-30-01、TC-30-02、TC-30-03、TC-30-04 | AT-19 | 核心退回額度、資格及冪等已測；FinanceStaff 審核及總務處禁止待驗收。 |
| NFR-01 | —（未自動化） | AT-20 | 正式 API 與 800 人負載待測。 |
| NFR-02 | TC-13-06 | AT-21 | 部分覆蓋：批次名額模擬，非真實併發；API p95 與 0 超收未驗證。 |
| NFR-03 | —（未自動化） | AT-22 | 正式部署可用率監測待測。 |
| NFR-04 | —（未自動化） | AT-23 | 五人可用性測試待測。 |
| NFR-05 | —（未自動化） | AT-24 | 語系及 WCAG 2.1 AA 待測。 |
| NFR-06 | —（未自動化） | AT-25 | HTTPS、QR 隨機性、ASVS Level 1 待驗證。 |
| NFR-07 | —（未自動化） | AT-01、AT-26 | 隱私儲存、店家遮罩與去識別化待驗收。 |
| NFR-08 | —（未自動化） | AT-27 | 可設定參數不改程式待驗收；refactor PR #168 不代表全部可設定。 |
| NFR-09 | TC-29-05 | AT-28 | 部分覆蓋：驗證旗標邏輯；第三方簽章、原子性／回滾及角色權限未驗證。 |

### 6.1 變更請求追溯（不代表 CR 已核准）

| CR | 既有證據／待驗收 | v1.2 核對說明 |
|---|---|---|
| CR-01、CR-09 | AT-04 | 店家新增／擴增：FR-04 十七家與範圍章節四家仍待統一及簽核。 |
| CR-02 | TC-CR02-01～04、AT-01、AT-02、AT-26 | 校內格式與本機模擬已有測試；授權校務、簡訊及隱私待驗收。 |
| CR-03 | AT-03、AT-05、AT-19、AT-28 | 角色分流、店家與管理員權限依 v1.2 核對；越權測試待執行。 |
| CR-04 | — | PWA 安裝功能需另依核准範圍驗收，未有執行證據。 |
| CR-05 | AT-24（介面語系／對比相關部分） | 視覺及封面原型依核准設計作介面審查，未有執行證據。 |
| CR-06 | TC-14-01、AT-02、AT-10、AT-12、AT-18 | 舊線上付款／免登入原型與 v1.2 正式要求不同，以 v1.2 審查稿對照，不視為已核准刪除現場付款或 OTP。 |
| CR-07 | AT-08、AT-11 | v1.2 明定已有未完成訂單仍可結帳，且顧客不得自行完成取餐；不採舊限制作驗收通過條件。 |
| CR-08 | TC-20-01～05、AT-14、AT-15 | 放鳥更正及有效紀錄重算的新增條件仍待測。 |
| CR-10 | TC-CR10-01～04（歷史） | 店家營收對帳及撥款屬 v1.2 Future Scope，不列完成門檻。 |
| CR-11 | TC-15-03、TC-18-01～06、AT-11 | 店家掃碼／輸入訂單號碼及付款驗證；原型端到端待驗收。 |

## 7. 測試結果與證據

### 7.1 期末 Agent 測試執行結果

main 的 7 個 agent 測試檔共 106 項通過；另有兩個分支的獨立執行結果。各項結果與執行範圍如下，版本及原始證據的保存要求見第 7.5 節。本次文件修訂未重跑測試。

| 分支 | 命令／測試範圍 | 結果 | 證據參考 |
|---|---|---|---|
| main | `npm test`（Vitest 3.2.7） | 7/7 檔、106/106 測試通過；1.93 s | E-01（16:47:53） |
| main | `npm run coverage:agent` | 7/7 檔、106/106 測試通過；2.53 s；覆蓋率見 7.2 | E-02（16:49:41） |
| main | `npm run mutation:agent` | 93.24% total；93.36% covered；717 killed、51 survived、1 no coverage、0 timeout、0 errors | E-03（16:53:26） |
| refactor/human-magic-literal | `npm test` | 7/7 檔、106/106 通過；1.92 s | E-04（17:15:59）；只證明該分支測試結果，不代表 human-written |
| test/human-slots | `npm test -- tests/agent/slots.extra.agent.test.js` | TC-12-08 1/1 通過；268 ms | E-05（17:10:02）；只做單檔測試 |
| test/human-slots（測試程式） | TC-12-08 的程式內容標示 `AGENT-WRITTEN: ChatGPT` | 作者分類為 agent；編輯器顯示 `tests/human/slots.human.test.js`，實際執行路徑為上一列 agent 檔 | E-06；以實際作者及執行路徑核對，不計 human 測試 |

main 的 Agent 測試檔案與通過數：

| 測試檔（tests/agent/） | 通過／總數 |
|---|---:|
| slots.agent.test.js | 19/19 |
| misc.agent.test.js | 14/14 |
| wallet.agent.test.js | 15/15 |
| pricing.agent.test.js | 16/16 |
| promo.agent.test.js | 8/8 |
| order.agent.test.js | 26/26 |
| suspension.agent.test.js | 8/8 |
| **合計** | **106/106** |

TC-12-08 的單項通過證據與 main 全跑分開記錄；未確認該分支合併及全套重跑前，不宣稱 main 為 107/107。

### 7.2 覆蓋率與突變分數

| 指標 | main / Agent 結果 | 判定 |
|---|---:|---|
| Statement Coverage | 100% | 達本組暫定 ≥90% 核心門檻 |
| Branch Coverage | 99.09% | 仍有未覆蓋分支 |
| Function Coverage | 100% | 已涵蓋報告所列模組 |
| Line Coverage | 100% | 已涵蓋報告所列模組 |
| Mutation Score（total） | 93.24% | 達本組暫定 ≥85% 核心門檻 |
| Mutation Score（covered） | 93.36% | 僅計有覆蓋的突變 |
| 突變總數 | 769（717 killed、51 survived、1 no coverage） | 51 個存活與 1 個未覆蓋待分析 |
| Timeout / errors | 0 / 0 | 無逾時或錯誤 |

Agent 模組明細（E-02、E-03；各模組 statement／function／line coverage 皆為 100%）：

| 模組 | Branch Coverage | Mutation Score（total） | Killed | Survived | No coverage |
|---|---:|---:|---:|---:|---:|
| identity.js | 100% | 90.32% | 56 | 6 | 0 |
| order.js | 97.50% | 93.94% | 155 | 10 | 0 |
| payment.js | 100% | 97.26% | 71 | 2 | 0 |
| pricing.js | 97.36% | 92.52% | 99 | 7 | 1 |
| promo.js | 100% | 94.74% | 36 | 2 | 0 |
| settlement.js（Future Scope） | 100% | 96.15% | 75 | 3 | 0 |
| slots.js | 100% | 88.24% | 105 | 14 | 0 |
| suspension.js | 100% | 89.74% | 35 | 4 | 0 |
| wallet.js | 100% | 96.59% | 85 | 3 | 0 |
| **All files** | **99.09%** | **93.24%** | **717** | **51** | **1** |

E-02 報告未覆蓋分支位置為 order.js 第 23 行、pricing.js 第 24 行；E-03 顯示 slots.js 存活 14、order.js 存活 10、pricing.js 存活 7 且有 1 個未覆蓋突變，可作補測優先順序。不應為提高分數擅改已核准測試或降低期望值。

**歷史與本次測試結果：** 原文件記載 106 項通過、branch coverage 99.07%、mutation score 93.15%（774 個突變：721 killed、52 survived、1 no coverage），原始檔位於 `docs/final/evidence/coverage-agent.txt`、`docs/final/evidence/mutation-agent.md`。本節 99.09% 與 93.24% 為本次 main 測試紀錄；兩次執行的 commit 與突變集合不一定相同，歷史結果另行保留。包含 Future Scope 的 settlement.js 在報告整體數字中保留，未另行估算排除後分數。

### 7.3 Human 測試與獨立證據

> 本節為 v0.3 撰寫時的狀態。human 測試已於 12/24 合併（#172、#173），最新結果見 **7.6 節**。

| 指標 | Agent（main） | Human（組員自行撰寫） |
|---|---|---|
| 測試通過數 | 106/106 | 尚無執行證據 |
| Statement / branch coverage | 100% / 99.09% | 待執行 |
| Function / line coverage | 100% / 100% | 待執行 |
| Mutation Score | 93.24% | 待執行 |
| 執行命令 | `npm run coverage:agent`、`npm run mutation:agent` | `npm run coverage:human`、`npm run mutation:human` |

本次核對 main 的 `tests/human/` 目錄只有 README.md。TC-12-08 的作者標記為 ChatGPT，故列入 agent-written，而非 human-written。由組員獨立撰寫的案例才能納入 human 統計，提交後須重新執行上述命令，另附作者、commit SHA、執行結果及測試報告。

### 7.4 紅／綠測試、重構及驗收結論

先紅後綠（歷史）依 `docs/final/evidence/01-red-before-fix.txt`：首次執行 7 個失敗，其中 6 個為原型與當時 SRS v1.1 不一致（FR-09、FR-21、FR-18），以修改 `src/core` 解決而非更動上述測試；TC-CR02-04 曾修改 agent 起草的錯誤測試期望值。該例需確認合法身分證格式及測試修改理由，依組員核准的期望值重跑，僅使用合成資料。此次 STS 修訂未變動程式或測試。

refactor/human-magic-literal 分支 106 項測試全部通過；該分支前後 diff、完整前後 coverage/mutation 輸出仍待補。另 [PR #168](https://github.com/Lululu525/NtustEats/pull/168) 為 refactor/agent-magic-literal 且查閱時仍開啟，不能把兩個分支視為同一項重構證據。

**目前結論：** Agent 核心自動化測試 106/106、暫定覆蓋率及突變分數門檻均達成；第 5.2 節的 28 項驗收案例尚無個別執行結果。未驗收項目不得因核心覆蓋率高而列為通過。依 SDS v1.2，正式校務／簡訊／支付／後端及資料庫驗收尚有缺口，SRS v1.2 仍待簽核，店家範圍也需統一。CR-10 為未來範圍。Human 測試與具名簽核未完成，不能宣告全系統正式驗收。

### 7.5 證據保存及文件修訂紀錄

- E-01～E-06 為本次測試與程式紀錄的證據索引，來源為執行截圖及程式紀錄。原始證據及完整 commit SHA 尚待歸檔，未建立 repository 證據連結。
- 最終驗收紀錄應包含：案例 ID、版本／commit SHA、環境、執行者、日期、預期與實際結果、通過／失敗／阻塞、證據連結。若有缺陷，附 issue／修正 PR 及重跑紀錄。
- v0.3（2026-12-24）：ChatGPT 協助對照最新 SRS/SDS v1.2、整理測試結果及規劃驗收案例；未產生或執行新增測試、未代替組員簽核。
- v0.6（2026-12-24）：5.2 節 11 個 agent 預跑過的驗收案例，在「目前狀態」註明 agent 預跑結果並改稱「人工待測」；其餘案例、預期結果與阻塞狀態未修改。需由測試負責人確認。
- v0.5（2026-12-24）：5.2 節加一句指向 `docs/final/acceptance/`（agent 預跑結果與人工執行表）；驗收案例內容與狀態未修改。
- v0.4（2026-12-24）：agent（Claude）在 main `052ba23` 重跑測試、覆蓋率與突變測試，新增 7.6 節與 `final-1224-*.txt` 證據檔；其餘內容未修改。需由測試負責人確認是否重新簽核。

### 7.6 12/24 main 重跑結果（v0.4 新增）

在 main `052ba23`（已含 #168、#170～#175）於 2026-12-24 重新執行全部命令，環境時區 Asia/Taipei（與 CI 設定相同）。原始輸出存於 `docs/final/evidence/final-1224-*.txt`。

| 指標 | Agent（`tests/agent/`） | Human（`tests/human/`） | 全部 |
|---|---:|---:|---:|
| 測試檔／測試數 | 8 檔／111 | 10 檔／71 | 18 檔／182 |
| 通過 | 111/111 | 71/71 | 182/182 |
| Statement coverage | 100% | 99.03% | 100% |
| Branch coverage | 99.56% | 96.55% | 99.58% |
| Mutation score（total） | 94.72% | 90.34% | 96.78% |
| killed／survived／no coverage | 735／41／0 | 701／64／11 | 751／25／0 |
| 證據檔 | `final-1224-coverage-agent.txt`、`final-1224-mutation-agent.txt` | `final-1224-coverage-human.txt`、`final-1224-mutation-human.txt` | `final-1224-test.txt`、`final-1224-coverage-all.txt`、`final-1224-mutation-all.txt` |

- **作者**：human 測試由陳庭瑜（9 檔、68 項，#172）與劉佩諭（`order.human.test.js`，3 項，#173）親手撰寫；agent 測試含原本 106 項與 Antigravity 產生的選單 E2E 5 項（`menu-e2e.agent.test.js`）。
- **與 7.1／7.2 的差異**：agent 由 106 項增為 111 項（加入選單 E2E），突變分數 93.24% → 94.72%。#175 修改 `promo.js` 後突變總數由 769 增為 776。
- **各模組突變分數（agent／human）**：identity 90.32／88.71、order 93.94／92.12、payment 97.26／97.26、pricing 93.46／87.85、promo 95.56／93.33、settlement 96.15／98.72、slots 96.64／74.79、suspension 89.74／94.87、wallet 96.59／95.45。human 在 slots.js 最弱；suspension.js、settlement.js 高於 agent。
- **判定**：兩組皆達本組暫定門檻（statements ≥ 90%、mutation ≥ 85%）。CI（GitHub Actions `unit`、`mutation`）於 #175 合併後皆為綠燈。
- 本節只更新自動化核心測試的結果；第 5.2 節 28 項驗收案例的狀態不變。

## 8. 簽核

> 依 Waterfall + AI 規則：AI 可以起草，只有人可以接受。
>
> 請簽核人閱讀本文件後，在簽核 PR 按 **Approve**（留言「已審閱 STS v0.3，同意簽核」），再於下表填上日期並打 √。

| 角色 | 姓名 | 日期 | 簽核 |
|---|---|---|---|
| 測試負責人 |劉佩諭 | 12/24 | 通過 |
| 審查者 1 | 夏予珊 | 12/24 | 通過 |
| 審查者 2 | 游廷楀 | 12/24 | 通過 |
| Scrum Master | 連儷芳 | 12/23 | 通過 |
| Product Owner | 陳庭瑜 | 12/23 | 通過 |
