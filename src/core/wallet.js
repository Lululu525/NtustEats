// 校園儲值卡（校園帳戶）（FR-24～FR-28、FR-30、NFR-09）
// 由 prototype/src/app.html 的 wallet()／walletTx()／kioskTopup()／payOk() 抽出，
// 補上交易識別碼去重，使同一筆交易不會重複入帳或扣款。

export function createWallet(owner, balance = 0) {
  if (owner.type !== 'member') throw new Error('校園儲值卡僅限校內師生');
  return { owner: owner.id, balance, tx: [], seen: new Set() };
}

/** 同一個交易識別碼只處理一次（NFR-09）；已處理過就回傳 DUPLICATE。 */
function duplicateOf(w, txId) {
  return w.seen.has(txId) ? { ok: false, reason: 'DUPLICATE', balance: w.balance } : null;
}

function record(w, type, amount, txId, at) {
  w.balance += amount;
  w.seen.add(txId);
  w.tx.unshift({ type, amount, txId, at, after: w.balance });
}

/**
 * FR-24／FR-28：儲值結果。只有 SUCCESS 才入帳；同一 txId 只入帳一次。
 * @param {{txId:string, amount:number, status:'SUCCESS'|'FAILED'|'CANCELLED'|'TIMEOUT', kiosk?:string, at?:string}} r
 */
export function applyTopup(w, r) {
  if (!(r.amount > 0)) throw new Error('儲值金額必須大於 0');
  if (r.status !== 'SUCCESS') return { applied: false, status: r.status };
  if (w.seen.has(r.txId)) return { applied: false, status: 'DUPLICATE' };
  record(w, 'TOPUP', r.amount, r.txId, r.at);
  return { applied: true, balance: w.balance };
}

/**
 * FR-26／FR-27：以校園儲值卡付款。餘額 ≥ 金額才扣款；同一訂單不得重複扣款。
 * @returns {{ok:boolean, balance:number, shortBy?:number, reason?:string}}
 */
export function pay(w, { txId, amount, at }) {
  const dup = duplicateOf(w, txId);
  if (dup) return dup;
  if (w.balance < amount) return { ok: false, reason: 'INSUFFICIENT', balance: w.balance, shortBy: amount - w.balance };
  record(w, 'PAY', -amount, txId, at);
  return { ok: true, balance: w.balance };
}

/** FR-16／FR-19：退款回原校園儲值卡 */
export function refund(w, { txId, amount, at }) {
  const dup = duplicateOf(w, txId);
  if (dup) return dup;
  record(w, 'REFUND', amount, txId, at);
  return { ok: true, balance: w.balance };
}

/**
 * FR-30：永久停權者申請退回剩餘餘額。退回金額不得超過可用餘額；同一申請只處理一次。
 */
export function returnBalance(w, { txId, amount, at }, suspension) {
  if (!suspension || !suspension.permanent) return { ok: false, reason: 'NOT_PERMANENTLY_SUSPENDED', balance: w.balance };
  const dup = duplicateOf(w, txId);
  if (dup) return dup;
  if (!(amount > 0) || amount > w.balance) return { ok: false, reason: 'INVALID_AMOUNT', balance: w.balance };
  record(w, 'RETURN', -amount, txId, at);
  return { ok: true, balance: w.balance };
}
