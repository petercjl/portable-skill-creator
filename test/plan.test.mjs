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
  const plan = {
    title: '店铺日检 <script>', language: 'zh-CN', status: 'READY', revision: 1,
    summary: '查看交易变化', input: '店铺', output: '报告', openDecisions: ['待确认日期'],
    steps: [makeStep('取数', '读取平台数据'), makeStep('分析', '分析变化')],
    scope: '项目内', verification: '校验报告',
  };
  const save = () => fs.writeFileSync(input, JSON.stringify(plan));
  const render = (output = html) => spawnSync(process.execPath, [renderer, input, output], {encoding: 'utf8'});
  try {
    save();
    const rendered = render();
    assert.equal(rendered.status, 0, rendered.stderr);
    const page = fs.readFileSync(html, 'utf8');
    for (const text of ['业务流程', '逐步策略', '1. 取数', '2. 分析', '待确认日期', '方案版本 1 · READY']) {
      assert.ok(page.includes(text) && rendered.stdout.includes(text), text);
    }
    assert.match(page, /id="step-1".*1\. 取数.*1\. 取数.*id="step-2"/s);
    assert.ok(!page.includes('<script>'));
    assert.ok(!rendered.stdout.includes('<script>'));
    assert.ok(page.includes('&lt;script&gt;'));
    assert.doesNotMatch(page, /<(?:link|script|iframe|img)\b/);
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
  } finally {
    fs.rmSync(temp, {recursive: true, force: true});
  }
});
