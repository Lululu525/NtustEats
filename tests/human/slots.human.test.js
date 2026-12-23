// HUMAN-WRITTEN：陳庭瑜
// 對應需求：FR-12、FR-13（slots.js）

```javascript
import { describe, it, expect } from 'vitest';
import { slotsFor, bookedCount, reserveSlots, parseWindows, isOpen } from '../../src/core/slots.js';

describe('FR-12 取餐時段', () => {
  it('TC-12-B01 開店當下可以接單，關店當下停止接單', () => {
    const hours = parseWindows('11:00-12:00, 13:00-14:00');
    expect(isOpen(hours, 660)).toBe(true);
    expect(isOpen(hours, 720)).toBe(false);
    expect(isOpen(hours, 780)).toBe(true);
  });

  it('TC-12-B02 11:03 開始備餐 12 分鐘，最早 11:20 取餐', () => {
    const slots = slotsFor({ windows: [[660, 705]], nowMin: 663, prepMin: 12 });
    expect(slots.map(s => s.t)).toEqual([680, 690]);
  });

  it('TC-12-B03 備餐剛好趕上最後一格，午休後接續列出時段', () => {
    const slots = slotsFor({ windows: [[660, 720], [780, 800]], nowMin: 700, prepMin: 10 });
    expect(slots.map(s => s.t)).toEqual([710, 780, 790]);
  });

  it('TC-12-B04 打烊前不足十分鐘，不提供時段', () => {
    expect(slotsFor({ windows: [[660, 720]], nowMin: 701, prepMin: 10 })).toEqual([]);
  });

  it('TC-12-B05 長時段只顯示前十二格', () => {
    const slots = slotsFor({ windows: [[660, 900]], nowMin: 640 });
    expect(slots).toHaveLength(12);
    expect(slots[11].t).toBe(770);
  });
});

describe('FR-13 時段容量', () => {
  const target = { store: 'A', day: '2026-12-24', slot: 720 };
  const existing = { ...target, status: 'ACCEPTED' };

  it('TC-13-B01 只計算同店、同日、同時段的有效訂單', () => {
    const orders = [
      existing, { ...target, status: 'READY' },
      { ...existing, store: 'B' }, { ...existing, day: '2026-12-25' },
      { ...existing, slot: 730 }, { ...target, status: 'CANCELLED' },
      { ...target, status: 'REJECTED' },
    ];
    expect(bookedCount(orders, 'A', 720, target.day)).toBe(2);
  });

  it('TC-13-B02 剩一位仍可預約，達到或超過容量都顯示已滿', () => {
    const slots = slotsFor({
      windows: [[720, 750]], nowMin: 710, slotCap: 2,
      booked: t => ({ 720: 1, 730: 2, 740: 3 })[t],
    });
    expect(slots).toEqual([
      { t: 720, used: 1, cap: 2, full: false },
      { t: 730, used: 2, cap: 2, full: true },
      { t: 740, used: 3, cap: 2, full: true },
    ]);
  });

  it('TC-13-B03 同批兩人搶最後一位，只接受第一人，其他時段仍可訂', () => {
    const first = { ...target, id: 1 };
    const second = { ...target, id: 2 };
    const later = { ...target, id: 3, slot: 730 };
    const orders = [{ ...existing }];
    expect(reserveSlots(orders, [first, second, later], 2)).toEqual({
      accepted: [{ ...first, status: 'SUBMITTED' }, { ...later, status: 'SUBMITTED' }],
      rejected: [{ ...second, reason: 'SLOT_FULL' }],
    });
    expect(orders).toEqual([existing]);
  });
});

```
