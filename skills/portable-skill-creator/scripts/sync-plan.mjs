import {createHash} from 'node:crypto';
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readPlan, renderPlan} from './render-plan.mjs';

const renderer = fileURLToPath(new URL('./render-plan.mjs', import.meta.url));
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const writeJson = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n', {flag: 'wx'});
const releaseFiles = ['index.html', 'plan.json', 'render-plan.mjs'];
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

function requireFile(file) {
  if (!lstatSync(file).isFile()) throw new Error('Expected a regular file: ' + file);
  return file;
}

function snapshotPaths(plan) {
  return plan.changeHistory.slice(0, -1).map(({revision}) => 'history/revision-' + revision + '.json');
}

function requireEntries(dir, expected) {
  if (readdirSync(dir).sort().join('\n') !== [...expected].sort().join('\n')) {
    throw new Error('Unexpected or missing planning files; preserve the existing directory: ' + dir);
  }
}

function currentPlan(dir) {
  if (!existsSync(dir)) {
    if (lstatSync(dir, {throwIfNoEntry: false})) throw new Error('Planning path is an unresolved link');
    return null;
  }
  if (!lstatSync(dir).isDirectory()) throw new Error('Planning path must be a physical directory');
  requireEntries(dir, [...releaseFiles, 'history', 'receipt.json']);
  const receipt = readJson(requireFile(join(dir, 'receipt.json')));
  const plan = readPlan(requireFile(join(dir, 'plan.json')));
  if (plan.status !== 'DELIVERED' || receipt.schemaVersion !== 1 || receipt.revision !== plan.revision ||
      !receipt.files || !lstatSync(join(dir, 'history')).isDirectory()) {
    throw new Error('Existing planning directory has no matching delivery receipt');
  }
  const snapshots = snapshotPaths(plan);
  requireEntries(join(dir, 'history'), snapshots.map((name) => name.slice('history/'.length)));
  for (const name of [...releaseFiles, ...snapshots]) {
    if (receipt.files[name] !== digest(requireFile(join(dir, name)))) {
      throw new Error('Local planning content changed outside the ledger: ' + name);
    }
  }
  return plan;
}

function sync(skill, input, record, templatePath, templateVersion) {
  skill = resolve(skill);
  if (!lstatSync(skill).isDirectory()) throw new Error('Target Skill must be a physical directory');
  requireFile(join(skill, 'SKILL.md'));
  const draft = readPlan(input);
  if (draft.status !== 'READY' || draft.openDecisions.length) throw new Error('Use the confirmed plan with its open decisions resolved');
  const {approval, kind, date, change, reason, validation, skillVersion} = readJson(record);
  if (approval?.revision !== draft.revision || approval?.planSha256 !== draft.sourceHash) {
    throw new Error('APPROVAL_REQUIRED: record user confirmation for this reviewed revision and plan SHA-256');
  }
  const template = {name: 'skill-flow-explainer', version: templateVersion, sha256: digest(requireFile(templatePath))};
  const dir = join(skill, 'planning');
  const lock = join(skill, '.planning-lock');
  mkdirSync(lock);
  let transaction;
  let keepRecovery = false;
  try {
    const previous = currentPlan(dir);
    if (previous && draft.revision !== previous.revision + 1) throw new Error('Use the next planning revision');
    if (!(previous ? ['updated'] : ['created', 'baseline']).includes(kind)) {
      throw new Error('Use a creation or baseline record for first delivery, or an updated record for a revision');
    }
    const plan = {...draft, status: 'DELIVERED', template, changeHistory: [
      ...(previous?.changeHistory ?? []), {revision: draft.revision, kind, date, change, reason, validation, skillVersion},
    ]};
    delete plan.sourceHash;
    delete plan.approval;
    transaction = mkdtempSync(join(skill, '.planning-stage-'));
    const stage = join(transaction, 'next');
    mkdirSync(join(stage, 'history'), {recursive: true});
    if (previous) {
      for (const snapshot of snapshotPaths(previous)) {
        copyFileSync(join(dir, snapshot), join(stage, snapshot));
      }
      copyFileSync(join(dir, 'plan.json'), join(stage, 'history', 'revision-' + previous.revision + '.json'));
    }
    const planPath = join(stage, 'plan.json');
    writeJson(planPath, plan);
    const {html} = renderPlan(planPath, templatePath);
    writeFileSync(join(stage, 'index.html'), html, {flag: 'wx'});
    copyFileSync(renderer, join(stage, 'render-plan.mjs'));
    const files = Object.fromEntries([...releaseFiles, ...snapshotPaths(plan)].map((name) => [
      name, digest(join(stage, name)),
    ]));
    writeJson(join(stage, 'receipt.json'), {schemaVersion: 1, revision: plan.revision, files});
    const backup = join(transaction, 'previous');
    if (previous) renameSync(dir, backup);
    try {
      renameSync(stage, dir);
    } catch (error) {
      if (previous) {
        try {renameSync(backup, dir);}
        catch {
          keepRecovery = true;
          throw new Error('Planning activation failed; restore the original from ' + backup, {cause: error});
        }
      }
      throw error;
    }
    return {ok: true, operation: previous ? 'revised' : 'initialized', revision: plan.revision, directory: dir};
  } finally {
    if (transaction && !keepRecovery) rmSync(transaction, {recursive: true});
    rmSync(lock, {recursive: true});
  }
}

try {
  const [skill, plan, record, template, version, ...rest] = process.argv.slice(2);
  if (!skill || !plan || !record || !template || !version || rest.length) {
    throw new Error('Usage: node sync-plan.mjs <skill-dir> <reviewed-plan.json> <change.json> <report.html> <template-version>');
  }
  process.stdout.write(JSON.stringify(sync(skill, plan, record, template, version), null, 2) + '\n');
} catch (error) {
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
}
