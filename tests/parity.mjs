import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const runtime=['psyflow-web-ui-release','psyflow-web'].map(name=>path.resolve(root,'..',name)).find(p=>fs.existsSync(path.join(p,'node_modules/typescript')));
const require=createRequire(path.join(runtime??root,'package.json'));
const ts=require('typescript'),yaml=require('yaml');
const source=fs.readFileSync(path.join(root,'src/utils.ts'),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const u=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const f=JSON.parse(fs.readFileSync(path.join(root,'references/python_parity_fixture.json'),'utf8'));
function near(a,b,p='root') {
 if(typeof a==='number'&&typeof b==='number'){assert.ok(Math.abs(a-b)<1e-10,`${p}: ${a} vs ${b}`);return;}
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
  assert.deepEqual(Object.keys(a),Object.keys(b),p);
  for(const k of Object.keys(a))near(a[k],b[k],`${p}.${k}`);return;
 }assert.deepEqual(a,b,p);
}
near([...u.buildBeats(10,true),...u.buildBeats(100),...u.buildBeats(100)],f.plans);
near(f.sequences.map(s=>u.sequenceMetrics(s)),f.metrics);
const record=new u.SequenceRecord();
near(f.record_sequence.map((d,i)=>record.record(d,100+i,u.buildBeats(6)[i],1)),f.record_rows);
assert.equal(new u.SequenceRecord().record(1,200,u.buildBeats(1)[0],1).repetition_gap_beats,null);
assert.deepEqual(yaml.parse(fs.readFileSync(path.join(root,'config/config.yaml'),'utf8')),
 yaml.parse(fs.readFileSync(path.resolve(root,'../T000116-random-number-generation-task/config/config.yaml'),'utf8')));
const trial=fs.readFileSync(path.join(root,'src/run_trial.ts'),'utf8');
assert.ok(trial.includes('terminate_on_response:false'));
console.log(JSON.stringify({status:'pass',plans:210,metric_cases:f.sequences.length,record_cases:f.record_sequence.length,reset:true,config_equal:true,fixed_response_window:true},null,2));
