import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as core from '../../src/core/index.js';

const menuPath = new URL('../../data/menu.json', import.meta.url);
const menu = JSON.parse(fs.readFileSync(menuPath, 'utf8'));

const storeById = (id) => menu.stores.find((s) => s.id === id);
const itemMapOf = (store) => {
  const map = {};
  for (const c of store.categories || []) {
    for (const it of c.items || []) map[it.id] = it;
  }
  for (const g of Object.values(store.addonGroups || {})) {
    for (const it of g.items || []) map[it.id] = it;
  }
  return map;
};

describe('全新情境：真實 17 店菜單資料與端到端商業流程（data/menu.json + src/core）', () => {
  it('TC-E2E-01 FR-04/FR-12 全站 17 家店營業時段與設定皆合法，正式四店皆具雙軌數值價格', () => {
    expect(menu.stores).toHaveLength(17);
    const formalStores = new Set(['thai', 'ramen', 'mala', 'daka']);

    for (const store of menu.stores) {
      const windows = core.parseWindows(store.open);
      expect(windows.length).toBeGreaterThan(0);
      for (const [start, end] of windows) expect(start).toBeLessThan(end);
      expect(store.prepMin).toBeGreaterThan(0);
      expect(store.slotCap).toBeGreaterThan(0);

      for (const cat of store.categories) {
        for (const item of cat.items) {
          expect(item.id).toBeTruthy();
          expect(item.name).toBeTruthy();
          expect(item.en).toBeTruthy();
          if (formalStores.has(store.id)) {
            expect(item.campus).toBeGreaterThan(0);
            expect(item.off).toBeGreaterThanOrEqual(item.campus);
          }
        }
      }
    }
  });

  it('TC-E2E-02 FR-07/FR-12/FR-13 泰刻真實菜單加購、雙價格與時段名額預約', () => {
    const thai = storeById('thai');
    const items = itemMapOf(thai);
    const bento = items['thai-001']; // 打拋豬肉飯便當 125/135
    const promoRice = items['thai-006']; // 無 addonGroup

    expect(core.canAttach('thai-a01', bento, thai)).toBe(true);
    expect(core.canAttach('thai-a01', promoRice, thai)).toBe(false);

    const line = { kind: 'item', id: 'thai-001', qty: 2, addons: ['thai-a01'] };
    expect(core.linePrice(line, (id) => items[id], 'campus')).toBe(350);
    expect(core.linePrice(line, (id) => items[id], 'off')).toBe(370);

    const slots = core.slotsFor({
      windows: core.parseWindows(thai.open),
      prepMin: thai.prepMin,
      slotCap: thai.slotCap,
      nowMin: core.toMin('11:30'),
    });
    expect(core.hm(slots[0].t)).toBe('11:40');

    const booking = core.reserveSlots(
      [],
      [{ id: 'ord-thai-1', store: 'thai', slot: slots[0].t, day: '2026-12-24' }],
      thai.slotCap,
    );
    expect(booking.accepted).toHaveLength(1);
    expect(booking.rejected).toHaveLength(0);
  });

  it('TC-E2E-03 FR-08 蔡姐麻辣燙使用真實 builder 湯底與任選4料組合計價', () => {
    const mala = storeById('mala');
    const items = itemMapOf(mala);
    const broth = mala.builder.broths[0][0]; // 麻辣
    const pick4 = mala.builder.pick4.choices.slice(0, 4).map((c) => c.name);

    expect(core.validateBowl({ broth, usePick4: true, pick4, extras: { 'mala-001': 1 } })).toEqual({ ok: true });

    const bowl = { kind: 'bowl', qty: 1, pick4, extras: { 'mala-001': 1 } };
    const rule = { pick4: { campus: mala.builder.pick4.campus, off: mala.builder.pick4.off } };
    expect(core.linePrice(bowl, (id) => items[id], 'campus', rule)).toBe(90);
    expect(core.linePrice(bowl, (id) => items[id], 'off', rule)).toBe(105);
  });

  it('TC-E2E-04 FR-09 DAKA COFFEE 使用真實促銷設定觸發雙優惠與 10:00 截斷', () => {
    const daka = storeById('daka');
    const items = itemMapOf(daka);
    const cart = [
      { kind: 'item', id: 'daka-001', qty: 1 }, // 美式咖啡（大）
      { kind: 'item', id: 'daka-076', qty: 1 }, // 塔香火腿起司蛋 (promoTag: hotpress)
    ];

    const morning = core.promosFor(daka.promotions, cart, (id) => items[id], new Date('2026-12-24T09:30:00+08:00'));
    expect(morning.map((x) => [x.promo.id, x.count])).toEqual([
      ['am-toast', 1],
      ['am-tea', 1],
    ]);

    const cutoff = core.promosFor(daka.promotions, cart, (id) => items[id], new Date('2026-12-24T10:00:00+08:00'));
    expect(cutoff).toEqual([]);
  });

  it('TC-E2E-05 全流程：身分驗證 → 儲值 → 跨店拆單付款 → 取餐／取消退款／放鳥 → 撥款對帳', () => {
    // 1. 校內身分與儲值卡建立
    const stu = core.parseStudentNo('B11201116', { '01': '工業管理系' }, new Date('2026-12-24T09:00:00+08:00'));
    expect(stu.err).toBeUndefined();
    expect(core.validTwId('A123456789')).toBe(true);
    expect(core.allowedMethods('member')).toEqual(['wallet', 'linepay']);

    const wallet = core.createWallet({ id: 'B11201116', type: 'member' }, 0);
    expect(core.applyTopup(wallet, { txId: 'TOP-1', amount: 1000, status: 'SUCCESS', at: '09:00' })).toEqual({
      applied: true,
      balance: 1000,
    });

    // 2. 跨三店購物車依店拆單並付款
    const daka = storeById('daka');
    const dakaItems = itemMapOf(daka);
    const dakaTotal =
      core.linePrice({ kind: 'item', id: 'daka-001', qty: 1 }, (id) => dakaItems[id], 'campus') +
      core.linePrice({ kind: 'item', id: 'daka-076', qty: 1 }, (id) => dakaItems[id], 'campus'); // 77 + 86 = 163

    const grouped = core.splitByStore([
      { store: 'thai', id: 'thai-001', qty: 2, total: 350 },
      { store: 'mala', id: 'mala-001', qty: 1, total: 90 },
      { store: 'daka', id: 'daka-001', qty: 1, total: dakaTotal },
    ]);
    expect(Object.keys(grouped)).toEqual(['thai', 'mala', 'daka']);

    expect(core.pay(wallet, { txId: 'PAY-THAI', amount: 350, at: '09:15' })).toEqual({ ok: true, balance: 650 });
    expect(core.pay(wallet, { txId: 'PAY-MALA', amount: 90, at: '09:15' })).toEqual({ ok: true, balance: 560 });

    // DAKA 這筆用 LINE Pay 付款（步驟 1～5）
    expect(core.allowedMethods('member')).toContain('linepay');
    const balanceBeforeLinePay = wallet.balance;
    expect(balanceBeforeLinePay).toBe(560);

    expect(core.decidePayment({ status: 'SUCCESS', verified: true }, 2)).toEqual({
      payment: 'PAID',
      order: 'CREATED',
      releaseSlot: false,
    });
    expect(wallet.balance).toBe(balanceBeforeLinePay);
    expect(wallet.tx.some((t) => String(t.txId).includes('DAKA') || t.amount === -dakaTotal)).toBe(false);
    expect(wallet.tx.map((t) => t.txId)).toEqual(['PAY-MALA', 'PAY-THAI', 'TOP-1']);

    const linePayFailed = core.decidePayment({ status: 'FAILED', verified: true }, 1);
    expect(linePayFailed.order).toBe('NOT_CREATED');
    expect(linePayFailed.releaseSlot).toBe(true);

    // 3. 訂單處理：thai 取餐完成、mala 取消並退款、daka 放鳥
    const thaiOrd = {
      no: 'T001',
      token: 'qr-t001',
      store: 'thai',
      slot: core.toMin('11:40'),
      status: 'SUBMITTED',
      total: 350,
      payment: { method: 'wallet', status: 'PAID' },
    };
    const thaiReady = core.transition(
      core.transition(thaiOrd, 'ACCEPTED', { actor: 'vendor', at: '11:20' }).order,
      'READY',
      { actor: 'vendor', at: '11:38' },
    ).order;
    expect(core.verifyPickup([thaiReady], 'thai', 'NTUSTEATS:qr-t001').ok).toBe(true);
    const thaiDone = core.transition(thaiReady, 'PICKED_UP', { actor: 'vendor', at: '11:42' }).order;

    const malaOrd = {
      no: 'M001',
      token: 'qr-m001',
      store: 'mala',
      slot: core.toMin('11:40'),
      status: 'SUBMITTED',
      total: 90,
      payment: { method: 'wallet', status: 'PAID' },
    };
    const malaCancel = core.transition(malaOrd, 'CANCELLED', { actor: 'student', at: '09:20' });
    expect(malaCancel.refund).toEqual({ method: 'wallet', amount: 90, ref: 'M001' });
    expect(core.refund(wallet, { txId: 'REF-MALA', amount: 90, at: '09:20' })).toEqual({ ok: true, balance: 650 });

    const dakaReady = {
      no: 'D001',
      token: 'qr-d001',
      store: 'daka',
      slot: core.toMin('09:30'),
      status: 'READY',
      total: dakaTotal,
      payment: { method: 'linepay', status: 'PAID' },
    };
    expect(core.isNoShowDue(dakaReady, core.toMin('10:15'))).toBe(true);
    const dakaNoShow = core.transition(dakaReady, 'NO_SHOW', { actor: 'system', at: '10:15' }).order;

    const susp = core.evaluateSuspension([new Date('2026-12-24T10:15:00+08:00')], new Date('2026-12-24T10:15:00+08:00'));
    expect(core.canOrder(susp, new Date('2026-12-24T10:20:00+08:00'))).toBe(true);

    // 4. 學校撥款與校園儲值卡對帳
    const settled = core.runSettlement([thaiDone, malaCancel.order, dakaNoShow], ['thai', 'mala', 'daka'], {
      date: '2026-12-24',
    });
    expect(settled.settlements).toEqual([
      { id: 'P20261224-001', store: 'thai', gross: 350, fee: 0, net: 350, orders: ['T001'] },
      { id: 'P20261224-002', store: 'daka', gross: dakaTotal, fee: 0, net: dakaTotal, orders: ['D001'] },
    ]);

    const ledger = [
      { type: 'TOPUP', amt: 1000 },
      { type: 'PAY', amt: 350, method: 'wallet' },
      { type: 'PAY', amt: 90, method: 'wallet' },
      { type: 'PAY', amt: dakaTotal, method: 'linepay' },
      { type: 'REFUND', amt: 90, method: 'wallet' },
    ];
    expect(core.reconcile(ledger, wallet.balance)).toEqual({ expected: 650, actual: 650, ok: true });
  });
});

