const REQUIRED = ['order_id','line_id','sku','sold_units','returned_units'];
const INTEGER = new Set(['sold_units', 'returned_units']);
function tokenize(text) {
  const rows = []; let row = [], field = '', state = 'start';
  const endField = () => { row.push(field); field = ''; state = 'start'; };
  const endRow = () => { endField(); rows.push(row); row = []; };
  for (let i=0;i<text.length;i++) {
    const ch = text[i];
    if (state === 'quoted') {
      if (ch !== '"') field += ch;
      else if (text[i+1] === '"') { field += '"'; i++; }
      else state = 'closed';
      continue;
    }
    if (ch === ',') endField();
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i+1] === '\n') i++;
      endRow();
    } else if (state === 'closed') throw new Error('Unexpected text after a quoted CSV cell.');
    else if (ch === '"' && state === 'start') state = 'quoted';
    else if (ch === '"') throw new Error('Quote within an unquoted CSV cell.');
    else { field += ch; state = 'plain'; }
  }
  if (state === 'quoted') throw new Error('CSV contains an unfinished quoted cell.');
  if (row.length || state !== 'start') endRow();
  return rows;
}
export function parseCsv(text) {
  const [head, ...data] = tokenize(text.replace(/^\uFEFF/, ''));
  if (!head) throw new Error('CSV is empty.');
  const keys = head.map(v=>v.trim());
  if (new Set(keys).size !== keys.length || REQUIRED.some(k=>!keys.includes(k)) || keys.some(k=>![...REQUIRED,'reason'].includes(k))) {
    throw new Error('CSV columns must be order_id, line_id, sku, sold_units, returned_units and optional reason.');
  }
  return data.map((cells, i) => {
    if (cells.length !== keys.length) throw new Error(`CSV record ${i+2} has the wrong number of columns.`);
    return Object.fromEntries(keys.map((k, j) => {
      if (!INTEGER.has(k)) return [k,cells[j].trim()];
      if (!/^\d+$/.test(cells[j].trim()) || !Number.isSafeInteger(Number(cells[j]))) throw new Error(`CSV record ${i+2}: ${k} must be a safe whole number.`);
      return [k, Number(cells[j])];
    }));
  });
}
export function parseInput(text, name) {
  if (/\.csv$/i.test(name)) return parseCsv(text);
  if (/\.json$/i.test(name)) {
    try { return JSON.parse(text.replace(/^\uFEFF/, '')); }
    catch { throw new Error('Invalid JSON. Expected an array of order lines.'); }
  }
  throw new Error('Choose a .csv or .json file.');
}
const escape = s => '"' + String(s).replace(/"/g, '""') + '"';
const safeText = s => /^[\s\u0000-\u001f]*[=+@-]/.test(s) ? "'" + s : s;
export function summaryCsv(products) {
  return ['sku,sold_units,returned_units,unit_return_rate', ...products.map(p =>
    [escape(safeText(p.sku)), p.soldUnits, p.returnedUnits, p.unitReturnRate.toFixed(6)].join(','))].join('\r\n') + '\r\n';
}
