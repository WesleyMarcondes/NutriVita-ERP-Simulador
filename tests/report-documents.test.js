import test from 'node:test';
import assert from 'node:assert/strict';
import {newDocument,newResult,validateDocument,numericValue,chartData,chartOptions,isDelivered} from '../reportDocuments.js';
import {operationalAlerts} from '../notifications.js';
import {demoDemand,generateDraft} from '../reportDemands.js';
const now=Date.UTC(2026,11,18,20),d=demoDemand({...generateDraft(()=>0),metrics:['abc','coverage']},now,'test');
const complete=()=>({...newDocument(d),objective:'Analisar período',methodology:'Consumo / dias úteis',analysis:'Comparar resultados',recommendations:'Revisar prioridades',message:'Segue relatório',rows:[{metric:'abc',material:'MP-001',value:'A',unit:'classe',evidence:'Consumo valorizado'},{metric:'coverage',material:'MP-001',value:'10,5',unit:'dias',evidence:'Saldo / média'},{metric:'coverage',material:'MP-002',value:'2.5',unit:'dias',evidence:'Saldo / média'}],chart:{metric:'coverage',unit:'dias',title:'Cobertura por SKU'}});
test('rascunho mantém campos inicialmente vazios e entrega exige seções e indicadores',()=>{
 const draft=newDocument(d);assert.equal(draft.rows[0].value,'');assert.equal(validateDocument(draft,d),draft);
 assert.throws(()=>validateDocument(draft,d,true));const doc=complete();assert.equal(validateDocument(doc,d,true),doc);
 assert.throws(()=>validateDocument({...doc,rows:doc.rows.slice(1)},d,true));
 assert.throws(()=>validateDocument({...doc,rows:[...doc.rows,newResult('losses')]},d,true));
 assert.throws(()=>validateDocument({...doc,message:' '},d,true));
});
test('gráfico usa dados manuais comparáveis e aceita decimais com vírgula ou ponto',()=>{
 const doc=complete();assert.deepEqual(chartData(doc),[{label:'MP-001',value:10.5},{label:'MP-002',value:2.5}]);assert.deepEqual(chartOptions(doc),[{metric:'coverage',unit:'dias'}]);
 assert.equal(numericValue('1.000,50'),null);assert.equal(numericValue('-1'),null);
 const mix={...doc,rows:doc.rows.map((r,i)=>i===2?{...r,unit:'semanas'}:r)};assert.equal(chartOptions(mix).length,0);assert.throws(()=>validateDocument(mix,d,true));
});
test('alertas recebem demandas e novas RCs, com prazo e omissão das entregues',()=>{
 const rcs=[{id:'old',item:'A'},{id:'new',item:'B'}],known=new Set(['old']);
 assert.deepEqual(operationalAlerts([d],rcs,known,now).map(a=>a.key),['report:test','rc:new']);
 assert.deepEqual(operationalAlerts([{...d,read_at:d.created_at}],[],known,now+2.5*86400000).map(a=>a.key),['due:test']);
 assert.deepEqual(operationalAlerts([{...d,read_at:d.created_at}],[],known,now+4*86400000).map(a=>a.key),['late:test']);
 const delivered={...d,document:{submitted_at:d.created_at}};assert(isDelivered(delivered));assert.deepEqual(operationalAlerts([delivered],[],known,now+4*86400000),[]);
});
