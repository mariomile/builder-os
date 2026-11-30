import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

// The work list: one .builderos/WORK.md the script keeps, so the briefing says what is being done, what is next,
// what was built and nobody tried, what waits on a person, and where the last session stopped.
const script = new URL('../../scripts/bos.mjs', import.meta.url).pathname;
const fixture = new URL('../fixtures/acme', import.meta.url).pathname;
function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bos-work-'));
  fs.cpSync(fixture, root, { recursive: true });
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const run = (...a) => spawnSync(process.execPath, [script, ...a, '--root', root], { encoding: 'utf8' });
  const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
  const write = (rel, s) => fs.writeFileSync(path.join(root, rel), s);
  return { run, read, write, root };
}
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r.stdout; };

test('a row moves from todo to doing to built to done, and the briefing opens on the work', (t) => {
  const p = project(t);
  ok(p.run('work', 'add', 'Export to CSV', '--where', 'initiatives/csv-export'));
  ok(p.run('work', 'add', 'Give the reporting key', '--who', 'Dana', '--top'));
  ok(p.run('work', 'start', '1'));
  let brief = ok(p.run('brief'));
  const lines = brief.split('\n');
  assert.match(lines[0], /^Doing: #1 Export to CSV/, 'the work comes first');
  assert.match(brief, /Waiting on you: #2 Give the reporting key \(Dana\)/);
  assert.match(brief, /CSV export \(feature track, cycle 1\): phase 2 Define.*; next on it: /, 'the initiative is one line');
  assert.doesNotMatch(brief, /^No overrides\./m);
  const built = p.run('work', 'built', '1');
  assert.equal(built.status, 2, 'built needs how to try it');
  assert.match(built.stderr, /--try/);
  ok(p.run('work', 'built', '1', '--try', 'open /reports and press Export'));
  assert.match(ok(p.run('brief')), /1 built and never tried \(#1 Export to CSV\)/);
  const agent = p.run('work', 'done', '1', '--tried-by', 'Claude');
  assert.equal(agent.status, 2, 'the agent does not count as having tried it');
  const bare = p.run('work', 'done', '1');
  assert.equal(bare.status, 2);
  assert.match(bare.stderr, /--tried-by/);
  ok(p.run('work', 'done', '1', '--tried-by', 'Dana: the file opens in Excel'));
  const md = p.read('.builderos/WORK.md');
  assert.match(section(md, 'Closed'), /\| 1 \| Export to CSV \| done \|.*tried: Dana: the file opens in Excel \d{4}-\d{2}-\d{2}/);
  assert.doesNotMatch(section(md, 'Open'), /Export to CSV/);
});

test('work with nothing to try closes with the reason; a person\'s own row closes on their word', (t) => {
  const p = project(t);
  ok(p.run('work', 'add', 'Rename the reports module'));
  ok(p.run('work', 'add', 'Sign the data agreement', '--who', 'Dana'));
  assert.equal(p.run('work', 'done', '1').status, 2, 'agent work a person could see goes through to try first');
  ok(p.run('work', 'done', '1', '--no-try', 'a rename, nothing changes on screen'));
  ok(p.run('work', 'done', '2'));
  assert.match(p.read('.builderos/WORK.md'), /nothing to try: a rename/);
  assert.equal(p.run('work', 'drop', '3').status, 2);
});

test('the handoff opens the next briefing; a row doing for a week is named', (t) => {
  const p = project(t);
  ok(p.run('work', 'add', 'Scheduled exports', '--status', 'doing'));
  ok(p.run('work', 'handoff', '--did', 'Built the schedule form', '--stopped', 'the cron job is half written', '--next', 'finish the cron job', '--by', 'Dana'));
  const brief = ok(p.run('brief'));
  assert.match(brief.split('\n')[0], /^Last session \(\d{4}-\d{2}-\d{2}, Dana\): Built the schedule form Stopped at: the cron job is half written/);
  assert.match(brief, /^Next: finish the cron job; then /m);
  p.write('.builderos/WORK.md', p.read('.builderos/WORK.md').replace(/\| \d{4}-\d{2}-\d{2} \|\n/, '| 2026-01-01 |\n'));
  assert.match(ok(p.run('brief')), /#1 doing for more than 7 days/);
});

test('a list kept by hand imports as rows, a table or its ### headings, without duplicates', (t) => {
  const p = project(t);
  p.write('ROADMAP-old.md', `# Old\n\n## To test\n| What | Where it is built | How to try it | Blocked by |\n|---|---|---|---|\n| Scheduled exports | PR #12 | open /schedules | Nothing |\n| Slack delivery | PR #14 | post to #test | the Slack app |\n\n## To do\n### 1. Team digests\n**Waits on:** CSV export\n### 2. new: Billing\n`);
  assert.match(ok(p.run('work', 'import', 'ROADMAP-old.md', '--section', 'To test', '--status', 'to try')), /Imported 2 rows as to try/);
  assert.match(ok(p.run('work', 'import', 'ROADMAP-old.md', '--section', 'To do')), /Imported 2 rows as todo/);
  assert.match(ok(p.run('work', 'import', 'ROADMAP-old.md', '--section', 'To do')), /Imported 0 rows.*2 already listed/);
  const md = p.read('.builderos/WORK.md');
  assert.match(md, /\| 1 \| Scheduled exports \| to try \|  \|  \| PR #12 \| open \/schedules \|/, '"Nothing" blocking leaves Waits on empty');
  assert.match(md, /\| 2 \| Slack delivery \| to try \|  \| the Slack app \|/);
  assert.match(md, /\| 3 \| Team digests \| todo \|  \| CSV export \|/);
  assert.match(md, /\| 4 \| Billing \| todo \|/);
});

test('the status page shows what waits on a person and what is next from the work list', (t) => {
  const p = project(t);
  ok(p.run('work', 'add', 'Export to CSV'));
  ok(p.run('work', 'add', 'Give the reporting key', '--who', 'Dana'));
  ok(p.run('work', 'add', 'Scheduled exports', '--status', 'to try', '--try', 'open /schedules'));
  ok(p.run('page'));
  const html = p.read('.builderos/index.html');
  assert.match(html, /<a href="#work">#2 Give the reporting key<\/a>/);
  assert.match(html, /<a href="#work">try #3 Scheduled exports: open \/schedules<\/a>/);
  assert.match(html, /<li><strong>#1 Export to CSV<\/strong><\/li>/);
  assert.match(p.read('.builderos/STATUS.md'), /- \*\*#1 Export to CSV\*\*/);
});

test('init starts an empty work list; without one the board says how to start', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bos-work-init-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const run = (...a) => spawnSync(process.execPath, [script, ...a, '--root', root], { encoding: 'utf8' });
  fs.mkdirSync(path.join(root, '.builderos'));
  assert.match(ok(run('work')), /No WORK\.md yet/);
  ok(run('init'));
  assert.match(fs.readFileSync(path.join(root, '.builderos/WORK.md'), 'utf8'), /^# WORK/);
  assert.match(ok(run('work')), /Doing: nothing in progress/);
});

function section(md, name) {
  const m = md.split(/^## /m).find((s) => s.startsWith(name));
  return m || '';
}
