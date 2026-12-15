// Pure, side-effect-free PATCHIE inventory rules. No database writes.
export const ORDER_STATES = Object.freeze(['draft','confirmed','shipped','cancelled','returned']);
export function assertQuantity(value) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error('Quantity must be a positive integer');
  return value;
}
export function normalizeOrderLines(lines) {
  if (!Array.isArray(lines) || !lines.length) throw new Error('Order needs line items');
  const totals = new Map();
  for (const line of lines) {
    const sku = String(line.sku || '').trim();
    if (!sku) throw new Error('Missing component SKU');
    const qty = assertQuantity(line.quantity);
    totals.set(sku, (totals.get(sku) || 0) + qty);
    if (!Number.isSafeInteger(totals.get(sku))) throw new Error('Quantity overflow');
  }
  return [...totals].map(([sku, quantity]) => ({ sku, quantity }));
}
export function expandBOM(orderLines, bomByProduct) {
  const components = [];
  for (const line of normalizeOrderLines(orderLines)) {
    const recipe = bomByProduct[line.sku];
    if (!Array.isArray(recipe) || !recipe.length) throw new Error('Missing BOM for ' + line.sku);
    for (const part of recipe) {
      const qty = assertQuantity(part.quantity) * line.quantity;
      if (!Number.isSafeInteger(qty)) throw new Error('Quantity overflow');
      components.push({sku:part.sku, quantity:qty});
    }
  }
  return normalizeOrderLines(components);
}
export function available(onHand, reserved) {
  if (![onHand,reserved].every(x=>Number.isSafeInteger(x)&&x>=0) || reserved>onHand) throw new Error('Invalid stock balance');
  return onHand-reserved;
}
export function checkReservation(requirements, balances) {
  return normalizeOrderLines(requirements).map(({sku,quantity})=>{
    const balance=balances[sku];
    if (!balance) return {sku,quantity,available:0,ok:false};
    const remaining=available(balance.onHand,balance.reserved);
    return {sku,quantity,available:remaining,ok:remaining>=quantity};
  });
}
export function nextOrderState(current,next) {
  const allowed={draft:['confirmed','cancelled'],confirmed:['shipped','cancelled'],shipped:['returned'],cancelled:[],returned:[]};
  if (!allowed[current]?.includes(next)) throw new Error('Invalid order transition: '+current+' → '+next);
  return next;
}
export function externalOrderKey(channel,externalId) {
  const c=String(channel||'').trim().toLowerCase(),id=String(externalId||'').trim();
  if (!['shopee','facebook','instagram','tiktok','website','other'].includes(c)||!id) throw new Error('Invalid external order identity');
  return c+':'+id;
}
