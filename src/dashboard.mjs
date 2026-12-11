import { summarizeReturns } from './returns.mjs';
import { parseInput, summaryCsv } from './csv.mjs';
const $ = id => document.getElementById(id);
const MAX_BYTES = 10_000_000, PAGE = 100;
const number = new Intl.NumberFormat('en');
const percent = new Intl.NumberFormat('en', {style:'percent', maximumFractionDigits:1});
let model, run = 0, shown = PAGE, visible = [];
function clear() {
  $('results').hidden = true; $('status').textContent = ''; $('error').hidden = true;
  model = undefined; visible = [];
}
function begin() { clear(); $('status').textContent = 'Reading data…'; return ++run; }
function error(message) {
  clear();
  $('error').hidden = false;
  $('error').textContent = message;
}
function setData(raw, title) {
  model = summarizeReturns(raw);
  const t = model.totals;
  $('rate-units').textContent = percent.format(t.unitReturnRate);
  $('rate-orders').textContent = percent.format(t.orderReturnRate);
  $('units-detail').textContent = `${number.format(t.returnedUnits)} of ${number.format(t.soldUnits)} units returned`;
  $('orders-detail').textContent = `${number.format(t.returnedOrders)} of ${number.format(t.orders)} orders had returns`;
  $('product-count').textContent = number.format(model.products.length);
  $('sku').value = ''; $('sort').value = 'volume'; shown = PAGE;
  $('status').textContent = `Loaded ${title}.`;
  $('results').hidden = false;
  render();
}
function render() {
  if (!model) return;
  const search = $('sku').value.trim().toLowerCase();
  const order = $('sort').value;
  const bySku = (a,b) => a.sku.localeCompare(b.sku, 'en');
  visible = model.products.filter(row => row.sku.toLowerCase().includes(search));
  if (order === 'rate') visible.sort((a,b)=> b.unitReturnRate-a.unitReturnRate || b.returnedUnits-a.returnedUnits || bySku(a,b));
  if (order === 'sku') visible.sort(bySku);
  $('matches').textContent = visible.length ? `Showing ${number.format(Math.min(shown,visible.length))} of ${number.format(visible.length)} matching products.` : 'No products match this SKU.';
  $('csv').disabled = visible.length === 0; $('more').hidden = shown >= visible.length;
  const fragment = document.createDocumentFragment();
  for (const product of visible.slice(0, shown)) {
    const tr = document.createElement('tr');
    const reasons = product.reasons.slice(0,3).map(r => `${r.reason} (${number.format(r.units)})`);
    if (product.reasons.length>3) reasons.push(`+${product.reasons.length-3} other reasons`);
    [product.sku, number.format(product.soldUnits), number.format(product.returnedUnits), percent.format(product.unitReturnRate), reasons.join('; ') || 'None'].forEach((v,i)=>{
      const cell = document.createElement(i===0?'th':'td');
      if (i===0) cell.scope = 'row';
      cell.textContent = v; tr.append(cell);
    });
    fragment.append(tr);
  }
  $('product-rows').replaceChildren(fragment);
}
async function loadSample() {
  const id = begin();
  $('file').value = '';
  try {
    const response = await fetch(new URL('../examples/returns.json', import.meta.url));
    if (!response.ok) throw new Error('Sample could not load. Refresh or import a local file.');
    const sample = await response.json();
    if (id === run) setData(sample,'synthetic sample data');
  } catch (e) { if (id === run) error(e.message); }
}
$('sample').addEventListener('click', loadSample);
$('file').addEventListener('change', async () => {
  const file = $('file').files?.[0];
  if (!file) return;
  const id = begin();
  try {
    if (file.size > MAX_BYTES) throw new Error('Files must be 10 MB or smaller.');
    const text = await file.text();
    if (id === run) setData(parseInput(text,file.name), file.name);
  } catch (e) { if (id === run) error(e.message); }
});
for (const id of ['sku','sort']) $(id).addEventListener(id==='sku'?'input':'change',()=>{shown=PAGE; render();});
$('more').addEventListener('click',()=>{shown+=PAGE;render(); if ($('more').hidden) $('sku').focus();});
$('csv').addEventListener('click',()=>{
  if (!visible.length) return;
  const url = URL.createObjectURL(new Blob([summaryCsv(visible)],{type:'text/csv;charset=utf-8'}));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'returnlens-summary.csv';
  document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
loadSample();
