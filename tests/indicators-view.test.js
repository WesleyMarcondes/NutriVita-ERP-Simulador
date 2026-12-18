import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
test('renderiza os três painéis, o recorte e 48 materiais',async()=>{
 const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {default:View}=await v.ssrLoadModule('/InventoryIndicators.jsx');
  const {default:ABC}=await v.ssrLoadModule('/InventoryABC.jsx');
  for(const [initialView,labels] of [['stock',['Giro (vezes)','Cobertura (dias úteis)','10,50']],['pqr',['Critérios de frequência PQR','Classe PQR','Requisições']],['exceptions',['Valor das perdas','Taxa financeira de perdas','Rupturas / req.']]]){
   const html=renderToStaticMarkup(React.createElement(View,{period:{start:1,end:1},initialView}));
   for(const label of ['Indicadores de estoque','770.714,08','48 de 48 SKUs','MP-001',...labels])assert(html.includes(label),label);
   assert.equal((html.match(/<tr/g)||[]).length,49);
  }
  const abc=renderToStaticMarkup(React.createElement(ABC,{period:{start:1,end:1}}));
  assert(abc.includes('770.714,08'));
  assert(!abc.includes('Valor anual de consumo'));
 }finally{await v.close()}
});
