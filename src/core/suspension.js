// 放鳥停權（FR-21）
// 由 prototype/src/app.html 的 applyNoShow()／correctNoShow() 抽出。

/**
 * 依放鳥紀錄判斷停權。
 * @param {Date[]} noShows  該帳號每次放鳥的時間（已撤銷的更正紀錄不列入）
 * @param {Date} now
 * @returns {{suspendedUntil: Date|null, permanent: boolean, total: number}}
 */
export function evaluateSuspension(noShows, now) {
  const n = noShows.length;
  let suspendedUntil = null;
  if (n >= 2) {
    suspendedUntil = new Date(now);
    suspendedUntil.setDate(suspendedUntil.getDate() + 14);
  }
  return { suspendedUntil, permanent: false, total: n };
}

/** 帳號此刻是否不能線上點餐 */
export function canOrder(status, now) {
  if (status.permanent) return false;
  return !(status.suspendedUntil && now < status.suspendedUntil);
}
