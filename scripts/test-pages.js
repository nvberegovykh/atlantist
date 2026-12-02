#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const required = [
  'index.html',
  'css/browser-studio.css',
  'js/browser-studio.js',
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

for (const marker of ['id="model-canvas"', 'id="element-list"', 'id="properties"', 'id="export-project"', 'data-mode="graph"', 'data-mode="sheets"', 'data-mode="wallt"', 'id="export-sheet"']) {
  if (!html.includes(marker)) throw new Error(`Polywave Studio markup missing: ${marker}`);
}
for (const marker of ['./css/browser-studio.css', './js/browser-studio.js', 'href="./"']) {
  if (!html.includes(marker)) throw new Error(`Relative Pages asset reference missing: ${marker}`);
}
for (const marker of ['localStorage', 'import * as THREE', 'OrbitControls', 'function parseProject(data)', 'function polywaveGeometry(e)', 'function localProposal(prompt)', 'function planSvg()', 'atlantist-polywave-project']) {
  if (!js.includes(marker)) throw new Error(`Browser Studio runtime marker missing: ${marker}`);
}
const apiCalls = [...js.matchAll(/fetch\('([^']+)'/g)].map(match => match[1]);
if (apiCalls.length !== 2 || apiCalls.some(route => !['/api/wallt-agent/health','/api/wallt-agent/chat'].includes(route))) {
  throw new Error('Studio may only call the existing same-origin Wallt endpoints.');
}
if (/\/api\/(?!wallt-agent\/(?:health|chat))|\bWebSocket\b|process\.env|document\.cookie/i.test(js)) {
  throw new Error('Browser Studio export contains a non-allowlisted server dependency.');
}

console.log('PASS: Polywave Studio artifact, geometry, local storage, outputs, and Wallt endpoint boundaries.');
