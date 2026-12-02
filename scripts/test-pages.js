#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const required = [
  'index.html',
  'css/browser-studio.css',
  'js/browser-studio.js',
  'js/pim-codec.mjs',
  'js/curved-surfaces.js',
  'README.txt',
];

for (const relative of required) {
  const file = path.join(dist, relative);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    throw new Error(`Missing Pages artifact file: ${relative}`);
  }
}

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(dist, 'js', 'browser-studio.js'), 'utf8');
const pim = fs.readFileSync(path.join(dist, 'js', 'pim-codec.mjs'), 'utf8');
const geometry = fs.readFileSync(path.join(dist, 'js', 'curved-surfaces.js'), 'utf8');

for (const marker of ['id="model-canvas"', 'id="element-list"', 'id="properties"', 'id="export-project"', 'id="command-form"', 'data-transform="translate"', 'data-transform="rotate"', 'data-transform="scale"', 'data-tool="engineSurface"', 'id="pim-graph"', 'data-mode="graph"', 'data-mode="sheets"', 'data-mode="wallt"', 'id="export-sheet"']) {
  if (!html.includes(marker)) throw new Error(`Polywave Studio markup missing: ${marker}`);
}
for (const marker of ['./css/browser-studio.css', './js/browser-studio.js', 'href="./"']) {
  if (!html.includes(marker)) throw new Error(`Relative Pages asset reference missing: ${marker}`);
}
for (const marker of ['localStorage', 'import * as THREE', 'OrbitControls', 'TransformControls', 'pim-codec.mjs', 'curved-surfaces.js', 'buildCurvedSurfaceMesh', 'function parseProject(data)', 'function freeformGeometry(e)', 'encodeGraphDiffusionVectorField', 'TPS-PIM-001', 'function localProposal(prompt)', 'function planSvg()', 'atlantist-information-model']) {
  if (!js.includes(marker)) throw new Error(`Browser Studio runtime marker missing: ${marker}`);
}
for (const marker of ['encodeGraphDiffusionVectorField', 'reconstructGraphDiffusionVectorField', 'graph-diffusion-pyramid', 'TPS-PIM-001', 'relative_reconstruction_error']) {
  if (!pim.includes(marker)) throw new Error(`Polywave information codec missing: ${marker}`);
}
for (const marker of ['buildCurvedSurfaceMesh', 'hyperboloid_one', 'paraboloid_elliptic', 'buildNURBSSurfaceMesh', 'buildSweepSurfaceMesh', 'buildLoftSurfaceMesh']) {
  if (!geometry.includes(marker)) throw new Error(`Atlantist geometry engine missing from Pages artifact: ${marker}`);
}
if (/function polywaveGeometry|Math\.sin\([^\n]*waveCount|wave amplitude/i.test(js + html)) {
  throw new Error('Pages artifact contains the incorrect sinusoidal-shape interpretation of Polywave.');
}
const apiCalls = [...js.matchAll(/fetch\('([^']+)'/g)].map(match => match[1]);
if (apiCalls.length !== 2 || apiCalls.some(route => !['/api/wallt-agent/health','/api/wallt-agent/chat'].includes(route))) {
  throw new Error('Studio may only call the existing same-origin Wallt endpoints.');
}
if (/\/api\/(?!wallt-agent\/(?:health|chat))|\bWebSocket\b|process\.env|document\.cookie/i.test(js)) {
  throw new Error('Browser Studio export contains a non-allowlisted server dependency.');
}

execFileSync(process.execPath,[path.join(root,'scripts','test-pim.js')],{stdio:'inherit'});

console.log('PASS: Information Model Workspace, TPS-PIM-001 records, freeform geometry, transforms, local storage, outputs, and Wallt endpoint boundaries.');
