import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=fs.readFileSync(new URL('../src/features/catalog/services/deviceLocationService.ts',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const position={coords:{latitude:-16.6,longitude:-49.3,accuracy:25}};
function service(overrides={}) {
 const delays=[];const calls=[];const exports={};
 const location={Accuracy:{High:4,Balanced:3},getForegroundPermissionsAsync:async()=>({status:'granted',android:{accuracy:'fine'}}),getLastKnownPositionAsync:async(options)=>{calls.push(options);return null;},getCurrentPositionAsync:async()=>position,...overrides};
 vm.runInNewContext(compiled,{exports,require:()=>location,setTimeout:(callback,ms)=>{delays.push(ms);return setTimeout(callback,0);},clearTimeout});
 return {...exports,delays,calls};
}
test('atualização força consulta nova e permite 30 segundos',async()=>{
 const api=service();const result=await api.readDeviceLocation({requestPermission:true,forceRefresh:true});
 assert.equal(result.status,'ready');assert.equal(result.recent,false);assert.deepEqual(api.delays,[30000]);assert.equal(api.calls.length,0);
});
test('GPS lento aproveita posição recente com limites de idade e precisão',async()=>{
 let limits;const api=service({getCurrentPositionAsync:()=>new Promise(()=>{}),getLastKnownPositionAsync:async(options)=>{limits=options;return position;}});
 const result=await api.readDeviceLocation({requestPermission:true,forceRefresh:true,highAccuracy:true});
 assert.equal(result.status,'ready');assert.equal(result.recent,true);assert.equal(limits.maxAge,60000);assert.equal(limits.requiredAccuracy,100);
});
test('sem posição recente válida mantém timeout sem inventar coordenadas',async()=>{
 const api=service({getCurrentPositionAsync:()=>new Promise(()=>{})});
 assert.equal((await api.readDeviceLocation({requestPermission:true,forceRefresh:true})).status,'timeout');
});
test('falha na leitura do cache não impede uma posição nova',async()=>{
 const api=service({getLastKnownPositionAsync:async()=>{throw Error('cache');}});
 assert.equal((await api.readDeviceLocation({requestPermission:true})).status,'ready');
});
test('sem permissão não consulta a localização',async()=>{
 const api=service({getForegroundPermissionsAsync:async()=>({status:'denied'})});
 assert.equal((await api.readDeviceLocation({requestPermission:false})).status,'permission-required');assert.equal(api.calls.length,0);
});
