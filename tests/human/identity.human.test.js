// HUMAN-WRITTEN：陳庭瑜
// 對應需求：CR-02（identity.js）

import { it, expect } from 'vitest';
import { acadYear, parseStudentNo, validTwId } from '../../src/core/identity.js';

const depts = { '01': '測試系' };
const august = new Date(2025, 7, 1);
it('TC-02-B01 CR-02 八月一日切換學年度與年級', () => {
  const july = new Date(2025, 6, 31);
  expect(acadYear(july)).toBe(113);
  expect(acadYear(august)).toBe(114);
  expect(parseStudentNo('B11201001', depts, july).grade).toBe(2);
  expect(parseStudentNo('B11201001', depts, august)).toEqual({
    level: 'B', entry: 112, code: '01', dept: '測試系', grade: 3
  });
});
it.each(['M', 'D'])('TC-02-B02-%s CR-02 研究所新生保留系碼前導零', level => {
  expect(parseStudentNo(level + '11401001', depts, august)).toMatchObject({ level, code: '01', grade: 1 });
});
it.each([
  ['B1120100', 'FORMAT'], ['b11201001', 'FORMAT'],
  ['X11201001', 'LEVEL'], ['B11299001', 'DEPT']
])('TC-02-B03-%s CR-02 學號錯誤原因為 %s', (no, err) => {
  expect(parseStudentNo(no, depts, august)).toEqual({ err });
});
it('TC-02-B04 CR-02 身分證格式與末碼檢查', () => {
  expect(validTwId('A123456789')).toBe(true);
  expect(validTwId('A123456788')).toBe(false);
  expect(validTwId('A12345678')).toBe(false);
  expect(validTwId('a123456789')).toBe(false);
});
