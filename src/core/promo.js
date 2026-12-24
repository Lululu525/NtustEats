// DAKA 時段促銷（FR-09）
// 由 prototype/src/app.html 的 promosFor() 抽出。
// SRS v1.1 FR-09：兩種優惠分別判定、可同享；每種優惠每筆訂單限贈一份；
// 送出時間須早於 10:00:00（不含 10:00:00）。

/**
 * @param {object[]} promotions  店家的促銷設定 {id, before:'10:00', triggerMatch?:string[], triggerPromoTag?:string, reward}
 * @param {object[]} lines       該店的訂單明細
 * @param {(id:string)=>object} itemOf
 * @param {Date} at              訂單送出時間
 * @returns {{promo:object, count:number}[]}
 */
export function promosFor(promotions, lines, itemOf, at) {
  if (!promotions) return [];
  // 校園促銷以台灣時間為準，不依執行環境的預設時區。
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const [hour, minute] = clock.format(at).split(':').map(Number);
  const m = hour * 60 + minute;
  const out = [];
  for (const p of promotions) {
    const [h, mm] = p.before.split(':').map(Number);
    if (m >= h * 60 + mm) continue;
    let n = 0;
    for (const l of lines) {
      if (l.kind !== 'item') continue;
      const it = itemOf(l.id);
      if (p.triggerMatch && p.triggerMatch.some((k) => it.name.includes(k))) n += l.qty;
      if (p.triggerPromoTag && it.promoTag === p.triggerPromoTag) n += l.qty;
    }
    if (n > 0) out.push({ promo: p, count: 1 }); // 每種優惠每筆訂單限贈一份
  }
  return out;
}
