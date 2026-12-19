// AGENT-WRITTEN（Claude Opus 5.5，Claude Code）。依期末規則：agent 起草的測試一律算 agent-written，即使人有修改。
// 對應 STS：TC-14-xx／TC-29-xx（FR-14、FR-29）、TC-CR02-xx（CR-02 登入）、TC-CR10-xx（CR-10 撥款）
import { describe, it, expect } from 'vitest';
import { decidePayment, allowedMethods, HOLD_MINUTES } from '../../src/core/payment.js';
import { parseStudentNo, validTwId, acadYear } from '../../src/core/identity.js';
import { fundsOf, runSettlement, reconcile } from '../../src/core/settlement.js';

describe('FR-29 線上付款確認與名額保留', () => {
  it('TC-29-01 5 分鐘內確認成功 → 已付款、訂單成立', () => {
    expect(decidePayment({ status: 'SUCCESS', verified: true }, 2)).toEqual({ payment: 'PAID', order: 'CREATED', releaseSlot: false });
    expect(decidePayment({ status: 'SUCCESS', verified: true }, 5).order).toBe('CREATED');
  });
  it('TC-29-02 付款失敗或取消 → 訂單不成立、釋放名額', () => {
    expect(decidePayment({ status: 'FAILED', verified: true }, 1)).toEqual({ payment: 'FAILED', order: 'NOT_CREATED', releaseSlot: true });
    expect(decidePayment({ status: 'CANCELLED', verified: true }, 1)).toEqual({ payment: 'CANCELLED', order: 'NOT_CREATED', releaseSlot: true });
  });
  it('TC-29-03 結果未確認：5 分鐘內保留名額，超過就釋放並轉付款待處理', () => {
    expect(decidePayment(null, 4)).toEqual({ payment: 'CONFIRMING', order: 'HOLD', releaseSlot: false });
    expect(decidePayment(null, HOLD_MINUTES)).toEqual({ payment: 'PENDING_REVIEW', order: 'NOT_CREATED', releaseSlot: true });
  });
  it('TC-29-04 逾時後才確認已扣款 → 訂單不成立，啟動全額退款', () => {
    expect(decidePayment({ status: 'SUCCESS', verified: true }, 6)).toEqual({ payment: 'REFUND_REQUIRED', order: 'NOT_CREATED', releaseSlot: true });
  });
  it('TC-29-05 NFR-09：未通過驗證的成功結果不算付款', () => {
    expect(decidePayment({ status: 'SUCCESS', verified: false }, 1)).toEqual({ payment: 'FAILED', order: 'NOT_CREATED', releaseSlot: true });
  });
  it('TC-14-01 CR-06：校內師生可用校園儲值卡或 LINE Pay；校外人士只能 LINE Pay', () => {
    expect(allowedMethods('member')).toEqual(['wallet', 'linepay']);
    expect(allowedMethods('visitor')).toEqual(['linepay']);
  });
});

describe('CR-02 學號與身分證字號', () => {
  const depts = { '01': '工業管理系', '20': '資訊工程系' };
  const today = new Date(2026, 11, 21); // 115 學年
  it('TC-CR02-01 學年度：8 月 1 日起算新學年', () => {
    expect(acadYear(new Date(2026, 6, 31))).toBe(114);
    expect(acadYear(new Date(2026, 7, 1))).toBe(115);
  });
  it('TC-CR02-02 解析學號：學制、入學年、系所、年級', () => {
    expect(parseStudentNo('B11201116', depts, today)).toEqual({ level: 'B', entry: 112, code: '01', dept: '工業管理系', grade: 4 });
    expect(parseStudentNo('M11520001', depts, today).grade).toBe(1);
  });
  it('TC-CR02-03 格式、學制、系所錯誤分別回報', () => {
    expect(parseStudentNo('B1120111', depts, today).err).toBe('FORMAT');
    expect(parseStudentNo('b11201116', depts, today).err).toBe('FORMAT');
    expect(parseStudentNo('X11201116', depts, today).err).toBe('LEVEL');
    expect(parseStudentNo('B11299116', depts, today).err).toBe('DEPT');
  });
  it('TC-CR02-04 身分證字號檢查碼', () => {
    expect(validTwId('A123456789')).toBe(true);
    expect(validTwId('A123456788')).toBe(false);
    expect(validTwId('a123456789')).toBe(false);
    expect(validTwId('A12345678')).toBe(false);
    expect(validTwId('B000000000')).toBe(true); // B=11 → 1×1+1×9=10，檢查碼剛好成立（原型的虛構測試帳號）
    expect(validTwId('B000000001')).toBe(false);
  });
});

describe('CR-10 學校代收與撥款', () => {
  const o = (no, status, total, over = {}) => ({ no, store: 'thai', status, total, payment: { method: 'wallet', status: 'PAID' }, ...over });
  const orders = [
    o('T101', 'PICKED_UP', 100),
    o('T102', 'NO_SHOW', 80),
    o('T103', 'READY', 50),
    o('T104', 'CANCELLED', 70, { refunded: true }),
    o('T105', 'PICKED_UP', 60, { settledId: 'P20261220-001' }),
    o('M101', 'PICKED_UP', 90, { store: 'mala' }),
    o('T106', 'PICKED_UP', 40, { payment: undefined }),
  ];
  it('TC-CR10-01 已完成與放鳥轉待撥款；未完成的仍在學校代收；退款與已撥款不計', () => {
    const f = fundsOf(orders, 'thai');
    expect(f.readyAmt).toBe(180);
    expect(f.holdAmt).toBe(50);
    expect(f.ready.map((x) => x.no)).toEqual(['T101', 'T102']);
  });
  it('TC-CR10-02 撥款單：每店一張，扣手續費，訂單標記撥款單號', () => {
    const r = runSettlement(orders, ['thai', 'mala', 'daka'], { feeRate: 0.02, date: '2026-12-21', startSeq: 3 });
    expect(r.settlements).toEqual([
      { id: 'P20261221-003', store: 'thai', gross: 180, fee: 4, net: 176, orders: ['T101', 'T102'] },
      { id: 'P20261221-004', store: 'mala', gross: 90, fee: 2, net: 88, orders: ['M101'] },
    ]);
    expect(r.orders.find((x) => x.no === 'T101').settledId).toBe('P20261221-003');
    expect(orders.find((x) => x.no === 'T101').settledId).toBeUndefined(); // 不改輸入
    expect(fundsOf(r.orders, 'thai').readyAmt).toBe(0); // 不會重複撥款
  });
  it('TC-CR10-03 手續費預設 0%，序號預設從 1 開始', () => {
    const r = runSettlement(orders, ['mala'], { date: '2026-12-21' });
    expect(r.settlements[0]).toMatchObject({ id: 'P20261221-001', fee: 0, net: 90 });
  });
  it('TC-CR10-04 對帳：儲值 − 儲值卡付款 ＋ 退款 ＝ 餘額合計；LINE Pay 不影響', () => {
    const ledger = [
      { type: 'TOPUP', amt: 500 },
      { type: 'PAY', amt: 120, method: 'wallet' },
      { type: 'PAY', amt: 999, method: 'linepay' },
      { type: 'REFUND', amt: 120, method: 'wallet' },
      { type: 'REFUND', amt: 999, method: 'linepay' },
      { type: 'SETTLE', amt: 300 },
    ];
    expect(reconcile(ledger, 500)).toEqual({ expected: 500, actual: 500, ok: true });
    expect(reconcile(ledger, 0).ok).toBe(false);
  });
});
