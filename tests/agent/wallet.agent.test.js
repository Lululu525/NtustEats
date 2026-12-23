// AGENT-WRITTEN（Claude Opus 5.5，Claude Code）。依期末規則：agent 起草的測試一律算 agent-written，即使人有修改。
// 對應 STS：TC-24-xx～TC-28-xx、TC-30-xx（FR-24～FR-28、FR-30、NFR-09）
import { describe, it, expect } from 'vitest';
import { createWallet, applyTopup, pay, refund, returnBalance } from '../../src/core/wallet.js';

const member = { id: 'm-B11201116', type: 'member' };
const w0 = (bal = 0) => createWallet(member, bal);

describe('校園儲值卡資格', () => {
  it('TC-24-00 只有校內師生有校園儲值卡', () => {
    expect(() => createWallet({ id: 'v1', type: 'visitor' })).toThrow(/校內師生/);
    expect(w0().balance).toBe(0);
  });
});

describe('FR-24／FR-28 儲值', () => {
  it('TC-24-01 儲值成功後增加餘額並建立紀錄', () => {
    const w = w0(100);
    const r = applyTopup(w, { txId: 'KT1', amount: 200, status: 'SUCCESS', at: '12:00' });
    expect(r).toEqual({ applied: true, balance: 300 });
    expect(w.tx[0]).toEqual({ type: 'TOPUP', amount: 200, txId: 'KT1', at: '12:00', after: 300 });
  });
  it('TC-24-02 同一筆儲值交易不重複入帳', () => {
    const w = w0();
    applyTopup(w, { txId: 'KT1', amount: 100, status: 'SUCCESS' });
    expect(applyTopup(w, { txId: 'KT1', amount: 100, status: 'SUCCESS' })).toEqual({ applied: false, status: 'DUPLICATE' });
    expect(w.balance).toBe(100);
    expect(w.tx).toHaveLength(1);
  });
  it('TC-28-01 失敗、取消、逾時都不增加餘額', () => {
    const w = w0(50);
    for (const status of ['FAILED', 'CANCELLED', 'TIMEOUT']) {
      expect(applyTopup(w, { txId: `K-${status}`, amount: 100, status })).toEqual({ applied: false, status });
    }
    expect(w.balance).toBe(50);
    expect(w.tx).toEqual([]);
  });
  it('TC-28-02 逾時後收到有效的成功確認，只入帳一次', () => {
    const w = w0();
    applyTopup(w, { txId: 'K9', amount: 100, status: 'TIMEOUT' });
    expect(applyTopup(w, { txId: 'K9', amount: 100, status: 'SUCCESS' }).applied).toBe(true);
    expect(applyTopup(w, { txId: 'K9', amount: 100, status: 'SUCCESS' }).applied).toBe(false);
    expect(w.balance).toBe(100);
  });
  it('TC-24-03 儲值金額必須大於 0', () => {
    expect(() => applyTopup(w0(), { txId: 'K0', amount: 0, status: 'SUCCESS' })).toThrow();
    expect(() => applyTopup(w0(), { txId: 'K-', amount: -10, status: 'SUCCESS' })).toThrow();
  });
});

describe('FR-25 交易紀錄', () => {
  it('TC-25-01 紀錄新到舊，含類型、金額、交易後餘額', () => {
    const w = w0();
    applyTopup(w, { txId: 'K1', amount: 300, status: 'SUCCESS' });
    pay(w, { txId: 'P1', amount: 120 });
    refund(w, { txId: 'R1', amount: 120 });
    expect(w.tx.map((t) => [t.type, t.amount, t.after])).toEqual([
      ['REFUND', 120, 300],
      ['PAY', -120, 180],
      ['TOPUP', 300, 300],
    ]);
  });
});

describe('FR-26／FR-27 付款', () => {
  it('TC-26-01 餘額剛好等於金額可以付款', () => {
    const w = w0(120);
    expect(pay(w, { txId: 'P1', amount: 120 })).toEqual({ ok: true, balance: 0 });
  });
  it('TC-26-02 同一筆訂單不能重複扣款', () => {
    const w = w0(500);
    pay(w, { txId: 'P1', amount: 120 });
    expect(pay(w, { txId: 'P1', amount: 120 })).toMatchObject({ ok: false, reason: 'DUPLICATE', balance: 380 });
  });
  it('TC-27-01 餘額不足時拒絕、不扣任何金額，並告知差額', () => {
    const w = w0(119);
    expect(pay(w, { txId: 'P1', amount: 120 })).toEqual({ ok: false, reason: 'INSUFFICIENT', balance: 119, shortBy: 1 });
    expect(w.balance).toBe(119);
    expect(w.tx).toEqual([]);
  });
});

describe('退款', () => {
  it('TC-19-05 取消或拒單退回原校園儲值卡，只退一次', () => {
    const w = w0(0);
    expect(refund(w, { txId: 'R1', amount: 80 })).toEqual({ ok: true, balance: 80 });
    expect(refund(w, { txId: 'R1', amount: 80 })).toMatchObject({ ok: false, reason: 'DUPLICATE' });
    expect(w.balance).toBe(80);
  });
});

describe('FR-30 永久停權者申請退回餘額', () => {
  const perm = { permanent: true };
  it('TC-30-01 永久停權者可退回剩餘餘額，餘額扣除並留紀錄', () => {
    const w = w0(250);
    expect(returnBalance(w, { txId: 'RB1', amount: 250 }, perm)).toEqual({ ok: true, balance: 0 });
    expect(w.tx[0]).toMatchObject({ type: 'RETURN', amount: -250, after: 0 });
  });
  it('TC-30-02 沒有永久停權不能申請', () => {
    expect(returnBalance(w0(100), { txId: 'RB1', amount: 50 }, { permanent: false }).reason).toBe('NOT_PERMANENTLY_SUSPENDED');
    expect(returnBalance(w0(100), { txId: 'RB1', amount: 50 }, undefined).reason).toBe('NOT_PERMANENTLY_SUSPENDED');
  });
  it('TC-30-03 退回金額不能超過餘額、不能是 0', () => {
    const w = w0(100);
    expect(returnBalance(w, { txId: 'RB1', amount: 101 }, perm).reason).toBe('INVALID_AMOUNT');
    expect(returnBalance(w, { txId: 'RB2', amount: 0 }, perm).reason).toBe('INVALID_AMOUNT');
    expect(returnBalance(w, { txId: 'RB3', amount: 100 }, perm).ok).toBe(true);
  });
  it('TC-30-04 同一筆退回申請不重複處理', () => {
    const w = w0(100);
    returnBalance(w, { txId: 'RB1', amount: 40 }, perm);
    expect(returnBalance(w, { txId: 'RB1', amount: 40 }, perm).reason).toBe('DUPLICATE');
    expect(w.balance).toBe(60);
  });
});
