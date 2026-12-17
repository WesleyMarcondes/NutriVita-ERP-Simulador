import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';

test('renderização inicial do histórico: catálogo com 24 SKUs, 12 linhas mensais e 288 registros',async()=>{
 const v=await createServer({server:{middlewareMode:true,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {default:Inventory}=await v.ssrLoadModule('/InventoryHistory.jsx');
  const html=renderToStaticMarkup(React.createElement(Inventory));
  assert(html.includes('288'));
  assert(html.includes('24 materiais encontrados'));
  assert(html.includes('MP-001'));
  assert(html.includes('Dez'));
  assert.equal((html.match(/<tr/g)||[]).length,13);
  assert.equal((html.match(/aria-pressed=/g)||[]).length,24);
 }finally{await v.close()}
});
