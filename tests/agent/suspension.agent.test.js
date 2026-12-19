// AGENT-WRITTEN（Claude Opus 5.5，Claude Code）。依期末規則：agent 起草的測試一律算 agent-written，即使人有修改。
// 對應 STS：TC-21-xx（FR-21，SRS v1.1 團隊修訂版）
import { describe, it, expect } from 'vitest';
import { evaluateSuspension, canOrder } from '../../src/core/suspension.js';

const d = (s) => new Date(`${s}T12:00:00+08:00`);
const days = (a, b) => Math.round((b - a) / 86400000);

describe('FR-21 放鳥停權', () => {
  it('TC-21-01 只放鳥 1 次不停權', () => {
    const r = evaluateSuspension([d('2026-12-01')], d('2026-12-02'));
    expect(r.suspendedUntil).toBeNull();
    expect(r.permanent).toBe(false);
    expect(canOrder(r, d('2026-12-02'))).toBe(true);
  });
  it('TC-21-02 連續 30 天內 2 次 → 從第 2 次起停權 14 天', () => {
    const r = evaluateSuspension([d('2026-12-01'), d('2026-12-20')], d('2026-12-20'));
    expect(days(d('2026-12-20'), r.suspendedUntil)).toBe(14);
    expect(canOrder(r, d('2026-12-25'))).toBe(false);
    expect(canOrder(r, d('2027-01-04'))).toBe(true); // 期滿自動恢復
  });
  it('TC-21-03 兩次相隔超過 30 天不停權', () => {
    const r = evaluateSuspension([d('2026-10-01'), d('2026-11-15')], d('2026-11-15'));
    expect(r.suspendedUntil).toBeNull();
  });
  it('TC-21-04 已觸發停權的紀錄不重複計入：第 3 次放鳥不會再停權', () => {
    const r = evaluateSuspension([d('2026-12-01'), d('2026-12-05'), d('2026-12-25')], d('2026-12-25'));
    expect(days(d('2026-12-05'), r.suspendedUntil)).toBe(14); // 仍是第 2 次觸發的那次
  });
  it('TC-21-05 第 3、4 次在 30 天內 → 再停權 14 天', () => {
    const r = evaluateSuspension([d('2026-09-01'), d('2026-09-05'), d('2026-12-01'), d('2026-12-10')], d('2026-12-10'));
    expect(days(d('2026-12-10'), r.suspendedUntil)).toBe(14);
    expect(r.total).toBe(4);
  });
  it('TC-21-06 累積 6 次 → 永久停用線上點餐，不因時間經過而恢復', () => {
    const six = ['2026-01-01', '2026-03-01', '2026-05-01', '2026-07-01', '2026-09-01', '2026-11-01'].map(d);
    const r = evaluateSuspension(six, d('2026-11-01'));
    expect(r.permanent).toBe(true);
    expect(r.total).toBe(6);
    expect(canOrder(r, d('2030-01-01'))).toBe(false);
  });
  it('TC-21-07 累積 5 次不會永久停用', () => {
    const five = ['2026-01-01', '2026-03-01', '2026-05-01', '2026-07-01', '2026-09-01'].map(d);
    expect(evaluateSuspension(five, d('2026-09-01')).permanent).toBe(false);
  });
  it('TC-21-08 紀錄順序不影響結果', () => {
    const a = evaluateSuspension([d('2026-12-20'), d('2026-12-01')], d('2026-12-20'));
    expect(days(d('2026-12-20'), a.suspendedUntil)).toBe(14);
  });
});
