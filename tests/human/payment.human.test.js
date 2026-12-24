// HUMAN-WRITTEN：陳庭瑜
// 對應需求：FR-14、FR-29、CR-06（payment.js）

import { it, expect } from 'vitest';
import { decidePayment, allowedMethods } from '../../src/core/payment.js';

const paid = { status: 'SUCCESS', verified: true };
it.each([
  ['01', paid, 5, 'PAID', 'CREATED', false],
  ['02', paid, 6, 'REFUND_REQUIRED', 'NOT_CREATED', true],
  ['03', { status: 'SUCCESS', verified: false }, 1, 'FAILED', 'NOT_CREATED', true],
  ['04', { status: 'SUCCESS' }, 1, 'FAILED', 'NOT_CREATED', true],
  ['05', { status: 'FAILED' }, 2, 'FAILED', 'NOT_CREATED', true],
  ['06', { status: 'CANCELLED' }, 2, 'CANCELLED', 'NOT_CREATED', true],
  ['07', null, 4, 'CONFIRMING', 'HOLD', false],
  ['08', null, 5, 'PENDING_REVIEW', 'NOT_CREATED', true],
])('TC-29-B%s FR-14 FR-29 付款結果 %j 經過 %i 分鐘應為 %s',
  (_, result, elapsed, payment, order, releaseSlot) => {
    expect(decidePayment(result, elapsed)).toEqual({ payment, order, releaseSlot });
  });

it('TC-06-B01 CR-06 校內會員可用兩種方式，校外只能用 LINE Pay', () => {
  expect(allowedMethods('member').sort()).toEqual(['linepay', 'wallet']);
  expect(allowedMethods('guest')).toEqual(['linepay']);
});
