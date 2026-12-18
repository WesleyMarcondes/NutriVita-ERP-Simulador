import React,{useState,useEffect,useRef,useCallback} from 'react';
import {Mail,Inbox,Send,RefreshCw,FileText} from 'lucide-react';
import {supabase,checked} from './labClient.js';
import {CATEGORIES} from './procurement.js';
import {METRICS,SENDERS,defaultDraft,generateDraft,distributionRows,demoDemand,mailStatus} from './reportDemands.js';
import ReportEditor,{ReportPreview} from './ReportEditor.jsx';
import {reportRecord,isDelivered} from './reportDocuments.js';
import InventoryPeriod,{periodLabel} from './InventoryPeriod.jsx';

const panel='rounded-xl border border-slate-200 bg-white p-4 sm:p-5';
const input='w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
const btn='rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50';
const secondary='rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const formatDate=v=>v?new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'—';
const range=d=>periodLabel({start:d.start_month,end:d.end_month});
const senderEmail=s=>({'Gerência de Logística':'gerencia.logistica','Coordenação de Almoxarifado':'almoxarifado','Planejamento e Controle da Produção':'pcp','Controladoria':'controladoria'}[s]||'gestao')+'@nutrivita.example';
function State({d}){const status=isDelivered(d)?'Relatório entregue':mailStatus(d);return <span className={'px-2 py-1 rounded text-xs font-semibold '+((status==='Respondida'||status==='Relatório entregue')?'bg-emerald-100 text-emerald-800':status==='Em atraso'?'bg-red-100 text-red-800':status==='Não lida'?'bg-blue-100 text-blue-800':'bg-slate-100 text-slate-700')}>{status}{(reportRecord(d)?.submitted_at||d.replied_at)&&Date.parse(reportRecord(d)?.submitted_at||d.replied_at)>Date.parse(d.due_at)?' com atraso':''}</span>}
function Alert({error}){return error?<p role="alert" className="rounded-lg bg-red-50 text-red-800 px-3 py-2 text-sm">{error}</p>:null}

// A separate poll avoids coupling report traffic to MRP snapshots. RLS scopes all reads.
export function useReportMail(roomId,userId,teacher=false){
 const [rows,setRows]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(!!roomId);
 const version=useRef(0);
 const refresh=useCallback(async()=>{
  if(!roomId||!supabase)return;
  const v=++version.current;
  try{
   let query=supabase.from('lab_report_demands').select('*,document:lab_report_documents(content,submitted,submitted_at,updated_at)').eq('room_id',roomId).order('created_at',{ascending:false});
   if(!teacher)query=query.eq('user_id',userId);
   const result=await checked(query);
   if(v===version.current){setRows(result);setError('');setLoading(false)}
  }catch(e){if(v===version.current){setError(e.message);setLoading(false)}}
 },[roomId,userId,teacher]);
 useEffect(()=>{setRows([]);setError('');setLoading(!!roomId);if(!roomId)return;void refresh();const t=setInterval(refresh,5000);return()=>{version.current++;clearInterval(t)}},[refresh,roomId]);
 return {rows,refresh,error,loading};
}

export function DemandComposer({members=[],roomId,onSend,disabled=false,demo=false}){
 const [draft,setDraft]=useState(defaultDraft),[mode,setMode]=useState('all'),[selected,setSelected]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const lock=useRef(false);
 const patch=x=>setDraft(d=>({...d,...x}));
 const choose=id=>setSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);
 async function send(e){
  e.preventDefault();if(lock.current||disabled)return;lock.current=true;setBusy(true);setError('');setMessage('');
  try{
   if(demo){await onSend(demoDemand(draft));setMessage('Solicitação recebida na caixa de entrada de demonstração.')}
   else{const records=distributionRows(draft,roomId,members,mode,selected,crypto.randomUUID());await onSend(records);setMessage('Enviada para '+records.length+' participante(s).')}
   setDraft(defaultDraft());setSelected([]);
  }catch(e){setError(e.message||'Não foi possível enviar.')}finally{lock.current=false;setBusy(false)}
 }
 return <form onSubmit={send} className="space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold text-slate-900">Nova demanda gerencial</h3><p className="text-xs text-slate-500">Monte uma solicitação ou gere um cenário pronto para revisar.</p></div><button type="button" className={secondary+' flex items-center gap-2'} disabled={disabled||busy} onClick={()=>{setDraft(generateDraft());setError('');setMessage('')}}><RefreshCw size={15}/> Gerar automaticamente</button></div>
  <fieldset disabled={disabled||busy} className="space-y-3 disabled:opacity-60">
   <div className="grid sm:grid-cols-2 gap-3">
    <label className="text-sm font-medium">Assunto<input required maxLength={160} className={input+' mt-1'} value={draft.subject} onChange={e=>patch({subject:e.target.value})} placeholder="Ex.: Revisão trimestral de estoques"/></label>
    <label className="text-sm font-medium">Solicitante<select className={input+' mt-1'} value={draft.sender} onChange={e=>patch({sender:e.target.value})}>{SENDERS.map(s=><option key={s}>{s}</option>)}</select></label>
    <label className="text-sm font-medium">Categoria<select className={input+' mt-1'} value={draft.category} onChange={e=>patch({category:e.target.value})}>{['Todas',...CATEGORIES].map(s=><option key={s}>{s}</option>)}</select></label>
    <label className="text-sm font-medium">Prazo após envio (dias corridos)<input required type="number" min={1} max={30} step={1} className={input+' mt-1'} value={draft.dueDays} onChange={e=>patch({dueDays:e.target.value})}/></label>
   </div>
   <InventoryPeriod period={{start:draft.start,end:draft.end}} onChange={patch}/>
   <fieldset className="border border-slate-200 rounded-lg p-3"><legend className="text-sm font-semibold px-1">Análises solicitadas</legend><div className="grid sm:grid-cols-2 gap-2">{Object.entries(METRICS).map(([k,v])=><label key={k} className="flex gap-2 items-start text-sm"><input type="checkbox" className="mt-1 accent-emerald-700" checked={draft.metrics.includes(k)} onChange={()=>patch({metrics:draft.metrics.includes(k)?draft.metrics.filter(x=>x!==k):[...draft.metrics,k]})}/>{v}</label>)}</div></fieldset>
   <label className="block text-sm font-medium">Contexto e instruções<textarea required maxLength={2500} rows={4} className={input+' mt-1'} value={draft.context} onChange={e=>patch({context:e.target.value})} placeholder="Descreva o problema operacional e o que o analista deve entregar."/></label>
   {!demo&&<fieldset className="border border-slate-200 rounded-lg p-3"><legend className="text-sm font-semibold px-1">Distribuição</legend><div className="flex flex-wrap gap-3">{[['all','Toda a turma (participantes atuais)'],['individual','Individual'],['selected','Alunos selecionados']].map(([k,v])=><label key={k} className="text-sm flex items-center gap-1"><input type="radio" name="distribution" checked={mode===k} onChange={()=>{setMode(k);setSelected([])}} className="accent-emerald-700"/>{v}</label>)}</div>{mode!=='all'&&<div className="mt-3 max-h-44 overflow-auto space-y-2">{members.map(m=><label key={m.user_id} className="flex items-center gap-2 text-sm"><input type={mode==='individual'?'radio':'checkbox'} name={mode==='individual'?'recipient':undefined} checked={selected.includes(m.user_id)} onChange={()=>mode==='individual'?setSelected([m.user_id]):choose(m.user_id)} className="accent-emerald-700"/>{m.display_name}</label>)}</div>}{members.length===0&&<p className="mt-2 text-xs text-amber-700">Aguarde a entrada de alunos na turma.</p>}</fieldset>}
  </fieldset>
  <Alert error={error}/>{message&&<p role="status" className="text-sm text-emerald-700">{message}</p>}
  <button className={btn+' inline-flex items-center gap-2'} disabled={busy||disabled||(!demo&&!members.length)}><Send size={16}/>{busy?'Enviando…':demo?'Simular envio':'Enviar ao Webmail'}</button>
 </form>
}

export function TeacherReportDemands({room,members}){
 const {rows,refresh,error,loading}=useReportMail(room.id,null,true),[open,setOpen]=useState(null);
 const names=Object.fromEntries(members.map(m=>[m.user_id,m.display_name]));
 const selected=rows.find(d=>d.id===open);
 async function send(records){await checked(supabase.from('lab_report_demands').insert(records));await refresh()}
 return <section className={panel+' space-y-5'}><div className="flex flex-wrap items-center gap-3 justify-between"><h2 className="text-xl font-bold">Central de demandas e relatórios</h2><span className="text-sm text-slate-500">{rows.length} envios individuais · {rows.filter(isDelivered).length} relatórios entregues</span></div>
 <DemandComposer members={members} roomId={room.id} onSend={send} disabled={!room.active}/>
 <div className="border-t border-slate-200 pt-4 space-y-3"><h3 className="font-bold">Acompanhamento das demandas</h3><Alert error={error}/>{loading?<p className="text-sm text-slate-500">Carregando envios…</p>:!rows.length?<p className="text-sm text-slate-500">Nenhuma demanda enviada.</p>:<div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-slate-50 text-slate-600"><tr>{['Assunto','Destinatário','Período','Prazo','Situação','Resposta'].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{rows.map(d=><tr key={d.id} className="border-b border-slate-100"><td className="p-3 font-medium">{d.subject}</td><td className="p-3">{names[d.user_id]||'Participante'}</td><td className="p-3">{range(d)}</td><td className="p-3 whitespace-nowrap">{formatDate(d.due_at)}</td><td className="p-3"><State d={d}/></td><td className="p-3"><button type="button" className="text-emerald-800 underline" onClick={()=>setOpen(open===d.id?null:d.id)}>{open===d.id?'Fechar':'Consultar'}</button></td></tr>)}</tbody></table></div>}
 {selected&&<div className="border rounded-lg border-slate-200 p-4 space-y-2"><h4 className="font-bold">{selected.subject} — {names[selected.user_id]||'Participante'}</h4><p className="text-sm text-slate-500">Leitura: {formatDate(selected.read_at)} · Resposta: {formatDate(selected.replied_at)}</p><p className="text-sm whitespace-pre-wrap break-words">{selected.context}</p><p className="text-sm text-slate-600">{selected.metrics.map(k=>METRICS[k]).join(' · ')}</p>{selected.reply&&<p className="bg-slate-50 rounded p-3 text-sm whitespace-pre-wrap break-words">{selected.reply}</p>}{isDelivered(selected)?<><p className="text-sm font-semibold text-emerald-800">Relatório entregue: {formatDate(reportRecord(selected).submitted_at)}</p><ReportPreview doc={reportRecord(selected).content} demand={selected} studentName={names[selected.user_id]||'Participante'}/></>:<p className="text-sm text-slate-500">Aguardando entrega do relatório.</p>}</div>}</div>
 </section>
}

const initialDemo=()=>[demoDemand({...generateDraft(()=>0),start:1,end:3,dueDays:3},Date.now(),'demo-inicial')];
export function useStudentReportMail(lab){
 const remote=useReportMail(lab?.room?.id,lab?.member?.user_id),[local,setLocal]=useState(()=>lab?[]:initialDemo());
 const [drafts,setDrafts]=useState({}),[documents,setDocuments]=useState({});
 const rows=lab?remote.rows:local;
 async function change(id,patch){
  if(lab){await checked(supabase.from('lab_report_demands').update(patch).eq('id',id).eq('room_id',lab.room.id).eq('user_id',lab.member.user_id).select('id').single());await remote.refresh()}
  else setLocal(prev=>prev.map(d=>d.id===id&&!d.replied_at?{...d,...patch,read_at:d.read_at||new Date().toISOString(),...(patch.reply?{replied_at:new Date().toISOString()}:{})}:d));
 }
 async function saveDocument(id,content,submitted){
  const row=rows.find(d=>d.id===id);if(!row||isDelivered(row))throw Error('Relatório não disponível para edição.');
  if(lab){
   const payload={content,submitted};
   if(reportRecord(row))await checked(supabase.from('lab_report_documents').update(payload).eq('demand_id',id).select('demand_id').single());
   else await checked(supabase.from('lab_report_documents').insert({demand_id:id,...payload}).select('demand_id').single());
   await remote.refresh();
  }else setLocal(prev=>prev.map(d=>d.id===id?{...d,document:{content,submitted,updated_at:new Date().toISOString(),submitted_at:submitted?new Date().toISOString():null}}:d));
  setDocuments(prev=>({...prev,[id]:content}));
 }
 return {...remote,rows,change,documents,editDocument:(id,value)=>setDocuments(prev=>({...prev,[id]:value})),saveDocument,drafts,setDraft:(id,value)=>setDrafts(prev=>({...prev,[id]:value})),demo:!lab,add:d=>setLocal(prev=>[d,...prev])};
}
export function ReportInbox({mail,studentName,onInventory,selectedId,onSelect,editorOpen,onEditor}={}){
 const [localId,setLocalId]=useState(null),[localEditor,setLocalEditor]=useState(false),[folder,setFolder]=useState('all'),[query,setQuery]=useState(''),[error,setError]=useState(''),[compose,setCompose]=useState(false);
 const id=selectedId===undefined?localId:selectedId,setId=onSelect||setLocalId,editing=editorOpen===undefined?localEditor:editorOpen,setEditing=onEditor||setLocalEditor;
 const active=mail.rows.find(d=>d.id===id),rows=mail.rows.filter(d=>(folder==='all'||(folder==='pending'&&!isDelivered(d))||(folder==='sent'&&isDelivered(d)))&&(d.subject+' '+d.sender).toLowerCase().includes(query.toLowerCase()));
 function open(d){setId(d.id);setEditing(false);setError('')}
 useEffect(()=>{if(active&&!active.read_at&&!active.replied_at)mail.change(active.id,{read_at:new Date().toISOString()}).catch(e=>setError(e.message))},[active?.id,active?.read_at]);
 return <section className="space-y-4" aria-label="Caixa de demandas gerenciais">
 <div className="flex flex-wrap gap-3 items-center justify-between"><div><h1 className="text-2xl font-bold">Demandas gerenciais</h1><p className="text-sm text-slate-500">Webmail interno · {studentName}</p></div>{mail.demo&&<button className={secondary} type="button" onClick={()=>setCompose(x=>!x)}>{compose?'Fechar simulação':'Simular nova demanda'}</button>}</div>
 {mail.demo&&compose&&<div className={panel}><DemandComposer demo onSend={d=>{mail.add(d);setId(null);setEditing(false);setFolder('all');setCompose(false)}}/></div>}
 <Alert error={mail.error||error}/>
 <div className="grid lg:grid-cols-[minmax(220px,300px)_minmax(0,1fr)] gap-4 items-start">
 <aside className={panel+' space-y-3'}><nav className="space-y-1" aria-label="Pastas do Webmail">{[['all','Caixa de entrada',Inbox],['pending','Pendentes',Mail],['sent','Relatórios entregues',Send]].map(([k,label,Icon])=><button type="button" key={k} onClick={()=>{setFolder(k);setId(null);setEditing(false)}} className={'w-full flex gap-2 items-center text-sm px-3 py-2 rounded-lg font-medium '+(folder===k?'bg-emerald-100 text-emerald-900':'hover:bg-slate-100')}><Icon size={16}/>{label}<span className="ml-auto text-xs">{mail.rows.filter(d=>k==='all'||(k==='pending'&&!isDelivered(d))||(k==='sent'&&isDelivered(d))).length}</span></button>)}</nav><input aria-label="Buscar emails" placeholder="Buscar assunto ou remetente" className={input} value={query} onChange={e=>setQuery(e.target.value)}/>
 {mail.loading?<p className="text-sm text-slate-500">Carregando mensagens…</p>:rows.length===0?<p className="text-sm text-slate-500">Nenhuma mensagem nesta pasta.</p>:<div className="divide-y divide-slate-100">{rows.map(d=><button key={d.id} onClick={()=>open(d)} className={'w-full text-left p-3 rounded-lg space-y-1 hover:bg-slate-50 '+(id===d.id?'bg-emerald-50':'')}><div className="flex justify-between items-center gap-1"><span className={'text-xs '+(!d.read_at?'font-bold text-blue-800':'text-slate-500')}>{d.sender}</span><span className="text-xs text-slate-500">{formatDate(d.created_at).split(',')[0]}</span></div><p className="text-sm font-semibold break-words">{d.subject}</p><State d={d}/></button>)}</div>}</aside>
 <article className={panel+' min-h-72 space-y-4'}>{!active?<div className="py-12 text-center text-slate-500"><Mail className="mx-auto mb-3" size={30}/><p>Selecione uma mensagem para ler a solicitação.</p></div>:editing?<ReportEditor key={active.id} demand={active} studentName={studentName} doc={mail.documents?.[active.id]} onChange={value=>mail.editDocument(active.id,value)} onSave={(value,submit)=>mail.saveDocument(active.id,value,submit)} onInventory={onInventory} onClose={()=>setEditing(false)}/>:<><header className="border-b border-slate-200 pb-4 space-y-2"><div className="flex items-start justify-between gap-2"><h2 className="font-bold text-xl break-words">{active.subject}</h2><State d={active}/></div><p className="text-sm"><b>De:</b> {active.sender} <span className="text-slate-500 break-all">&lt;{senderEmail(active.sender)}&gt;</span></p><p className="text-sm"><b>Para:</b> {studentName}</p><p className="text-xs text-slate-500">Recebida em {formatDate(active.created_at)}</p></header><p className="text-sm whitespace-pre-wrap break-words">Olá, {studentName}.<br/><br/>{active.context}</p><div className="bg-slate-50 rounded-lg p-4 space-y-2 text-sm"><p><b>Período:</b> {range(active)} · {(active.end_month-active.start_month+1)*22} dias úteis simulados</p><p><b>Escopo:</b> {active.category==='Todas'?'Todo o catálogo':active.category}</p><p><b>Prazo:</b> {formatDate(active.due_at)}</p><p className="font-semibold pt-1">Análises solicitadas</p><ul className="list-disc pl-5 space-y-1">{active.metrics.map(k=><li key={k}>{METRICS[k]}</li>)}</ul></div><p className="text-sm">Consulte os dados operacionais, justifique os resultados e apresente recomendações. Atenciosamente, {active.sender}.</p><button type="button" className={secondary+' flex items-center gap-2'} onClick={onInventory}><FileText size={16}/> Consultar inteligência de estoques</button><div className="border-t border-slate-200 pt-4 space-y-3">{active.reply&&<><h3 className="font-bold text-sm">Resposta anterior · {formatDate(active.replied_at)}</h3><p className="text-sm bg-emerald-50 p-3 rounded whitespace-pre-wrap break-words">{active.reply}</p></>}<button className={btn+' inline-flex items-center gap-2'} type="button" onClick={()=>setEditing(true)}><FileText size={16}/>{isDelivered(active)?'Consultar relatório entregue':reportRecord(active)||mail.documents?.[active.id]?'Continuar relatório':'Elaborar relatório'}</button></div></>}</article>
 </div></section>
}
