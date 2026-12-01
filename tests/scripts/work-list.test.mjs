import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

// The work list: .builderos/WORK.md, written by the model in a fixed format and read by the script, so the briefing
// says what is being done, what is next, what was built and nobody tried, what waits on a person, and where the last
// session stopped.
const script = new URL('../../scripts/bos.mjs', import.meta.url).pathname;
const fixture = new URL('../fixtures/acme', import.meta.url).pathname;
const HEAD = '| # | What | Status | Who | Waits on | Where | Try | Updated |\n|---|---|---|---|---|---|---|---|';
const today = new Date().toISOString().slice(0, 10);
const WORK = (open, closed = '', last = '') => `# WORK\n\nThe work list.\n\n${last}## Open\n${HEAD}\n${open}\n\n## Closed\n${HEAD}\n${closed}\n`;
const LAST = `## Last session\n**Date:** ${today} · **By:** Dana\n**Did:** Built the schedule form\n**Stopped at:** the cron job is half written\n**Next:** finish the cron job\n\n`;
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

test('the briefing opens on the work: last session, doing, next, what waits on the person', (t) => {
  const p = project(t);
  p.write('.builderos/WORK.md', WORK([
    `| 4 | Scheduled exports | doing | | | initiatives/csv-export | | ${today} |`,
    `| 6 | Give the reporting key | todo | Dana | | | | ${today} |`,
    `| 7 | Team digests | todo | | CSV export | | | ${today} |`,
    `| 3 | Slack delivery | to try | | | PR #14 | post to #test | ${today} |`,
  ].join('\n'), '', LAST));
  const lines = ok(p.run('brief')).split('\n');
  assert.match(lines[0], /^Last session \(\d{4}-\d{2}-\d{2}, Dana\): Built the schedule form Stopped at: the cron job is half written/);
  assert.match(lines[1], /^Doing: #4 Scheduled exports/);
  assert.match(lines[2], /^Next: finish the cron job; then #7 Team digests \(waits on CSV export\)/);
  assert.match(lines[3], /^Waiting on you: #6 Give the reporting key \(Dana\); 1 built and never tried \(#3 Slack delivery\)/);
  assert.match(lines[4], /CSV export \(feature track, cycle 1\): phase 2 Define.*; next on it: /, 'the initiative is one line');
  assert.match(ok(p.run('work')), /^Last session/);
});

test('done needs a person who tried it, or the reason there is nothing to try', (t) => {
  const p = project(t);
  p.write('.builderos/WORK.md', WORK('', [
    `| 1 | Export to CSV | done | | | PR #9 | tried: Dana: the file opens in Excel ${today} | ${today} |`,
    `| 2 | Rename the module | done | | | | nothing to try: a rename | ${today} |`,
    `| 3 | Billing page | done | | | | open /billing | ${today} |`,
    `| 5 | Digest mail | done | | | | tried: Claude ran it | ${today} |`,
  ].join('\n')));
  const brief = ok(p.run('brief'));
  assert.match(brief, /#3 done with no "tried: \{person\}/);
  assert.match(brief, /#5 tried by the agent: a person tries it/);
  assert.doesNotMatch(brief, /#1[,\s]|#2[,\s]/);
});

test('a row doing for a week, a wrong status and a row in the wrong table are named', (t) => {
  const p = project(t);
  p.write('.builderos/WORK.md', WORK([
    '| 1 | Scheduled exports | doing | | | | | 2026-01-01 |',
    `| 2 | Slack | blocked | | | | | ${today} |`,
    `| 3 | Billing | done | | | | nothing to try: x | ${today} |`,
  ].join('\n')));
  const brief = ok(p.run('brief'));
  assert.match(brief, /#1 doing for more than 7 days/);
  assert.match(brief, /WORK\.md: #2 has status "blocked"/);
  assert.match(brief, /#3 in the wrong table/);
});

test('the status page shows what waits on a person and what is next from the work list', (t) => {
  const p = project(t);
  p.write('.builderos/WORK.md', WORK([
    `| 1 | Export to CSV | todo | | | | | ${today} |`,
    `| 2 | Give the reporting key | todo | Dana | | | | ${today} |`,
    `| 3 | Scheduled exports | to try | | | | open /schedules | ${today} |`,
  ].join('\n')));
  ok(p.run('page'));
  const html = p.read('.builderos/index.html');
  assert.match(html, /<a href="#work">#2 Give the reporting key<\/a>/);
  assert.match(html, /<a href="#work">try #3 Scheduled exports: open \/schedules<\/a>/);
  assert.match(html, /<li><strong>#1 Export to CSV<\/strong><\/li>/);
  assert.ok(!fs.existsSync(path.join(p.root, '.builderos/STATUS.md')), 'one page, no Markdown twin: WORK.md is the Markdown');
});

test('init writes an empty work list in the format the briefing reads', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bos-work-init-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const run = (...a) => spawnSync(process.execPath, [script, ...a, '--root', root], { encoding: 'utf8' });
  fs.mkdirSync(path.join(root, '.builderos'));
  assert.match(ok(run('work')), /No WORK\.md yet/);
  ok(run('init'));
  assert.match(fs.readFileSync(path.join(root, '.builderos/WORK.md'), 'utf8'), /^# WORK[\s\S]*## Open\n\| # \| What \| Why \| Status/);
  assert.match(ok(run('work')), /Doing: nothing in progress/);
});

const git = (cwd, ...a) => spawnSync('git', a, { cwd, encoding: 'utf8' });
test('commits to the code after WORK.md last changed are named: the list must follow the work', (t) => {
  const p = project(t);
  p.write('.builderos/WORK.md', WORK(`| 1 | Export to CSV | doing | | | | | ${today} |`));
  for (const a of [['init', '-q'], ['config', 'user.email', 't@t'], ['config', 'user.name', 't'], ['add', '-A'], ['commit', '-qm', 'start']]) git(p.root, ...a);
  assert.doesNotMatch(ok(p.run('brief')), /commits? to the code since WORK\.md/);
  fs.writeFileSync(path.join(p.root, 'src.js'), 'x');
  git(p.root, 'add', '-A'); git(p.root, 'commit', '-qm', 'code');
  assert.match(ok(p.run('brief')), /1 commit to the code since WORK\.md last changed/);
  p.write('.builderos/WORK.md', WORK(`| 1 | Export to CSV | to try | | | | open /x | ${today} |`));
  git(p.root, 'add', '-A'); git(p.root, 'commit', '-qm', 'work');
  assert.doesNotMatch(ok(p.run('brief')), /since WORK\.md last changed/);
});

test('every message carries one short line to keep WORK.md true, with or without an active initiative', (t) => {
  const p = project(t);
  const ctx = () => JSON.parse(spawnSync(process.execPath, [script, 'context', '--root', p.root], { input: '{"prompt":"go","session_id":"s"}', encoding: 'utf8' }).stdout || '{}');
  p.write('.builderos/WORK.md', WORK(''));
  assert.match(ctx().hookSpecificOutput.additionalContext, /Keep \.builderos\/WORK\.md true as you work/);
  p.write('.builderos/local.json', '{}');
  for (const f of fs.readdirSync(path.join(p.root, '.builderos/initiatives'))) {
    const sp = path.join(p.root, '.builderos/initiatives', f, 'state.json');
    fs.writeFileSync(sp, fs.readFileSync(sp, 'utf8').replace(/"status": "(open|paused)"/, '"status": "closed"'));
  }
  assert.match(ctx().hookSpecificOutput.additionalContext, /^BuilderOS: Keep \.builderos\/WORK\.md true/);
});

test('one capture per label: a newer run replaces an earlier one no document cites', (t) => {
  const p = project(t);
  const run = () => ok(spawnSync(process.execPath, [script, 'run-check', '--label', 'verify', '--initiative', 'csv-export', '--root', p.root, '--', process.execPath, '-e', 'console.log(1)'], { encoding: 'utf8' })).match(/\*\*Run:\*\*\s*(\S+)/)[1];
  const first = run();
  const second = run();
  const runs = path.join(p.root, '.builderos/initiatives/csv-export/evidence/runs');
  assert.ok(!fs.existsSync(path.join(p.root, first)) && fs.existsSync(path.join(p.root, second)));
  assert.equal(fs.readdirSync(runs).length, 2, 'one record and its log');
  fs.appendFileSync(path.join(p.root, '.builderos/initiatives/csv-export/02-definition.md'), `\n**Run:** ${second}\n`);
  run();
  assert.ok(fs.existsSync(path.join(p.root, second)), 'a capture a document cites stays');
});

test('a build initiative is one INITIATIVE.md: every part read where the four documents were', (t) => {
  const p = project(t);
  ok(p.run('new', 'digests', '--title', 'Digests', '--track', 'build', '--reason', 'clear idea'));
  const dir = '.builderos/initiatives/digests/';
  p.write(dir + 'INITIATIVE.md', '# Initiative: Digests\n\n**Building:** a weekly digest\n**Why:** managers rebuild it by hand\n**For:** Dana\n**Done when:** the digest arrives Monday\n**Not:** a dashboard\n\n# Request\n\n## Need\nx\n\n# Bet\n\n## Selected: B — mail\n\n# Spec\n\n## Scope\nx\n');
  ok(p.run('page'));
  const html = p.read('.builderos/index.html');
  assert.match(html, /<dt>Building<\/dt><dd>a weekly digest<\/dd>/);
  assert.match(html, /INITIATIVE\.md/);
  assert.ok(!fs.existsSync(path.join(p.root, dir, 'BRIEF.md')));
});

test('init writes no ROADMAP.md: the direction lives in PRODUCT.md, the work in WORK.md; the page leads with a timeline', (t) => {
  const p = project(t);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bos-work-nr-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const run = (...a) => spawnSync(process.execPath, [script, ...a, '--root', root], { encoding: 'utf8' });
  fs.mkdirSync(path.join(root, '.builderos'));
  ok(run('init'));
  assert.ok(!fs.existsSync(path.join(root, '.builderos/ROADMAP.md')));
  ok(run('new', 'x', '--track', 'build', '--reason', 'r'));
  ok(run('roadmap'));
  p.write('.builderos/WORK.md', WORK(`| 2 | Billing | todo | | | | | ${today} |`, `| 1 | CSV export | done | | | | tried: Dana: ok | 2026-11-27 |`));
  ok(p.run('page'));
  const html = p.read('.builderos/index.html');
  assert.ok(html.indexOf('class="timeline"') < html.indexOf('id="goals"'));
  assert.match(html, /<li class="done"><span class="when">2026-11-27<\/span><span class="what">#1 CSV export<\/span>/);
  assert.match(html, /<li class="next"><span class="when">next<\/span><span class="what">#2 Billing<\/span>/);
});

const HEAD_WHY = '| # | What | Why | Status | Who | Waits on | Where | Try | Updated |\n|---|---|---|---|---|---|---|---|---|';
const WORK_WHY = (open, closed = '') => `# WORK\n\nThe work list.\n\n## Open\n${HEAD_WHY}\n${open}\n\n## Closed\n${HEAD_WHY}\n${closed}\n`;

test('every open row says why: the PRODUCT.md goal it moves; a list without the column is asked to add it', (t) => {
  const p = project(t);
  p.write('.builderos/WORK.md', WORK(`| 7 | Team digests | todo | | | | | ${today} |`));
  assert.match(ok(p.run('brief')), /WORK\.md has no Why column/);
  assert.match(ok(p.run('brief')), /#7 Team digests/, 'the old shape still parses by its header');
  p.write('.builderos/WORK.md', WORK_WHY([`| 7 | Team digests | | todo | | | | | ${today} |`, `| 8 | Slack delivery | managers read the week without opening the app | todo | | | | | ${today} |`].join('\n')));
  const brief = ok(p.run('brief'));
  assert.match(brief, /#7 with no Why/);
  assert.doesNotMatch(brief, /#8 with no Why|no Why column/);
});

test('twenty pull requests after the last cleanup, the briefing asks for a cleanup row', (t) => {
  const p = project(t);
  p.write('.builderos/WORK.md', WORK_WHY('', `| 1 | Cleanup: dead code | keep the code easy to change | done | | | PR #2 | nothing to try: refactor | 2020-01-01 |`));
  for (const a of [['init', '-q'], ['config', 'user.email', 't@t'], ['config', 'user.name', 't'], ['add', '-A'], ['commit', '-qm', 'start']]) git(p.root, ...a);
  for (let i = 0; i < 20; i++) { fs.writeFileSync(path.join(p.root, `f${i}.js`), 'x'); git(p.root, 'add', '-A'); git(p.root, 'commit', '-qm', `Feature ${i} (#${i + 10})`); }
  assert.match(ok(p.run('brief')), /20 pull requests merged since the last cleanup: add a "Cleanup" row/);
  p.write('.builderos/WORK.md', WORK_WHY(`| 2 | Cleanup: duplicates | keep the code easy to change | todo | | | | | ${today} |`));
  assert.doesNotMatch(ok(p.run('brief')), /since the last cleanup/, 'a cleanup row already queued');
});

test('an hour without a commit stops the agent once, to report where it is stuck, unless the person asked for a long run', (t) => {
  const p = project(t);
  p.write('.builderos/WORK.md', WORK_WHY(`| 1 | Export | ship exports | doing | | | | | ${today} |`));
  for (const a of [['init', '-q'], ['config', 'user.email', 't@t'], ['config', 'user.name', 't'], ['add', '-A'], ['commit', '-qm', 'start']]) git(p.root, ...a);
  const edit = () => spawnSync(process.execPath, [script, 'guard', '--root', p.root], { cwd: p.root, input: JSON.stringify({ session_id: 's1', cwd: p.root, tool_input: { file_path: 'src.js' } }), encoding: 'utf8' }).stdout.trim();
  assert.equal(edit(), '', 'the clock starts');
  const local = JSON.parse(p.read('.builderos/local.json'));
  local.timebox.since -= 61 * 60000;
  p.write('.builderos/local.json', JSON.stringify(local));
  const out = JSON.parse(edit()).hookSpecificOutput;
  assert.equal(out.permissionDecision, 'deny');
  assert.match(out.permissionDecisionReason, /6\d minutes on this without a commit[\s\S]*two ways forward/);
  assert.equal(edit(), '', 'refused once, then the report is the agent\'s to write');
  const away = JSON.parse(p.read('.builderos/local.json')); away.timebox.since -= 61 * 60000; away.timebox.flagged = 0; p.write('.builderos/local.json', JSON.stringify(away));
  spawnSync(process.execPath, [script, 'context', '--root', p.root], { input: '{"prompt":"ok, go on","session_id":"s1"}', encoding: 'utf8' });
  assert.equal(edit(), '', 'a message from the person restarts the clock');
  const again = JSON.parse(p.read('.builderos/local.json'));
  again.timebox.since -= 61 * 60000; again.timebox.flagged -= 61 * 60000;
  p.write('.builderos/local.json', JSON.stringify(again));
  p.write('.builderos/WORK.md', WORK_WHY(`| 1 | Export, long run | ship exports | doing | | | | | ${today} |`));
  git(p.root, 'add', '-A'); git(p.root, 'commit', '-qm', 'long');
  const l2 = JSON.parse(p.read('.builderos/local.json')); l2.timebox.since -= 120 * 60000; p.write('.builderos/local.json', JSON.stringify(l2));
  assert.equal(edit(), '', 'a long run the person asked for is left alone');
});
