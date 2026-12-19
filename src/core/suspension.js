// 放鳥停權（FR-21）
// 由 prototype/src/app.html 的 applyNoShow()／correctNoShow() 抽出。

/**
 * 依放鳥紀錄判斷停權。
 * @param {Date[]} noShows  該帳號每次放鳥的時間（已撤銷的更正紀錄不列入）
 * @param {Date} now
 * @returns {{suspendedUntil: Date|null, permanent: boolean, total: number}}
 */
export function evaluateSuspension(noShows, now) {
  const DAY = 86400000;
  const list = [...noShows].sort((a, b) => a - b);
  let suspendedUntil = null;
  let window = []; // 尚未觸發過停權的放鳥紀錄
  for (const t of list) {
    window = window.filter((x) => t - x < 30 * DAY);
    window.push(t);
    if (window.length >= 2) {
      suspendedUntil = new Date(t.getTime() + 14 * DAY);
      window = []; // 已觸發停權的紀錄不重複計入
    }
  }
  return { suspendedUntil, permanent: list.length >= 6, total: list.length };
}

/** 帳號此刻是否不能線上點餐 */
export function canOrder(status, now) {
  if (status.permanent) return false;
  return !(status.suspendedUntil && now < status.suspendedUntil);
}
