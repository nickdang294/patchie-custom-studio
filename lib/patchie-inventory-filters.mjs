// Pure, read-only inventory analytics. The OS movement ledger is authoritative.
const DAY = 24 * 60 * 60 * 1000;
export const INITIAL_FILTERS = Object.freeze({
  query: '', category: '', stock: '', count: '', sales: '', health: '', sort: 'sku'
});
export const CATEGORY_NAMES = { Patch: 'Patch', Holder: 'Holder / Base', Cover: 'Passport Holder', Pouch: 'Cosmetic Pouch' };
export const categoryName = category => CATEGORY_NAMES[category] || category || 'Khác';
const numberOrNull = value => value == null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
const timestamp = value => value ? Date.parse(value) : NaN;
const isPatch = item => String(item.item_category || '').trim().toLowerCase() === 'patch';

export function inventoryRows(items, moves, webData, period = '30', now = Date.now()) {
  const periodDays = ['7','30','90'].includes(String(period)) ? Number(period) : null;
  const cutoff = periodDays == null ? -Infinity : now - periodDays * DAY;
  const ledger = new Map();
  for (const move of moves || []) {
    if (!ledger.has(move.sku)) ledger.set(move.sku,{shipped:0,returned:0,lastReset:null});
    const stats = ledger.get(move.sku);
    const at = timestamp(move.created_at);
    // Reset-to-zero is explicitly NOT a physical count. Historical counts
    // before the reset cannot mark an SKU as recounted.
    if (move.movement_type === 'ADJUST' && String(move.transaction_key||'').startsWith('PCH-INV-RESET-') &&
        Number.isFinite(at)) {
      stats.lastReset = Math.max(stats.lastReset ?? -Infinity,at);
    }
    if (!Number.isFinite(at) || at < cutoff || at > now) continue;
    const delta = numberOrNull(move.on_hand_delta) ?? 0;
    if (move.movement_type === 'SHIP' && delta < 0) stats.shipped += -delta;
    if (move.movement_type === 'RETURN' && delta > 0) stats.returned += delta;
  }
  const sources = new Map((webData?.sources || []).map(x=>[x.sku,x.source_product_id]));
  const patches = new Map((webData?.patches || []).map(x=>[x.id,x]));
  return (items || []).map(item=>{
    const stats = ledger.get(item.sku) || {shipped:0,returned:0,lastReset:null};
    const available = numberOrNull(item.available);
    const onHand = numberOrNull(item.on_hand);
    const reserved = numberOrNull(item.reserved) ?? 0;
    const countedAt = timestamp(item.stock_counted_at);
    const needsCount = item.opening_stock == null || onHand == null ||
      !Number.isFinite(countedAt) || (stats.lastReset != null && countedAt <= stats.lastReset);
    let webStatus = 'not-applicable', webStock = null, webActive = null, webRelease = null;
    if (isPatch(item)) {
      if (!webData) webStatus = 'unavailable';
      else {
        const patch = patches.get(sources.get(item.sku));
        if (!patch || numberOrNull(patch.stock_quantity) == null) webStatus = 'unlinked';
        else {
          webStock = numberOrNull(patch.stock_quantity);
          webActive = patch.active;
          webRelease = patch.release_status;
          const expected = Math.min(2147483647, Math.max(0,available ?? 0));
          webStatus = webStock === expected ? 'synced' : 'mismatch';
        }
      }
    }
    return {...item,available,on_hand:onHand,reserved,
      needsCount, lastReset:stats.lastReset, shipped:stats.shipped, returned:stats.returned,
      soldNet:stats.shipped-stats.returned, webStatus, webStock, webActive, webRelease,
      missingPhoto:!String(item.image_url||'').startsWith('https://')};
  });
}

export function matchesInventoryFilters(row, filters = INITIAL_FILTERS) {
  const query = String(filters.query || '').trim().toLocaleLowerCase('vi');
  if (query && ![row.sku,row.item_name].join(' ').toLocaleLowerCase('vi').includes(query)) return false;
  if (filters.category && row.item_category !== filters.category) return false;
  if (filters.stock === 'low' && !(row.available != null && row.available > 0 && row.available < 3)) return false;
  if (filters.stock === 'out' && row.available !== 0) return false;
  if (filters.stock === 'normal' && !(row.available != null && row.available >= 3)) return false;
  if (filters.stock === 'unknown' && row.available != null) return false;
  if (filters.stock === 'reserved' && !(row.reserved > 0)) return false;
  if (filters.count === 'pending' && !row.needsCount) return false;
  if (filters.count === 'counted' && row.needsCount) return false;
  if (filters.sales === 'sold' && !(row.soldNet > 0)) return false;
  if (filters.sales === 'unsold' && row.soldNet > 0) return false;
  if (filters.health === 'missing-photo' && !row.missingPhoto) return false;
  if (filters.health === 'web-mismatch' && !['mismatch','unlinked'].includes(row.webStatus)) return false;
  if (filters.health === 'web-disabled' && !(row.webStatus === 'synced' || row.webStatus === 'mismatch')) return false;
  if (filters.health === 'web-disabled' && !(row.webActive === false || row.webRelease === 'coming_soon')) return false;
  return true;
}

export function filterInventory(rows, filters = INITIAL_FILTERS) {
  const name = (a,b)=>String(a.item_name||'').localeCompare(String(b.item_name||''),'vi') || String(a.sku).localeCompare(String(b.sku));
  const sku = (a,b)=>String(a.sku).localeCompare(String(b.sku));
  const available = (a,b,descending=false)=>{
    if (a.available == null || b.available == null) return a.available == null ? (b.available == null ? sku(a,b) : 1) : -1;
    return (descending ? b.available-a.available : a.available-b.available) || sku(a,b);
  };
  const sorters = {
    sku, name,
    best:(a,b)=>b.soldNet-a.soldNet || b.shipped-a.shipped || sku(a,b),
    low:(a,b)=>available(a,b),
    high:(a,b)=>available(a,b,true)
  };
  return rows.filter(row=>matchesInventoryFilters(row,filters)).sort(sorters[filters.sort]||sku);
}

export function inventoryCounts(rows) {
  return {
    all: rows.length,
    low: rows.filter(x=>x.available!=null && x.available>0 && x.available<3).length,
    out: rows.filter(x=>x.available===0).length,
    pending: rows.filter(x=>x.needsCount).length,
    sold: rows.filter(x=>x.soldNet>0).length,
    shipped: rows.reduce((s,x)=>s+x.shipped,0),
    reserved: rows.filter(x=>x.reserved>0).length,
    missingPhoto: rows.filter(x=>x.missingPhoto).length,
    webMismatch: rows.filter(x=>['mismatch','unlinked'].includes(x.webStatus)).length
  };
}
