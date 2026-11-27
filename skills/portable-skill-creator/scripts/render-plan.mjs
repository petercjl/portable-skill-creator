import {readFileSync, writeFileSync} from 'node:fs';

const english = {
  revision: 'Revision', input: 'Input', output: 'Output', flow: 'Business Flow',
  strategy: 'Step-by-Step Strategies', work: 'What happens', handoff: 'Handoff',
  method: 'Method', evidence: 'Evidence', decision: 'Decision',
  exception: 'When information is missing', acceptance: 'Acceptance',
  open: 'Open decisions', scope: 'Implementation scope', verification: 'Validation plan',
  confirmation: 'Confirm this revision before generating the Skill.',
};
const chinese = {
  revision: '方案版本', input: '输入', output: '输出', flow: '业务流程',
  strategy: '逐步策略', work: '做什么', handoff: '交付给下一步',
  method: '怎么做', evidence: '依据', decision: '怎么判断',
  exception: '信息不足时', acceptance: '验收',
  open: '待确认事项', scope: '实施范围', verification: '验证计划',
  confirmation: '请确认这一版方案后，再生成 Skill。',
};
const flowFields = ['input', 'work', 'handoff'];
const strategyFields = ['method', 'evidence', 'decision', 'exception', 'acceptance'];

function nonempty(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(field + ' must be nonempty text');
  return value.trim();
}

function readPlan(path) {
  const plan = JSON.parse(readFileSync(path, 'utf8'));
  const required = ['language', 'title', 'summary', 'input', 'output', 'scope', 'verification'];
  for (const key of required) plan[key] = nonempty(plan[key], key);
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(plan.language)) throw new Error('Invalid language tag');
  if (!Number.isSafeInteger(plan.revision) || plan.revision < 1) throw new Error('Invalid revision');
  if (!['READY', 'BLOCKED'].includes(plan.status)) throw new Error('Invalid review status');
  if (!Array.isArray(plan.steps) || !plan.steps.length) throw new Error('At least one step is required');
  for (const [index, step] of plan.steps.entries()) {
    for (const key of ['name', ...flowFields, ...strategyFields]) {
      step[key] = nonempty(step[key], 'steps[' + index + '].' + key);
    }
  }
  if (!Array.isArray(plan.openDecisions)) throw new Error('openDecisions must be an array');
  plan.openDecisions = plan.openDecisions.map((item) => nonempty(item, 'openDecisions'));
  if (plan.status === 'BLOCKED' && !plan.openDecisions.length) throw new Error('A blocked plan must show what is needed');
  return plan;
}

function labelsFor(plan) {
  const defaults = plan.language === 'zh-CN' ? chinese : english;
  const labels = {...defaults, ...plan.labels};
  if (!['zh-CN', 'en'].includes(plan.language)) {
    for (const key of Object.keys(defaults)) nonempty(plan.labels?.[key], 'labels.' + key);
  }
  for (const key of Object.keys(defaults)) labels[key] = nonempty(labels[key], 'labels.' + key);
  return labels;
}

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const markdownText = (value) => escape(value).replace(/[\\`*_\[\]()~|#!]/g, '\\$&');
const stepTitle = (step, index) => String(index + 1) + '. ' + step.name;
const revisionLabel = (plan, labels) => labels.revision + ' ' + plan.revision + ' · ' + plan.status;

function toMarkdown(plan, labels) {
  const lines = ['# ' + markdownText(plan.title), '', markdownText(revisionLabel(plan, labels)), '', markdownText(plan.summary), ''];
  const field = (item, key) => '**' + markdownText(labels[key]) + '** — ' + markdownText(item[key]);
  lines.push(field(plan, 'input'), '', field(plan, 'output'), '');
  for (const [heading, fields] of [['flow', flowFields], ['strategy', strategyFields]]) {
    lines.push('## ' + markdownText(labels[heading]), '');
    for (const [index, step] of plan.steps.entries()) {
      lines.push('### ' + stepTitle({name: markdownText(step.name)}, index), '');
      for (const key of fields) lines.push('- ' + field(step, key));
      lines.push('');
    }
  }
  if (plan.openDecisions.length) {
    lines.push('## ' + markdownText(labels.open), '');
    for (const decision of plan.openDecisions) lines.push('- ' + markdownText(decision));
    lines.push('');
  }
  lines.push(field(plan, 'scope'), '', field(plan, 'verification'), '', markdownText(labels.confirmation), '');
  return lines.join('\n');
}

const css = [
  ':root{color-scheme:light;--ink:#182a25;--muted:#52655e;--line:#dbe5df;--green:#146450;--paper:#fff}',
  '*{box-sizing:border-box}body{margin:0;background:#f0f5f2;color:var(--ink);font:16px/1.6 system-ui,sans-serif}',
  'main{width:min(72rem,calc(100% - 2rem));margin:2rem auto 3rem}',
  'h1,h2,h3,p{overflow-wrap:anywhere}h1{margin:.2rem 0;font-size:clamp(1.9rem,5vw,3.4rem);line-height:1.2}',
  'h2{font-size:1.25rem;margin:0 0 .5rem}h3{font-size:1.05rem;margin:0 0 .8rem}',
  '.hero,.panel,.review{border:1px solid var(--line);border-radius:1rem;padding:1.2rem;background:var(--paper)}',
  '.hero{border-top:5px solid var(--green);padding:clamp(1rem,4vw,2.2rem);margin-bottom:1.5rem}',
  '.meta{display:inline-block;background:#e5f2ea;color:var(--green);font-weight:700;border-radius:1rem;padding:.1rem .7rem;font-size:.9rem}',
  '.lead,dd,li,p{white-space:pre-wrap;overflow-wrap:anywhere}.lead{color:var(--muted)}',
  '.step{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:.7rem;margin:.8rem 0}',
  '.flow{border-left:4px solid #639b85}.strategy{background:#f9fcfa}',
  'dl{margin:0;display:grid;gap:.25rem}dt{font-weight:700;color:var(--green)}dd{margin:0 0 .45rem}',
  '.review{margin-top:1.25rem}.decisions{margin-top:1.25rem;background:#fff8e7;border-color:#e4d4a8}',
  'footer{margin:1.25rem 0;color:var(--muted);font-weight:650}',
  '@media(max-width:42rem){main{margin-top:1rem}.step{grid-template-columns:minmax(0,1fr);gap:.35rem}.strategy{margin-inline-start:.65rem}}',
  '@media print{body{background:#fff}main{margin:0;width:100%}.step{break-inside:avoid}}',
].join('\n');

function toHtml(plan, labels) {
  const fields = (item, keys) => '<dl>' + keys.map((key) => (
    '<dt>' + escape(labels[key]) + '</dt><dd>' + escape(item[key]) + '</dd>'
  )).join('') + '</dl>';
  const flow = plan.steps.map((step, index) => {
    const title = escape(stepTitle(step, index));
    return '<section class="step" id="step-' + (index + 1) + '">' +
      '<section class="panel flow"><h2>' + escape(labels.flow) + '</h2><h3>' + title + '</h3>' +
      fields(step, flowFields) + '</section>' +
      '<section class="panel strategy"><h2>' + escape(labels.strategy) + '</h2><h3>' + title + '</h3>' +
      fields(step, strategyFields) + '</section></section>';
  }).join('\n');
  const open = plan.openDecisions.length
    ? '<section class="panel decisions"><h2>' + escape(labels.open) + '</h2><ul>' +
      plan.openDecisions.map((item) => '<li>' + escape(item) + '</li>').join('') + '</ul></section>'
    : '';
  return [
    '<!doctype html><html lang="' + escape(plan.language) + '"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>' + escape(plan.title) + '</title><style>' + css + '</style></head><body><main>',
    '<header class="hero"><span class="meta">' + escape(revisionLabel(plan, labels)) + '</span>',
    '<h1>' + escape(plan.title) + '</h1><p class="lead">' + escape(plan.summary) + '</p>',
    fields(plan, ['input', 'output']) + '</header>',
    flow,
    open,
    '<section class="review">' + fields(plan, ['scope', 'verification']) + '</section>',
    '<footer>' + escape(labels.confirmation) + '</footer></main></body></html>',
  ].join('\n');
}

try {
  const [input, output, ...extra] = process.argv.slice(2);
  if (!input || !output || extra.length) throw new Error('Usage: node render-plan.mjs <plan.json> <new-plan.html>');
  const plan = readPlan(input);
  const labels = labelsFor(plan);
  writeFileSync(output, toHtml(plan, labels), {flag: 'wx', mode: 0o600});
  process.stdout.write(toMarkdown(plan, labels));
} catch (error) {
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
}
