import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterProducts} from '../src/product-view.mjs';
const items = [{sku:'MUG', soldUnits:2, returnedUnits:1, unitReturnRate:0.5}, {sku:'BAG', soldUnits:10, returnedUnits:3, unitReturnRate:0.3}];
test('filters by sold volume without mutating input or confusing rate with volume', () => {
  assert.deepEqual(filterProducts(items).map(p=>p.sku), ['BAG','MUG']);
  assert.deepEqual(filterProducts(items,{order:'rate'}).map(p=>p.sku), ['MUG','BAG']);
  assert.deepEqual(filterProducts(items,{order:'rate',minSold:5}).map(p=>p.sku), ['BAG']);
  assert.deepEqual(filterProducts(items,{sku:'mug',minSold:5}), []);
  assert.deepEqual(items.map(p=>p.sku), ['MUG','BAG']);
});
