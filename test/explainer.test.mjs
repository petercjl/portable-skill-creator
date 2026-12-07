import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {pkg, root} from '../lib/core.mjs';

const name = 'skill-flow-explainer';
const previous = '@petercjl/' + name;
const current = '@lumyne/' + name;
const env = {...process.env, PORTABLE_SKILL_UPDATE_CHECK: '0'};
delete env.PORTABLE_SKILL_INSTALL_AGENT;
delete env.PORTABLE_SKILL_INSTALL_TARGET;

function npm(args, options = {}) {
  const windows = process.platform === 'win32';
  const result = spawnSync(windows ? 'npm.cmd' : 'npm', args, {
    cwd: root, env: {...env, ...options.env}, shell: windows, encoding: 'utf8', timeout: 60000
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
}

function cli(entry, args, expectedCode) {
  const result = spawnSync(process.execPath, [entry, ...args, '--json'], {env, encoding: 'utf8', timeout: 60000});
  assert.equal(result.status, expectedCode ? 1 : 0, result.stdout + result.stderr);
  const report = JSON.parse(expectedCode ? result.stderr : result.stdout);
  if (expectedCode) assert.equal(report.error.code, expectedCode);
  return report;
}

test('packed npm install synchronizes only the selected Agent and supports safe dependency reconciliation', t => {
  const directory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'portable-explainer-test-')));
  t.after(() => fs.rmSync(directory, {recursive: true, force: true}));
  const first = path.join(directory, 'first-host', 'skills');
  const second = path.join(directory, 'second-host', 'skills');
  const creator = path.join(first, 'portable-skill-creator');
  const explainer = path.join(first, name);
  const firstPrefix = path.join(directory, 'bootstrap');
  const secondPrefix = path.join(directory, 'plain-npm');
  const agent = 'generic-host';
  const options = ['--agent', agent, '--target', creator];
  const manifestPath = path.join(explainer, 'manifest.json');
  const explainerReport = path.join(explainer, 'assets', 'report.html');

  npm(['pack', '--pack-destination', directory]);
  const tarball = path.join(directory, 'lumyne-portable-skill-creator-' + pkg.version + '.tgz');
  npm(['install', '--prefix', secondPrefix, '--no-audit', '--no-fund', tarball]);
  assert.ok(!fs.existsSync(first) && !fs.existsSync(second), 'plain npm does not guess the current Agent');
  npm(['install', '--prefix', firstPrefix, '--no-audit', '--no-fund', tarball], {
    env: {PORTABLE_SKILL_INSTALL_AGENT: agent, PORTABLE_SKILL_INSTALL_TARGET: creator}
  });
  const entry = path.join(creator, '.runtime', 'bin', 'portable-skill-creator.mjs');
  assert.equal(JSON.parse(fs.readFileSync(manifestPath)).package, current);
  assert.ok(fs.existsSync(explainerReport));
  assert.ok(!fs.existsSync(second));

  fs.rmSync(firstPrefix, {recursive: true});
  const noOp = cli(entry, ['skill', 'update', ...options]);
  assert.equal(noOp.changed, false);
  assert.equal(noOp.dependencies[name].current, true);
  fs.rmSync(explainerReport);
  const repair = cli(entry, ['update', 'install', '--yes', ...options]);
  assert.equal(repair.dependencies[name].changed, true);
  assert.ok(fs.existsSync(explainerReport));

  fs.appendFileSync(explainerReport, '\nlocal edit');
  const blocked = cli(entry, ['skill', 'update', ...options], 'DEPENDENCY_SYNC_FAILED');
  assert.equal(blocked.error.cause.code, 'LOCAL_EDITS');
  assert.equal(blocked.error.creatorCurrent, true);
  assert.match(fs.readFileSync(explainerReport, 'utf8'), /local edit/);

  const oldPrefix = path.join(directory, 'legacy-bootstrap');
  npm(['install', '--prefix', oldPrefix, '--ignore-scripts', '--no-audit', '--no-fund', previous + '@0.1.1']);
  const oldEntry = path.join(oldPrefix, 'node_modules', previous, 'skills', name, 'scripts', 'cli.mjs');
  const oldTarget = path.join(second, name);
  cli(oldEntry, ['skill', 'install', '--agent', agent, '--target', oldTarget]);
  const hostMetadata = path.join(oldTarget, '.install-meta.json');
  fs.writeFileSync(hostMetadata, '{"title":"Host title"}', {flag: 'wx'});
  const freshEntry = path.join(secondPrefix, 'node_modules', pkg.name, 'bin', 'portable-skill-creator.mjs');
  const secondCreator = path.join(second, 'portable-skill-creator');
  const migrated = cli(freshEntry, ['skill', 'install', '--agent', agent, '--target', secondCreator]).dependencies[name];
  assert.deepEqual(migrated.migratedFrom, {package: previous, version: '0.1.1'});
  assert.equal(migrated.current, true);
  assert.equal(JSON.parse(fs.readFileSync(path.join(migrated.backup, 'manifest.json'))).package, previous);
  assert.equal(JSON.parse(fs.readFileSync(hostMetadata)).title, 'Host title');
  assert.match(fs.readFileSync(explainerReport, 'utf8'), /local edit/, 'the other Agent remains isolated');
});
