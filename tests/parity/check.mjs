// Compare docs/assets/js/logic.js against the Python tools (expected.json from expected.py).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const Logic = require('../../docs/assets/js/logic.js');
const root = new URL('../../', import.meta.url);
const expected = JSON.parse(readFileSync(process.argv[2] || new URL('expected.json', import.meta.url), 'utf8'));
const menu = JSON.parse(readFileSync(new URL('docs/data/menu.json', root), 'utf8'));
const pos = Logic.parsePos(readFileSync(new URL('docs/data/pos_2025.csv', root), 'utf8'));

let n = 0;
for (const [q, names] of Object.entries(expected.rag)) { assert.deepEqual(Logic.retrieve(q, menu).top.map((x) => x.it.name), names, `rag: "${q}"`); n++; }
for (const [r, ok] of Object.entries(expected.approval)) { assert.equal(Logic.isExplicitApproval(r), ok, `approval: "${r}"`); n++; }
const got = Logic.diagnose(pos).map((f) => ({ day: f.day, hour: f.hour, ceremony: f.ceremony, drivers: f.drivers, tasks: f.tasks }));
assert.deepEqual(got, expected.findings, 'playbook findings'); n++;
console.log(`parity OK: ${n} checks match the Python implementation`);
