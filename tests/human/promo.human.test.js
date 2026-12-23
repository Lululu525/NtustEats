// HUMAN-WRITTEN：陳庭瑜
// 對應需求：FR-09（promo.js）

import {it, expect} from 'vitest';
import {promosFor} from '../../src/core/promo.js';

const rice = {before:'12:00',triggerMatch:['雞飯']};
const tea = {before:'12:30',triggerPromoTag:'drink'};
const menu = {r:{name:'烤雞飯'}, t:{name:'紅茶',promoTag:'drink'}, n:{name:'湯麵'}};
const lines = [{kind:'item',id:'r',qty:3},{kind:'item',id:'t',qty:2}];
const offers = (h,m,cart=lines) => promosFor([rice,tea],cart,id=>menu[id],new Date(2026,0,1,h,m));

it('TC-09-B01 FR-09 多份餐點可同享兩種優惠，每種限一份', () => {
  expect(offers(11,59,[...lines,...lines])).toEqual([{promo:rice,count:1},{promo:tea,count:1}]);
});
it('TC-09-B02 FR-09 到達各自截止分鐘即停止贈送', () => {
  expect(offers(12,0)).toEqual([{promo:tea,count:1}]);
  expect(offers(12,30)).toEqual([]);
});
it('TC-09-B03 FR-09 組合餐、零份及不符條件的商品不觸發優惠', () => {
  expect(offers(11,0,[{kind:'bowl',id:'r',qty:1},{kind:'item',id:'n',qty:1},
    {kind:'item',id:'t',qty:0}])).toEqual([]);
});
