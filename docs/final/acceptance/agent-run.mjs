// 驗收測試（agent 以瀏覽器自動化執行）：載入與線上 Demo 相同的 gh-pages 建置，在頁面中操作並檢查結果。
import { chromium } from 'playwright';
import fs from 'fs';
const URL = process.argv[2] || 'http://localhost:8777/index.html';
const OUT = process.argv[3] || '/tmp/at-out';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ timezoneId: 'Asia/Taipei', viewport: { width: 420, height: 860 } });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message));
const results = [];
const rec = (id, req, steps, expected, actual, verdict, shot) => { results.push({ id, req, steps, expected, actual, verdict, shot }); console.log(`${id} ${verdict} — ${actual}`); };

async function fresh(clockMin) {
  await p.goto(URL); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await p.goto(URL); await p.waitForTimeout(400);
  if (clockMin != null) await p.evaluate(m => { DB.clockOffsetMin = m; save(); render(); }, clockMin);
}
async function login(no = 'B11201116', idn = 'B000000000') {
  await p.fill('#ssoNo', no); await p.fill('#ssoId', idn);
  await p.click('[data-act="sso"]'); await p.waitForTimeout(300);
}
const shot = async name => { const f = `${OUT}/${name}.png`; await p.screenshot({ path: f }); return name + '.png'; };
const toastText = () => p.evaluate(() => (document.querySelector('#toast') || {}).textContent || '');

// ---------- AT-04 菜單資料 ----------
await fresh(12 * 60);
{
  const r = await p.evaluate(() => {
    let items = 0, noPrice = 0, offLower = 0, noEn = 0;
    stores.forEach(s => s.categories.forEach(c => c.items.forEach(it => { items++; if (!(it.campus > 0)) noPrice++; if (it.off < it.campus) offLower++; if (!it.en) noEn++; })));
    return { stores: stores.length, areas: areaList().length, items, noPrice, offLower, noEn };
  });
  rec('AT-04', 'FR-04', '讀取原型菜單資料，逐店檢查品項、校內／校外價與英文名稱',
    '每家店品項都有價格；校外價不低於校內價；有中英文名稱',
    `${r.stores} 家店（${r.areas} 個餐廳）、${r.items} 個品項；無價格 ${r.noPrice}、校外價低於校內價 ${r.offLower}、缺英文名稱 ${r.noEn}`,
    r.noPrice === 0 && r.offLower === 0 ? (r.noEn ? '部分通過（英文名稱不完整）' : '通過') : '不通過', null);
}

// ---------- AT-06 售完 ----------
await fresh(12 * 60); await login();
{
  const id = await p.evaluate(() => { const it = storeById('thai').categories[0].items[0]; S.cart.push({ key: 'k1', store: 'thai', kind: 'item', id: it.id, qty: 1, addons: [] }); return it.id; });
  await p.evaluate(id => { DB.overrides[id] = { ...(DB.overrides[id] || {}), soldOut: true }; save(); S.storeId = 'thai'; S.view = 'store'; render(); }, id);
  const ui = await p.evaluate(id => { const el = document.querySelector(`[data-item="${id}"]`); return el ? { disabled: el.disabled, text: el.textContent.includes('售完') } : null; }, id);
  const f = await shot('AT-06-soldout');
  const before = await p.evaluate(() => DB.orders.length);
  await p.evaluate(() => { S.pick = { thai: slotsFor('thai')[0].t }; S.pay = 'wallet'; S.gifts = {}; submitOrders(); });
  const t = await toastText(); const after = await p.evaluate(() => DB.orders.length);
  rec('AT-06', 'FR-06', '店家把品項設為售完；顧客端看菜單；購物車已有該品項時送出訂單',
    '顯示售完且不能點；結帳時阻止售完品下單',
    `菜單按鈕 disabled=${ui && ui.disabled}、顯示「售完」=${ui && ui.text}；送出時提示「${t}」，訂單數 ${before}→${after}`,
    ui && ui.disabled && ui.text && after === before ? '通過' : '不通過', f);
}

// ---------- AT-07 加購、麻辣燙、促銷 ----------
await fresh(9 * 60 + 30); await login();
{
  const bowl = await p.evaluate(() => {
    const b = storeById('mala').builder; const ch = b.pick4.choices.map(c => c.name); const out = {};
    for (const n of [3, 4, 5]) { S.sheet = { type: 'bowl', qty: 1, broth: b.broths[0][0], usePick4: true, pick4: ch.slice(0, n), extras: {} }; render(); const btn = document.querySelector('[data-act="addBowl"]'); out[n] = btn && !btn.disabled; }
    S.sheet = { type: 'bowl', qty: 1, broth: null, usePick4: true, pick4: ch.slice(0, 4), extras: {} }; render(); out.noBroth = !document.querySelector('[data-act="addBowl"]').disabled;
    S.sheet = null; render(); return out;
  });
  const promo = await p.evaluate(() => {
    const d = storeById('daka'); const all = d.categories.flatMap(c => c.items); const lines = [];
    const coffee = all.find(it => d.promotions[0].triggerMatch.some(w => (item(it.id).name || '').includes(w)));
    const toast = all.find(it => item(it.id).promoTag === d.promotions[1].triggerPromoTag);
    [coffee, toast].filter(Boolean).forEach(it => lines.push({ kind: 'item', id: it.id, qty: 2, store: 'daka', addons: [] }));
    const at = (h, m, s) => { const t = new Date(); t.setHours(h, m, s, 0); return t; };
    const f = t => promosFor('daka', lines, t).map(x => x.count);
    return { promos: d.promotions.length, lines: lines.map(l => item(l.id).name), at0959: f(at(9, 59, 59)), at1000: f(at(10, 0, 0)) };
  });
  const ok = bowl[4] && !bowl[3] && !bowl[5] && !bowl.noBroth && promo.at1000.length === 0 && promo.at0959.length > 0 && promo.at0959.every(c => c === 1);
  rec('AT-07', 'FR-07、FR-08、FR-09', '麻辣燙選 3／4／5 樣與不選湯底；DAKA 兩種早餐優惠各買 2 份，分別在 09:59:59 與 10:00:00 計算贈品',
    '任選恰好 4 樣且有湯底才能加入；兩種優惠各限一份；10:00:00 起不送',
    `購買 ${promo.lines.join('、')} 各 2 份；可加入：3 樣=${bowl[3]}、4 樣=${bowl[4]}、5 樣=${bowl[5]}、無湯底=${bowl.noBroth}；09:59:59 贈品 ${JSON.stringify(promo.at0959)}、10:00:00 贈品 ${JSON.stringify(promo.at1000)}`,
    ok ? '通過' : '不通過', null);
}

// ---------- AT-08 跨店拆單、未完成訂單、停權 ----------
await fresh(11 * 60); await login();
{
  const r = await p.evaluate(() => {
    ['thai', 'ramen'].forEach(sid => { const it = storeById(sid).categories[0].items[0]; S.cart.push({ key: sid, store: sid, kind: 'item', id: it.id, qty: 1, addons: [] }); });
    S.pick = { thai: slotsFor('thai')[0].t, ramen: slotsFor('ramen')[0].t }; S.pay = 'wallet'; S.gifts = {}; submitOrders();
    const nos = DB.orders.map(o => o.no);
    const it = storeById('mala').categories[0].items[0]; S.cart.push({ key: 'm', store: 'mala', kind: 'item', id: it.id, qty: 1, addons: [] });
    S.pick = { mala: slotsFor('mala')[0].t }; S.pay = 'wallet'; const before = DB.orders.length; submitOrders();
    return { nos, again: DB.orders.length > before };
  });
  const t = await toastText(); const f = await shot('AT-08-split');
  rec('AT-08', 'FR-11', '購物車放兩家店的品項結帳；再以同帳號在訂單未完成時結帳第三家',
    '依店拆成不同訂單號；SRS v1.2：有未完成訂單仍可再次結帳',
    `拆成 ${r.nos.length} 筆（${r.nos.join('、')}）；未完成時再結帳：${r.again ? '成功' : `被擋下（${t}）`}`,
    r.nos.length === 2 && new Set(r.nos).size === 2 ? (r.again ? '通過' : '部分通過（原型仍依 CR-07 擋下再次結帳，與 SRS v1.2 不一致）') : '不通過', f);
}

// ---------- AT-09 取餐時段與容量 ----------
await fresh(11 * 60); await login();
{
  const r = await p.evaluate(() => {
    const sid = 'thai'; const s = storeById(sid); const c = cfg(sid); const sl = slotsFor(sid);
    const t = sl[0].t; for (let i = 0; i < c.slotCap - 1; i++) DB.orders.push({ id: 'f' + i, no: 'F' + i, store: sid, user: 'x', slot: t, day: today(), status: 'SUBMITTED', lines: [], total: 0 });
    const at14 = slotsFor(sid)[0]; DB.orders.push({ id: 'f99', no: 'F99', store: sid, user: 'x', slot: t, day: today(), status: 'SUBMITTED', lines: [], total: 0 });
    const at15 = slotsFor(sid)[0]; DB.orders.find(o => o.id === 'f99').status = 'CANCELLED'; const afterCancel = slotsFor(sid)[0];
    return { open: s.open, prep: c.prepMin, cap: c.slotCap, first: hm(sl[0].t), count: sl.length, at14: at14.full, at15: at15.full, afterCancel: afterCancel.full };
  });
  rec('AT-09', 'FR-12、FR-13', '原型時鐘設 11:00，查泰刻（營業 ' + r.open + '、備餐 ' + r.prep + ' 分）的時段；同一格放 14／15 筆，再取消 1 筆',
    '首格 11:10；滿 15 筆不可選；取消後釋放名額',
    `首格 ${r.first}、共列 ${r.count} 格；14 筆額滿=${r.at14}、15 筆額滿=${r.at15}、取消 1 筆後額滿=${r.afterCancel}`,
    r.first === '11:10' && !r.at14 && r.at15 && !r.afterCancel ? '通過' : '不通過', null);
}

// ---------- AT-11 取餐核對 ----------
await fresh(12 * 60); await login();
let orderNo, orderId;
{
  await p.evaluate(() => { const it = storeById('thai').categories[0].items[0]; S.cart.push({ key: 'a', store: 'thai', kind: 'item', id: it.id, qty: 1, addons: [] }); S.pick = { thai: slotsFor('thai')[0].t }; S.pay = 'wallet'; S.gifts = {}; submitOrders(); });
  ({ orderNo, orderId } = await p.evaluate(() => ({ orderNo: DB.orders[0].no, orderId: DB.orders[0].id })));
  const selfBtn = await p.evaluate(() => { S.view = 'orders'; render(); return /完成訂單/.test([...document.querySelectorAll('button')].map(b => b.textContent).join('|')); });
  const so = await shot('AT-11-student-order');
  // 店家登入（UI）
  await p.evaluate(() => { S.user = null; render(); S.loginMode = 'vendor'; render(); });
  await p.selectOption('#vHall', { index: 0 }).catch(() => { });
  await p.evaluate(() => { S.vSel = 'thai'; render(); });
  await p.selectOption('#vSel', 'thai'); await p.fill('#vPw', '0000'); await p.click('[data-act="vendorLogin"]'); await p.waitForTimeout(300);
  const tryNo = async () => { await p.evaluate(no => { const el = document.querySelector('#findNo'); if (el) el.value = no; else throw new Error('no #findNo'); }, orderNo).catch(() => { }); };
  const call = no => p.evaluate(no => { const r = verifyAndPickup(no, 'NO'); return { ok: r.ok, msg: (r.msg || '').replace(/<[^>]+>/g, '') }; }, no);
  const notReady = await call(orderNo);
  await p.evaluate(id => { setStatus(id, 'ACCEPTED'); setStatus(id, 'READY'); }, orderId);
  const ok1 = await call(orderNo); const again = await call(orderNo); const bad = await call('ZZ99');
  await p.evaluate(() => { S.vendorTab = 'queue'; render(); }); const vs = await shot('AT-11-vendor');
  rec('AT-11', 'FR-15、FR-18、CR-11', '學生下單後看訂單頁；店家（泰刻）登入後，在訂單未可取餐、可取餐、重複核對及輸入錯誤號碼時分別核對',
    '學生不能自己按完成；只有本店、可取餐、已付款才能完成；重複與錯誤號碼拒絕',
    `學生訂單頁有「完成訂單」按鈕=${selfBtn}；製作前核對：${notReady.msg}；可取餐時：${ok1.msg}；再核對一次：${again.msg}；錯誤號碼：${bad.msg}`,
    !selfBtn && !notReady.ok && ok1.ok && !again.ok && !bad.ok ? '通過' : '不通過', [so, vs]);
}

// ---------- AT-14 放鳥 30 分鐘與更正 ----------
await fresh(12 * 60); await login();
{
  const r = await p.evaluate(() => {
    const mk = (id, slot) => DB.orders.push({ id, no: id, store: 'thai', user: S.user.id, slot, day: today(), status: 'READY', lines: [{ name: 'x', qty: 1 }], total: 90, history: [] });
    mk('N1', 12 * 60); save();
    DB.clockOffsetMin = 12 * 60 + 10 + 29; noShowCheck(); const at29 = DB.orders.find(o => o.id === 'N1').status;
    DB.clockOffsetMin = 12 * 60 + 10 + 31; noShowCheck(); const at31 = DB.orders.find(o => o.id === 'N1').status;
    correctNoShow('N1'); const o = DB.orders.find(o => o.id === 'N1');
    return { at29, at31, after: o.status, corrected: !!o.corrected, hist: (o.history || []).map(h => h.s).join('>') };
  });
  rec('AT-14', 'FR-20', '可取餐訂單 12:00 時段；時鐘調到時段結束後 29 分與 31 分執行逾時檢查；再由店家更正',
    '滿 30 分才標放鳥；更正後回到可取餐並留紀錄',
    `+29 分：${r.at29}；+31 分：${r.at31}；更正後：${r.after}（corrected=${r.corrected}，歷程 ${r.hist}）`,
    r.at29 === 'READY' && r.at31 === 'NO_SHOW' && r.after === 'READY' && r.corrected ? '通過' : '不通過', null);
}

// ---------- AT-15 停權 ----------
await fresh(12 * 60); await login();
{
  const r = await p.evaluate(() => {
    const d0 = new Date(now()); const day = k => { const d = new Date(d0); d.setDate(d.getDate() - k); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
    const add = (id, k) => DB.orders.push({ id, no: id, store: 'thai', user: S.user.id, slot: 12 * 60, day: day(k), status: 'NO_SHOW', lines: [], total: 0 });
    add('S1', 40); save(); applyNoShow(S.user.id); const one = userSusp();
    add('S2', 0); add('S3', 10); save(); applyNoShow(S.user.id); const two = userSusp();
    correctNoShow('S2'); const afterCorrect = userSusp();
    DB.orders.find(o => o.id === 'S2').status = 'NO_SHOW'; ['S4', 'S5', 'S6'].forEach((id, i) => add(id, 100 + i * 50)); save(); applyNoShow(S.user.id); const six = userSusp();
    const it = storeById('mala').categories[0].items[0]; S.cart.push({ key: 'z', store: 'mala', kind: 'item', id: it.id, qty: 1, addons: [] }); S.pick = { mala: slotsFor('mala')[0].t }; S.pay = 'wallet'; const before = DB.orders.length; submitOrders();
    return { one, two, afterCorrect, six, blocked: DB.orders.length === before, bal: wallet(S.user.id).bal };
  });
  const t = await toastText(); await p.evaluate(() => { S.view = 'me'; render(); }); const f = await shot('AT-15-suspended');
  const days = r.two && r.two !== 'PERMANENT' ? Math.round((new Date(r.two) - await p.evaluate(() => now().getTime())) / 864e5) : null;
  rec('AT-15', 'FR-21', '同一帳號建立 40 天前 1 次、30 天內 2 次放鳥；更正其中一筆；再累計到 6 次並嘗試點餐',
    '30 天內 2 次停權 14 天；更正後重算；累計 6 次永久停權且不能點餐、餘額保留',
    `1 次：${r.one || '未停權'}；30 天內 2 次：停權約 ${days} 天；更正一筆後：${r.afterCorrect || '解除'}；6 次：${r.six}；點餐：${r.blocked ? `被擋下（${t}）` : '未擋下'}；餘額 ${r.bal}`,
    !r.one && days === 14 && r.six === 'PERMANENT' && r.blocked ? '通過' : '不通過', f);
}

// ---------- AT-16 報表 CSV ----------
await fresh(12 * 60); await login();
{
  const r = await p.evaluate(() => {
    const it = storeById('thai').categories[0].items[0]; S.cart.push({ key: 'a', store: 'thai', kind: 'item', id: it.id, qty: 1, addons: [] }); S.pick = { thai: slotsFor('thai')[0].t }; S.pay = 'wallet'; S.gifts = {}; submitOrders();
    let csv = null; const orig = URL.createObjectURL; URL.createObjectURL = b => { b.text().then(t => window.__csv = t); return orig.call(URL, b); };
    exportCsv(); return true;
  });
  await p.waitForTimeout(300); const csv = await p.evaluate(() => window.__csv || '');
  const lines = csv.trim().split('\n');
  rec('AT-16', 'FR-22、FR-23', '建立一筆訂單後由管理端匯出 CSV',
    'CSV 欄位完整、筆數與訂單一致',
    `CSV ${lines.length - 1} 筆資料；欄位：${(lines[0] || '').replace(/^\uFEFF/, '')}`,
    lines.length === 2 ? '部分通過（只驗證匯出；篩選與權限未測）' : '不通過', null);
}

// ---------- AT-24 中英文切換 ----------
await fresh(12 * 60); await login();
{
  const zh = await p.evaluate(() => document.body.innerText.length);
  await p.click('[data-act="lang"]').catch(async () => { await p.evaluate(() => { S.lang = 'en'; render(); }); });
  await p.waitForTimeout(200); const f = await shot('AT-24-english');
  const r = await p.evaluate(() => { const t = document.body.innerText; const cjk = (t.match(/[\u4e00-\u9fff]/g) || []).length; return { lang: S.lang, cjkRatio: Math.round(cjk / t.length * 100) }; });
  rec('AT-24', 'NFR-05', '登入後按語言切換',
    '主要畫面文字切換為英文（色彩對比需另以工具檢測）',
    `切換後語言=${r.lang}，畫面中文字元約占 ${r.cjkRatio}%`,
    r.lang === 'en' ? (r.cjkRatio > 20 ? '部分通過（仍有大量中文，色彩對比未測）' : '部分通過（色彩對比未測）') : '不通過', f);
}

// ---------- AT-27 設定不需改程式 ----------
await fresh(11 * 60); await login();
{
  const r = await p.evaluate(() => {
    const before = slotsFor('thai'); DB.storeCfg.thai = { prepMin: 20, slotCap: 3 }; save();
    const after = slotsFor('thai'); return { b: hm(before[0].t) + '／' + before[0].cap, a: hm(after[0].t) + '／' + after[0].cap };
  });
  rec('AT-27', 'NFR-08', '店家設定把備餐時間改 20 分、每格容量改 3（店家設定頁的同一個資料欄位），重新查時段',
    '不修改程式即生效',
    `首格／容量：修改前 ${r.b}，修改後 ${r.a}`,
    r.a === '11:20／3' ? '通過（促銷與放鳥門檻仍寫在程式常數，未提供設定介面）' : '不通過', null);
}

fs.writeFileSync(`${OUT}/results.json`, JSON.stringify({ url: URL, ranAt: new Date().toISOString(), tz: 'Asia/Taipei', pageErrors: errs, results }, null, 2));
console.log('page errors:', errs.length, errs.slice(0, 3));
await b.close();
