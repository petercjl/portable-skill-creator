import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import {source} from '../lib/core.mjs';

const renderer = path.join(source, 'scripts/render-plan.mjs');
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
  };
  const save = () => fs.writeFileSync(input, JSON.stringify(plan));
  const render = (output = html, view = template) => spawnSync(process.execPath, [renderer, input, output, view], {encoding: 'utf8'});
  try {
    const original = '<html><style>.test-only{color:#123}</style><body>' +
      ['header', 'flow', 'extra', 'search', 'kind', 'expand', 'collapse'].map((id) => '<div id="' + id + '"></div>').join('') +
      '<script type="application/json" id="report-data">__REPORT_DATA__</script></body></html>';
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
