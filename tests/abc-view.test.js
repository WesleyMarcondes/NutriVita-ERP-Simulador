import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
test('renderiza painel ABC, gráfico, controles, classes e as 48 linhas',async()=>{
 const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {default:ABC}=await v.ssrLoadModule('/InventoryABC.jsx');
  const html=renderToStaticMarkup(React.createElement(ABC));
  for(const label of ['Curva ABC de consumo','Gráfico de Pareto','Valor anual de consumo','Limite A+B','% individual','% acumulado','Classe A','Classe B','Classe C','48 de 48 materiais','MP-001','10.758.553,48'])assert(html.includes(label),label);
  assert.equal((html.match(/<tr/g)||[]).length,49);
  assert.equal((html.match(/<polyline/g)||[]).length,1);
 }finally{await v.close()}
});
