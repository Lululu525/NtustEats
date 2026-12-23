# NTUST Eats 台科學餐 — 軟體測試規格書（STS）

| 項目 | 內容 |
|---|---|
| 文件版本 | v0.2 草稿（AI 輔助修訂，待人工審查簽核） |
| 依據 | `docs/waterfall/SRS.md` v1.1、`docs/waterfall/SDS.md`、`docs/change-requests/CR-01`～`CR-11` |
| 受測項目 | `src/core/`（核心商業邏輯模組） |
| 測試框架 | Vitest 3（單元測試）、@vitest/coverage-v8（覆蓋率）、StrykerJS 9（突變測試） |
| 執行方式 | `npm ci && npm test`；GitHub Actions `.github/workflows/test.yml` 在每個 PR 自動執行 |
| 狀態 | 草稿。依期末規則需由具名組員審查簽核（第 8 節） |

> 本文件由 Claude Opus 5.5 起草：測試案例表由 `tests/agent/` 的測試名稱自動產生，每個測試名稱以 `TC-` 編號開頭並對應 SRS 需求編號。課程 Moodle 的 STS 範本若有不同欄位，請以範本為準調整格式。

## 1. 目的與範圍

本文件定義 NTUST Eats 的測試案例，每個測試案例對應 SRS 的需求編號，且都是自動化測試（Vitest）。本版範圍是 `src/core/` 核心模組：時段與容量、計價與加購、促銷、訂單狀態與取餐核對、放鳥停權、校園儲值卡、付款確認、學號檢查與撥款。畫面操作、效能與部署相關需求列在第 6 節「未自動化的需求」。

## 2. 測試方法

- **單元測試**：每個測試只呼叫 `src/core` 的純函式，不依賴瀏覽器與 localStorage。
- **邊界值**：時間（09:59／10:00:00、12:50／12:51）、容量（14／15 筆）、餘額（剛好等於、差 1 元）、停權（1／2 次、5／6 次、相隔 30 天）。
- **測試品質**：除了覆蓋率，另以 Stryker 突變測試檢查測試是否能抓到程式被改錯（期末 slide 7）。
- **作者分開**：`tests/agent/` 為 agent 起草的測試（即使人有修改也算 agent-written）；`tests/human/` 為組員親手寫的測試。兩者分開計算覆蓋率與突變分數。

## 3. 通過標準

- 所有測試通過（CI 綠燈）才能 merge。
- 本組暫定核心模組 statements 覆蓋率 ≥ 90%、突變分數 ≥ 85%（對照 `stryker.conf.json` 的 high 門檻），待人工確認；非教授指定的數值門檻。

## 4. 測試環境

Node.js 22、Vitest 3.2、StrykerJS 9.6；GitHub Actions `ubuntu-latest`。

## 5. 測試案例

| TC 編號 | 需求 | 測試內容 | 自動化測試（檔案） | 作者 | 結果 |
|---|---|---|---|---|---|
| TC-CR02-01 | CR-02 | 學年度：8 月 1 日起算新學年 | `misc.agent.test.js` | agent | 通過 |
| TC-CR02-02 | CR-02 | 解析學號：學制、入學年、系所、年級 | `misc.agent.test.js` | agent | 通過 |
| TC-CR02-03 | CR-02 | 格式、學制、系所錯誤分別回報 | `misc.agent.test.js` | agent | 通過 |
| TC-CR02-04 | CR-02 | 身分證字號檢查碼（僅檢查碼，非正式身分驗證） | `misc.agent.test.js` | agent | 原紀錄通過；期望值待人工審查 |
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
| TC-13-01 | FR-13 | 有效訂單達容量時該格顯示已滿 | `slots.agent.test.js` | agent | 通過 |
| TC-13-02 | FR-13 | 14 筆時仍可選 | `slots.agent.test.js` | agent | 通過 |
| TC-13-03 | FR-13 | 取消、拒絕的訂單釋放名額 | `slots.agent.test.js` | agent | 通過 |
| TC-13-04 | FR-13 | 只計同店、同時段、同一天 | `slots.agent.test.js` | agent | 通過 |
| TC-13-05 | FR-13 | 放鳥與已完成仍占名額 | `slots.agent.test.js` | agent | 通過 |
| TC-13-06 | FR-13, NFR-02 | 批次模擬兩筆預約爭最後一個名額：只有一筆成立 | `slots.agent.test.js` | agent | 原紀錄通過；真實併發待測 |
| TC-13-07 | FR-13 | 多筆預約批次模擬不超收 | `slots.agent.test.js` | agent | 原紀錄通過；真實併發待測 |
| TC-13-08 | FR-13 | 不同店各自計算容量 | `slots.agent.test.js` | agent | 通過 |
| TC-14-01 | FR-14, CR-06 | CR-06：校內師生可用校園儲值卡或 LINE Pay；校外人士只能 LINE Pay | `misc.agent.test.js` | agent | 通過 |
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
| TC-20-01 | FR-20, CR-08 | 時段結束 30 分鐘後才算放鳥（12:10 時段 → 12:50 之後） | `order.agent.test.js` | agent | 通過 |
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

原 agent 測試紀錄為 102 個編號案例全部通過（另有 4 個時間工具輔助測試未編 TC 號，共 106 個測試）。本次文件修訂未重跑測試；此結果不等於所有需求已驗收。

## 6. 需求追溯（SRS → 測試案例）

| 需求 | 測試案例 | 備註 |
|---|---|---|
| FR-01 | TC-01-01、TC-CR02-01、TC-CR02-02、TC-CR02-03、TC-CR02-04 | SRS v1.1 寫校園 SSO；CR-02 提議以學號＋身分證字號模擬，待人工確認需求基準。現有測試僅覆蓋本機邏輯，未驗證 SSO 或真實身分。 |
| FR-02 | TC-02-01、TC-02-02 | SRS v1.1 寫手機簡訊驗證碼註冊；實作依 CR-06 改為校外人士免登入、付款時填手機。價格身分見 TC-02。 |
| FR-03 | —（未自動化） | 管理介面（新增店家、營業時段），在原型畫面；尚無自動化測試。 |
| FR-04 | —（未自動化） | 菜單瀏覽畫面；SRS 寫四家店，實作依 CR-09 為 17 家店。尚無自動化測試。 |
| FR-05 | —（未自動化） | 店家改價、下架在原型畫面；尚無自動化測試。 |
| FR-06 | —（未自動化） | 售完：原型畫面與結帳重查；core 尚未抽出，尚無自動化測試。 |
| FR-07 | TC-07-01、TC-07-02、TC-07-03、TC-07-04、TC-07-05 |  |
| FR-08 | TC-08-01、TC-08-02、TC-08-03、TC-08-04、TC-08-05、TC-08-06 |  |
| FR-09 | TC-09-01、TC-09-02、TC-09-03、TC-09-04、TC-09-05、TC-09-06、TC-09-07、TC-09-08 |  |
| FR-11 | TC-11-01、TC-11-02 |  |
| FR-12 | TC-12-01、TC-12-02、TC-12-03、TC-12-04、TC-12-05、TC-12-06、TC-12-07 |  |
| FR-13 | TC-13-01、TC-13-02、TC-13-03、TC-13-04、TC-13-05、TC-13-06、TC-13-07、TC-13-08 |  |
| FR-14 | TC-14-01 | SRS v1.1 有現場付款；實作依 CR-06 只提供線上付款（見 TC-14-01）。現場付款相關條文沒有實作、沒有測試。 |
| FR-29 | TC-29-01、TC-29-02、TC-29-03、TC-29-04、TC-29-05 |  |
| FR-15 | TC-15-01、TC-15-02、TC-15-03、TC-15-04、TC-15-05、TC-15-06、TC-15-07 |  |
| FR-16 | TC-16-01、TC-16-02、TC-16-03、TC-16-04 |  |
| FR-17 | —（未自動化） | Web Push 需瀏覽器環境，原型以頁面狀態代替；尚無自動化測試。 |
| FR-18 | TC-18-01、TC-18-02、TC-18-03、TC-18-04、TC-18-05、TC-18-06 |  |
| FR-19 | TC-19-01、TC-19-02、TC-19-03、TC-19-04、TC-19-05 |  |
| FR-20 | TC-20-01、TC-20-02、TC-20-03、TC-20-04、TC-20-05 |  |
| FR-21 | TC-21-01、TC-21-02、TC-21-03、TC-21-04、TC-21-05、TC-21-06、TC-21-07、TC-21-08 |  |
| FR-22 | —（未自動化） | 報表畫面；尚無自動化測試。 |
| FR-23 | —（未自動化） | CSV 匯出；尚無自動化測試。 |
| FR-24 | TC-24-00、TC-24-01、TC-24-02、TC-24-03 |  |
| FR-25 | TC-25-01 |  |
| FR-26 | TC-26-01、TC-26-02 |  |
| FR-27 | TC-27-01 |  |
| FR-28 | TC-28-01、TC-28-02 |  |
| FR-30 | TC-30-01、TC-30-02、TC-30-03、TC-30-04 |  |
| NFR-01 | —（未自動化） | 效能需伺服器與負載測試，原型沒有後端。 |
| NFR-02 | TC-13-06 | 部分覆蓋：僅批次容量邏輯；真實併發、API p95 ≤ 1.5 秒皆待測。 |
| NFR-03 | —（未自動化） | 可用率需部署監測。 |
| NFR-04 | —（未自動化） | 需 5 人可用性測試。 |
| NFR-05 | —（未自動化） | 需語系與對比度檢查。 |
| NFR-06 | —（未自動化） | HTTPS 由 GitHub Pages 提供；QR token 長度未自動化測試。 |
| NFR-07 | —（未自動化） | 資料最小化需檢查儲存內容。 |
| NFR-08 | —（未自動化） | 可設定參數：見 refactoring.md S2（目前仍有寫死的數字）。 |
| NFR-09 | TC-29-05 | 部分覆蓋：僅驗證旗標邏輯；外部簽章、資料庫原子性／回滾及權限尚未驗證。 |

需求變更（尚未寫入 SRS v1.1）：

| CR | 測試案例 |
|---|---|
| CR-02 | TC-CR02-01、TC-CR02-02、TC-CR02-03、TC-CR02-04 |
| CR-06 | TC-14-01 |
| CR-08 | TC-20-01、TC-20-02、TC-20-03、TC-20-04、TC-20-05 |
| CR-10 | TC-CR10-01、TC-CR10-02、TC-CR10-03、TC-CR10-04 |
| CR-11 | TC-15-03、TC-18-01、TC-18-02、TC-18-03、TC-18-04、TC-18-05、TC-18-06 |

## 7. 測試結果摘要（agent 測試）

| 指標 | 結果 | 證據 |
|---|---|---|
| 測試數 | 106 通過 | CI：GitHub Actions `test` |
| 覆蓋率 | statements 100%、branches 99.07%、functions 100%、lines 100% | `docs/final/evidence/coverage-agent.txt` |
| 突變分數 | 93.15%（774 個突變：721 killed、52 survived、1 no coverage） | `docs/final/evidence/mutation-agent.md` |
| 組員測試（human） | 【待組員完成】 | `npm run coverage:human`、`npm run mutation:human` |

先紅後綠：測試第一次執行時有 7 個失敗（`docs/final/evidence/01-red-before-fix.txt`），其中 6 個是原型與 SRS v1.1 不一致（FR-09、FR-21、FR-18），已修改 `src/core` 而不改測試；1 個是 agent 起草的 TC-CR02-04 期望值有誤，原 PR 曾修改測試。本次 AI 輔助修訂僅記錄此事，未改測試；組員須審查原始測試與修改理由，確認／修正期望值後由人工核准、鎖定測試基準，再重跑並保存證據。

### 7.1 驗收界線與待辦（AI 輔助審查，未簽核）

- FR-03～FR-06、FR-17、FR-22、FR-23 與 NFR-01、NFR-03～NFR-08 仍缺自動化驗證證據；不可計為完整覆蓋。
- FR-01、FR-02、FR-13、FR-14、NFR-02、NFR-09 僅部分驗證；FR-09、FR-18、FR-21 的 core 修正仍須確認原型接線與端到端行為。
- CR-02／CR-10 的需求基準及追溯編號仍須人工確認。CR-02 的格式與檢查碼不能替代正式身分驗證；合法國民身分證格式應依官方規格，由組員補齊測試並驗收（[政府資料標準](https://schema.gov.tw/lists/167)）。測試只用合成資料。
- 組員獨立撰寫的 human 測試、分開的覆蓋率與突變結果、具名人工審查及簽核均待補。不可用 agent 結果代替。
- 本次只修訂 Waterfall 文件，不更動共用程式碼、測試或另一組文件；未聲稱任何新增測試已執行。

## 8. 簽核

> 依 Waterfall + AI 規則：AI 可以起草，只有人可以接受。

| 角色 | 姓名 | 日期 | 簽核 |
|---|---|---|---|
| 測試負責人 | 【】 |  |  |
| 審查者 | 【】 |  |  |
| Scrum Master | 連儷芳 |  |  |
| Product Owner | 陳庭瑜 |  |  |
