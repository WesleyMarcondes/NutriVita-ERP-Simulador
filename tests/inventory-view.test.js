import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';

test('renderização inicial do histórico: catálogo com 48 SKUs, 12 linhas mensais e 576 registros',async()=>{
 const v=await createServer({server:{middlewareMode:true,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {default:Inventory}=await v.ssrLoadModule('/InventoryHistory.jsx');
  const html=renderToStaticMarkup(React.createElement(Inventory));
  assert(html.includes('576'));
  assert(html.includes('48 materiais encontrados'));
  assert(html.includes('MP-001'));
  assert(html.includes('Dez'));
  assert(html.includes('Custo total do consumo'));
  assert(html.includes('Total anual'));
  assert(html.includes('Valor total em estoque'));
  assert.equal((html.match(/<tr/g)||[]).length,14);
  assert.equal((html.match(/aria-pressed=/g)||[]).length,48);
 }finally{await v.close()}
});
