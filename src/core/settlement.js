// 學校代收與撥款（CR-10；SRS v1.1 尚未納入，見 SRS v1.1 修訂稿 FR-34～FR-37）
// 由 prototype/src/app.html 的 fundsOf()／runSettlement() 抽出。

const HOLDING = ['SUBMITTED', 'ACCEPTED', 'READY'];
const SETTLEABLE = ['PICKED_UP', 'NO_SHOW'];

/** 某店的錢在哪個階段 */
export function fundsOf(orders, storeId) {
  const paid = orders.filter((o) => o.store === storeId && o.payment && !o.refunded);
  const holding = paid.filter((o) => HOLDING.includes(o.status));
  const ready = paid.filter((o) => SETTLEABLE.includes(o.status) && !o.settledId);
  const sum = (a) => a.reduce((x, o) => x + o.total, 0);
  return { holding, ready, holdAmt: sum(holding), readyAmt: sum(ready) };
}

/**
 * 執行撥款：每店把待撥款加總、扣手續費，產生撥款單 P<日期>-<序號>。
 * @returns {{settlements:object[], orders:object[]}} 新撥款單與更新後的訂單（不修改輸入）
 */
export function runSettlement(orders, storeIds, { feeRate = 0, date, startSeq = 1 }) {
  const out = orders.map((o) => ({ ...o }));
  const settlements = [];
  let seq = startSeq;
  for (const sid of storeIds) {
    const f = fundsOf(out, sid);
    if (!f.readyAmt) continue;
    const fee = Math.round(f.readyAmt * feeRate);
    const id = `P${date.replace(/-/g, '')}-${String(seq++).padStart(3, '0')}`;
    for (const o of f.ready) o.settledId = id;
    settlements.push({ id, store: sid, gross: f.readyAmt, fee, net: f.readyAmt - fee, orders: f.ready.map((o) => o.no) });
  }
  return { settlements, orders: out };
}

/**
 * 對帳：儲值總額 − 校園帳戶付款 ＋ 退款 ＝ 學生餘額合計。
 * @param {{type:string, amt:number, method?:string}[]} ledger
 */
export function reconcile(ledger, balanceSum) {
  let expected = 0;
  for (const e of ledger) {
    if (e.type === 'TOPUP') expected += e.amt;
    else if (e.type === 'PAY' && e.method === 'wallet') expected -= e.amt;
    else if (e.type === 'REFUND' && e.method === 'wallet') expected += e.amt;
  }
  return { expected, actual: balanceSum, ok: expected === balanceSum };
}
