# NTUST Eats 軟體設計規格書（SDS）

## 1. Introduction（緒論）

### 1.1 文件目的

本文件說明 NTUST Eats 台科大學生餐廳線上點餐系統的軟體設計，將《軟體需求規格書》（SRS）中的功能與非功能需求轉化為系統架構、模組職責、介面與資料設計，供後續實作與測試使用。

本設計涵蓋身分與權限、菜單與購物車、跨店拆單、取餐時段、現場與線上付款、訂單處理與取餐核對，以及校園儲值卡的儲值、扣款及餘額退回。詳細設計將引用 SRS 的需求編號，供設計審查與測試追溯。

本草稿依據 PR #160 中待審查的 SRS v1.1，正式需求基準依團隊簽核結果更新。AI 輔助修訂僅釐清設計、實作及驗收差異，不代表已簽核。

### 1.2 參考文件

| 文件 | 用途 |
|---|---|
| [NTUST Eats SRS v1.1](https://github.com/Lululu525/NtustEats/blob/65bd8a7a1c84d35fddb4a49f765a2b17939418fe/docs/waterfall/SRS.md) | 本草稿所採用的需求、業務規則及需求追溯矩陣。 |
| [SRS 審查 PR #160](https://github.com/Lululu525/NtustEats/pull/160) | 記錄 v1.1 的修改內容及審查狀態。 |
| [既有 PlantUML 原始碼](https://github.com/Lululu525/NtustEats/tree/5f608272f4efa1866ba8e7dd420f339508bd6083/docs/uml/src) | 提供系統元件、領域模型與既有流程。 |
| [NTUST Eats 需求原型](https://lululu525.github.io/NtustEats/) | 參考顧客端、店家端與管理端的操作流程及畫面。 |

## 2. Software Architecture Overview（軟體架構概述）

系統採用行動優先的 PWA、REST API 和 PostgreSQL。使用者 PWA、店家平板和管理後台共用 API，伺服器負責驗證身分、授權、計價、訂單與交易，避免由各介面自行判斷交易結果。資料庫保存訂單、時段、付款與校園儲值帳戶。排程處理付款逾時與未取餐，通知模組處理推播與電子郵件。

```mermaid
flowchart LR
    User["使用者 PWA"] --> API["REST API"]
    Vendor["店家平板 Web"] --> API
    Admin["管理後台 Web"] --> API
    API --> Identity["身分與權限"]
    API --> Order["菜單、結帳與訂單"]
    API --> Payment["付款、退款與儲值"]
    API --> Report["管理與報表"]
    Identity --> SSO["校園 SSO／簡訊驗證"]
    Payment --> Provider["LINE Pay／線上儲值服務"]
    Kiosk["授權儲值據點"] --> API
    Order --> DB[("PostgreSQL")]
    Payment --> DB
    Report --> DB
    Jobs["付款逾時與放鳥排程"] --> DB
    Order --> Notify["通知模組"]
    Jobs --> Notify
    Notify --> Channels["Web Push／Email"]
```

| 設計決策 | 理由 |
|---|---|
| 每店一筆訂單、一個時段、一種付款方式 | 同一購物車可跨店，各店獨立決定付款方式、處理進度和退款。 |
| 訂單狀態與付款狀態各自記錄 | 可以在現場付款前接受及製作訂單，交付時仍須核對已付款。 |
| 時段容量與儲值交易採資料庫交易控制 | 容量和餘額會被同時修改，需在伺服器端維持一致。 |
| 原型作為介面參考 | 現有 GitHub Pages 提供瀏覽器端示範。正式設計的金流、身分和資料庫介接仍待實作及驗證。 |

## 3. Software Design Specification（詳細軟體設計）

### 3.1 模組與主要資料

| 模組 | 職責與資料 |
|---|---|
| 身分與授權 | 校內師生走 SSO，校外訪客走手機簡訊驗證。店家權限限定自家資料，管理者按授權執行管理及餘額退回審核。 |
| 菜單與促銷 | `Store`、`MenuItem`、`AddOnRule`、`Promotion`。伺服器於送單重查營業、售完、價格與加購資格。DAKA 依訂單送出時間判斷，10:00 起停止。分別檢查是否含美式或鮮奶茶，以及是否含熱壓土司；符合前者附贈自選口味厚片一份，符合後者附贈烏瓦紅茶一份。同時符合時兩種贈品均加入訂單，每種每筆最多一份。 |
| 結帳與訂單 | `Cart`、`Order`、`OrderLine`、`PickupSlot`。每筆訂單記錄店家、時段、金額、QR token 及處理狀態；訂單明細保存成交時品名、價格與加購選擇。 |
| 付款與儲值 | `Payment` 保存付款方法、外部交易識別碼、狀態及結果時間。`Wallet` 保存持有人與可用餘額。`WalletTransaction` 保存時間、類型、金額、交易後餘額及唯一交易識別碼。 |
| 停權與餘額退回 | `Suspension` 保存停權期間與觸發紀錄。`BalanceReturnRequest` 保存申請金額、時間、審核狀態與處理交易。 |
| 管理與通知 | 管理店家、營業時段、容量與促銷設定，提供訂單量報表與匯出。通知模組發送可取餐推播與停權 Email，訂單頁提供狀態查詢。 |

```mermaid
erDiagram
    STORE ||--o{ MENU_ITEM : lists
    STORE ||--o{ PICKUP_SLOT : offers
    PICKUP_SLOT ||--o{ CUSTOMER_ORDER : reserves
    CUSTOMER_ORDER ||--|{ ORDER_LINE : includes
    CUSTOMER_ORDER ||--o{ PAYMENT : tracks
    ACCOUNT ||--o{ CUSTOMER_ORDER : places
    ACCOUNT ||--o| WALLET : owns
    ACCOUNT ||--o{ SUSPENSION : records
    WALLET ||--o{ WALLET_TRANSACTION : records
    WALLET ||--o{ BALANCE_RETURN_REQUEST : receives
```

### 3.2 結帳、付款與取餐

1. API 依店拆單，重算金額並檢查使用者權限、庫存、時段和付款資格。每店時段依營業時間和備餐時間計算，以 10 分鐘為單位。建立訂單或保留名額時鎖定對應時段並重查容量，額滿回傳衝突並要求改選。
2. 現場付款訂單成立後為「待接單／未付款」。店家可先接單和備餐，收款後透過獨立操作將付款標記為「已付款」。
3. 線上付款待確認時，暫留名額最多 5 分鐘。成功且通過交易驗證後才成立訂單並通知店家。失敗、取消或逾時釋放名額；逾時轉為「付款待處理」，之後若確認已扣款則辦理全額退款。
4. 店家將訂單改為「可取餐」後發送通知。取餐時店家掃碼或輸入 4 碼訂單號碼，伺服器核對訂單屬於該店、狀態為「可取餐」且已付款，才原子更新為「已取餐」。已完成的取餐重試回傳既有結果。
5. 接單前取消或拒單時釋放名額。已完成的線上付款依原方式退款，退款結果獨立記錄。重複通知依交易識別碼處理一次。

| 狀態類型 | 轉換 |
|---|---|
| 訂單處理 | 待接單 → 已接單 → 可取餐 → 已取餐。待接單可轉取消或拒絕；符合放鳥條件的可取餐訂單轉未取餐。 |
| 現場付款 | 未付款 → 已付款。 |
| 線上付款 | 確認中 → 已付款、失敗、取消或待處理。已扣款且需退款時，獨立記錄退款處理中、成功或失敗。 |

### 3.3 儲值、停權與餘額退回

- 校園儲值卡限定持有帳戶的校內學生與教職員。校外訪客結帳不會看到此付款方式。實體與線上儲值由可驗證的成功結果觸發入帳，失敗、取消或逾時維持原餘額，後續確認成功時只入帳一次。
- 儲值卡付款時在單一資料庫交易中執行餘額檢查、扣款與交易紀錄寫入。餘額不足時顯示可用餘額、差額及其他可用付款方式。交易識別碼設唯一約束，避免重複入帳、扣款與退回。
- 取餐時段結束逾 30 分鐘仍未取餐，由排程標記放鳥。任意連續 30 天累積兩次暫停線上點餐 14 天，已觸發的紀錄不重複計入短期判定。累積六次永久停用線上點餐及儲值。仍可登入、瀏覽，儲值帳戶持有人仍可查詢及申請退回。
- 永久停權的帳戶持有人提交退回申請，授權管理者審核及處理。退回金額執行前重查可用餘額，成功才扣除並寫入交易紀錄。校園儲值卡的餘額退回與訂單取消退款各自保留識別碼與紀錄。

### 3.4 主要 API 與資料保護

下列路徑為 SDS 設計介面。預期由伺服器驗證角色與資源歸屬，並統一回傳欄位錯誤、拒絕存取及資源衝突。

| 介面 | 功能 |
|---|---|
| `GET /stores/{id}/slots`、`POST /checkout` | 查可選時段，送出各店時段與付款方式。 |
| `POST /payments/callback` | 驗證第三方交易結果並依交易識別碼處理。 |
| `PATCH /orders/{id}/status`、`POST /orders/{id}/onsite-payment`、`POST /pickups` | 店家處理訂單、確認收款與驗證取餐。 |
| `GET /wallet`、`GET /wallet/transactions`、`POST /wallet/topups` | 查本人餘額與紀錄，發起儲值。 |
| `POST /wallet/balance-returns`、`PATCH /admin/balance-returns/{id}` | 申請餘額退回，授權管理者審核及處理。 |
| `GET /admin/reports/orders` | 依店家與取餐時段查詢訂單量及匯出。 |

全站使用 HTTPS。取餐 QR token 使用至少 128 bits 的不可預測隨機值。店家端只顯示訂單號碼與遮罩姓名等履約必要資訊。訂單中的身分資料保存滿一年後去識別化；付款及儲值交易依核准的資料保存政策及適用法規處理。

## 4. SOUP Identification（第三方軟體識別）

| 軟體或服務 | 用途 | 狀態、版本與授權 |
|---|---|---|
| qrcode-generator | 產生取餐 QR Code | 原型附帶原始碼，MIT；確切版本待確認。 |
| jsQR | 店家掃描取餐 QR Code | 原型功能分支附帶 1.4.0，Apache-2.0。 |
| PostgreSQL | 訂單、時段、付款及儲值交易持久化 | SRS 指定關聯式資料庫，正式部署版本待選定。 |
| LINE Pay、線上儲值服務 | 扣款確認、退款與儲值結果 | 規劃中的外部介接，API 版本、驗證方式及服務條款待確認。 |
| 校園 SSO、簡訊、Web Push、Email | 身分驗證與通知 | 規劃中的外部介接，提供者、版本與使用條款待確認。 |

原型建置腳本使用 Python 標準函式庫產生靜態頁面。正式部署前應記錄實際採用的版本，核對授權、更新來源及外部服務介接規格。

## 5. Critical Requirements（關鍵需求）

| 需求 | 對應設計 | 驗證方式 |
|---|---|---|
| FR-06、FR-09 | §3.1、§3.2 菜單重查及促銷 | 售完後結帳重查；測試 09:59、10:00、各優惠單獨成立、兩種同享及同種類品項買多份仍只贈一份。 |
| FR-11～14、NFR-02 | §3.2 分店拆單與時段交易 | 多店設定獨立付款；並行搶最後一個名額，驗證零超收及送單 API p95 ≤ 1.5 秒。 |
| FR-15、FR-18 | §3.2 獨立付款狀態及取餐守衛 | 未付款、非可取餐或跨店核對均拒絕；符合條件後只完成一次取餐。 |
| FR-16、FR-19、FR-29 | §3.2 取消、拒單、付款逾時及退款 | 測試成功、失敗、逾時、晚到款、重複回呼及原路退款。 |
| FR-20、FR-21、FR-24～28、FR-30、NFR-09 | §3.3 帳務交易及停權權限 | 測試訪客資格、停權門檻及權限、餘額邊界、重複交易、寫入失敗回滾及重複退回。 |
| NFR-01、NFR-03 | §2 部署與觀測 | 模擬 800 人同時在線下菜單 API p95 ≤ 1 秒；以指定時段監測服務可用率 ≥ 99.5%。 |
| NFR-04、NFR-05 | §2 PWA 與 §3.2 結帳 | 5 人操作測試單店下單中位數 ≤ 60 秒；檢查繁中、英文及 WCAG 2.1 AA 對比。 |
| NFR-06、NFR-07 | §3.4 傳輸、取餐憑據及資料最小化 | 檢查 HTTPS、QR token 隨機性、OWASP ASVS Level 1、權限、遮罩及保存規則。 |
| NFR-08 | §3.1 管理端設定 | 透過設定調整容量、備餐時間、促銷規則及放鳥門檻，驗證無須修改程式碼。 |

## 6. As-built 對照（Final Project 更新草稿，待審查）

> 本節由 Claude Opus 5.5 起草，**不改動第 1～5 節的設計與設計理由**，只記錄「設計」與「實際做出來的」差在哪裡，供 Waterfall 組審查後決定要改設計還是改實作。依期末規則需由具名組員簽核（6.6）。

### 6.1 實際架構

| 設計（第 2 節） | 實際做出來的 | 差異原因 |
|---|---|---|
| PWA ＋ REST API ＋ PostgreSQL | 單一 HTML 的 PWA（`prototype/`），資料存在瀏覽器 localStorage，部署在 GitHub Pages；**沒有後端與資料庫** | 期中範圍到需求分析；原型用來給需求方試用 |
| 商業規則由伺服器判斷 | 規則抽成 `src/core/`（純 JavaScript 模組，不碰畫面與儲存），由 Vitest 測試 | 讓規則可以單元測試，之後接後端時可直接搬到伺服器 |
| 校園 SSO／簡訊驗證 | 學號（教職員編號）＋身分證字號的原型模擬；`identity.js` 僅檢查基本格式與檢查碼，無校務系統串接或真實身分驗證 | CR-02（待人工確認基準） |
| 現場付款＋線上付款，店家設定付款方式 | **只有線上付款**：校內師生用校園儲值卡或 LINE Pay，校外人士只能 LINE Pay；LINE Pay 為模擬畫面 | CR-06 |
| 取餐核對後「已取餐」 | 店家掃 QR Code 或輸入 4 碼號碼核對後「已完成」，學生不能自己完成 | CR-07、CR-11 |
| 實體儲值據點 | 校內儲值機 K01、K02，付款由學校代收，總務處撥款給店家 | CR-10 |
| 四家店 | 兩個餐廳 17 家店、734 品項（`data/menu.json`） | CR-09 |

### 6.2 模組對照（第 3.1 節 → `src/core/`）

| 設計模組 | 實作檔案 | 主要函式 | 測試 |
|---|---|---|---|
| 菜單與促銷 | `pricing.js`、`promo.js` | `priceOf`、`linePrice`、`canAttach`、`validateBowl`、`promosFor` | TC-01／02／07／08／09 |
| 結帳與訂單 | `slots.js`、`pricing.js`、`order.js` | `slotsFor`、`bookedCount`、`reserveSlots`、`splitByStore`、`transition`、`verifyPickup` | TC-11～13、15、16、18、19 |
| 付款與儲值 | `payment.js`、`wallet.js` | `decidePayment`、`allowedMethods`、`applyTopup`、`pay`、`refund` | TC-14、24～29 |
| 停權與餘額退回 | `suspension.js`、`wallet.js` | `evaluateSuspension`、`canOrder`、`returnBalance` | TC-20、21、30 |
| 身分與授權 | `identity.js` | `parseStudentNo`、`validTwId` | TC-CR02 |
| 管理（帳務） | `settlement.js` | `fundsOf`、`runSettlement`、`reconcile` | TC-CR10 |

### 6.3 狀態轉換（第 3.2 節表格的實作）

`order.js` 的 `TRANSITIONS` 表：

| 從 | 到 | 誰可以 |
|---|---|---|
| 待接單 SUBMITTED | 已接單 ACCEPTED／已拒絕 REJECTED（須選原因） | 店家 |
| 待接單 SUBMITTED | 已取消 CANCELLED | 學生 |
| 已接單 ACCEPTED | 可取餐 READY | 店家 |
| 可取餐 READY | 已完成 PICKED_UP（只能經 `verifyPickup` 核對） | 店家 |
| 可取餐 READY | 未取餐 NO_SHOW | 店家、系統排程 |
| 未取餐 NO_SHOW | 可取餐 READY（CR-08 更正） | 店家 |

取消或拒絕已付款訂單時回傳退款指示，依原付款方式退款；放鳥不退款。

### 6.4 原型與 SRS v1.1 不一致、已在 core 修正的地方

依原 PR 的測試紀錄，第一次執行時發現下列不一致；FR-09、FR-21、FR-18 對應的失敗案例以修改 `src/core` 解決，未更動這三項的測試。另有 TC-CR02-04 的 agent 測試期望值修改，須由組員審查（見 STS 第 7 節）。**`prototype/src/app.html` 尚未改接 `src/core`，故 core 層通過不等同線上原型或端到端驗收。**

| 需求 | 原型行為 | SRS v1.1／core 行為 |
|---|---|---|
| FR-09 | 依杯數送厚片（3 杯送 3 份） | 每種優惠每筆訂單限送一份 |
| FR-21 | 累計 2 次放鳥就停權 14 天，沒有永久停用 | 任意連續 30 天內 2 次停 14 天，已觸發的不重複計入；累積 6 次永久停用 |
| FR-18 | 核對取餐時不檢查付款狀態 | 付款狀態不是「已付款」不能完成取餐 |

### 6.5 第 4 節 SOUP 補充（測試工具，只在開發與 CI 使用）

| 軟體 | 用途 | 版本與授權 |
|---|---|---|
| Vitest | 單元測試 | 3.2.7，MIT |
| @vitest/coverage-v8 | 覆蓋率 | 3.2.7，MIT |
| @stryker-mutator/core、@stryker-mutator/vitest-runner | 突變測試 | 9.6.1，Apache-2.0 |

### 6.6 簽核

| 角色 | 姓名 | 日期 | 簽核 |
|---|---|---|---|
| 設計負責人 | 【】 |  |  |
| 審查者 | 【】 |  |  |

### 6.7 期末驗收與基準決策（AI 輔助審查，待人工確認）

| 項目 | 已有證據 | 驗收缺口 |
|---|---|---|
| FR-09、FR-18、FR-21 | 原 PR 的 core 修正及 agent 測試紀錄 | 確認 UI 是否使用同一核心邏輯；完成端到端操作與各狀態驗收 |
| FR-01、FR-02／CR-02 | 本機身分與格式邏輯 | 確認模擬身分驗證與 SRS 正式基準；未接 SSO／簡訊或實際校務驗證 |
| FR-13、NFR-02 | 批次名額容量模擬 | 真實併發請求、原子性及 API 延遲驗證 |
| FR-14、NFR-09 | core 層付款規則及模擬驗證旗標 | 實際支付／簽章、權限、資料庫交易與回滾驗證 |
| 正式後端與資料庫 | 第 2～3 節為設計目標 | 第 6.1 節揭示實作仍是前端原型；未建置項目不應列為完成 |

正式需求、CR 接受與部署範圍須由組員決策、審查及簽核；若確定縮減範圍，先更新 SRS 與追溯表，再確認 SDS 及 STS 的一致性。本修訂不變更其他組別或共用程式碼與測試，未重跑測試。
