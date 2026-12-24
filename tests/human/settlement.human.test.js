// HUMAN-WRITTEN：陳庭瑜
// 對應需求：CR-10（settlement.js）

import { it, expect } from 'vitest';
import { fundsOf, runSettlement, reconcile } from '../../src/core/settlement.js';

const sale = { no: 'A001', store: 'A', status: 'PICKED_UP', total: 90, payment: { status: 'PAID' } };
const missed = { ...sale, no: 'A002', status: 'NO_SHOW', total: 60 };
const other = { ...sale, no: 'B001', store: 'B', total: 80 };
const date = '2026-12-24';

it('TC-10-B01 CR-10 分開計算保管與待撥金額，排除他店、退款、無付款紀錄及已撥款訂單', () => {
  const holding = ['SUBMITTED', 'ACCEPTED', 'READY'].map((status, i) =>
    ({ ...sale, no: 'H00' + i, status }));
  const orders = [...holding, sale, missed, other, { ...sale, refunded: true },
    { ...sale, payment: null }, { ...sale, settledId: 'previous' }];
  expect(fundsOf(orders, 'A')).toEqual({ holding, ready: [sale, missed], holdAmt: 270, readyAmt: 150 });
});

it('TC-10-B02 CR-10 按店加總後四捨五入手續費，空店不占序號', () => {
  const orders = [sale, missed, other];
  const before = structuredClone(orders);
  const result = runSettlement(orders, ['A','C','B'], { date, feeRate: 0.03, startSeq: 9 });
  expect(result.settlements).toEqual([
    { id: 'P20261224-009', store: 'A', gross: 150, fee: 5, net: 145, orders: ['A001','A002'] },
    { id: 'P20261224-010', store: 'B', gross: 80, fee: 2, net: 78, orders: ['B001'] }
  ]);
  expect(result.orders.map(o => o.settledId)).toEqual(['P20261224-009','P20261224-009','P20261224-010']);
  expect(orders).toEqual(before);
});

it('TC-10-B03 CR-10 重跑不重複撥款，未指定的店家不受影響', () => {
  const first = runSettlement([sale, other], ['A'], { date });
  expect(first.settlements[0]).toMatchObject({ id: 'P20261224-001', fee: 0, net: 90 });
  expect(first.orders[1]).toEqual(other);
  expect(runSettlement(first.orders, ['A'], { date }).settlements).toEqual([]);
});

it.each([[220,true],[219,false]])('TC-10-B04-%i CR-10 校園帳戶對帳排除 LINE Pay', (actual, ok) => {
  const ledger = [
    { type: 'TOPUP', amt: 300 }, { type: 'PAY', method: 'wallet', amt: 100 },
    { type: 'REFUND', method: 'wallet', amt: 20 }, { type: 'PAY', method: 'linepay', amt: 90 },
    { type: 'REFUND', method: 'linepay', amt: 15 }
  ];
  expect(reconcile(ledger, actual)).toEqual({ expected: 220, actual, ok });
});
