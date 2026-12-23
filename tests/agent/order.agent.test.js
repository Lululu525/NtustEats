// AGENT-WRITTEN（Claude Opus 5.5，Claude Code）。依期末規則：agent 起草的測試一律算 agent-written，即使人有修改。
// 對應 STS：TC-15-xx、TC-16-xx、TC-18-xx、TC-19-xx、TC-20-xx（含 CR-08、CR-11）
import { describe, it, expect } from 'vitest';
import { transition, verifyPickup, isNoShowDue, TRANSITIONS } from '../../src/core/order.js';

const paid = (method = 'wallet') => ({ method, status: 'PAID', txn: 'TX1' });
const order = (over = {}) => ({ id: 'o1', no: 'T101', token: 'tok-1', store: 'thai', slot: 730, status: 'SUBMITTED', total: 120, payment: paid(), history: [], ...over });

describe('FR-15 訂單處理狀態', () => {
  it('TC-15-01 正常流程：待接單 → 已接單 → 可取餐 → 已完成', () => {
    let o = order();
    o = transition(o, 'ACCEPTED', { actor: 'vendor' }).order;
    o = transition(o, 'READY', { actor: 'vendor' }).order;
    o = transition(o, 'PICKED_UP', { actor: 'vendor' }).order;
    expect(o.status).toBe('PICKED_UP');
    expect(o.history.map((h) => h.s)).toEqual(['ACCEPTED', 'READY', 'PICKED_UP']);
  });
  it('TC-15-02 不能跳過狀態（待接單不能直接可取餐）', () => {
    expect(() => transition(order(), 'READY', { actor: 'vendor' })).toThrow(/不允許/);
    expect(() => transition(order(), 'PICKED_UP', { actor: 'vendor' })).toThrow();
  });
  it('TC-15-03 CR-11：學生不能自己把訂單設為完成', () => {
    const o = order({ status: 'READY' });
    expect(() => transition(o, 'PICKED_UP', { actor: 'student' })).toThrow();
  });
  it('TC-15-04 終止狀態不能再變更', () => {
    for (const s of ['PICKED_UP', 'CANCELLED', 'REJECTED']) {
      expect(() => transition(order({ status: s }), 'READY', { actor: 'vendor' })).toThrow();
      expect(TRANSITIONS[s]).toEqual({});
    }
  });
  it('TC-15-05 狀態變更不會改到原本的物件', () => {
    const o = order();
    transition(o, 'ACCEPTED', { actor: 'vendor' });
    expect(o.status).toBe('SUBMITTED');
    expect(o.history).toEqual([]);
  });
  it('TC-15-06 狀態變更時記錄時間與操作者（稽核）', () => {
    const r = transition(order(), 'ACCEPTED', { actor: 'vendor', at: '11:45' });
    expect(r.order.history).toEqual([{ s: 'ACCEPTED', at: '11:45', by: 'vendor' }]);
  });
  it('TC-15-07 沒有 history 欄位的舊訂單也能變更', () => {
    const r = transition(order({ history: undefined }), 'ACCEPTED', { actor: 'vendor' });
    expect(r.order.history).toHaveLength(1);
  });
});

describe('FR-16 店家拒單', () => {
  it('TC-16-01 接單前可拒單，須選原因', () => {
    expect(() => transition(order(), 'REJECTED', { actor: 'vendor' })).toThrow(/原因/);
    const r = transition(order(), 'REJECTED', { actor: 'vendor', reason: 'SOLD_OUT' });
    expect(r.order.status).toBe('REJECTED');
    expect(r.order.rejectReason).toBe('SOLD_OUT');
  });
  it('TC-16-02 拒絕已付款訂單時依原付款方式全額退款', () => {
    const r = transition(order({ payment: paid('linepay') }), 'REJECTED', { actor: 'vendor', reason: 'TOO_BUSY' });
    expect(r.refund).toEqual({ method: 'linepay', amount: 120, ref: 'T101' });
    expect(r.order.refunded).toBe(true);
  });
  it('TC-16-03 接單後不能拒單', () => {
    expect(() => transition(order({ status: 'ACCEPTED' }), 'REJECTED', { actor: 'vendor', reason: 'OTHER' })).toThrow();
  });
  it('TC-16-04 學生不能拒單', () => {
    expect(() => transition(order(), 'REJECTED', { actor: 'student', reason: 'OTHER' })).toThrow();
  });
});

describe('FR-19 學生取消', () => {
  it('TC-19-01 接單前可取消，並以校園儲值卡退款', () => {
    const r = transition(order(), 'CANCELLED', { actor: 'student' });
    expect(r.order.status).toBe('CANCELLED');
    expect(r.refund).toEqual({ method: 'wallet', amount: 120, ref: 'T101' });
  });
  it('TC-19-02 接單後不能線上取消', () => {
    expect(() => transition(order({ status: 'ACCEPTED' }), 'CANCELLED', { actor: 'student' })).toThrow();
  });
  it('TC-19-03 店家不能替學生取消', () => {
    expect(() => transition(order(), 'CANCELLED', { actor: 'vendor' })).toThrow();
  });
  it('TC-19-04 不會重複退款；未付款的訂單沒有退款', () => {
    expect(transition(order({ refunded: true }), 'CANCELLED', { actor: 'student' }).refund).toBeUndefined();
    expect(transition(order({ payment: undefined }), 'CANCELLED', { actor: 'student' }).refund).toBeUndefined();
    expect(transition(order({ payment: { method: 'linepay', status: 'CONFIRMING' } }), 'CANCELLED', { actor: 'student' }).refund).toBeUndefined();
  });
});

describe('FR-18 取餐核對（CR-11：掃 QR Code 或輸入號碼）', () => {
  const orders = [
    order({ status: 'READY' }),
    order({ id: 'o2', no: 'M101', token: 'tok-2', store: 'mala', status: 'READY' }),
    order({ id: 'o3', no: 'T102', token: 'tok-3', status: 'ACCEPTED' }),
    order({ id: 'o4', no: 'T103', token: 'tok-4', status: 'PICKED_UP' }),
    order({ id: 'o5', no: 'T104', token: 'tok-5', status: 'READY', payment: { method: 'linepay', status: 'CONFIRMING' } }),
  ];
  it('TC-18-01 掃描本店可取餐的 QR Code 核對成功', () => {
    const r = verifyPickup(orders, 'thai', 'NTUSTEATS:tok-1');
    expect(r.ok).toBe(true);
    expect(r.order.no).toBe('T101');
  });
  it('TC-18-02 輸入 4 碼號碼核對成功（大小寫、前後空白都可）', () => {
    expect(verifyPickup(orders, 'thai', 'T101').ok).toBe(true);
    expect(verifyPickup(orders, 'thai', ' t101 ').ok).toBe(true);
  });
  it('TC-18-03 其他店的訂單不能核對', () => {
    expect(verifyPickup(orders, 'thai', 'NTUSTEATS:tok-2')).toMatchObject({ ok: false, reason: 'OTHER_STORE' });
    expect(verifyPickup(orders, 'thai', 'M101')).toMatchObject({ ok: false, reason: 'NOT_FOUND' });
  });
  it('TC-18-04 還沒可取餐、已取過餐都不能核對', () => {
    expect(verifyPickup(orders, 'thai', 'T102').reason).toBe('NOT_READY');
    expect(verifyPickup(orders, 'thai', 'T103').reason).toBe('ALREADY_PICKED_UP');
  });
  it('TC-18-05 不是台科學餐的 QR Code、格式錯誤、查無訂單', () => {
    expect(verifyPickup(orders, 'thai', 'https://example.com').reason).toBe('INVALID_CODE');
    expect(verifyPickup(orders, 'thai', '').reason).toBe('INVALID_CODE');
    expect(verifyPickup(orders, 'thai', undefined).reason).toBe('INVALID_CODE');
    expect(verifyPickup(orders, 'thai', 'T1010').reason).toBe('INVALID_CODE');
    expect(verifyPickup(orders, 'thai', 'NTUSTEATS:nope').reason).toBe('NOT_FOUND');
    expect(verifyPickup(orders, 'thai', 'T999').reason).toBe('NOT_FOUND');
  });
  it('TC-18-06 付款尚未確認成功的訂單不能完成取餐', () => {
    expect(verifyPickup(orders, 'thai', 'T104')).toMatchObject({ ok: false, reason: 'NOT_PAID' });
  });
});

describe('FR-20 放鳥與 CR-08 更正', () => {
  it('TC-20-01 時段結束 30 分鐘後才算放鳥（12:10 時段 → 12:50 之後）', () => {
    const o = order({ status: 'READY', slot: 730 });
    expect(isNoShowDue(o, 770)).toBe(false); // 12:50
    expect(isNoShowDue(o, 771)).toBe(true);
  });
  it('TC-20-02 只有可取餐的訂單會被標記', () => {
    expect(isNoShowDue(order({ status: 'ACCEPTED', slot: 730 }), 900)).toBe(false);
    expect(isNoShowDue(order({ status: 'PICKED_UP', slot: 730 }), 900)).toBe(false);
  });
  it('TC-20-03 系統排程與店家都可標記未取餐；學生不行', () => {
    const o = order({ status: 'READY' });
    expect(transition(o, 'NO_SHOW', { actor: 'system' }).order.status).toBe('NO_SHOW');
    expect(transition(o, 'NO_SHOW', { actor: 'vendor' }).order.status).toBe('NO_SHOW');
    expect(() => transition(o, 'NO_SHOW', { actor: 'student' })).toThrow();
  });
  it('TC-20-04 放鳥不退款', () => {
    expect(transition(order({ status: 'READY' }), 'NO_SHOW', { actor: 'system' }).refund).toBeUndefined();
  });
  it('TC-20-05 CR-08：店家可把未取餐更正回可取餐，之後仍要核對才完成', () => {
    const back = transition(order({ status: 'NO_SHOW' }), 'READY', { actor: 'vendor' }).order;
    expect(back.status).toBe('READY');
    expect(() => transition(order({ status: 'NO_SHOW' }), 'PICKED_UP', { actor: 'vendor' })).toThrow();
    expect(() => transition(order({ status: 'NO_SHOW' }), 'READY', { actor: 'student' })).toThrow();
  });
});
