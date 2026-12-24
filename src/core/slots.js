// 取餐時段與時段容量（FR-12、FR-13、NFR-02）
// 由 prototype/src/app.html 的 windows()／isOpen()／slotsFor()／bookedCount() 抽出，改為純函式。

/** 有效（占用名額）的訂單狀態；取消與拒絕不占名額（FR-13）。 */
export const ACTIVE = ['SUBMITTED', 'ACCEPTED', 'READY', 'PICKED_UP', 'NO_SHOW'];

/** "HH:MM" → 當天第幾分鐘 */
export function toMin(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    throw new Error(`時間格式錯誤：${hhmm}`);
  }
  return h * 60 + m;
}

/** 當天第幾分鐘 → "HH:MM" */
export function hm(min) {
  return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
}

/** 營業時段字串 "10:30-14:00,16:30-19:30" → [[630,840],[990,1170]] */
export function parseWindows(open) {
  return String(open).split(',').map((w) => {
    const [a, b] = w.trim().split('-');
    return [toMin(a), toMin(b)];
  });
}

export function isOpen(windows, min) {
  return windows.some(([a, b]) => min >= a && min < b);
}

/** 某店某時段已被占用的名額數 */
export function bookedCount(orders, storeId, slot, day) {
  return orders.filter(
    (o) => o.store === storeId && o.slot === slot && o.day === day && ACTIVE.includes(o.status),
  ).length;
}

const SLOT_MINUTES = 10;
const MAX_SLOTS_SHOWN = 12;

/**
 * 可選的取餐時段（FR-12）。最早時段 = 現在 + 備餐時間，往上取整到 10 分鐘；
 * 每格 10 分鐘，須整格落在營業時間內；最多列 12 格。
 * @param {{windows:number[][], prepMin:number, slotCap:number, nowMin:number, booked:(t:number)=>number}} p
 */
export function slotsFor({ windows, prepMin = 10, slotCap = 15, nowMin, booked = () => 0 }) {
  const earliest = nowMin + prepMin;
  const out = [];
  for (const [a, b] of windows) {
    let st = Math.max(a, Math.ceil(earliest / SLOT_MINUTES) * SLOT_MINUTES);
    st = Math.ceil(st / SLOT_MINUTES) * SLOT_MINUTES;
    for (let t = st; t + SLOT_MINUTES <= b && out.length < MAX_SLOTS_SHOWN; t += SLOT_MINUTES) {
      const used = booked(t);
      out.push({ t, used, cap: slotCap, full: used >= slotCap });
    }
  }
  return out;
}

/**
 * 建立訂單時重查容量（FR-13：同時搶最後名額時不得超收）。
 * 依序處理多筆預約請求，回傳成功與失敗清單；呼叫端應在同一交易內使用。
 */
export function reserveSlots(orders, requests, slotCap) {
  const accepted = [];
  const rejected = [];
  const pending = [...orders];
  for (const r of requests) {
    const used = bookedCount(pending, r.store, r.slot, r.day);
    if (used >= slotCap) {
      rejected.push({ ...r, reason: 'SLOT_FULL' });
    } else {
      const o = { ...r, status: 'SUBMITTED' };
      pending.push(o);
      accepted.push(o);
    }
  }
  return { accepted, rejected };
}
