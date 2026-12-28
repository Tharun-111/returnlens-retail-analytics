/** Return a filtered, independently sorted product view without modifying the dataset. */
export function filterProducts(products, {sku = '', order = 'volume', minSold = 0} = {}) {
  const search = sku.trim().toLowerCase();
  const minimum = Number.isSafeInteger(minSold) && minSold >= 0 ? minSold : 0;
  const bySku = (a, b) => a.sku.localeCompare(b.sku, 'en');
  const byVolume = (a, b) => b.returnedUnits - a.returnedUnits || bySku(a, b);
  const byRate = (a, b) => b.unitReturnRate - a.unitReturnRate || byVolume(a, b);
  const compare = order === 'rate' ? byRate : order === 'sku' ? bySku : byVolume;
  return products.filter(row => row.soldUnits >= minimum && row.sku.toLowerCase().includes(search)).sort(compare);
}
