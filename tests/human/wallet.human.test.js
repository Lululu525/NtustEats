// HUMAN-WRITTEN：陳庭瑜
// 對應需求：FR-24～FR-28、FR-30（wallet.js）

import {it, expect} from 'vitest';
import {createWallet, applyTopup, pay, refund, returnBalance} from '../../src/core/wallet.js';

const wallet = () => createWallet({type:'member',id:'s1'},100);
const tx = {txId:'p1',amount:100,at:1};
const permanent = {permanent:true};

it('TC-24-B01 FR-24 校外訪客不可開卡，會員新卡預設為零', () => {
  expect(() => createWallet({type:'guest'})).toThrow(/校內/);
  expect(createWallet({type:'member',id:'s1'})).toMatchObject({owner:'s1',balance:0,tx:[]});
});
it('TC-28-B01 FR-24 FR-28 失敗後重試成功只入帳一次', () => {
  const w = wallet();
  const success = {...tx,status:'SUCCESS'};
  expect(applyTopup(w,{...tx,status:'FAILED'}).applied).toBe(false);
  expect(w.tx).toEqual([]);
  expect(applyTopup(w,success)).toEqual({applied:true,balance:200});
  expect(applyTopup(w,success)).toEqual({applied:false,status:'DUPLICATE'});
  expect(w.balance).toBe(200);
  expect(w.tx).toHaveLength(1);
});
it('TC-24-B02 FR-24 零元與負數不能儲值', () => {
  const w = wallet();
  for (const amount of [0,-1])
    expect(() => applyTopup(w,{...tx,amount,status:'SUCCESS'})).toThrow(/大於/);
  expect(w.balance).toBe(100);
});
it('TC-26-B01 FR-26 FR-27 少一元時顯示差額，不產生交易', () => {
  const w = wallet();
  expect(pay(w,{...tx,amount:101})).toEqual({ok:false,reason:'INSUFFICIENT',balance:100,shortBy:1});
  expect(w.tx).toEqual([]);
});
it('TC-25-B01 FR-25 FR-26 全額付款再退款，明細由新到舊，重送不改餘額', () => {
  const w = wallet();
  const credit = {...tx,txId:'r1',at:2};
  expect(pay(w,tx)).toEqual({ok:true,balance:0});
  expect(pay(w,tx).reason).toBe('DUPLICATE');
  expect(refund(w,credit)).toEqual({ok:true,balance:100});
  expect(refund(w,credit).reason).toBe('DUPLICATE');
  expect(w.balance).toBe(100);
  expect(w.tx).toEqual([{...credit,type:'REFUND',after:100},{...tx,type:'PAY',amount:-100,after:0}]);
});
it('TC-30-B01 FR-30 非永久停權或金額超出範圍不能退餘額', () => {
  const w = wallet();
  expect(returnBalance(w,tx,{permanent:false}).reason).toBe('NOT_PERMANENTLY_SUSPENDED');
  for (const amount of [0,-1,101])
    expect(returnBalance(w,{...tx,amount},permanent).reason).toBe('INVALID_AMOUNT');
  expect(w.balance).toBe(100);
  expect(w.tx).toEqual([]);
});
it('TC-30-B02 FR-30 永久停權可退全部餘額，同一申請只處理一次', () => {
  const w = wallet();
  expect(returnBalance(w,tx,permanent)).toEqual({ok:true,balance:0});
  expect(returnBalance(w,tx,permanent).reason).toBe('DUPLICATE');
  expect(w.tx).toEqual([{...tx,type:'RETURN',amount:-100,after:0}]);
});
