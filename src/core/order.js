// 訂單處理狀態、取餐核對與放鳥（FR-15、FR-16、FR-18、FR-19、FR-20；CR-08、CR-11）
// 由 prototype/src/app.html 的 setStatus()／onScan()／case 'find'／noShowCheck()／correctNoShow() 抽出。

/** 允許的狀態轉換：[from][to] = 可執行的角色 */
export const TRANSITIONS = {
  SUBMITTED: { ACCEPTED: ['vendor'], REJECTED: ['vendor'], CANCELLED: ['student'] },
  ACCEPTED: { READY: ['vendor'] },
  READY: { PICKED_UP: ['vendor'], NO_SHOW: ['vendor', 'system'] },
  NO_SHOW: { READY: ['vendor'] }, // CR-08：店家當日更正未取餐
  PICKED_UP: {},
  CANCELLED: {},
  REJECTED: {},
};

export const REJECT_REASONS = ['SOLD_OUT', 'TOO_BUSY', 'OTHER'];

/**
 * 依規則變更訂單狀態；不合法的轉換丟出錯誤，訂單不變。
 * 取消或拒絕已付款的訂單時，回傳退款指示（FR-16、FR-19）。
 * @returns {{order:object, refund?:{method:string, amount:number, ref:string}}}
 */
export function transition(order, to, { actor, reason, at } = {}) {
  const allowed = (TRANSITIONS[order.status] || {})[to];
  if (!allowed) throw new Error(`不允許的狀態轉換：${order.status} → ${to}`);
  if (!allowed.includes(actor)) throw new Error(`${actor} 不能把訂單從 ${order.status} 改成 ${to}`);
  if (to === 'REJECTED' && !REJECT_REASONS.includes(reason)) throw new Error('拒單必須選擇原因');
  const next = {
    ...order,
    status: to,
    history: [...(order.history || []), { s: to, at, by: actor }],
  };
  if (to === 'REJECTED') next.rejectReason = reason;
  let refund;
  if ((to === 'CANCELLED' || to === 'REJECTED') && order.payment && order.payment.status === 'PAID' && !order.refunded) {
    next.refunded = true;
    refund = { method: order.payment.method, amount: order.total, ref: order.no };
  }
  return { order: next, refund };
}

/**
 * 取餐核對（FR-18、CR-11）：店家掃描 QR Code（內容 NTUSTEATS:<token>）或輸入 4 碼訂單號碼。
 * @returns {{ok:boolean, reason?:string, order?:object}}
 */
export function verifyPickup(orders, storeId, input) {
  const text = String(input || '').trim();
  let o;
  const m = /^NTUSTEATS:(.+)$/.exec(text);
  if (m) {
    o = orders.find((x) => x.token === m[1]);
  } else if (/^[A-Z]\d{3}$/i.test(text)) {
    o = orders.find((x) => x.no === text.toUpperCase() && x.store === storeId);
  } else {
    return { ok: false, reason: 'INVALID_CODE' };
  }
  if (!o) return { ok: false, reason: 'NOT_FOUND' };
  if (o.store !== storeId) return { ok: false, reason: 'OTHER_STORE', order: o };
  if (o.status === 'PICKED_UP') return { ok: false, reason: 'ALREADY_PICKED_UP', order: o };
  if (o.status !== 'READY') return { ok: false, reason: 'NOT_READY', order: o };
  if (!o.payment || o.payment.status !== 'PAID') return { ok: false, reason: 'NOT_PAID', order: o };
  return { ok: true, order: o };
}

const PICKUP_SLOT_MINUTES = 10;
const NO_SHOW_GRACE_MINUTES = 30;

/** FR-20：可取餐的訂單在取餐時段結束 30 分鐘後仍未取，應標記為放鳥 */
export function isNoShowDue(order, nowMin) {
  return order.status === 'READY' && nowMin > order.slot + PICKUP_SLOT_MINUTES + NO_SHOW_GRACE_MINUTES;
}
