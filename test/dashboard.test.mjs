import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

class Element {
  children=[]; listeners={}; textContent=''; value=''; hidden=false; files=[];
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children=children; }
  addEventListener(name,callback) { this.listeners[name]=callback; }
  click() { this.clicked=true; }
  focus() { this.focused=true; }
  remove() {}
}
test('dashboard sample, filter, sort, export, bad file, size cap and reset', async () => {
  const ids = ['results','status','error','rate-units','rate-orders','units-detail','orders-detail','product-count','sku','sort','min-sold','matches','csv','more','product-rows','file','sample'];
  const el = Object.fromEntries(ids.map(id=>[id,new Element()]));
  const body = new Element();
  const sample = JSON.parse(await readFile(new URL('../examples/returns.json', import.meta.url),'utf8'));
  globalThis.document={getElementById:id=>el[id], createElement:()=>new Element(), createDocumentFragment:()=>new Element(),body};
  globalThis.fetch=async()=>({ok:true,json:async()=>sample});
  await import('../src/dashboard.mjs');
  await el.sample.listeners.click();
  assert.equal(el['rate-units'].textContent,'33.3%');
  assert.equal(el['rate-orders'].textContent,'66.7%');
  const firstSku = () => el['product-rows'].children[0].children[0].children[0].textContent;
  assert.equal(firstSku(),'BAG');
  el.sort.value='rate'; el.sort.listeners.change();
  assert.equal(firstSku(),'MUG');
  el['min-sold'].value='5'; el['min-sold'].listeners.change();
  assert.equal(firstSku(),'BAG');
  assert.equal(el['rate-units'].textContent,'33.3%');
  assert.equal(el.matches.textContent,'Showing 1 of 1 matching products.');
  el['min-sold'].value='25'; el['min-sold'].listeners.change();
  assert.equal(el.csv.disabled,true);
  assert.equal(el.matches.textContent,'No products match these filters.');
  el['min-sold'].value='0'; el['min-sold'].listeners.change();
  el.sku.value='bag'; el.sku.listeners.input();
  assert.equal(firstSku(),'BAG');
  assert.equal(el.matches.textContent,'Showing 1 of 1 matching products.');
  el.csv.listeners.click();
  assert.equal(body.children[0].download,'returnlens-summary.csv');
  assert.equal(body.children[0].clicked,true);
  const exported = await (await import('node:buffer')).resolveObjectURL(body.children[0].href).text();
  assert.match(exported,/"BAG",10,3,0.300000/);
  assert.doesNotMatch(exported,/"MUG"/);
  el.sku.value='other'; el.sku.listeners.input(); assert.equal(el.csv.disabled,true);
  el.file.files=[{name:'broken.json',size:9,text:async()=>'{not json'}];
  await el.file.listeners.change();
  assert.equal(el.results.hidden,true);
  assert.match(el.error.textContent,/Invalid JSON/);
  el.file.files=[{name:'large.csv',size:10_000_001,text:()=>assert.fail('must reject before reading')}];
  await el.file.listeners.change();
  assert.match(el.error.textContent,/10 MB/);
  const csv = await readFile(new URL('../examples/returns.csv', import.meta.url),'utf8');
  el.file.files=[{name:'returns.csv',size:csv.length,text:async()=>csv}];
  await el.file.listeners.change();
  assert.equal(el.results.hidden,false);
  assert.equal(el.error.hidden,true);
  assert.equal(el['rate-units'].textContent,'33.3%');
  await el.sample.listeners.click();
  assert.match(el.status.textContent,/synthetic sample/);
  assert.equal(el['min-sold'].value,'0');
});
