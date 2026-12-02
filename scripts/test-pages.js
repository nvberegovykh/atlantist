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

for (const marker of ['id="model-canvas"', 'id="element-list"', 'id="properties"', 'id="export-project"', 'href="https://atlantist.cloud/app"']) {
  if (!html.includes(marker)) throw new Error(`Studio launch markup missing: ${marker}`);
}
for (const marker of ['./css/browser-studio.css', './js/browser-studio.js', 'href="./"']) {
  if (!html.includes(marker)) throw new Error(`Relative Pages asset reference missing: ${marker}`);
}
for (const marker of ['localStorage', 'import * as THREE', 'OrbitControls', 'function parseProject(data)', 'escapeAttr(e.id)', 'Project exceeds the 5,000 element preview limit']) {
  if (!js.includes(marker)) throw new Error(`Browser Studio runtime marker missing: ${marker}`);
}
if (/\bfetch\s*\(|\/api\/|\bWebSocket\b|process\.env/i.test(js)) {
  throw new Error('Browser Studio export must not require an application API or server environment.');
}

console.log('PASS: GitHub Pages artifact structure, full-workspace entry point, and browser-only boundary checks.');
