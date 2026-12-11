import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { parseCsv, parseInput, summaryCsv } from '../src/csv.mjs';
import { summarizeReturns } from '../src/returns.mjs';

const csv = await readFile(new URL('../examples/returns.csv', import.meta.url),'utf8');
const json = await readFile(new URL('../examples/returns.json', import.meta.url),'utf8');
const header = 'order_id,line_id,sku,sold_units,returned_units,reason';
test('sample CSV and JSON return identical results',()=> {
  assert.deepEqual(summarizeReturns(parseInput(csv,'returns.CSV')), summarizeReturns(parseInput(json,'returns.json')));
});
test('quoted commas, escaped double quotes, CRLF, BOM and shuffled headers',()=> {
  const rows = parseCsv('\uFEFFsku,order_id,line_id,returned_units,sold_units,reason\r\n"B,A",1,5,1,2,"Not ""new"""');
  assert.deepEqual(rows,[{sku:'B,A',order_id:'1',line_id:'5',returned_units:1,sold_units:2,reason:'Not "new"'}]);
});
test('quoted newline survives the CSV parser',()=> {
  assert.equal(parseCsv(header+'\nA,L,S,2,1,"Line 1\nLine 2"')[0].reason,'Line 1\nLine 2');
});
test('CSV refuses wrong schema, malformed quotes, wrong record widths and invalid integers',()=> {
  for (const input of ['', 'sku,sku', header+',extra', header+'\nO,1,X,1,0',
    header+'\nO,1,"x"r,2,1,Defect',header+'\nO,1,"x',header+'\nO,1,a"b,1,0,',
    header+'\nO,1,X,1e1,0,',header+'\nO,1,X,9007199254740993,0,']) {
    assert.throws(()=>parseCsv(input));
  }
});
test('unsupported extension and malformed JSON get useful errors',()=> {
  assert.throws(()=>parseInput('{}','test.txt'),/Choose a/);
  assert.throws(()=>parseInput('{not json','test.json'),/Invalid JSON/);
});
test('filtered export escapes strings and neutralizes spreadsheet formulas',()=> {
  assert.equal(summaryCsv([{sku:'=A"B',soldUnits:2,returnedUnits:1,unitReturnRate:0.5}]),
   'sku,sold_units,returned_units,unit_return_rate\r\n"\'=A""B",2,1,0.500000\r\n');
});
test('actual CLI supports CSV',()=> {
  const run = spawnSync(process.execPath,['src/cli.mjs','examples/returns.csv'],{encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  assert.deepEqual(JSON.parse(run.stdout),summarizeReturns(parseCsv(csv)));
});
