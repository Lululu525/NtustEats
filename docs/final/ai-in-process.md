# AI in our process（期末：Design → Implementation → Testing → Refactoring）

> 「誰審查」「拒絕了什麼」兩欄必須是組員實際審查後填寫；agent 起草時先留【】。工具：Claude Opus 5.5（Claude Code，claude.ai）。

| 階段 | 方法 | agent 做了什麼 | 誰審查 | 拒絕了什麼、為什麼 | 證據 |
|---|---|---|---|---|---|
| Design | Waterfall | 在 SDS 加上第 6 節 As-built 對照：實際架構、模組對照、狀態轉換表、與 SRS 不一致處、SOUP 補充；不改第 1～5 節的設計理由 | 【】 | 【】 | `docs/waterfall/SDS.md` §6、PR #165 |
| Design | Waterfall | 依 SRS v1.1 需求編號起草 STS：102 個測試案例、需求追溯表、未自動化需求清單 | 【】 | 【】 | `docs/waterfall/STS.md`、PR #165 |
| Implementation | 兩者 | 把原型的商業邏輯原樣抽成 `src/core/` 9 個模組 | 【】 | 【】 | PR #163 commit `7191342` |
| Testing | 兩者 | 依 SRS 撰寫 106 個 agent 測試；第一次執行 7 個失敗 | 【】 | 【】 | `docs/final/evidence/01-red-before-fix.txt` |
| Testing | 兩者 | **AI 寫錯的測試**：TC-CR02-04 以為 `B000000000` 不是合法身分證字號；依檢查碼它其實合法。只改了測試期望值並寫明計算過程 | 【】 | 【】（請確認這個測試修改是否接受） | PR #163 commit `67d3579` |
| Implementation | 兩者 | 依失敗的測試修改 core（FR-09、FR-21、FR-18），**未改測試** | 【】 | 【】 | PR #163 commit `ef44e3d` |
| Testing | 兩者 | 設定覆蓋率（v8）、突變測試（Stryker）、GitHub Actions CI，agent／human 測試分開計分 | 【】 | 【】 | PR #163 |
| Refactoring | 兩者 | 點出 7 個 code smell；做 1 個重構：Extract Function（wallet 交易去重），前後測試皆 106/106 | 【】 | 【】 | PR #164、`docs/final/refactoring.md` |
| Refactoring | 兩者 | 手動重構由組員在 IDE 進行（建議 Replace Magic Literal） | 【】 | — | 【】 |
| Agile | Agile | 【例如：依 Story 驗收條件產生測試、開 PR、摘要 Sprint】 | 【】 | 【】 | GitHub Projects 看板【連結】 |
