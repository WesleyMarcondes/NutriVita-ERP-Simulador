import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
test('editor e prévia renderizam os elementos, campos vazios e gráfico do aluno',async()=>{
 const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {default:Editor,ReportPreview}=await v.ssrLoadModule('/ReportEditor.jsx');
  const {newDocument}=await v.ssrLoadModule('/reportDocuments.js');
  const {demoDemand,generateDraft}=await v.ssrLoadModule('/reportDemands.js');
  const d=demoDemand({...generateDraft(()=>0),metrics:['coverage']},Date.now(),'a'),doc=newDocument(d);
  const html=renderToStaticMarkup(React.createElement(Editor,{demand:d,studentName:'Aluno',doc}));
  for(const l of ['Editor de relatório gerencial','Salvar rascunho','Entregar relatório','Metodologia e fontes','Tabela de resultados e cálculos','Gráfico comparativo','Mensagem ao solicitante'])assert(html.includes(l),l);
  const preview=renderToStaticMarkup(React.createElement(ReportPreview,{demand:d,studentName:'Aluno',doc:{...doc,rows:[{metric:'coverage',material:'MP-001',value:'10,5',unit:'dias',evidence:'Cálculo'},{metric:'coverage',material:'MP-002',value:'2',unit:'dias',evidence:'Cálculo'}],chart:{metric:'coverage',unit:'dias',title:'Cobertura comparativa'}}}));
  assert(preview.includes('Cobertura comparativa'));assert(preview.includes('MP-001'));assert(preview.includes('10,5'));
 }finally{await v.close()}
});
