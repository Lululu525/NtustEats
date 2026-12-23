//測試者：劉佩諭
import { it, expect } from 'vitest';
import { isNoShowDue } from '../../src/core/order.js';

it('TC-20-H01 FR-20 尚未超過放鳥時間', () => {
  const order = {
  status: 'READY',
  slot: 730
};
const result = isNoShowDue(order, 750);
expect(result).toBe(false);
});


it('TC-20-H02 FR-20 已經超過放鳥寬限時間，餐點為 READY', () => {
  const order = {
  status: 'READY',
  slot: 730
};
const result = isNoShowDue(order, 780);
expect(result).toBe(true);
});


it('TC-20-H03 FR-20 已經超過寬限時間，但餐點尚未 READY', () => {
  const order = {
  status: 'ACCEPTED',
  slot: 730
};
const result = isNoShowDue(order, 790);
expect(result).toBe(false);
});