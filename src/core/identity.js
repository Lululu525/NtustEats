// 學號與身分證字號檢查（CR-02；SRS v1.1 FR-01 仍寫校園 SSO，待依 CR-02 更新）
// 由 prototype/src/app.html 的 acadYear()／parseStudentNo()／validTwId() 抽出。

export const LEVEL = { B: '大學部', M: '碩士班', D: '博士班' };

/** 民國學年度：8 月 1 日起算新學年 */
export function acadYear(d) {
  const y = d.getFullYear() - 1911;
  return d.getMonth() >= 7 ? y : y - 1;
}

/**
 * 學號：學制碼 1 碼 + 入學學年度 3 碼 + 系所代碼 2 碼 + 流水號 3 碼，例如 B11201116。
 * @param {string} no
 * @param {Record<string,string>} depts 系所代碼表
 * @param {Date} today
 */
export function parseStudentNo(no, depts, today) {
  if (!/^[A-Z]\d{8}$/.test(no)) return { err: 'FORMAT' };
  const level = no[0];
  if (!LEVEL[level]) return { err: 'LEVEL' };
  const entry = parseInt(no.slice(1, 4), 10);
  const code = no.slice(4, 6);
  if (!depts[code]) return { err: 'DEPT' };
  const grade = acadYear(today) - entry + 1;
  return { level, entry, code, dept: depts[code], grade };
}

/** 中華民國身分證字號檢查碼 */
export function validTwId(id) {
  if (!/^[A-Z]\d{9}$/.test(id)) return false;
  const L = 'ABCDEFGHJKLMNPQRSTUVXYWZIO'.indexOf(id[0]) + 10;
  const d = [Math.floor(L / 10), L % 10, ...id.slice(1).split('').map(Number)];
  const w = [1, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1];
  return d.reduce((a, x, i) => a + x * w[i], 0) % 10 === 0;
}
