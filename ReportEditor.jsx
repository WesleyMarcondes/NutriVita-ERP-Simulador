import React,{useState,useRef} from 'react';
import {FileText,Save,Send,Plus,Trash2,Eye} from 'lucide-react';
import {METRICS} from './reportDemands.js';
import {SECTION_FIELDS,newDocument,newResult,chartData,chartOptions,validateDocument,reportRecord} from './reportDocuments.js';
import {periodLabel} from './InventoryPeriod.jsx';
const input='w-full border border-slate-300 rounded-lg p-2 text-sm bg-white';
const primary='inline-flex items-center gap-2 rounded-lg px-4 py-2 bg-emerald-700 text-white font-semibold text-sm disabled:opacity-50';
const secondary='inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50';
function reportPeriod(d){return periodLabel({start:d.start_month,end:d.end_month})}
function BarChart({doc}){
 const rows=chartData(doc);if(!doc.chart?.metric||rows.length<2)return null;
 const max=Math.max(1,...rows.map(r=>r.value));
 return <figure className="rounded-lg border border-slate-200 p-4 space-y-3"><figcaption className="font-bold text-sm">{doc.chart.title||'Gráfico de resultados'} <span className="font-normal text-slate-500">({doc.chart.unit})</span></figcaption>{rows.map((r,i)=><div key={i} className="grid grid-cols-[minmax(65px,1fr)_2fr_auto] gap-2 items-center text-xs"><span className="break-words">{r.label}</span><div className="h-4 bg-slate-100 rounded"><div className="h-4 bg-emerald-700 rounded" style={{width:(r.value/max*100)+'%'}}/></div><span className="tabular-nums">{r.value.toLocaleString('pt-BR')}</span></div>)}</figure>
}
export function ReportPreview({doc,demand,studentName}){
 const safe={...newDocument(demand),...doc,rows:Array.isArray(doc?.rows)?doc.rows:[],chart:doc?.chart||{}};
 return <article className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6 space-y-4 text-slate-800 break-words">
 <header className="border-b border-slate-200 pb-4"><p className="text-xs font-semibold text-emerald-800">NUTRIVITA FOODS · RELATÓRIO GERENCIAL</p><h2 className="text-xl font-bold mt-2">{safe.title||'Relatório sem título'}</h2><p className="text-sm text-slate-600 mt-2">Analista: {studentName} · Solicitante: {demand.sender}</p><p className="text-sm text-slate-600">Período: {reportPeriod(demand)} · Escopo: {demand.category==='Todas'?'Todo o catálogo':demand.category}</p></header>
 {SECTION_FIELDS.filter(([k])=>['objective','methodology'].includes(k)).map(([k,label])=><section key={k}><h3 className="font-bold text-sm">{label}</h3><p className="text-sm whitespace-pre-wrap">{safe[k]||'—'}</p></section>)}
 <section><h3 className="font-bold text-sm mb-2">Resultados e evidências</h3><div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-slate-100"><tr>{['Indicador','SKU / material','Resultado','Unidade','Evidência / cálculo'].map(x=><th key={x} className="p-2">{x}</th>)}</tr></thead><tbody>{safe.rows.map((r,i)=><tr key={i} className="border-b border-slate-100 align-top">{[METRICS[r.metric]||r.metric,r.material,r.value,r.unit,r.evidence].map((v,j)=><td key={j} className="p-2 whitespace-pre-wrap break-words">{v||'—'}</td>)}</tr>)}</tbody></table></div></section>
 <BarChart doc={safe}/>
 {SECTION_FIELDS.filter(([k])=>['analysis','recommendations','message'].includes(k)).map(([k,label])=><section key={k}><h3 className="font-bold text-sm">{label}</h3><p className="text-sm whitespace-pre-wrap">{safe[k]||'—'}</p></section>)}
 </article>
}
export default function ReportEditor({demand,studentName,doc,onChange,onSave,onInventory,onClose}){
 const [preview,setPreview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState(''),[confirm,setConfirm]=useState(false);
 const lock=useRef(false);
 const record=reportRecord(demand),delivered=!!record?.submitted_at;
 const value=doc||record?.content||newDocument(demand),opts=chartOptions(value);
 const patch=x=>{setStatus('Alterações não salvas');setError('');onChange({...value,...x})};
 const updateRow=(i,key,v)=>patch({rows:value.rows.map((r,j)=>i===j?{...r,[key]:v}:r)});
 async function save(submit){
  if(lock.current||delivered)return;lock.current=true;setBusy(true);setError('');setStatus('');
  try{validateDocument(value,demand,submit);await onSave(value,submit);setStatus(submit?'Relatório entregue ao solicitante.':'Rascunho salvo.');setConfirm(false)}
  catch(e){setError(e.message);setConfirm(false)}finally{lock.current=false;setBusy(false)}
 }
 return <section className="space-y-4" aria-label="Editor de relatório">
 <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-xl font-bold flex gap-2 items-center"><FileText size={20}/> {delivered?'Relatório entregue':'Editor de relatório gerencial'}</h2><p className="text-sm text-slate-500">{demand.subject} · {reportPeriod(demand)}</p></div><button className={secondary} type="button" onClick={onClose}>Voltar à mensagem</button></div>
 {delivered?<><p className="text-sm text-emerald-800 font-medium">Entregue em {new Date(record.submitted_at).toLocaleString('pt-BR')}. Documento finalizado, somente leitura.</p><ReportPreview doc={record.content} demand={demand} studentName={studentName}/></>:<>
 <div className="flex flex-wrap gap-2"><button className={secondary} type="button" onClick={()=>setPreview(x=>!x)}><Eye size={16}/>{preview?'Editar':'Pré-visualizar'}</button><button className={secondary} type="button" disabled={busy} onClick={onInventory}>Consultar inteligência de estoque</button><button className={secondary} type="button" disabled={busy} onClick={()=>save(false)}><Save size={16}/> Salvar rascunho</button><button className={primary} type="button" disabled={busy} onClick={()=>{try{validateDocument(value,demand,true);setConfirm(true);setError('')}catch(e){setError(e.message)}}}><Send size={16}/> Entregar relatório</button></div>
 {error&&<p role="alert" className="bg-red-50 text-red-800 rounded p-3 text-sm">{error}</p>}{status&&<p role="status" className="text-sm text-emerald-800">{status}</p>}
 {confirm&&<div className="bg-amber-50 border border-amber-300 rounded-lg p-4 space-y-2"><p className="text-sm font-semibold">Confirmar entrega definitiva? O relatório será enviado ao professor e não poderá mais ser alterado.</p><div className="flex gap-2"><button className={primary} disabled={busy} onClick={()=>save(true)}>Confirmar envio</button><button className={secondary} disabled={busy} onClick={()=>setConfirm(false)}>Continuar editando</button></div></div>}
 {preview?<ReportPreview doc={value} demand={demand} studentName={studentName}/>:<fieldset disabled={busy} className="space-y-4">
 <div className="grid sm:grid-cols-2 gap-3">{SECTION_FIELDS.slice(0,3).map(([k,label,max])=><label key={k} className={'text-sm font-semibold '+(k==='title'?'sm:col-span-2':'')}>{label}{k==='title'?<input className={input+' mt-1 font-normal'} maxLength={max} value={value[k]} onChange={e=>patch({[k]:e.target.value})}/>:<textarea className={input+' mt-1 font-normal'} rows={4} maxLength={max} value={value[k]} onChange={e=>patch({[k]:e.target.value})}/>}</label>)}</div>
 <div className="border border-slate-200 rounded-lg p-3 space-y-3"><h3 className="font-bold">Tabela de resultados e cálculos</h3><p className="text-xs text-slate-500">Insira os resultados obtidos e a fonte ou cálculo. Para ABC/PQR, registre as classes; use “classe” como unidade. Para evidências qualitativas, use “descrição”.</p>
 {value.rows.map((r,i)=><div className="rounded-lg border border-slate-200 p-3 grid sm:grid-cols-2 lg:grid-cols-4 gap-2" key={i}><label className="text-xs font-semibold">Indicador<select className={input+' mt-1'} value={r.metric} onChange={e=>updateRow(i,'metric',e.target.value)}>{demand.metrics.map(k=><option key={k} value={k}>{METRICS[k]}</option>)}</select></label>{[['material','SKU / material',100],['value','Resultado',250],['unit','Unidade',40]].map(([k,l,max])=><label key={k} className="text-xs font-semibold">{l}<input value={r[k]} maxLength={max} className={input+' mt-1 font-normal'} onChange={e=>updateRow(i,k,e.target.value)}/></label>)}<label className="text-xs font-semibold sm:col-span-2 lg:col-span-3">Evidência / memória de cálculo<textarea className={input+' mt-1 font-normal'} rows={2} maxLength={800} value={r.evidence} onChange={e=>updateRow(i,'evidence',e.target.value)}/></label><button type="button" className="self-end justify-self-start text-red-700 text-xs flex items-center gap-1 p-2" aria-label={'Remover linha '+(i+1)} onClick={()=>patch({rows:value.rows.filter((_,j)=>j!==i)})}><Trash2 size={15}/> Remover</button></div>)}
 <button className={secondary} type="button" disabled={value.rows.length>=160} onClick={()=>patch({rows:[...value.rows,newResult(demand.metrics[0])]})}><Plus size={16}/> Adicionar linha</button></div>
 <div className="border border-slate-200 rounded-lg p-3 space-y-3"><h3 className="font-bold">Gráfico comparativo (opcional)</h3><label className="block text-sm font-semibold">Indicador e unidade<select className={input+' mt-1'} value={value.chart.metric?JSON.stringify([value.chart.metric,value.chart.unit]):''} onChange={e=>{const [metric,unit]=e.target.value?JSON.parse(e.target.value):['',''];patch({chart:{...value.chart,metric,unit}})}}><option value="">Não incluir gráfico</option>{opts.map(o=><option key={JSON.stringify([o.metric,o.unit])} value={JSON.stringify([o.metric,o.unit])}>{METRICS[o.metric]} · {o.unit}</option>)}</select></label>{opts.length===0&&<p className="text-xs text-slate-500">Preencha pelo menos dois resultados numéricos com o mesmo indicador e unidade (sem separador de milhares).</p>}{value.chart.metric&&<label className="block text-sm font-semibold">Título do gráfico<input className={input+' mt-1'} value={value.chart.title} maxLength={160} onChange={e=>patch({chart:{...value.chart,title:e.target.value}})}/></label>}<BarChart doc={value}/></div>
 {SECTION_FIELDS.slice(3).map(([k,label,max])=><label key={k} className="block text-sm font-semibold">{label}<textarea className={input+' mt-1 font-normal'} rows={k==='message'?3:5} maxLength={max} value={value[k]} onChange={e=>patch({[k]:e.target.value})}/></label>)}
 </fieldset>}</>}
 </section>
}
