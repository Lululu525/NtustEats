// AGENT-WRITTEN（Claude Opus 5.5，Claude Code）。依期末規則：agent 起草的測試一律算 agent-written，即使人有修改。
// 對應 STS：TC-09-xx（FR-09，SRS v1.1 團隊修訂版：兩種優惠可同享、每種每筆限一份）
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { promosFor } from '../../src/core/promo.js';

const menu = JSON.parse(readFileSync(new URL('../../data/menu.json', import.meta.url), 'utf8'));
const daka = menu.stores.find((s) => s.id === 'daka');
const items = {};
for (const c of daka.categories) for (const it of c.items) items[it.id] = it;
const itemOf = (id) => items[id];
const find = (pred) => Object.values(items).find(pred).id;
const americano = find((it) => it.name.includes('美式咖啡'));
const milkTea = find((it) => it.name.includes('鮮奶茶'));
const hotpress = find((it) => it.promoTag === 'hotpress');
const other = find((it) => !it.name.includes('美式咖啡') && !it.name.includes('鮮奶茶') && it.promoTag !== 'hotpress');
const at = (hhmmss) => {
  const [h, m, s] = hhmmss.split(':').map(Number);
  return new Date(2026, 11, 21, h, m, s || 0);
};
const line = (id, qty = 1) => ({ kind: 'item', id, qty });
const ids = (r) => r.map((x) => x.promo.id).sort();

describe('FR-09 DAKA 早上優惠', () => {
  it('TC-09-01 09:59 買美式送厚片一份', () => {
    const r = promosFor(daka.promotions, [line(americano)], itemOf, at('09:59'));
    expect(ids(r)).toEqual(['am-toast']);
    expect(r[0].count).toBe(1);
  });
  it('TC-09-02 10:00:00 整（含）起不送', () => {
    expect(promosFor(daka.promotions, [line(americano)], itemOf, at('10:00:00'))).toEqual([]);
    expect(promosFor(daka.promotions, [line(hotpress)], itemOf, at('10:00:30'))).toEqual([]);
  });
  it('TC-09-03 09:59:59 仍適用', () => {
    expect(ids(promosFor(daka.promotions, [line(milkTea)], itemOf, at('09:59:59')))).toEqual(['am-toast']);
  });
  it('TC-09-04 買熱壓土司送烏瓦紅茶', () => {
    expect(ids(promosFor(daka.promotions, [line(hotpress)], itemOf, at('08:00')))).toEqual(['am-tea']);
  });
  it('TC-09-05 兩種優惠可同享，各送一份', () => {
    const r = promosFor(daka.promotions, [line(americano), line(hotpress)], itemOf, at('08:00'));
    expect(ids(r)).toEqual(['am-tea', 'am-toast']);
    expect(r.every((x) => x.count === 1)).toBe(true);
  });
  it('TC-09-06 同一種優惠每筆訂單限贈一份：買 3 杯美式＋1 杯鮮奶茶仍只送 1 份厚片', () => {
    const r = promosFor(daka.promotions, [line(americano, 3), line(milkTea)], itemOf, at('08:00'));
    expect(r).toHaveLength(1);
    expect(r[0].count).toBe(1);
  });
  it('TC-09-07 熱壓土司買 2 份也只送 1 杯紅茶', () => {
    const r = promosFor(daka.promotions, [line(hotpress, 2)], itemOf, at('08:00'));
    expect(r[0].count).toBe(1);
  });
  it('TC-09-08 買其他品項不送；沒有促銷設定的店回傳空陣列', () => {
    expect(promosFor(daka.promotions, [line(other)], itemOf, at('08:00'))).toEqual([]);
    expect(promosFor(undefined, [line(americano)], itemOf, at('08:00'))).toEqual([]);
    expect(promosFor(daka.promotions, [{ kind: 'bowl', qty: 1 }], itemOf, at('08:00'))).toEqual([]);
  });
});
