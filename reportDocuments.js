import {METRICS} from './reportDemands.js';
export const SECTION_FIELDS=[['title','Título',160],['objective','Objetivo e escopo',2000],['methodology','Metodologia e fontes',4000],['analysis','Análise dos resultados',6000],['recommendations','Recomendações e conclusão',6000],['message','Mensagem ao solicitante',2000]];
export const newResult=(metric='')=>({metric,material:'',value:'',unit:'',evidence:''});
export function newDocument(d){return {title:d.subject,objective:'',methodology:'',analysis:'',recommendations:'',message:'',rows:d.metrics.map(newResult),chart:{metric:'',unit:'',title:''}}}
export function numericValue(v){
 const s=String(v??'').trim();if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(s))return null;
 const n=Number(s.replace(',','.'));return Number.isFinite(n)&&n>=0?n:null;
}
export function chartData(doc){
 const {metric,unit}=doc.chart||{};if(!metric||!unit)return [];
 return doc.rows.filter(r=>r.metric===metric&&r.unit.trim()===unit&&r.material.trim()&&numericValue(r.value)!==null).map(r=>({label:r.material,value:numericValue(r.value)}));
}
export function chartOptions(doc){
 const map=new Map();for(const r of doc.rows){if(!['abc','pqr','criticality'].includes(r.metric)&&r.unit.trim()&&r.material.trim()&&numericValue(r.value)!==null){const key=JSON.stringify([r.metric,r.unit.trim()]);map.set(key,{metric:r.metric,unit:r.unit.trim()})}}
 return [...map.values()].filter(c=>chartData({...doc,chart:c}).length>=2);
}
export function validateDocument(doc,demand,submit=false){
 if(!doc||!Array.isArray(doc.rows)||doc.rows.length>160||!doc.chart)throw Error('Estrutura de relatório inválida.');
 for(const [key,name,max] of SECTION_FIELDS){if(typeof doc[key]!=='string'||doc[key].length>max||(submit&&!doc[key].trim()))throw Error('Preencha '+name+' (máximo '+max+' caracteres).')}
 for(const row of doc.rows){
  if(!demand.metrics.includes(row.metric))throw Error('Indicador fora do escopo da demanda.');
  for(const [key,max] of [['material',100],['value',250],['unit',40],['evidence',800]])if(typeof row[key]!=='string'||row[key].length>max)throw Error('Linha de resultado inválida.');
  if(submit&&(!row.material.trim()||!row.value.trim()||!row.unit.trim()||!row.evidence.trim()))throw Error('Complete ou remova as linhas incompletas; informe material, resultado, unidade e evidência.');
 }
 if(submit&&demand.metrics.some(k=>!doc.rows.some(r=>r.metric===k)))throw Error('Inclua pelo menos um resultado de cada indicador solicitado.');
 if(typeof doc.chart.metric!=='string'||typeof doc.chart.unit!=='string'||typeof doc.chart.title!=='string'||doc.chart.title.length>160||doc.chart.unit.length>40)throw Error('Gráfico inválido.');
 if(submit&&doc.chart.metric&&(!doc.chart.title.trim()||!chartOptions(doc).some(c=>c.metric===doc.chart.metric&&c.unit===doc.chart.unit)))throw Error('Para incluir gráfico, informe título e dois resultados numéricos do mesmo indicador e unidade.');
 return doc;
}
export function reportRecord(d){return Array.isArray(d.document)?d.document[0]:d.document}
export function isDelivered(d){return !!reportRecord(d)?.submitted_at}
