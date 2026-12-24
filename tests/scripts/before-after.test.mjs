// A change to a screen that exists is shown before and after: the page is the change track's one version for
// gate 4.9 (no gate of its own), and the example the method gives passes that gate as written.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SCRIPT = path.join(REPO, 'scripts/bos.mjs');
const METHOD = fs.readFileSync(path.join(REPO, 'skills/ux-architecture/references/before-after.md'), 'utf8');
const run = (root, ...args) => spawnSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8' });

test('the recording example passes gate 4.9 on the change track once the page holds a design', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bos-mock-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(path.join(REPO, 'tests/fixtures/acme'), root, { recursive: true });
  assert.equal(run(root, 'new', 'filters', '--title', 'Filters', '--track', 'change', '--reason', 'request').status, 0);
  const dir = path.join(root, '.builderos/initiatives/filters');
  const example = METHOD.match(/```markdown\n([\s\S]*?)```/)[1];
  fs.writeFileSync(path.join(dir, '04-spec.md'), '# Spec\n\n**Touches:** interface (the filters move into the table header)\n');
  fs.writeFileSync(path.join(dir, 'DESIGN.md'), `# Design\n\n## Visual direction\n${example}`);
  const look = () => JSON.parse(run(root, 'gate', '4', '--json').stdout).results.find((r) => r.id === '4.9');
  assert.match(look().detail, /version files not found: design\/before-after\.html/);
  fs.mkdirSync(path.join(dir, 'design'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'design/before-after.html'), '<!doctype html><title>Filters</title><h1>Filters move into the table header</h1><h2>Before</h2><p>Two rows of controls above the table.</p><h2>After</h2><p>One row, inside the header.</p>');
  assert.equal(look().status, 'pass', look().detail);
});

test('every step of the method ends on a completion criterion, and its links resolve', () => {
  const steps = METHOD.split('## Procedure')[1].split('\n## ')[0].split(/^(?=\d+\. )/m).filter((s) => /^\d+\. /.test(s));
  assert.equal(steps.length, 6);
  for (const s of steps) assert.match(s, /Done when /, s.slice(0, 40));
  const base = path.join(REPO, 'skills/ux-architecture/references');
  for (const [, file, anchor] of METHOD.matchAll(/\]\(([^)#\s]*)(?:#([^)]*))?\)/g)) {
    const text = file ? fs.readFileSync(path.join(base, file), 'utf8') : METHOD;
    const slugs = [...text.matchAll(/^#+ (.+)$/gm)].map((m) => m[1].toLowerCase().replace(/[^\w\s-]/g, '').replace(/ /g, '-'));
    if (anchor) assert.ok(slugs.includes(anchor), `${file}#${anchor}`);
  }
});
