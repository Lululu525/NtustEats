// 線上付款確認與時段保留（FR-29、FR-14、NFR-09）
// 原型以模擬畫面代替 LINE Pay；此模組定義付款結果如何決定訂單是否成立。

export const HOLD_MINUTES = 5;

/**
 * 依付款結果決定訂單與名額的處理。
 * @param {{status:'SUCCESS'|'FAILED'|'CANCELLED'|null, verified?:boolean}} result 第三方回傳結果；null 表示尚未確認
 * @param {number} elapsedMin 開始付款後經過的分鐘數
 * @returns {{payment:string, order:'CREATED'|'NOT_CREATED'|'HOLD', releaseSlot:boolean}}
 */
export function decidePayment(result, elapsedMin) {
  if (result && result.status === 'SUCCESS' && result.verified) {
    if (elapsedMin <= HOLD_MINUTES) return { payment: 'PAID', order: 'CREATED', releaseSlot: false };
    return { payment: 'REFUND_REQUIRED', order: 'NOT_CREATED', releaseSlot: true };
  }
  if (result && result.status === 'SUCCESS' && !result.verified) {
    return { payment: 'FAILED', order: 'NOT_CREATED', releaseSlot: true };
  }
  if (result && (result.status === 'FAILED' || result.status === 'CANCELLED')) {
    return { payment: result.status, order: 'NOT_CREATED', releaseSlot: true };
  }
  if (elapsedMin < HOLD_MINUTES) return { payment: 'CONFIRMING', order: 'HOLD', releaseSlot: false };
  return { payment: 'PENDING_REVIEW', order: 'NOT_CREATED', releaseSlot: true };
}

/** 付款方式資格（CR-06）：校內師生可用校園儲值卡或 LINE Pay；校外人士只能 LINE Pay */
export function allowedMethods(userType) {
  return userType === 'member' ? ['wallet', 'linepay'] : ['linepay'];
}
