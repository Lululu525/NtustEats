// AGENT-WRITTEN（Claude Opus 5.5，Claude Code）。依期末規則：agent 起草的測試一律算 agent-written，即使人有修改。
// 對應 STS：TC-01-xx／TC-02-xx（價格身分）、TC-07-xx（FR-07）、TC-08-xx（FR-08）、TC-11-xx（FR-11）
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { priceOf, linePrice, splitByStore, validateBowl, canAttach, removeLine } from '../../src/core/pricing.js';

const menu = JSON.parse(readFileSync(new URL('../../data/menu.json', import.meta.url), 'utf8'));
const store = (id) => menu.stores.find((s) => s.id === id);
const items = {};
for (const s of menu.stores) {
  for (const c of s.categories) for (const it of c.items) items[it.id] = it;
  for (const g of Object.values(s.addonGroups || {})) for (const it of g.items) items[it.id] = it;
}
const itemOf = (id) => items[id];
const thai = store('thai');
const bento = items['thai-001']; // 打拋豬肉飯便當
const soup = 'thai-a01'; // 精緻小碗酸辣湯

describe('FR-01／FR-02 價格身分', () => {
  it('TC-01-01 校內師生以校內價計', () => {
    expect(priceOf({ campus: 90, off: 100 }, 'campus')).toBe(90);
  });
  it('TC-02-01 校外人士以校外價計', () => {
    expect(priceOf({ campus: 90, off: 100 }, 'off')).toBe(100);
  });
  it('TC-02-02 菜單上每個品項都有校內價與校外價，且校外價不低於校內價', () => {
    const bad = Object.values(items).filter((it) => typeof it.campus === 'number' && typeof it.off === 'number' && it.off < it.campus);
    expect(bad).toEqual([]);
  });
});

describe('FR-07 加購', () => {
  it('TC-07-01 小碗酸辣湯可加在泰刻便當', () => {
    expect(canAttach(soup, bento, thai)).toBe(true);
  });
  it('TC-07-02 沒有加購群組的主品項不能加購', () => {
    const noGroup = thai.categories.flatMap((c) => c.items).find((it) => !it.addonGroup);
    expect(canAttach(soup, noGroup, thai)).toBe(false);
    expect(canAttach(soup, undefined, thai)).toBe(false);
  });
  it('TC-07-03 不屬於該群組的加購品不能加', () => {
    expect(canAttach('ramen-a01', bento, thai)).toBe(false);
    expect(canAttach(soup, { addonGroup: 'nope' }, thai)).toBe(false);
    expect(canAttach(soup, bento, { })).toBe(false);
  });
  it('TC-07-04 加購金額算進主品項，數量一起乘', () => {
    const line = { kind: 'item', id: 'thai-001', qty: 2, addons: [soup] };
    expect(linePrice(line, itemOf, 'campus')).toBe((bento.campus + 50) * 2);
    expect(linePrice(line, itemOf, 'off')).toBe((bento.off + 50) * 2);
  });
  it('TC-07-05 移除主品項時加購一併移除', () => {
    const lines = [
      { kind: 'item', id: 'thai-001', qty: 1, addons: [soup] },
      { kind: 'item', id: 'thai-007', qty: 1 },
    ];
    const after = removeLine(lines, 0);
    expect(after).toHaveLength(1);
    expect(after.flatMap((l) => l.addons || [])).not.toContain(soup);
    expect(after[0].id).toBe('thai-007');
  });
});

describe('FR-08 組合麻辣燙', () => {
  const rule = store('mala').builder;
  it('TC-08-01 沒選湯底不能加入', () => {
    expect(validateBowl({ broth: null, usePick4: true, pick4: ['a', 'b', 'c', 'd'] })).toEqual({ ok: false, error: 'BROTH_REQUIRED' });
  });
  it('TC-08-02 火鍋料任選 4 個：3 樣與 5 樣都不行，剛好 4 樣才行', () => {
    expect(validateBowl({ broth: '麻辣', usePick4: true, pick4: ['a', 'b', 'c'] }).error).toBe('PICK4_NEEDS_EXACTLY_4');
    expect(validateBowl({ broth: '麻辣', usePick4: true, pick4: ['a', 'b', 'c', 'd', 'e'] }).error).toBe('PICK4_NEEDS_EXACTLY_4');
    expect(validateBowl({ broth: '麻辣', usePick4: true, pick4: ['a', 'b', 'c', 'd'] })).toEqual({ ok: true });
  });
  it('TC-08-03 同一樣火鍋料不能重複選', () => {
    expect(validateBowl({ broth: '麻辣', usePick4: true, pick4: ['a', 'a', 'b', 'c'] }).error).toBe('PICK4_DUPLICATE');
  });
  it('TC-08-04 不用任選 4 個時，至少要點一樣單點', () => {
    expect(validateBowl({ broth: '柴魚', usePick4: false, pick4: [], extras: {} }).error).toBe('EMPTY_BOWL');
    expect(validateBowl({ broth: '柴魚', usePick4: false, pick4: [], extras: { x: 0 } }).error).toBe('EMPTY_BOWL');
    expect(validateBowl({ broth: '柴魚', usePick4: false, extras: { x: 1 } })).toEqual({ ok: true });
  });
  it('TC-08-05 任選 4 個以一組計價（校內 25／校外 30），單點另計', () => {
    const extraId = store('mala').categories.flatMap((c) => c.items)[0].id;
    const ex = items[extraId];
    const line = { kind: 'bowl', qty: 1, pick4: ['a', 'b', 'c', 'd'], extras: { [extraId]: 2 } };
    expect(rule.pick4.campus).toBe(25);
    expect(rule.pick4.off).toBe(30);
    expect(linePrice(line, itemOf, 'campus', rule)).toBe(25 + ex.campus * 2);
    expect(linePrice(line, itemOf, 'off', rule)).toBe(30 + ex.off * 2);
    expect(linePrice({ ...line, qty: 3 }, itemOf, 'campus', rule)).toBe((25 + ex.campus * 2) * 3);
  });
  it('TC-08-06 不足 4 樣時不收任選 4 個的錢', () => {
    expect(linePrice({ kind: 'bowl', qty: 1, pick4: ['a', 'b'] }, itemOf, 'campus', rule)).toBe(0);
    expect(linePrice({ kind: 'bowl', qty: 1 }, itemOf, 'campus', rule)).toBe(0);
  });
});

describe('FR-11 跨店拆單', () => {
  it('TC-11-01 依店家拆成多筆，各店明細不混在一起', () => {
    const lines = [
      { store: 'thai', id: 'thai-001' },
      { store: 'mala', id: 'x' },
      { store: 'thai', id: 'thai-007' },
      { store: 'daosui', id: 'y' },
    ];
    const g = splitByStore(lines);
    expect(Object.keys(g)).toEqual(['thai', 'mala', 'daosui']);
    expect(g.thai.map((l) => l.id)).toEqual(['thai-001', 'thai-007']);
    expect(g.mala).toHaveLength(1);
  });
  it('TC-11-02 空購物車沒有訂單', () => {
    expect(splitByStore([])).toEqual({});
  });
});
