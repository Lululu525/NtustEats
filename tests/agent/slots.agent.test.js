// AGENT-WRITTEN（Claude Opus 5.5，Claude Code）。依期末規則：agent 起草的測試一律算 agent-written，即使人有修改。
// 對應 STS：TC-12-xx（FR-12）、TC-13-xx（FR-13、NFR-02）
import { describe, it, expect } from 'vitest';
import { toMin, hm, parseWindows, isOpen, bookedCount, slotsFor, reserveSlots, ACTIVE } from '../../src/core/slots.js';

const W = parseWindows('10:30-14:00,16:30-19:30');

describe('時間工具', () => {
  it('toMin／hm 互轉', () => {
    expect(toMin('12:10')).toBe(730);
    expect(hm(730)).toBe('12:10');
    expect(hm(65)).toBe('01:05');
  });
  it('時間格式錯誤時丟出錯誤', () => {
    expect(() => toMin('25:00')).toThrow();
    expect(() => toMin('12:60')).toThrow();
    expect(() => toMin('-1:00')).toThrow();
    expect(() => toMin('12:-1')).toThrow();
    expect(() => toMin('abc')).toThrow();
    expect(toMin('23:59')).toBe(1439);
    expect(toMin('00:00')).toBe(0);
  });
  it('解析多段營業時間', () => {
    expect(W).toEqual([[630, 840], [990, 1170]]);
  });
  it('isOpen：開始時間算營業、結束時間不算', () => {
    expect(isOpen(W, 630)).toBe(true);
    expect(isOpen(W, 839)).toBe(true);
    expect(isOpen(W, 840)).toBe(false);
    expect(isOpen(W, 629)).toBe(false);
    expect(isOpen(W, 1000)).toBe(true);
  });
});

describe('FR-12 取餐時段', () => {
  it('TC-12-01 最早時段 = 現在 + 備餐時間，往上取整到 10 分鐘', () => {
    const s = slotsFor({ windows: W, prepMin: 10, nowMin: toMin('11:43') });
    expect(hm(s[0].t)).toBe('12:00'); // 11:53 → 12:00
  });
  it('TC-12-02 剛好整點時不再往後推', () => {
    const s = slotsFor({ windows: W, prepMin: 10, nowMin: toMin('11:50') });
    expect(hm(s[0].t)).toBe('12:00');
  });
  it('TC-12-03 備餐時間可由店家設定', () => {
    const s = slotsFor({ windows: W, prepMin: 25, nowMin: toMin('11:50') });
    expect(hm(s[0].t)).toBe('12:20'); // 12:15 → 12:20
  });
  it('TC-12-04 每格 10 分鐘，最後一格須整格落在營業時間內', () => {
    const s = slotsFor({ windows: [[630, 840]], prepMin: 10, nowMin: toMin('13:20') });
    expect(s.map((x) => hm(x.t))).toEqual(['13:30', '13:40', '13:50']);
    for (let i = 1; i < s.length; i++) expect(s[i].t - s[i - 1].t).toBe(10);
  });
  it('TC-12-05 營業前點餐，從開店時間開始', () => {
    const s = slotsFor({ windows: W, prepMin: 10, nowMin: toMin('08:00') });
    expect(hm(s[0].t)).toBe('10:30');
  });
  it('TC-12-06 最多列 12 格，可跨午晚兩段', () => {
    expect(slotsFor({ windows: W, prepMin: 10, nowMin: toMin('08:00') })).toHaveLength(12);
    const late = slotsFor({ windows: W, prepMin: 10, nowMin: toMin('13:30') });
    expect(late.map((x) => hm(x.t))).toEqual(['13:40', '13:50', '16:30', '16:40', '16:50', '17:00', '17:10', '17:20', '17:30', '17:40', '17:50', '18:00']);
  });
  it('TC-12-07 打烊後沒有時段', () => {
    expect(slotsFor({ windows: W, prepMin: 10, nowMin: toMin('19:25') })).toEqual([]);
  });
});

describe('FR-13 時段容量', () => {
  const day = '2026-12-21';
  const mk = (n, status = 'SUBMITTED', slot = 730, store = 'thai') =>
    Array.from({ length: n }, (_, i) => ({ id: `${store}${slot}${status}${i}`, store, slot, day, status }));

  it('TC-13-01 有效訂單達容量時該格顯示已滿', () => {
    const orders = mk(15);
    const s = slotsFor({ windows: W, prepMin: 10, slotCap: 15, nowMin: toMin('11:50'), booked: (t) => bookedCount(orders, 'thai', t, day) });
    const at1210 = s.find((x) => hm(x.t) === '12:10');
    expect(at1210).toMatchObject({ used: 15, cap: 15, full: true });
    expect(s.find((x) => hm(x.t) === '12:00').full).toBe(false);
  });
  it('TC-13-02 14 筆時仍可選', () => {
    const orders = mk(14);
    const s = slotsFor({ windows: W, slotCap: 15, nowMin: toMin('11:50'), booked: (t) => bookedCount(orders, 'thai', t, day) });
    expect(s.find((x) => hm(x.t) === '12:10').full).toBe(false);
  });
  it('TC-13-03 取消、拒絕的訂單釋放名額', () => {
    const orders = [...mk(10), ...mk(3, 'CANCELLED'), ...mk(2, 'REJECTED')];
    expect(bookedCount(orders, 'thai', 730, day)).toBe(10);
  });
  it('TC-13-04 只計同店、同時段、同一天', () => {
    const orders = [...mk(3), ...mk(4, 'SUBMITTED', 740), ...mk(5, 'SUBMITTED', 730, 'mala'), { store: 'thai', slot: 730, day: '2026-12-20', status: 'SUBMITTED' }];
    expect(bookedCount(orders, 'thai', 730, day)).toBe(3);
  });
  it('TC-13-05 放鳥與已完成仍占名額', () => {
    expect(ACTIVE).toEqual(expect.arrayContaining(['NO_SHOW', 'PICKED_UP', 'READY', 'ACCEPTED', 'SUBMITTED']));
    expect(ACTIVE).not.toContain('CANCELLED');
    expect(ACTIVE).not.toContain('REJECTED');
  });
  it('TC-13-06 兩人同時搶最後一個名額：只有一筆成立（NFR-02 零超收）', () => {
    const orders = mk(14);
    const r = reserveSlots(orders, [
      { id: 'a', store: 'thai', slot: 730, day },
      { id: 'b', store: 'thai', slot: 730, day },
    ], 15);
    expect(r.accepted.map((o) => o.id)).toEqual(['a']);
    expect(r.rejected).toEqual([{ id: 'b', store: 'thai', slot: 730, day, reason: 'SLOT_FULL' }]);
    expect(bookedCount([...orders, ...r.accepted], 'thai', 730, day)).toBe(15);
  });
  it('TC-13-07 大量同時預約也不超收', () => {
    const reqs = Array.from({ length: 40 }, (_, i) => ({ id: `r${i}`, store: 'thai', slot: 730, day }));
    const r = reserveSlots([], reqs, 15);
    expect(r.accepted).toHaveLength(15);
    expect(r.rejected).toHaveLength(25);
    expect(r.accepted.every((o) => o.status === 'SUBMITTED')).toBe(true);
  });
  it('TC-13-08 不同店各自計算容量', () => {
    const r = reserveSlots(mk(15), [{ id: 'm', store: 'mala', slot: 730, day }], 15);
    expect(r.accepted).toHaveLength(1);
  });
});
