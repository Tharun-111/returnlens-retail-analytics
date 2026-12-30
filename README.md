# ReturnLens: Retail Returns Analytics

**[Open the deployed ReturnLens dashboard](https://tharun-returnlens.onrender.com/)**. The sample is synthetic and imported files are processed in the browser. The deployed stable version tracks `main`.

An operations dashboard that ranks SKUs by returned units so a retailer can distinguish costly high-volume returns from unusually high rates on small samples. It uses one sales cohort, computes separate unit and order rates, and summarizes return reasons without sending the file anywhere.

## Try the dashboard

Use Python 3 to serve the directory as a static site:

```sh
python3 -m http.server --bind 127.0.0.1 8080
```

Open http://127.0.0.1:8080. The sample loads automatically. Import the sample CSV or JSON, filter by SKU, rank by rate or volume, or export the filtered SKU summary. The overview cards always cover the entire extract; only the table and CSV are filtered.

In the synthetic sample, **2 of 3 orders** had a return and **4 of 12 units** were returned. BAG accounts for 3 returned units at a 30% rate; MUG has a higher rate (50%) but only 1 return. Either could merit investigation for different reasons.

## Data contract

- JSON: an array of objects. CSV: first row is a case-sensitive header, with comma-delimited UTF-8 fields. Quoted fields and escaped quotes are supported. Do not include extra CSV columns; JSON validation uses only the known fields.
- Required: `order_id`, `line_id`, `sku`, `sold_units`, `returned_units`. Optional: `reason`. IDs/SKUs are strings. Units are whole numbers: sell at least one, return from zero up to the number sold. An order may contain several lines, each identified by its own line ID. Duplicate order/line pairs are rejected.
- Include lines with zero returns; leave their `reason` empty. Use a finished order cohort and use one reason label per returned line; aggregate return events before uploading. Blank reasons on returned lines appear as “Not specified.”
- Limit: 10 MB, 100,000 lines, 1 million units per line. Do not put customer names, addresses, or emails in the extract. Files are held only in the browser session; no analytics tracker or storage is configured.

## CLI and tests

Requires Node.js 22 or newer. Nothing to install.

```sh
node src/cli.mjs examples/returns.json
node src/cli.mjs examples/returns.csv
node --test
```

Invalid input exits nonzero and prints a validation error. The CLI JSON lists every reason; the browser shows the top three reasons and the number of others for each SKU. The browser CSV exports only SKU counts and the unit return rate as a fraction. CSV export prefixes potential spreadsheet formulas in SKU labels with an apostrophe.

## Publish

Serve the repository root on a static host. No build command, server API, key, or database is required. Files `index.html`, `styles.css`, `src/*.mjs` and `examples/*` must remain at their relative paths. A static host must serve JavaScript modules with a JavaScript MIME type.

These descriptive metrics don't establish why returns happened, predict demand, or calculate revenue losses. The sample is synthetic.
