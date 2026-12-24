// HUMAN-WRITTEN：陳庭瑜
// 對應需求：FR-15、FR-16、FR-18～FR-20（order.js）

import {it, expect} from 'vitest';
import {transition, verifyPickup, isNoShowDue} from '../../src/core/order.js';

const paid = {no:'A123', token:'abc', store:'A', slot:720, status:'SUBMITTED',
  total:95, payment:{method:'WALLET', status:'PAID'}};
const ready = {...paid, status:'READY'};
const vendor = {actor:'vendor', at:710};

it('TC-15-B01 FR-15 接單、備妥、交餐依序留下紀錄', () => {
  const accepted = transition(paid, 'ACCEPTED', vendor).order;
  const prepared = transition(accepted, 'READY', {...vendor, at:720}).order;
  const result = transition(prepared, 'PICKED_UP', {...vendor, at:725});
  expect(result.order.status).toBe('PICKED_UP');
  expect(result.order.history).toEqual([
    {s:'ACCEPTED', at:710, by:'vendor'}, {s:'READY', at:720, by:'vendor'},
    {s:'PICKED_UP', at:725, by:'vendor'}
  ]);
  expect(result.refund).toBeUndefined();
  expect(accepted.history).toHaveLength(1);
});
it('TC-15-B02 FR-15 學生不能接單，店家不能跳過接單', () => {
  expect(() => transition(paid,'ACCEPTED',{actor:'student'})).toThrow(/不能/);
  expect(() => transition(paid,'READY',vendor)).toThrow(/不允許/);
});
it('TC-16-B01 FR-16 拒單須有原因，已付款須原路退款', () => {
  expect(() => transition(paid,'REJECTED',vendor)).toThrow(/原因/);
  const r = transition(paid,'REJECTED',{...vendor, reason:'SOLD_OUT'});
  expect(r.order).toMatchObject({status:'REJECTED',rejectReason:'SOLD_OUT',refunded:true});
  expect(r.refund).toEqual({method:'WALLET',amount:95,ref:'A123'});
});
it('TC-19-B01 FR-19 學生取消訂單時只退已付且未退的款項', () => {
  const cancel = o => transition(o,'CANCELLED',{actor:'student'});
  expect(cancel(paid).refund).toEqual({method:'WALLET',amount:95,ref:'A123'});
  expect(cancel({...paid,refunded:true}).refund).toBeUndefined();
  expect(cancel({...paid,payment:null}).refund).toBeUndefined();
  expect(() => cancel(ready)).toThrow(/不允許/);
});
it('TC-18-B01 FR-18 訂單號碼忽略大小寫及首尾空白，掃碼也可核銷', () => {
  for (const code of [' a123 ', 'NTUSTEATS:abc'])
    expect(verifyPickup([ready],'A',code)).toEqual({ok:true,order:ready});
});
it.each([
  ['B02','A12',{},'INVALID_CODE'],
  ['B03','A999',{},'NOT_FOUND'],
  ['B04','NTUSTEATS:abc',{store:'B'},'OTHER_STORE'],
  ['B05','A123',{status:'PICKED_UP'},'ALREADY_PICKED_UP'],
  ['B06','A123',{status:'ACCEPTED'},'NOT_READY'],
  ['B07','A123',{payment:{status:'PENDING'}},'NOT_PAID']
])('TC-18-%s FR-18 核銷失敗時回報對應原因', (_,code,changes,reason) => {
  expect(verifyPickup([{...ready,...changes}],'A',code)).toMatchObject({ok:false,reason});
});
it('TC-20-B01 FR-20 超過寬限期才算未取餐，店家可更正', () => {
  expect(isNoShowDue(ready,760)).toBe(false);
  expect(isNoShowDue(ready,761)).toBe(true);
  expect(isNoShowDue(paid,761)).toBe(false);
  const missed = transition(ready,'NO_SHOW',{actor:'system',at:761}).order;
  expect(transition(missed,'READY',{...vendor,at:762}).order.status).toBe('READY');
});
