// 計價、加購與組合麻辣燙（FR-01/02 價格身分、FR-07、FR-08、FR-11）
// 由 prototype/src/app.html 的 P()／linePrice()／cartByStore() 與組合麻辣燙檢查抽出。

/** 校內師生＝校內價（campus），校外人士＝校外價（off）；單一價格店家兩者相同。 */
export function priceOf(item, priceType) {
  return priceType === 'off' ? item.off : item.campus;
}

/**
 * 一行購物車的金額。
 * @param {object} line  {kind:'item'|'bowl', id, qty, addons?, pick4?, extras?}
 * @param {(id:string)=>object} itemOf  依品項 id 取得 {campus, off}
 * @param {'campus'|'off'} priceType
 * @param {{pick4:{campus:number, off:number}}} [bowlRule]
 */
export function linePrice(line, itemOf, priceType, bowlRule) {
  if (line.kind === 'bowl') {
    let p = 0;
    if (line.pick4 && line.pick4.length === 4) p += priceType === 'off' ? bowlRule.pick4.off : bowlRule.pick4.campus;
    for (const [id, q] of Object.entries(line.extras || {})) p += priceOf(itemOf(id), priceType) * q;
    return p * line.qty;
  }
  let p = priceOf(itemOf(line.id), priceType);
  for (const a of line.addons || []) p += priceOf(itemOf(a), priceType);
  return p * line.qty;
}

/** FR-11：購物車依店家拆單 */
export function splitByStore(lines) {
  const g = {};
  for (const l of lines) (g[l.store] = g[l.store] || []).push(l);
  return g;
}

/**
 * FR-08：組合麻辣燙驗證。必選 1 種湯底；使用「火鍋料任選 4 個」時須剛好 4 樣。
 * @returns {{ok:boolean, error?:string}}
 */
export function validateBowl({ broth, usePick4, pick4 = [], extras = {} }) {
  if (!broth) return { ok: false, error: 'BROTH_REQUIRED' };
  if (usePick4 && pick4.length !== 4) return { ok: false, error: 'PICK4_NEEDS_EXACTLY_4' };
  if (new Set(pick4).size !== pick4.length) return { ok: false, error: 'PICK4_DUPLICATE' };
  const hasSomething = (usePick4 && pick4.length === 4) || Object.values(extras).some((q) => q > 0);
  if (!hasSomething) return { ok: false, error: 'EMPTY_BOWL' };
  return { ok: true };
}

/**
 * FR-07：加購品只能附屬於指定主品項。主品項的 addonGroup 指向店家的加購群組，
 * 加購品必須屬於該群組（例如小碗酸辣湯只在泰刻便當／炒飯的 thai_soup 群組）。
 * @param {string} addonId
 * @param {{addonGroup?:string}} mainItem
 * @param {{addonGroups?:Record<string,{items:{id:string}[]}>}} store
 */
export function canAttach(addonId, mainItem, store) {
  if (!mainItem || !mainItem.addonGroup) return false;
  const g = (store.addonGroups || {})[mainItem.addonGroup];
  return !!g && g.items.some((it) => it.id === addonId);
}

/** FR-07：移除主品項時，附屬加購一併移除（加購存在 line.addons，隨主品項一起刪除）。 */
export function removeLine(lines, index) {
  return lines.filter((_, i) => i !== index);
}
