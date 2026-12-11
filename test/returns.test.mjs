import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { summarizeReturns } from '../src/returns.mjs';

const sample = JSON.parse(await readFile(new URL('../examples/returns.json', import.meta.url), 'utf8'));
const original = structuredClone(sample);
const out = summarizeReturns(sample);

test('counts unique orders and separately computes unit and order rates', () => {
  assert.deepEqual(out.totals,{ orders:3, returnedOrders:2, soldUnits:12, returnedUnits:4,
    orderReturnRate:2/3, unitReturnRate:4/12 });
  assert.deepEqual(sample, original);
});
test('ranks by return volume and weights each rate by units', () => {
  assert.deepEqual(out.products.map(x => [x.sku,x.returnedUnits,x.unitReturnRate]), [['BAG',3,.3],['MUG',1,.5]]);
});
test('weights reasons by returned units and buckets missing reasons', () => {
  assert.deepEqual(out.products[0].reasons,[{reason:'Defect',units:2},{reason:'Not specified',units:1}]);
});
test('rejects duplicate lines, including when the product differs', () => {
  assert.throws(() => summarizeReturns([...sample,{...sample[0],sku:'OTHER'}]), /Row 6: duplicate/);
});
test('rejects empty, malformed and inconsistent input', () => {
  assert.throws(() => summarizeReturns([]), /Supply/);
  assert.throws(() => summarizeReturns([null]), /expected an order line/);
  assert.throws(() => summarizeReturns([{...sample[0],sku:' '}]), /invalid sku/);
  assert.throws(() => summarizeReturns([{...sample[0],sold_units:1.5}]), /sold_units/);
  assert.throws(() => summarizeReturns([{...sample[0],returned_units:4}]), /between/);
  assert.throws(() => summarizeReturns([{...sample[1],reason:'Defect'}]), /invalid reason/);
});
test('keeps a legitimate zero distinct from bad data', () => {
  const zero = summarizeReturns([sample[1]]);
  assert.equal(zero.totals.unitReturnRate,0);
  assert.equal(zero.totals.orderReturnRate,0);
  assert.deepEqual(zero.products[0].reasons,[]);
});
test('real CLI emits deterministic JSON and fails cleanly for bad paths', () => {
  const run = spawnSync(process.execPath,['src/cli.mjs','examples/returns.json'],{encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  assert.deepEqual(JSON.parse(run.stdout),out);
  const bad = spawnSync(process.execPath,['src/cli.mjs','examples/missing.json'],{encoding:'utf8'});
  assert.equal(bad.status,1);
  assert.equal(bad.stdout,'');
  assert.match(bad.stderr,/Cannot analyze input/);
});
