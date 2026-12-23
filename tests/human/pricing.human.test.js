// HUMAN-WRITTEN：陳庭瑜
// 對應需求：FR-07、FR-08、FR-11（pricing.js）

import {it, expect} from 'vitest';
import {linePrice, validateBowl, canAttach, removeLine, splitByStore} from '../../src/core/pricing.js';

const menu = {rice:{campus:60,off:75},egg:{campus:10,off:15}};
const itemOf = id => menu[id];
const meal = {store:'A',kind:'item',id:'rice',addons:['egg'],qty:2};
const bowl = {broth:'辣湯',usePick4:true,pick4:['a','b','c','d']};

it('TC-07-B01 FR-07 主餐與加購依身分計價後乘份數', () => {
  expect(linePrice(meal,itemOf,'campus')).toBe(140);
  expect(linePrice(meal,itemOf,'off')).toBe(180);
});
it('TC-07-B02 FR-07 加購必須屬於主餐指定群組', () => {
  const store = {addonGroups:{side:{items:[{id:'egg'}]},drink:{items:[{id:'tea'}]}}};
  const main = {addonGroup:'side'};
  expect(canAttach('egg',main,store)).toBe(true);
  expect(canAttach('tea',main,store)).toBe(false);
  expect(canAttach('egg',{},store)).toBe(false);
});
it('TC-07-B03 FR-07 刪除主餐連同加購，保留其他行', () => {
  const plain = {...meal,addons:[]};
  expect(removeLine([meal,plain],0)).toEqual([plain]);
});
it.each([
  ['B01',{},'BROTH_REQUIRED'],
  ['B02',{broth:'辣湯',extras:{egg:0}},'EMPTY_BOWL'],
  ['B03',{...bowl,pick4:['a','b','c']},'PICK4_NEEDS_EXACTLY_4'],
  ['B04',{...bowl,pick4:['a','b','c','d','e']},'PICK4_NEEDS_EXACTLY_4'],
  ['B05',{...bowl,pick4:['a','b','c','a']},'PICK4_DUPLICATE']
])('TC-08-%s FR-08 組合餐驗證錯誤', (_,input,error) => {
  expect(validateBowl(input)).toEqual({ok:false,error});
});
it('TC-08-B06 FR-08 四選組合加兩顆蛋，兩碗依身分計價', () => {
  const rule = {pick4:{campus:50,off:60}};
  const line = {...bowl,kind:'bowl',extras:{egg:2},qty:2};
  expect(validateBowl(line)).toEqual({ok:true});
  expect(linePrice(line,itemOf,'campus',rule)).toBe(140);
  expect(linePrice(line,itemOf,'off',rule)).toBe(180);
});
it('TC-08-B07 FR-08 不選套餐也可單點配料', () => {
  expect(validateBowl({broth:'清湯',extras:{egg:1}})).toEqual({ok:true});
});
it('TC-11-B01 FR-11 跨店拆單保留各店原本順序', () => {
  const other = {...meal,store:'B'};
  const last = {...meal,qty:1};
  expect(splitByStore([meal,other,last])).toEqual({A:[meal,last],B:[other]});
});
