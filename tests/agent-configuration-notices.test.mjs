import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const require=createRequire(import.meta.url);
function load(path){
  const exports={};
  const source=fs.readFileSync(path,'utf8');
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(code,{exports,require:(name)=>{if(name==='react/jsx-runtime')return require(name);throw Error(name);}});
  return exports;
}

test('preflight issues give actionable messages including unknown future codes',()=>{
  const {preflightMessage}=load('src/lib/preflight-messages.ts');
  for(const code of ['profile_configuration:contradictory_payment_rules','profile_configuration:group_policy_missing',
                    'recipient_configuration:invalid_overdue_group','profile_warning:custom_group_policy']){
    const text=preflightMessage(code);assert.equal(typeof text,'string');assert.ok(text.length>30);assert.ok(!text.includes(code));
  }
  assert.match(preflightMessage('a_future_issue'),/revisar/);
});

test('profile shows blocking errors and clearly distinguishes original from summary',()=>{
  const {AgentConfigurationNotices}=load('src/components/agent-configuration-notices.tsx');
  const html=renderToStaticMarkup(createElement(AgentConfigurationNotices,{instructionSource:'source_prompt',
    issues:[{code:'contradiction',severity:'error',field:'instructions',message:'Corrige las reglas de pago antes de llamar.'}]}));
  assert.match(html,/Corrige las instrucciones/);assert.match(html,/prompt original completo/);
  assert.match(html,/Corrige las reglas de pago/);assert.match(html,/resumen/);
});

test('old backends without diagnostics remain compatible and HTML is escaped',()=>{
  const {AgentConfigurationNotices}=load('src/components/agent-configuration-notices.tsx');
  assert.equal(renderToStaticMarkup(createElement(AgentConfigurationNotices,{})),'');
  const html=renderToStaticMarkup(createElement(AgentConfigurationNotices,{issues:[{code:'synthetic',severity:'warning',message:'<script>synthetic</script>'}]}));
  assert.ok(!html.includes('<script>'));assert.match(html,/&lt;script&gt;/);
});
