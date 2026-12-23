# 程式碼異味與重構紀錄（Final Project 2-3）

> 規則：至少點出三個 code smell；一個由組員**親手在 IDE 重構**，一個**由 agent 重構**；重構前後測試都要是綠的。
> 重構名稱依 Fowler《Refactoring》第 2 版目錄（課本 Ch.9）。行號以 `final/03-agent-refactor` 分支為準。

## 1. 找到的程式碼異味

| # | 異味 | 位置 | 說明 | 建議的重構 | 誰處理 |
|---|---|---|---|---|---|
| S1 | **Duplicated Code** | `src/core/wallet.js` 的 `pay`、`refund`、`returnBalance` | 三個函式各自寫一次「交易識別碼已處理過 → 回傳 DUPLICATE」 | Extract Function | **agent**（本 PR） |
| S2 | **Magic Number** | `src/core/slots.js:49-51`（`10`、`12`）、`src/core/order.js:66`（`10 + 30`）、`src/core/suspension.js:16-23`（`30`、`2`、`14`、`6`） | 時段 10 分鐘、最多 12 格、放鳥寬限 30 分鐘、停權門檻 2 次、停權 14 天、永久停用 6 次都是直接寫數字；NFR-08 要求這些可設定 | Replace Magic Literal | **組員親手（IDE）**【待完成】 |
| S3 | **Long Parameter List／Flag Argument** | `src/core/pricing.js:16` `linePrice(line, itemOf, priceType, bowlRule)`；`priceType === 'off'` 在 `:6`、`:19` 重複判斷 | 每次計價都要帶 4 個參數，`priceType` 是字串旗標 | Introduce Parameter Object | 之後再做 |
| S4 | **Speculative Generality（未使用的參數）** | `src/core/suspension.js:10` `evaluateSuspension(noShows, now)` | 依 SRS 修正後，`now` 已經不再使用 | Change Function Declaration（移除參數） | 之後再做 |
| S5 | **Global Data** | `prototype/src/app.html:409` `let DB`、`:411` `const S` | 所有畫面函式直接讀寫兩個全域物件，邏輯與畫面混在一起，無法單元測試 | Encapsulate Variable；Move Function（移到 `src/core`） | `src/core` 已抽出；原型改接 core 之後再做 |
| S6 | **Long Function** | `prototype/src/app.html:914` `submitOrders()` | 一個函式同時做停權檢查、容量重查、售完重查、餘額檢查、拆單、建立訂單、寫帳、扣款、清購物車、更新畫面 | Split Phase；Extract Function | 之後再做 |
| S7 | **Duplicated Code** | `prototype/src/app.html:1241` `onScan()` 與 `:1331` `case 'find'` | 掃 QR 與輸入號碼兩段各自查訂單、檢查店家與狀態 | Substitute Algorithm（改用 `core.verifyPickup`） | 之後再做 |

## 2. 重構一：agent（Claude Opus 5.5）—— Extract Function

- **異味**：S1 Duplicated Code
- **重構名稱**：Extract Function（抽出 `duplicateOf(w, txId)`）
- **分支／PR**：`final/03-agent-refactor`（本 PR）
- **前後差異**：

```diff
+/** 同一個交易識別碼只處理一次（NFR-09）；已處理過就回傳 DUPLICATE。 */
+function duplicateOf(w, txId) {
+  return w.seen.has(txId) ? { ok: false, reason: 'DUPLICATE', balance: w.balance } : null;
+}
 ...
 export function pay(w, { txId, amount, at }) {
-  if (w.seen.has(txId)) return { ok: false, reason: 'DUPLICATE', balance: w.balance };
+  const dup = duplicateOf(w, txId);
+  if (dup) return dup;
```
（`refund`、`returnBalance` 同樣修改；`applyTopup` 回傳格式不同，沒有改。）

| 檢查 | 重構前 | 重構後 |
|---|---|---|
| 測試（全部 106 個） | 106 通過 | 106 通過 |
| 測試檔有沒有被修改 | — | 沒有（`git diff -- tests` 為空） |
| `wallet.js` 突變分數（agent 測試） | 95.70%（93 個突變，4 survived） | 96.59%（88 個突變，3 survived） |

## 3. 重構二：組員親手在 IDE 重構 ——【待組員完成】

- **異味**：S2 Magic Number（建議）
- **重構名稱**：Replace Magic Literal
- **負責人**：【組員姓名】
- **做法建議**：用 IDE（VS Code）的「Extract to constant in module scope」或 Rename Symbol，在 `src/core/slots.js`、`order.js`、`suspension.js` 把數字改成具名常數，例如 `SLOT_MINUTES = 10`、`MAX_SLOTS_SHOWN = 12`、`NO_SHOW_GRACE_MINUTES = 30`、`SUSPEND_WINDOW_DAYS = 30`、`SUSPEND_THRESHOLD = 2`、`SUSPEND_DAYS = 14`、`PERMANENT_THRESHOLD = 6`。
- **要記錄**：重構前後 `npm test` 的結果截圖、diff（PR 連結）、`npm run mutation` 前後分數、IDE 操作截圖。

| 檢查 | 重構前 | 重構後 |
|---|---|---|
| 測試 | 【】 | 【】 |
| 突變分數 | 【】 | 【】 |
| PR | 【】 | |
