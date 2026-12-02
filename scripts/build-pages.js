#!/usr/bin/env node
'use strict';

// GitHub Pages export is intentionally isolated from the legacy server app.
// It publishes only the browser-native Studio slice; no API, database, auth,
// billing, Wallt runtime, or private server code is copied into the artifact.

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const sources = {
  html: path.join(root, 'public', 'browser-studio.html'),
  css: path.join(root, 'public', 'css', 'browser-studio.css'),
  js: path.join(root, 'public', 'js', 'browser-studio.js'),
  pim: path.join(root, 'public', 'js', 'pim-codec.mjs'),
  geometry: path.join(root, 'public', 'js', 'curved-surfaces.js'),
};

for (const [label, file] of Object.entries(sources)) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    throw new Error(`Pages build source missing (${label}): ${path.relative(root, file)}`);
  }
}

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(path.join(output, 'css'), { recursive: true });
fs.mkdirSync(path.join(output, 'js'), { recursive: true });

let html = fs.readFileSync(sources.html, 'utf8');
const js = fs.readFileSync(sources.js, 'utf8');
const pim = fs.readFileSync(sources.pim, 'utf8');
const geometry = fs.readFileSync(sources.geometry, 'utf8');
const css = fs.readFileSync(sources.css, 'utf8');
const auditedGeometry = geometry.replace(/\/\*[\s\S]*?\*\//g, '');

html = html
  .replace('href="/css/browser-studio.css"', 'href="./css/browser-studio.css"')
  .replace('src="/js/browser-studio.js"', 'src="./js/browser-studio.js"')
  .replace('href="/"', 'href="./"');

if (html.includes('href="/css/browser-studio.css"') || html.includes('src="/js/browser-studio.js"') || html.includes('href="/"')) {
  throw new Error('Pages export contains unresolved root-absolute asset paths.');
}

// A project Pages URL is hosted below /<repository>/, so root-absolute paths
// would escape the project prefix. Keep this export self-contained and noindex
// until the full product migration and custom-domain cutover are approved.
html = html.replace(
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">\n  <meta name="robots" content="noindex,nofollow">'
);
html = html.replace(
  '</head>',
  '  <meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\' \'unsafe-inline\' https://cdn.jsdelivr.net; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; connect-src \'self\'; font-src \'self\' data:; object-src \'none\'; base-uri \'self\'; frame-ancestors \'none\'">\n</head>'
);

// The optional Wallt connection is same-origin and is only used on the
// server-hosted app. GitHub Pages disables it at runtime and remains local.
const walltCalls = [...js.matchAll(/fetch\('([^']+)'/g)].map(match => match[1]);
const allowedWalltCalls = ['/api/wallt-agent/health', '/api/wallt-agent/chat'];
if (walltCalls.some(route => !allowedWalltCalls.includes(route)) || walltCalls.length !== 2) {
  throw new Error('Pages export rejected: only the two same-origin Wallt endpoints may be referenced.');
}
const auditedJs = js.replace(/fetch\('\/api\/wallt-agent\/(?:health|chat)'/g, 'localProviderCall');

const forbidden = [
  [/\bfetch\s*\(/i, 'unapproved network fetch'],
  [/\bXMLHttpRequest\b/i, 'XMLHttpRequest'],
  [/\bWebSocket\b/i, 'WebSocket'],
  [/\/api\//i, 'API route'],
  [/document\.cookie/i, 'cookie access'],
  [/process\.env/i, 'server environment access'],
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i, 'private key'],
  [/\bsk-(?:live|test)-[A-Za-z0-9]{16,}/i, 'Stripe secret'],
  [/\bsk-[A-Za-z0-9]{24,}/i, 'AI provider key'],
  [/\bgh[pous]_[A-Za-z0-9_]{20,}/i, 'GitHub token'],
  [/\bAKIA[A-Z0-9]{16}\b/i, 'AWS access key'],
  [/(?:postgres|redis):\/\/[^\s:'"]+:[^\s@'"]+@/i, 'database credential URL'],
];

for (const [pattern, label] of forbidden) {
  if (pattern.test(html) || pattern.test(auditedJs) || pattern.test(css) || pattern.test(pim) || pattern.test(auditedGeometry)) {
    throw new Error(`Pages artifact rejected: found forbidden ${label} marker.`);
  }
}

fs.writeFileSync(path.join(output, 'index.html'), html);
fs.writeFileSync(path.join(output, 'css', 'browser-studio.css'), css);
fs.writeFileSync(path.join(output, 'js', 'browser-studio.js'), js);
fs.writeFileSync(path.join(output, 'js', 'pim-codec.mjs'), pim);
fs.writeFileSync(path.join(output, 'js', 'curved-surfaces.js'), geometry);
fs.writeFileSync(
  path.join(output, 'README.txt'),
  'Atlantist Information Model Workspace. Models and TPS-PIM-001 surface-field records are stored in this browser and can be exported as project JSON or a concept SVG sheet. GitHub Pages has local modeling commands; live Wallt requires the server-hosted app and its server-managed provider configuration. Concept geometry and environment inputs are not structural validation.\n'
);

console.log('GitHub Pages artifact built: dist/');
console.log('Included: index.html, css/browser-studio.css, js/browser-studio.js, js/pim-codec.mjs, js/curved-surfaces.js');
console.log('Excluded: server, database, credentials, billing, and collaboration services.');
