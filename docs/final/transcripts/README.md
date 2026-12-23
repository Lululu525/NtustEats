# 附錄：agent PR 背後的 prompt 與 transcript

> 每個 agent PR 的 prompt（使用者原話）與 agent 執行過程摘要。完整對話紀錄在 Claude Code 工作階段：
> https://claude.ai/code/session_017jSi1PNAT7cMJzLBuDKtYd （需該帳號登入；報告附錄可另附匯出檔或截圖）。

## Prompt（2026-12-19，陳庭瑜）
> 依照老師的要求製作（附件：Final_Project_2026.pdf）

agent 先問了三個問題，使用者的回答：
| 問題 | 回答 |
|---|---|
| agent 要做哪些 | AI 能做的全部先做；人做的部分留【】與待辦 |
| 核心模組用什麼 | JS 抽出來＋Vitest＋Stryker |
| 簡報 | 沿用 Canva |

## PR #162 `final/01-prototype`
- agent 發現 main 上沒有程式碼（原型只在 `feature/*` 分支），先開一個不改邏輯的 PR 把原型帶進 main。
- 刻意不覆蓋 main 上組員更新過的 SRS、SDS、UML 01～06。
- 驗證：重新建置後 `prototype/index.html` 與部署版位元相同（`cmp`）。

## PR #163 `final/02-core-tests`
1. 讀 `prototype/src/app.html`，列出商業邏輯函式（slotsFor、promosFor、setStatus、applyNoShow、onScan、wallet…）。
2. **原樣**抽成 `src/core/` 純函式（commit `7191342`）。
3. 依 SRS v1.1（main）逐條寫測試，名稱帶 TC 與需求編號；執行結果 7 失敗／99 通過，存成 `docs/final/evidence/01-red-before-fix.txt`。
4. 檢查 7 個失敗：6 個是原型與 SRS 不一致；1 個是測試自己寫錯（TC-CR02-04）→ 單獨 commit 只改該測試（`67d3579`）。
5. 只改 `src/core` 讓測試通過（`ef44e3d`），未改任何測試。
6. 加覆蓋率、Stryker、CI；分開 `tests/agent`、`tests/human`（`894e7da`）。CI 綠燈。

## PR #164 `final/03-agent-refactor`
- 從 `src/core` 與 `app.html` 找出 7 個 code smell，選 S1 Duplicated Code 做 Extract Function。
- 重構前後都跑全部測試（106/106），並跑 `wallet.js` 突變測試（95.70% → 96.59%）；`git diff -- tests` 為空。

## PR #165 `final/04-sds-sts`
- STS：用 Vitest JSON 報表把每個 `TC-` 測試轉成測試案例表，再對照 SRS v1.1 的需求清單產生追溯表與「未自動化」清單。
- SDS：只新增第 6 節 As-built 對照，不改第 1～5 節。
- AI in our process、AI Usage Log、本附錄。
