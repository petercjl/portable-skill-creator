import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {root,python} from '../lib/core.mjs';
test('bundled validator behavioral regression',()=>{
 const p=python();
 for(const f of fs.readdirSync(path.join(root,'test')).filter(f=>f.startsWith('test_')&&f.endsWith('.py'))) {
  const r=spawnSync(p.command,[...p.args,path.join(root,'test',f)],{encoding:'utf8',timeout:30000,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1',PYTHONPATH:path.join(root,'skills/portable-skill-creator/scripts')}});
  assert.equal(r.status,0,r.stdout+r.stderr);
 }
});
test('validate CLI rejects direct, and defaults to structure validation',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'portable-layered-'));
 try{
  fs.writeFileSync(path.join(dir,'SKILL.md'),'---\nname: fixture\ndescription: Fixture\n---\nExample\n');
  const run=(...args)=>spawnSync(process.execPath,[path.join(root,'bin/portable-skill-creator.mjs'),'validate','--path',dir,'--json',...args],{
   encoding:'utf8',env:{...process.env,PORTABLE_SKILL_UPDATE_CHECK:'0'}
  });
  const direct=run('--mode','direct');
  assert.equal(direct.status,1);
  assert.equal(JSON.parse(direct.stderr).error.code,'INVALID_INPUT');
  const layered=run();
  assert.equal(layered.status,1,layered.stderr);
  assert.match(layered.stdout,/Mode: hybrid/);
  assert.match(layered.stdout,/missing-required-file/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
