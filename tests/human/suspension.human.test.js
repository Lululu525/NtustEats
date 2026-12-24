// HUMAN-WRITTEN：陳庭瑜
// 對應需求：FR-21（suspension.js）

import {it, expect} from 'vitest';
import {evaluateSuspension, canOrder} from '../../src/core/suspension.js';

const day = n => new Date(Date.UTC(2026,0,1+n));
const evaluate = days => evaluateSuspension(days.map(day),day(200));

it('TC-21-B01 FR-21 沒有未取餐紀錄可正常訂餐', () => {
  expect(evaluate([])).toEqual({suspendedUntil:null,permanent:false,total:0});
  expect(canOrder(evaluate([]),day(0))).toBe(true);
});
it('TC-21-B02 FR-21 未排序紀錄相隔 29 天，第二次起停權 14 天', () => {
  const status = evaluateSuspension([day(29),day(0)],day(29));
  expect(status.suspendedUntil).toEqual(day(43));
  expect(canOrder(status,new Date(day(43).getTime()-1))).toBe(false);
  expect(canOrder(status,day(43))).toBe(true);
});
it('TC-21-B03 FR-21 剛好相隔 30 天不併計', () => {
  expect(evaluate([0,30]).suspendedUntil).toBeNull();
});
it('TC-21-B04 FR-21 已觸發停權的兩筆紀錄不重複計算', () => {
  expect(evaluate([0,1,20]).suspendedUntil).toEqual(day(15));
  expect(evaluate([0,1,20,21]).suspendedUntil).toEqual(day(35));
});
it('TC-21-B05 FR-21 分散的第六次未取餐仍會永久停權', () => {
  const five = [0,31,62,93,124];
  expect(canOrder(evaluate(five),day(200))).toBe(true);
  const six = evaluate([...five,155]);
  expect(six).toEqual({total:6,permanent:true,suspendedUntil:null});
  expect(canOrder(six,day(500))).toBe(false);
});
