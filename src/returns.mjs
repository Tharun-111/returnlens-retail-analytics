export function summarizeReturns(rows) {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 100000) throw new Error("Supply 1–100,000 order lines.");
  const seen = new Set(), groups = new Map(), totals = {orders:0, returnedOrders:0, soldUnits:0, returnedUnits:0};
  const orders = new Set(), returned = new Set();
  for (const [i, row] of rows.entries()) {
    const fail = m => { throw new Error(`Row ${i+1}: ${m}`); };
    if (!row || typeof row !== "object") fail("expected an order line");
    const {order_id, line_id, sku, sold_units, returned_units, reason=""} = row;
    for (const [key, value] of Object.entries({order_id,line_id,sku})) {
      if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 80) fail(`invalid ${key}`);
    }
    const identity = JSON.stringify([order_id,line_id]);
    if (seen.has(identity)) fail("duplicate order line");
    seen.add(identity);
    if (!Number.isSafeInteger(sold_units) || sold_units < 1 || sold_units > 1000000) fail("invalid sold_units");
    if (!Number.isSafeInteger(returned_units) || returned_units < 0 || returned_units > sold_units) fail("returned_units must be between 0 and sold_units");
    if (typeof reason !== "string" || reason.length > 100 || (returned_units===0 && reason.trim())) fail("invalid reason");
    orders.add(order_id);
    if (returned_units) returned.add(order_id);
    totals.soldUnits += sold_units; totals.returnedUnits += returned_units;
    if (!groups.has(sku)) groups.set(sku,{sku,soldUnits:0,returnedUnits:0,reasons:new Map()});
    const g = groups.get(sku);
    g.soldUnits += sold_units; g.returnedUnits += returned_units;
    if (returned_units) {
      const bucket = reason.trim() || "Not specified";
      g.reasons.set(bucket,(g.reasons.get(bucket)??0)+returned_units);
    }
  }
  totals.orders = orders.size; totals.returnedOrders = returned.size;
  const products = Array.from(groups.values(), ({sku,soldUnits,returnedUnits,reasons})=>({
    sku,soldUnits,returnedUnits,unitReturnRate:returnedUnits/soldUnits,
    reasons:Array.from(reasons,([reason,units])=>({reason,units})).sort((a,b)=>b.units-a.units || a.reason.localeCompare(b.reason,"en"))
  })).sort((a,b)=>b.returnedUnits-a.returnedUnits || a.sku.localeCompare(b.sku,"en"));
  return {totals:{...totals,orderReturnRate:returned.size/orders.size,unitReturnRate:totals.returnedUnits/totals.soldUnits},products};
}
