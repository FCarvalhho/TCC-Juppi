import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
test('formulário compartilhado não renderiza texto solto em contêiner nativo',()=>{
 const source=fs.readFileSync(new URL('../src/features/live/ContractForm.tsx',import.meta.url),'utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 const ast=ts.createSourceFile('form.js',compiled,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);const invalid=[];
 function visit(node){
  if(ts.isCallExpression(node)&&['_jsx','_jsxs'].includes(node.expression.getText(ast))&&['View','Pressable','ScrollView'].includes(node.arguments[0]?.getText(ast))){
   const props=node.arguments[1];if(props&&ts.isObjectLiteralExpression(props))for(const p of props.properties){
    if(ts.isPropertyAssignment(p)&&p.name.getText(ast)==='children'){
     const values=ts.isArrayLiteralExpression(p.initializer)?p.initializer.elements:[p.initializer];
     for(const v of values)if(ts.isStringLiteral(v)||ts.isNumericLiteral(v))invalid.push(v.getText(ast));
    }
   }
  }
  ts.forEachChild(node,visit);
 }
 visit(ast);assert.deepEqual(invalid,[],'Texto literal precisa estar em Text, inclusive espaços entre elementos');
});
