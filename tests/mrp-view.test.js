import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';

test('MRP apresenta comunicados, campos vazios e não entrega os valores calculados',async()=>{
 const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {ProcurementFlow}=await v.ssrLoadModule('/ProcurementFlow.jsx');
  const {makeRC}=await v.ssrLoadModule('/procurement.js');
  const rc=makeRC('MP-001',{id:'TEST',quantity:1234});
  const html=renderToStaticMarkup(React.createElement(ProcurementFlow,{tab:2,rc,requisitions:[rc],op:{},onSelect:()=>{},onUpdate:()=>{},onAdvance:()=>{}}));
  for(const label of ['Comunicados operacionais','Previsão de consumo','Previsão de recebimento','Política de segurança','Cobertura da reposição','12 dias úteis completos','34 kg','Consultar fórmulas de apoio'])assert(html.includes(label),label);
  assert(html.includes('500 kg'));
  assert(!html.includes('1.234 kg'));
  assert.equal((html.match(/value=""/g)||[]).length,4);
  assert(!html.includes('Lote solicitado pela área'));
 }finally{await v.close()}
});
