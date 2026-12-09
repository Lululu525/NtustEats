# NTUST Eats 軟體設計規格書（SDS）

## 1. Introduction（緒論）

### 1.1 文件目的

本文件說明 NTUST Eats 台科大學生餐廳線上點餐系統的軟體設計，將《軟體需求規格書》（SRS）中的功能與非功能需求轉化為系統架構、模組職責、介面與資料設計，供後續實作與測試使用。

本設計涵蓋身分與權限、菜單與購物車、跨店拆單、取餐時段、現場與線上付款、訂單處理與取餐核對，以及校園儲值卡的儲值、扣款及餘額退回。詳細設計將引用 SRS 的需求編號，供設計審查與測試追溯。

本草稿依據 PR #160 中待審查的 SRS v1.1，正式需求基準依團隊簽核結果更新。

### 1.2 參考文件

| 文件 | 用途 |
|---|---|
| [NTUST Eats SRS v1.1](https://github.com/Lululu525/NtustEats/blob/5f608272f4efa1866ba8e7dd420f339508bd6083/docs/waterfall/SRS.md) | 本草稿所採用的需求、業務規則及需求追溯矩陣。 |
| [SRS 審查 PR #160](https://github.com/Lululu525/NtustEats/pull/160) | 記錄 v1.1 的修改內容及審查狀態。 |
| [既有 PlantUML 原始碼](https://github.com/Lululu525/NtustEats/tree/5f608272f4efa1866ba8e7dd420f339508bd6083/docs/uml/src) | 提供系統元件、領域模型與既有流程。 |
| [NTUST Eats 需求原型](https://lululu525.github.io/NtustEats/) | 參考顧客端、店家端與管理端的操作流程及畫面。 |
