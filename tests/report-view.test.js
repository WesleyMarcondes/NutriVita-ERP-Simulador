import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
test('renderiza composição docente e caixa de entrada sem substituir compra',async()=>{
 const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {DemandComposer,ReportInbox}=await v.ssrLoadModule('/ReportMail.jsx');
  const {demoDemand,generateDraft}=await v.ssrLoadModule('/reportDemands.js');
  const c=renderToStaticMarkup(React.createElement(DemandComposer,{members:[{user_id:'A',display_name:'Aluno A'}]}));
  for(const label of ['Gerar automaticamente','Assunto','Solicitante','Prazo após envio','Toda a turma','Individual','Alunos selecionados','Enviar ao Webmail','Classificação ABC'])assert(c.includes(label),label);
  const html=renderToStaticMarkup(React.createElement(ReportInbox,{mail:{rows:[demoDemand(generateDraft(()=>0),Date.now(),'a')],demo:true,drafts:{}},studentName:'Aluno A'}));
  for(const label of ['Demandas gerenciais','Caixa de entrada','Pendentes','Relatórios entregues','Revisão da priorização de estoques','Simular nova demanda'])assert(html.includes(label),label);
  const {default:App}=await v.ssrLoadModule('/App.jsx');
  const app=renderToStaticMarkup(React.createElement(App,{lab:{member:{snapshot:{currentTab:4},user_id:'A'},room:{id:'room',usd_rate:5,eur_rate:6}}}));
  assert(app.includes('Negociação de compras'));assert(app.includes('Demandas gerenciais'));
 }finally{await v.close()}
});
