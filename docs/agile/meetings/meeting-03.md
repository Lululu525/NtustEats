# 會議紀錄 #3：期末 Sprint 整理（12/24 事後整理）

- 類型：期末 Sprint Review／Retrospective（依 GitHub 紀錄與 Daily #2 整理，非實際會議紀錄）
- 整理人：【填入】
- 看板：[NTUST Eats — Agile](https://github.com/users/Lululu525/projects/3)

## 1. 起點：Sprint 1～3 完成，進入期末 Sprint

- Sprint 1～3 的內容已完成，接著進行期末 Sprint。
- 看板卡片是後來才更新的：會議紀錄 #2 盤點時（12/24 約 00:25）仍有 62 張 Todo、3 張 In Progress、2 張 REVIEW，之後全部移到 Done。

## 2. 期末 Sprint 做了什麼

- 建立期末 Sprint，放入 PR #162～#165（原型併入 main、核心模組與 agent 測試、重構、STS／SDS／AI 紀錄）
- 重構：agent（#164、#168）、組員（#171）
- 組員撰寫的測試（#172、#173）
- 原型改用 src/core（#170）
- 修正促銷截止時間的時區問題（#175）：CI 使用 UTC，造成 10:00 優惠未截止、測試失敗
- 文件：Waterfall 審查修訂、UML、STS v0.3 與簽核（#166、#167、#169、#174）
- US-07（#19）：補上審查與合併紀錄
- 審查：依 Daily #2，PO 在 66 個 issue 留言確認

## 3. Sprint Review

- 看板：Todo 0、In Progress 0、REVIEW 0、Done 117（Daily #2 紀錄）
- 待決定：US-27～US-32（#149～#154）仍為 ai-proposed，待 PO 決定
- 限制：US-07 AC3「同時搶最後一個名額」為批次模擬測試，不是真實併發
- Demo 與收到的意見：【填入；沒有進行就寫「未進行」】

## 4. Retrospective

紀錄中看得到的問題：

- #163 合併時沒有 review 紀錄，事後補審
- 期末 Sprint 只放 PR，沒有放 Story
- 依時間判斷的邏輯在 CI（UTC）與本機（台灣時間）結果不同

| 項目 | 內容 |
|---|---|
| 做得好的 | 【組員填寫】 |
| 卡住的地方 | 【組員填寫】 |
| 下次要改的 | 【組員填寫】 |

## AI 使用

Claude 依 GitHub 紀錄、meeting-02 與 Daily #2 起草；【填入：誰核對、改了什麼】。
