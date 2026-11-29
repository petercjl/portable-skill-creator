import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {source} from '../lib/core.mjs';

const renderer = path.join(source, 'scripts/render-plan.mjs');
const synchronizer = path.join(source, 'scripts/sync-plan.mjs');
const original = '<html><style>.test-only{color:#123}</style><body>' +
  ['header', 'flow', 'extra', 'search', 'kind', 'expand', 'collapse'].map((id) => '<div id="' + id + '"></div>').join('') +
  '<script type="application/json" id="report-data">__REPORT_DATA__</script></body></html>';
const makeStep = (name, work) => ({
  name, work, input: '店铺', handoff: '下游输入', method: '按天处理',
  evidence: '已确认数据来源', decision: '确认店铺', exception: '缺数时标出',
  acceptance: '核对结果',
});

test('plan renderer pairs the same ordered steps in offline HTML and Markdown', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'portable-plan-'));
  const input = path.join(temp, 'plan.json');
  const html = path.join(temp, 'plan.html');
  const template = path.join(temp, 'report.html');
  const plan = {
    title: '店铺日检 </script><script>', language: 'zh-CN', status: 'READY', revision: 1,
    summary: '查看交易变化', input: '店铺', output: '报告', openDecisions: ['待确认日期'],
    steps: [makeStep('取数', '读取平台数据'), makeStep('分析', '分析变化')],
    scope: '项目内', verification: '校验报告',
    knowledgeDesign: {mode:'hybrid',profile:'shareable',wikiAccess:'not-requested',entry:'references/index.md',strategyFiles:['references/topics/review.md']},
  };
  const save = () => fs.writeFileSync(input, JSON.stringify(plan));
  const render = (output = html, view = template) => spawnSync(process.execPath, [renderer, input, output, view], {encoding: 'utf8'});
  try {
    fs.writeFileSync(template, original);
    save();
    const rendered = render();
    assert.equal(rendered.status, 0, rendered.stderr);
    const page = fs.readFileSync(html, 'utf8');
    for (const text of ['业务流程', '逐步策略', '1. 取数', '2. 分析', '待确认日期', '方案版本 1 · READY']) {
      assert.ok(rendered.stdout.includes(text), text);
    }
    const encoded = page.match(/id="report-data">([^<]+)<\/script>/)[1];
    const data = JSON.parse(encoded);
    assert.equal(data.title, plan.title);
    assert.equal(data.skill, '方案版本 1 · READY');
    assert.match(data.scope, /企业 Wiki：本次未请求/);
    assert.match(rendered.stdout, /references\/topics\/review\.md/);
    assert.deepEqual(data.nodes.map(({id,title,dependsOn}) => [id,title,dependsOn]), [
      ['step-1','取数',[]], ['step-2','分析',['step-1']],
    ]);
    assert.deepEqual(data.planning.evidence, ['已确认数据来源', '已确认数据来源']);
    assert.deepEqual(data.limitations, ['待确认日期']);
    assert.ok(page.startsWith(original.split('__REPORT_DATA__')[0]));
    assert.ok(!page.includes(plan.title));
    assert.ok(!rendered.stdout.includes('<script>'));
    assert.match(encoded, /\\u003c\/script>/);
    assert.notEqual(render().status, 0);
    assert.equal(fs.readFileSync(html, 'utf8'), page);
    plan.steps[0].decision = '';
    save();
    const invalid = path.join(temp, 'invalid.html');
    assert.match(render(invalid).stderr, /steps\[0\]\.decision/);
    assert.equal(fs.existsSync(invalid), false);
    plan.steps[0].decision = '确认后开始';
    plan.revision = 2;
    plan.status = 'BLOCKED';
    save();
    const revised = path.join(temp, 'revised.html');
    assert.equal(render(revised).status, 0);
    assert.match(fs.readFileSync(revised, 'utf8'), /方案版本 2 · BLOCKED/);
    const foreign = path.join(temp, 'foreign.html');
    fs.writeFileSync(foreign, '<html><body>__REPORT_DATA__</body></html>');
    assert.match(render(invalid, foreign).stderr, /INCOMPATIBLE_TEMPLATE/);
    assert.equal(fs.existsSync(invalid), false);
  } finally {
    fs.rmSync(temp, {recursive: true, force: true});
  }
});

test('delivered plan sync keeps snapshots and rejects conflicting changes before replacing the current guide', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'portable-plan-sync-'));
  const skill = path.join(temp, 'target');
  const bundle = path.join(skill, 'planning');
  const input = path.join(temp, 'draft.json');
  const change = path.join(temp, 'change.json');
  const template = path.join(temp, 'report.html');
  const sync = () => spawnSync(process.execPath, [synchronizer, skill, input, change, template, '0.1.1'], {encoding: 'utf8'});
  const plan = {
    title: '店铺日检', language: 'zh-CN', status: 'READY', revision: 2,
    summary: '看变化', input: '店铺', output: '报告', openDecisions: [],
    steps: [makeStep('取数', '按日读取')], scope: '项目内', verification: '核对报告',
  };
  const record = {kind: 'created', date: '2026-11-27', change: '创建日检', reason: '随 Skill 交付', validation: '已核对', skillVersion: '1.0.0'};
  const savePlan = (approved) => {
    const bytes = JSON.stringify(plan);
    fs.writeFileSync(input, bytes);
    const approval = approved ? {revision: plan.revision, planSha256: createHash('sha256').update(bytes).digest('hex')} : undefined;
    fs.writeFileSync(change, JSON.stringify({...record, approval}));
  };
  try {
    fs.mkdirSync(skill);
    fs.writeFileSync(path.join(skill, 'SKILL.md'), '# Test');
    fs.writeFileSync(template, original);
    savePlan(false);
    assert.match(sync().stderr, /APPROVAL_REQUIRED/);
    assert.equal(fs.existsSync(bundle), false);
    savePlan(true);
    const first = sync();
    assert.equal(first.status, 0, first.stderr);
    assert.equal(JSON.parse(first.stdout).operation, 'initialized');
    const before = fs.readFileSync(path.join(bundle, 'plan.json'));
    assert.equal(JSON.parse(before).changeHistory[0].revision, 2);
    assert.equal(JSON.parse(before).changeHistory[0].kind, 'created');
    assert.equal(JSON.parse(before).approval, undefined);
    assert.match(sync().stderr, /next planning revision/);

    plan.revision = 3;
    plan.steps[0].work = '按查询日期读取';
    record.kind = 'updated';
    record.change = '明确日期口径';
    savePlan(true);
    fs.appendFileSync(input, '\n');
    assert.match(sync().stderr, /APPROVAL_REQUIRED/);
    assert.deepEqual(fs.readFileSync(path.join(bundle, 'plan.json')), before);
    savePlan(true);
    const revised = sync();
    assert.equal(revised.status, 0, revised.stderr);
    assert.equal(JSON.parse(revised.stdout).operation, 'revised');
    assert.deepEqual(fs.readFileSync(path.join(bundle, 'history/revision-2.json')), before);
    const currentHtml = fs.readFileSync(path.join(bundle, 'index.html'), 'utf8');
    assert.match(currentHtml, /明确日期口径/);
    assert.match(currentHtml, /创建日检/);
    assert.match(currentHtml, /历史记录/);
    assert.deepEqual(fs.readdirSync(bundle).filter((name) => name.endsWith('.html')), ['index.html']);
    const current = JSON.parse(fs.readFileSync(path.join(bundle, 'plan.json')));
    assert.deepEqual(current.changeHistory.map(({kind}) => kind), ['created', 'updated']);
    const regenerated = path.join(temp, 'repro.html');
    const copiedRenderer = path.join(bundle, 'render-plan.mjs');
    const args = [copiedRenderer, path.join(bundle, 'plan.json'), regenerated, template];
    assert.equal(spawnSync(process.execPath, args).status, 0);
    assert.equal(fs.readFileSync(regenerated, 'utf8'), currentHtml);
    fs.appendFileSync(template, '\n');
    assert.match(spawnSync(process.execPath, args, {encoding: 'utf8'}).stderr, /TEMPLATE_HASH_MISMATCH/);
    fs.appendFileSync(path.join(bundle, 'index.html'), 'external edit');
    plan.revision = 4;
    savePlan(true);
    assert.match(sync().stderr, /Local planning content changed/);
    assert.ok(fs.readFileSync(path.join(bundle, 'index.html'), 'utf8').endsWith('external edit'));
    assert.deepEqual(fs.readdirSync(path.join(bundle, 'history')), ['revision-2.json']);
  } finally {
    fs.rmSync(temp, {recursive: true, force: true});
  }
});
