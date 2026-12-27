#!/usr/bin/env node
// Self-contained regression test suite for the n8n Teamup volunteer overview.
// Zero dependencies — run from the repository root with:  node tests/test-workflow-xss.js
//
// Covers:
//   1. Workflow export hygiene (structure, no credentials, placeholders intact)
//   2. HTML escaping in BOTH Code nodes (XSS payloads remain inert)
//   3. Unchanged business logic (grouping, <br> joins, signup formatting)
//   4. Bundled sample/demo artifacts (well-formed, synthetic data only)
//   5. Frontend config example (placeholders only, valid syntax)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('PASS - ' + name); }
  else { fail++; console.log('FAIL - ' + name + (extra ? ' (' + extra + ')' : '')); }
};

// Synthetic input in the REAL Edit Fields schema (Datum, Zeit, Name, Angemeldet, Helfer),
// including XSS payloads. Helfer values are ';'-separated as in production.
const FIXTURE = [
  { Datum: '01.03.2026', Zeit: '09:00 – 13:00', Name: 'Bergpicknick <script>globalThis.__xssA=1</script>', Angemeldet: '5', Helfer: '<img src=x onerror=globalThis.__xssB=1>;Anna B' },
  { Datum: '02.03.2026', Zeit: '10:00 – 12:00', Name: 'Waldlauf " onload=globalThis.__xssC=1 ', Angemeldet: '3', Helfer: 'Ben&Co <b>bold</b>;Clara \'C\'' },
  { Datum: '03.03.2026', Zeit: '19:30 – 22:00', Name: 'Kulturabend', Angemeldet: '12', Helfer: 'Dana <script>globalThis.__xssD=1</script>' },
  { Datum: '03.03.2026', Zeit: '14:00 – 16:00', Name: 'Familientag', Angemeldet: '7', Helfer: 'Erika Mustermann;Max Beispiel' },
];

function runCodeNode(jsCode) {
  const ctx = { $input: { all: () => FIXTURE.map(r => ({ json: r })) } };
  // n8n executes Code-node jsCode as a function body (top-level return allowed)
  const out = vm.runInNewContext('(function(){' + jsCode + '\n})()', ctx, { timeout: 5000 });
  if (!Array.isArray(out) || out.length !== 1 || typeof out[0].json.html !== 'string') {
    throw new Error('Code node did not return [{json:{html}}]');
  }
  return out[0].json.html;
}

// ---------- 1. Workflow export hygiene ----------
const wfPath = path.join(ROOT, 'n8n-workflow', 'teamup-volunteer-overview.json');
let wf;
try { wf = JSON.parse(fs.readFileSync(wfPath, 'utf8')); check('W1 workflow JSON parses', true); }
catch (e) { check('W1 workflow JSON parses', false, e.message); process.exit(1); }

check('W2 exactly 10 nodes', wf.nodes.length === 10);
check('W3 no credentials embedded', !JSON.stringify(wf).includes('"credentials"'));
check('W4 no instance metadata (meta/id/versionId)', !wf.meta && !wf.id && !wf.versionId);
check('W5 subcalendar IDs are placeholders', (JSON.stringify(wf).match(/YOUR_SUBCALENDAR_ID/g) || []).length >= 2);
check('W6 webhook paths are generic', JSON.stringify(wf).includes('"teamup-volunteer-overview"'));
const codeNodes = wf.nodes.filter(n => n.parameters && n.parameters.jsCode);
check('W7 exactly 2 Code nodes, both contain escapeHtml', codeNodes.length === 2 && codeNodes.every(n => n.parameters.jsCode.includes('const escapeHtml')));
{
  const names = new Set(wf.nodes.map(n => n.name));
  let ok = true;
  for (const [src, outs] of Object.entries(wf.connections)) {
    if (!names.has(src)) ok = false;
    for (const outputs of Object.values(outs))
      for (const group of outputs)
        for (const t of group) if (!names.has(t.node)) ok = false;
  }
  check('W8 connections reference existing nodes', ok);
}

// ---------- 2+3. Escaping + business logic, per Code node ----------
for (const node of codeNodes) {
  const tag = node.name;
  let html;
  try { html = runCodeNode(node.parameters.jsCode); check('E0 [' + tag + '] executes in VM sandbox', true); }
  catch (e) { check('E0 [' + tag + '] executes in VM sandbox', false, e.message); continue; }

  // XSS payloads must NOT appear raw
  check('E1 [' + tag + '] no raw <script> injection', !html.includes('<script>globalThis'));
  check('E2 [' + tag + '] no raw <img onerror', !html.includes('<img src=x'));
  check('E3 [' + tag + '] no raw <b> from data', !html.includes('<b>bold</b>'));
  // ...but must appear escaped
  check('E4 [' + tag + '] script tag escaped', html.includes('&lt;script&gt;globalThis.__xssA=1&lt;/script&gt;'));
  check('E5 [' + tag + '] img payload escaped', html.includes('&lt;img src=x onerror=globalThis.__xssB=1&gt;'));
  check('E6 [' + tag + '] double quote escaped', html.includes('&quot; onload=globalThis.__xssC=1'));
  check('E7 [' + tag + '] ampersand escaped first (no double-escape)', html.includes('Ben&amp;Co &lt;b&gt;bold&lt;/b&gt;') && !html.includes('&amp;lt;') && !html.includes('&amp;amp;'));
  check('E8 [' + tag + '] single quote escaped', html.includes('Clara &#39;C&#39;'));
  // Intentional markup survives
  check('E9 [' + tag + '] <br> helper joins intact', html.includes('Anna B') && (html.match(/<br>/g) || []).length >= 3);
  // Business logic unchanged
  check('E10 [' + tag + '] benign content intact', html.includes('Kulturabend') && html.includes('Familientag') && html.includes('Max Beispiel'));
  check('E11 [' + tag + '] signup formatting', html.includes('<td class="signups">5</td>') && html.includes('<td class="signups">12</td>'));
  // Structure: 1 table, 5 <th>, one <tr> per input row, 5 <td> per row
  const cnt = re => (html.match(re) || []).length;
  check('E12 [' + tag + '] single balanced table', cnt(/<table>/g) === 1 && cnt(/<\/table>/g) === 1);
  check('E13 [' + tag + '] 5 header cells', cnt(/<th>/g) === 5);
  check('E14 [' + tag + '] one row per input item', cnt(/<tr class="group-[ab]">/g) === FIXTURE.length);
  check('E15 [' + tag + '] 5 cells per row, balanced', cnt(/<td\b/g) === FIXTURE.length * 5 && cnt(/<\/td>/g) === FIXTURE.length * 5 && cnt(/<tr\b/g) === cnt(/<\/tr>/g));
  check('E16 [' + tag + '] doctype + html/head/body present', html.includes('<!DOCTYPE html>') && html.includes('<html lang="de">') && html.includes('</head>') && html.includes('</body>'));
  // Group classes: toggle flips when the date changes (rows: a, b, a, a)
  const classes = (html.match(/<tr class="(group-[ab])">/g) || []).map(m => m.match(/group-[ab]/)[0]);
  check('E17 [' + tag + '] date grouping alternation', JSON.stringify(classes) === JSON.stringify(['group-a', 'group-b', 'group-a', 'group-a']), classes.join(','));
}

// Both Code nodes must render identical tables (they differ only in height/title styling)
{
  const [a, b] = codeNodes.map(n => runCodeNode(n.parameters.jsCode));
  const table = h => h.slice(h.indexOf('<table>'), h.indexOf('</table>') + 8);
  check('E18 both Code nodes render byte-identical tables', table(a) === table(b));
}

// ---------- 4. Bundled sample artifacts ----------
{
  const sh = fs.readFileSync(path.join(ROOT, 'examples', 'sample-response.html'), 'utf8');
  const cnt = re => (sh.match(re) || []).length;
  check('S1 sample HTML balanced tags', cnt(/<table>/g) === cnt(/<\/table>/g) && cnt(/<tr\b/g) === cnt(/<\/tr>/g) && cnt(/<td\b/g) === cnt(/<\/td>/g));
  check('S2 sample HTML has exactly one <script> (page own)', cnt(/<script>/g) === 1 && /<script>\s*function shareWhatsApp/.test(sh));
  check('S3 sample contains only synthetic names', ['Erika Mustermann', 'Max Beispiel', 'Clara Sinnfrei', 'Solgar Testfall'].every(n => sh.includes(n)));
  check('S4 sample HTML declares doctype', sh.includes('<!DOCTYPE html>'));
  try { JSON.parse(fs.readFileSync(path.join(ROOT, 'examples', 'sample-response.json'), 'utf8')); check('S5 sample-response.json valid', true); }
  catch (e) { check('S5 sample-response.json valid', false, e.message); }
}

// ---------- 5. Frontend config example ----------
{
  const cfgPath = path.join(ROOT, 'frontend', 'config.example.js');
  const cfg = fs.readFileSync(cfgPath, 'utf8');
  check('C1 config example uses placeholders only', cfg.includes('YOUR-N8N-DOMAIN') && cfg.includes('YOUR-WEBHOOK-PATH'));
  try { new vm.Script(cfg); check('C2 config example syntax valid', true); }
  catch (e) { check('C2 config example syntax valid', false, e.message); }
  const idx = fs.readFileSync(path.join(ROOT, 'frontend', 'index.html'), 'utf8');
  check('C3 index.html uses textContent for status (no innerHTML)', idx.includes('textContent') && !/\.innerHTML\s*=/.test(idx));
  check('C4 index.html has no hardcoded webhook URL', !/webhook\/[A-Za-z0-9-]{8,}/.test(idx.replace(/webhook\/YOUR-WEBHOOK-PATH/g, '')));
}

console.log('\n' + (fail === 0 ? 'ALL TESTS PASSED' : 'FAILURES: ' + fail) + ' — ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail === 0 ? 0 : 1);