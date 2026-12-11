import { readFile, stat } from 'node:fs/promises';
import { parseInput } from './csv.mjs';
import { summarizeReturns } from './returns.mjs';

const [input, ...extra] = process.argv.slice(2);
if (!input || extra.length) {
  console.error('Usage: node src/cli.mjs <order-lines.csv|order-lines.json>');
  process.exitCode = 2;
} else {
  try {
    const info = await stat(input);
    if (!info.isFile() || info.size > 10_000_000) throw new Error('Select a CSV or JSON file of 10 MB or smaller.');
    const rows = parseInput(await readFile(input, 'utf8'), input);
    process.stdout.write(JSON.stringify(summarizeReturns(rows), null, 2) + '\n');
  } catch (error) {
    console.error('Cannot analyze input: ' + error.message);
    process.exitCode = 1;
  }
}
