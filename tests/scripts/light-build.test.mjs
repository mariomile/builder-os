// The build as small teams ship it: a slice is done when it works in the running app and a capture shows it, tests go
// where a break does damage and the rest is tried by hand, the build track drops the checks that belong to the startup
// path, and the end of a turn catches a work list that fell behind the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.resolve(HERE, '../../scripts/bos.mjs');
const FIXTURE = path.resolve(HERE, '../fixtures/acme');

const run = (root, args, input) => {
  const sep = args.indexOf('--');
  const cli = sep < 0 ? [...args, '--root', root] : [...args.slice(0, sep), '--root', root, ...args.slice(sep)];
  return spawnSync(process.execPath, [SCRIPT, ...cli], { cwd: root, encoding: 'utf8', input });
};
const gate = (root, n) => {
  const j = JSON.parse(run(root, ['gate', String(n), '--json']).stdout);
  return { ...j, by: Object.fromEntries(j.results.map((x) => [x.id, x.status])), detail: Object.fromEntries(j.results.map((x) => [x.id, x.detail])) };
};
const DIR = (root) => path.join(root, '.builderos/initiatives/proposals');
const write = (root, file, body) => { const p = path.join(DIR(root), file); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };

function buildTrack() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bos-light-'));
  fs.cpSync(FIXTURE, root, { recursive: true });
  assert.equal(run(root, ['new', 'proposals', '--title', 'Proposal builder', '--track', 'build', '--reason', 'the idea is clear']).status, 0);
  fs.mkdirSync(path.join(root, 'test'), { recursive: true });
  fs.writeFileSync(path.join(root, 'test/totals.test.mjs'), "import test from 'node:test';\ntest('totals add up', () => {});\n");
  return root;
}
const SPEC = (touches) => `# Spec — Proposal builder\n\n${touches}\n## Acceptance criteria\n| # | Criterion | Flow |\n|---|---|---|\n| 1 | The proposal total matches the sum of the lines | build |\n| 2 | The proposal opens as a page to send | build |\n\n## Out of scope\n| Item | Kind | Reason |\n|---|---|---|\n| e-signature | not now | send by email first |\n`;
const PLAN = (root, row2) => {
  const runLine = run(root, ['run-check', '--label', 'totals', '--', process.execPath, '--test', 'test/totals.test.mjs']).stdout.match(/\*\*Run:\*\* (.+)/)[1];
  return `# Build — Proposal builder\n\n## Plan\n**Accepted:** Mario · 2026-11-30T09:00:00Z\n\n## Slices\n| # | Slice | Files | Status |\n|---|---|---|---|\n| 1 | a proposal from the three sheets | src/proposal.ts | done |\n\n## Acceptance criteria to tests\n| # | Criterion | Test | Result |\n|---|---|---|---|\n| 1 | total matches | test/totals.test.mjs | pass |\n${row2}\n\n## Test output\n**Run:** ${runLine}\n\n## Scope check\n| Out-of-scope item | Built? |\n|---|---|\n| e-signature | no |\n\n## Reports\n### 1 a proposal from the three sheets\n**Did:** a proposal comes out of the three sheets in one click.\n**Try:** \`pnpm dev\`, then New proposal\n**Seen:** https://github.com/acme/proposals/pull/4\n`;
};

test('on the build track a criterion with nothing to damage is tried by hand with a capture, and the model checks it is harmless', () => {
  const root = buildTrack();
  write(root, '04-spec.md', SPEC('**Touches:** interface (the proposal page)\n'));
  write(root, '05-build-plan.md', PLAN(root, '| 2 | opens as a page | by hand: soon | pass |'));
  let g = gate(root, 5);
  assert.equal(g.by['5.1'], 'fail');
  assert.match(g.detail['5.1'], /"by hand:" without a capture: 2/);
  write(root, '05-build-plan.md', PLAN(root, '| 2 | opens as a page | by hand: https://github.com/acme/proposals/pull/4 | pass |'));
  g = gate(root, 5);
  assert.equal(g.by['5.1'], 'pass', g.detail['5.1']);
  assert.match(g.detail['5.1'], /1 mapped to existing test files, 1 tried by hand with a capture/);
  assert.equal(g.by['5.20'], 'judge');
  assert.match(g.detail['5.20'], /money, an action leaving the product/);
  assert.notEqual(g.by['5.2'], 'fail', g.detail['5.2']);
});

test('the build track drops what belongs to the startup path, keeps the machine checks, and the security review where money or data is touched', () => {
  const root = buildTrack();
  write(root, '04-spec.md', SPEC('**Touches:** interface (the proposal page)\n'));
  write(root, '05-build-plan.md', PLAN(root, '| 2 | opens as a page | by hand: https://github.com/acme/proposals/pull/4 | pass |'));
  let g = gate(root, 5);
  for (const id of ['5.12', '5.13', '5.14', '5.15']) assert.equal(g.by[id], 'skip', id);
  assert.notEqual(g.by['5.10'], 'skip', 'the machine checks in CI are the net against regressions');
  assert.notEqual(g.by['5.8'], 'skip');
  assert.equal(g.by['5.9'], 'fail', 'a screen is still looked at in its hard states');
  assert.equal(g.by['5.6'], 'pass', `no seams, risks or plain-words summary owed on the build track: ${g.detail['5.6']}`);
  assert.equal(g.by['5.18'], 'pass', g.detail['5.18']);
  write(root, '04-spec.md', SPEC('**Touches:** interface (the proposal page), money (the totals)\n'));
  g = gate(root, 5);
  assert.notEqual(g.by['5.13'], 'skip', 'money calls the security review in');
});

function gitProject() {
  const root = buildTrack();
  const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' });
  git('init', '-q'); git('config', 'user.email', 't@t'); git('config', 'user.name', 't');
  fs.writeFileSync(path.join(root, '.builderos/WORK.md'), '# WORK\n\n## Last session\n**Did:** nothing yet\n\n## Open\n| # | What | Status | Who | Waits on | Where | Try | Updated |\n|---|---|---|---|---|---|---|---|\n\n## Closed\n| # | What | Status | Who | Waits on | Where | Try | Updated |\n|---|---|---|---|---|---|---|---|\n');
  git('add', '-A'); git('commit', '-qm', 'start');
  return { root, git };
}

test('the end of a turn blocks once when the code moved and WORK.md did not, and lets the second pass through', () => {
  const { root } = gitProject();
  const stop = (payload = {}) => run(root, ['stop'], JSON.stringify(payload)).stdout.trim();
  assert.equal(stop(), '', 'nothing changed: silent');
  fs.writeFileSync(path.join(root, 'src.js'), 'export const x = 1;\n');
  const out = JSON.parse(stop());
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /1 changed file not committed/);
  assert.match(out.reason, /rewrite Last session/);
  assert.equal(stop(), '', 'the same state of the code is flagged once');
  fs.writeFileSync(path.join(root, 'src2.js'), 'export const y = 2;\n');
  assert.equal(stop({ stop_hook_active: true }), '', 'the stop the block caused goes through');
  assert.equal(JSON.parse(stop()).decision, 'block', 'a new state of the code is flagged again');
  fs.appendFileSync(path.join(root, '.builderos/WORK.md'), '\n');
  assert.equal(stop(), '', 'WORK.md moved with the code');
});

test('vendor --hooks registers the end-of-turn check in the project, once', () => {
  const { root } = gitProject();
  assert.equal(run(root, ['vendor', '--hooks']).status, 0);
  const cfg = JSON.parse(fs.readFileSync(path.join(root, '.claude/settings.json'), 'utf8'));
  assert.match(cfg.hooks.Stop[0].hooks[0].command, /\.builderos\/bin\/bos\.mjs" stop$/);
  assert.match(run(root, ['vendor', '--hooks']).stdout, /already runs the end-of-turn check/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, '.claude/settings.json'), 'utf8')).hooks.Stop.length, 1);
  fs.writeFileSync(path.join(root, 'src.js'), 'x\n');
  assert.equal(run(root, ['stop'], '{}').stdout.trim(), '', 'the plugin copy steps aside for the project copy');
  const vendored = spawnSync(process.execPath, [path.join(root, '.builderos/bin/bos.mjs'), 'stop', '--root', root], { cwd: root, encoding: 'utf8', input: '{}' });
  assert.equal(JSON.parse(vendored.stdout).decision, 'block');
});
