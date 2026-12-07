import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {compareVersions, exists, fail, files, hash, install, pkg, readJSON, targetOf} from './core.mjs';

const skill = 'skill-flow-explainer';
const packageName = '@lumyne/' + skill;
const previousPackage = '@petercjl/' + skill;
const versionRange = pkg.dependencies?.[packageName];
const require = createRequire(import.meta.url);
const hostMetadata = new Set(['.install-meta.json', '.suite-install.json']);
const stable = /^\d+\.\d+\.\d+$/;
const ownerFile = '.skill-flow-owner.json';

function resolveDependency() {
  try {
    return require.resolve(packageName + '/package.json');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    return null;
  }
}

function acquireDependency(directory) {
  const npmEntry = process.env.npm_execpath;
  const windows = process.platform === 'win32';
  const command = npmEntry ? process.execPath : windows ? 'npm.cmd' : 'npm';
  const spec = packageName + '@' + versionRange;
  const args = ['install', '--global=false', '--ignore-scripts', '--no-audit', '--no-fund', windows && !npmEntry ? '"' + spec + '"' : spec];
  const result = spawnSync(command, npmEntry ? [npmEntry, ...args] : args, {
    cwd: directory,
    encoding: 'utf8',
    shell: windows && !npmEntry,
    timeout: 45000,
    windowsHide: true
  });
  if (result.status !== 0) {
    fail('DEPENDENCY_ACQUISITION_FAILED', 'Could not acquire the Explainer package', {
      package: packageName, versionRange, exitCode: result.status, reason: result.error?.code
    });
  }
  return path.join(directory, 'node_modules', packageName, 'package.json');
}

function runExplainer(entry, command, agent, target) {
  const result = spawnSync(process.execPath, [entry, 'skill', command, '--agent', agent, '--target', target, '--json'], {
    encoding: 'utf8', timeout: 30000, windowsHide: true
  });
  let report;
  try {report = JSON.parse(result.status === 0 ? result.stdout : result.stderr);}
  catch {/* Process or protocol failure. */}
  if (result.status !== 0 || !report?.ok) {
    fail('DEPENDENCY_SYNC_FAILED', 'The Explainer installer did not complete', {
      package: packageName, target, command, cause: report?.error, reason: result.error?.code
    });
  }
  return report;
}

function sameCanonicalFiles(source, target) {
  const manifest = 'integrity.json';
  const files = [manifest, ...Object.keys(readJSON(path.join(source, manifest)).files)];
  return files.filter(file => !file.startsWith('agents/'))
    .every(file => fs.existsSync(path.join(target, file)) && hash(path.join(source, file)) === hash(path.join(target, file)));
}

function replaceWithBackup(entry, agent, target, expectedPackage) {
  const lock = target + '.migration-lock';
  fs.mkdirSync(lock);
  try {
    if (exists(target + '.install-lock')) fail('LOCKED', 'An Explainer installation is active', {target});
    const ownerPath = path.join(target, ownerFile);
    if (!fs.lstatSync(ownerPath).isFile()) fail('INVALID_OWNERSHIP', 'Invalid Explainer ownership file', {target});
    const owner = readJSON(ownerPath);
    if (owner.name !== skill || owner.package !== expectedPackage || owner.target !== target || !stable.test(owner.version) || !owner.files) {
      fail('INVALID_OWNERSHIP', 'The installed Explainer ownership could not be verified', {target});
    }
    const installedFiles = files(target);
    const edited = installedFiles.filter(file => file !== ownerFile && !file.startsWith('agents/') && !hostMetadata.has(file)
      && (!Object.hasOwn(owner.files, file) || hash(path.join(target, file)) !== owner.files[file]));
    if (edited.length) fail('LOCAL_EDITS', 'Preserve local Explainer changes before replacement', {target, edited});
    const recovery = fs.mkdtempSync(path.join(path.dirname(path.dirname(target)), '.skill-flow-migration-'));
    const backup = path.join(recovery, skill);
    fs.renameSync(target, backup);
    let result;
    try {
      result = runExplainer(entry, 'install', agent, target);
      for (const file of installedFiles.filter(file => file.startsWith('agents/') || hostMetadata.has(file))) {
        const destination = path.join(target, file);
        fs.mkdirSync(path.dirname(destination), {recursive: true});
        fs.copyFileSync(path.join(backup, file), destination);
      }
    } catch (error) {
      // Preserve a partially installed candidate beside the original backup.
      if (exists(target) && !result) {
        error.details = {...error.details, backup, recoveryDirectory: recovery};
        throw error;
      }
      if (result) fs.renameSync(target, path.join(recovery, 'candidate'));
      fs.renameSync(backup, target);
      throw error;
    }
    return {changed: true, backup, ...(owner.package === previousPackage
      ? {migratedFrom: {package: owner.package, version: owner.version}}
      : {upgradedFrom: owner.version})};
  } finally {
    fs.rmdirSync(lock);
  }
}

function synchronizeExplainer(agent, target) {
  let temporary;
  try {
    let manifestPath = resolveDependency();
    if (!manifestPath) {
      temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'portable-skill-explainer-'));
      manifestPath = acquireDependency(temporary);
    }
    const dependency = readJSON(manifestPath);
    const expectedEntry = `skills/${skill}/scripts/cli.mjs`;
    if (dependency.name !== packageName || !stable.test(dependency.version) || dependency.bin?.[skill] !== expectedEntry) {
      fail('DEPENDENCY_IDENTITY_MISMATCH', 'The Explainer package does not match the installer contract', {package: packageName});
    }
    const source = path.join(path.dirname(manifestPath), 'skills', skill);
    const entry = path.join(path.dirname(manifestPath), expectedEntry);
    const runtimeEntry = path.join(target, 'scripts', 'cli.mjs');
    const ownerPath = path.join(target, ownerFile);
    if ((exists(target) && fs.lstatSync(target).isSymbolicLink()) || (exists(ownerPath) && !fs.lstatSync(ownerPath).isFile())) {
      fail('INVALID_OWNERSHIP', 'The Explainer target or receipt is unsafe', {target});
    }
    let before;
    let replacement;
    try {
      before = runExplainer(entry, 'status', agent, target);
    } catch (error) {
      if (error.details?.cause?.code !== 'INVALID_OWNERSHIP') throw error;
      if (!fs.lstatSync(ownerPath).isFile() || readJSON(ownerPath).package !== previousPackage) throw error;
      replacement = replaceWithBackup(entry, agent, target, previousPackage);
      before = runExplainer(entry, 'status', agent, target);
    }
    if (before.current) return {...before, changed: false, runtimeEntry, ...replacement};
    if (before.managed && stable.test(before.installedVersion)) {
      const order = compareVersions(before.installedVersion, dependency.version);
      const intact = before.missing?.length === 0 && before.edited.every(file => hostMetadata.has(file));
      if (order < 0 && before.edited.length > 0 && before.edited.every(file => hostMetadata.has(file))) {
        replacement = replaceWithBackup(entry, agent, target, packageName);
        before = runExplainer(entry, 'status', agent, target);
      }
      const usable = before.missing?.length === 0 && before.edited.every(file => hostMetadata.has(file));
      if ((order === 0 || replacement) && usable && sameCanonicalFiles(source, target)) {
        return {...before, changed: false, runtimeEntry, current: true, verification: {verified: true, algorithm: 'sha256'}, ...replacement};
      }
      if (order > 0) {
        if (!intact) fail('DEPENDENCY_RECOVERY_REQUIRED', 'The installed Explainer is newer and requires repair with its own version', {target, status: before});
        return {...before, changed: false, runtimeEntry, version: before.installedVersion, newerVersionRetained: true,
          current: true, verification: {verified: true, algorithm: 'sha256'}};
      }
    }
    const result = runExplainer(entry, before.installed ? 'update' : 'install', agent, target);
    if (!result.managed || !result.current || !result.verification?.verified || result.installedVersion !== dependency.version) {
      fail('DEPENDENCY_VERIFICATION_FAILED', 'The Explainer installation could not be verified', {package: packageName, target});
    }
    return {...result, runtimeEntry};
  } finally {
    if (temporary) fs.rmSync(temporary, {recursive: true, force: true});
  }
}

export function installForAgent(options) {
  // The predecessor's updater keeps its independently published package contract.
  if (!versionRange || pkg.name !== '@lumyne/portable-skill-creator') return install(options);
  const creatorTarget = targetOf(options);
  const explainerTarget = path.join(path.dirname(creatorTarget), skill);
  if (path.basename(creatorTarget).toLowerCase() === skill) {
    fail('DEPENDENCY_TARGET_COLLISION', 'The Creator and Explainer need separate Skill directories', {target: creatorTarget});
  }
  const creator = install(options);
  try {
    const explainer = synchronizeExplainer(options.agent, explainerTarget);
    return {...creator, changed: creator.changed || explainer.changed, dependencies: {[skill]: explainer}};
  } catch (error) {
    error.details = {...error.details, partial: true, creatorTarget, explainerTarget, creatorCurrent: creator.current,
      recovery: 'Resolve the dependency error, then repeat skill update for the same Creator target.'};
    throw error;
  }
}

export function installFromNpm() {
  const agent = process.env.PORTABLE_SKILL_INSTALL_AGENT;
  const target = process.env.PORTABLE_SKILL_INSTALL_TARGET;
  if (!agent && !target) {
    return {ok: true, partial: true, message: 'CLI bootstrap installed. Resolve the current Agent Skill target, run skill install, and verify both Skills in the host. See INSTALL.md.'};
  }
  return installForAgent({agent, target});
}
