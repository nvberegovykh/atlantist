#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
async function main() {
const {encodeGraphDiffusionVectorField, reconstructGraphDiffusionVectorField} = await import('../public/js/pim-codec.mjs');
const points = Array.from({length:16},(_,i)=>[
  (i%4)*1.37 - 2.2,
  Math.sin(i*1.7)*.43 + (i%3)*.11,
  Math.floor(i/4)*.91 - 1.4,
]);
const record = encodeGraphDiffusionVectorField({recordId:'surface:fixture_1',controlPoints:points});
assert.equal(record.schema,'TPS-PIM-001');
assert.equal(record.value_type,'vector');
assert.equal(record.rank,1);
assert.deepEqual(record.support.dimensions,[4,4]);
assert.equal(record.support.node_count,16);
assert.equal(record.relationships.length,24);
assert.equal(record.decomposition.method,'graph-diffusion-pyramid');
assert.ok(record.quality.relative_reconstruction_error < 1e-12);
assert.deepEqual(reconstructGraphDiffusionVectorField(record).map(p=>p.map(v=>Number(v.toFixed(12)))),points.map(p=>p.map(v=>Number(v.toFixed(12)))));
assert.throws(()=>encodeGraphDiffusionVectorField({recordId:'bad id',controlPoints:points}),/identifier/);
assert.throws(()=>encodeGraphDiffusionVectorField({recordId:'surface:bad',controlPoints:points.slice(1)}),/16 finite/);
console.log('PASS: TPS-PIM-001 vector graph encoding, 24-edge support, additive reconstruction, and input validation.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
