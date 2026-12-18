import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
test('histórico operacional apresenta seleção, saldos, livro, fechamento diário e criticidade',async()=>{
 const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {default:Operations}=await v.ssrLoadModule('/InventoryOperations.jsx');
  const html=renderToStaticMarkup(React.createElement(Operations));
  for(const label of ['Histórico operacional','Saldo inicial','Saldo final','Livro de movimentações','7.895 registros','22 saldos diários','Evidências de criticidade operacional','MP-001','Rupturas','Valor do saldo final'])assert(html.includes(label),label);
  assert(html.includes('MP-023'));assert(html.includes('MRO-008'));
 }finally{await v.close()}
});
