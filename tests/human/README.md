# 組員親手寫的測試（human-written）

期末規定：**agent 起草的測試一律算 agent-written，即使人有修改**；兩種測試要放在不同檔案，分別計算覆蓋率與突變分數。
`tests/agent/` 是 Claude 寫的；這個資料夾只能放**組員自己從零寫**的測試。

## 怎麼寫
1. 檔名用 `<模組>.human.test.js`，例如 `slots.human.test.js`；檔案第一行寫作者，例如 `// HUMAN-WRITTEN：劉佩諭`
2. 測試名稱帶 STS 編號與 SRS 需求編號，例如 `it('TC-13-H01 FR-13 ...')`（STS 見 `docs/waterfall/STS.md`）
3. 只能 import `src/core/` 的函式，不要複製 `tests/agent/` 的內容
4. 開分支 → PR → 由另一位組員審查後 merge

## 怎麼算分數
```bash
npm ci
npm run coverage:human     # 只跑這個資料夾的覆蓋率 → reports/coverage-human
npm run mutation:human     # 只跑這個資料夾的突變分數 → reports/mutation/human.html
```
agent 測試的分數：`npm run coverage:agent`、`npm run mutation:agent`。

## 建議分工（請組員自行決定）
| 模組 | 對應需求 | 建議 |
|---|---|---|
| `slots.js` | FR-12、FR-13 | 【組員姓名】 |
| `order.js` | FR-15、FR-16、FR-18～FR-20 | 【組員姓名】 |
| `suspension.js` | FR-21 | 【組員姓名】 |
| `wallet.js` | FR-24～FR-28、FR-30 | 【組員姓名】 |
| `promo.js`、`pricing.js` | FR-07～FR-09 | 【組員姓名】 |
