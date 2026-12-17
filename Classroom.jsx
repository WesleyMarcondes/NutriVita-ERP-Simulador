import React, {useState,useEffect,useRef,useCallback} from 'react';
import App from './App.jsx';
import {supabase,checked} from './labClient.js';

const button = 'rounded-lg px-4 py-2.5 font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed';
const secondary = 'rounded-lg px-4 py-2.5 font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const input = 'w-full rounded-lg border border-slate-300 px-3 py-2.5 bg-white outline-none focus:ring-2 focus:ring-emerald-500';
const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm p-5';
const names = ['Dossiê','Dashboard / RCs','MRP','IQF','Webmail','Pedidos','Inbound'];
const stages = ['','Despachado','Em trânsito','Portaria e descarga','Laudo CQ','Em estoque'];
const money = v => v!=null&&Number.isFinite(Number(v)) ? Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}) : '—';
const errorText = e => e?.message || 'Não foi possível concluir a operação.';
const roomKey = uid => 'nutrivita-turma-'+uid;
const brl = n => Number(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:3});
function Shell({children,subtitle='Simulador educacional de suprimentos e logística',right}) {
  return <div className="min-h-screen bg-slate-100 text-slate-800">
    <header className="sticky top-0 z-20 bg-slate-950 text-white border-b border-emerald-700"><div className="max-w-7xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-3"><div><div className="text-lg font-bold"><span className="text-emerald-400">NutriVita</span> Foods ERP</div><div className="text-xs text-slate-300">{subtitle}</div></div>{right}</div></header>
    <main className="max-w-7xl mx-auto p-4 sm:p-7">{children}</main>
  </div>;
}
function ErrorMessage({error}) {return error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 break-words">{error}</p>:null}
function useRoom(roomId,teacher,uid) {
  const [room,setRoom]=useState(null),[members,setMembers]=useState([]),[evaluations,setEvaluations]=useState([]),[error,setError]=useState(''),[connected,setConnected]=useState(false);
  const inFlight=useRef(false),version=useRef(0);
  const refresh=useCallback(async()=>{
    if (!roomId || inFlight.current) return;
    inFlight.current=true; const revision=++version.current;
    try {
      const r=await checked(supabase.from('lab_rooms').select('*').eq('id',roomId).single());
      const m=teacher ? await checked(supabase.from('lab_members').select('*').eq('room_id',roomId).order('display_name')) : [];
      const e=teacher ? await checked(supabase.from('lab_evaluations').select('*').eq('room_id',roomId)) : [];
      if (revision===version.current) {setRoom(old=>old && old.revision>r.revision ? old:r);setMembers(m);setEvaluations(e);setError('');}
    } catch(e){if(revision===version.current)setError(errorText(e));}
    finally {inFlight.current=false}
  },[roomId,teacher]);
  useEffect(()=>{
    if (!roomId)return;
    let disposed=false; let timer;
    function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!disposed)refresh()},150)}
    const ch=supabase.channel('lab-'+roomId+'-'+uid)
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'lab_rooms',filter:'id=eq.'+roomId},p=>{
        if(!disposed)setRoom(old=>!old||p.new.revision>=old.revision?p.new:old);
        schedule();
      });
    if(teacher) for(const table of ['lab_members','lab_evaluations'])ch.on('postgres_changes',{event:'*',schema:'public',table,filter:'room_id=eq.'+roomId},schedule);
    ch.subscribe(status=>{if(disposed)return;setConnected(status==='SUBSCRIBED');if(status==='SUBSCRIBED')refresh()});
    refresh();const interval=setInterval(refresh,5000);
    return()=>{disposed=true;version.current++;clearTimeout(timer);clearInterval(interval);supabase.removeChannel(ch)};
  },[roomId,teacher,uid,refresh]);
  return {room,setRoom,members,evaluations,error,connected,refresh};
}
function Login({session,onStudent,onTeacher,onPractice}) {
  const [mode,setMode]=useState('student'),[name,setName]=useState(''),[code,setCode]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  async function submit(e,signup=false){
    e?.preventDefault();setBusy(true);setError('');setMessage('');
    try {
      if(!supabase)throw new Error('A conexão do laboratório ainda não foi configurada.');
      if(mode==='student'){
        if(!name.trim()||!code.trim())throw new Error('Informe nome e código da turma.');
        if(session && !session.user.is_anonymous)throw new Error('Saia da conta docente antes de entrar como aluno.');
        const auth=session || (await checked(supabase.auth.signInAnonymously())).session;
        const id=await checked(supabase.rpc('lab_join',{p_code:code.trim().toUpperCase(),p_name:name.trim()}));
        localStorage.setItem(roomKey(auth.user.id),id); onStudent(id,auth);
      }else{
        if(signup){
          const result=await checked(supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin}}));
          if(!result.session){setMessage('Confira sua caixa de entrada para confirmar o e-mail. Depois entre com sua senha.');return}
        }else await checked(supabase.auth.signInWithPassword({email:email.trim(),password}));
        if(!await checked(supabase.rpc('lab_is_teacher'))){await supabase.auth.signOut();throw new Error('Conta não autorizada para o painel docente.')}
        onTeacher();
      }
    }catch(e){setError(errorText(e))}
    finally{setBusy(false)}
  }
  return <Shell><div className="grid lg:grid-cols-[1fr_440px] gap-7 items-center min-h-[75vh]">
    <section className="p-3 sm:p-9"><p className="text-sm font-semibold text-emerald-700 mb-4">AMBIENTE DE APRENDIZAGEM</p><h1 className="text-4xl sm:text-5xl leading-tight font-bold tracking-tight text-slate-900">Uma turma. Uma operação.<br/><span className="text-emerald-700">Decisões individuais.</span></h1><p className="mt-5 text-lg leading-relaxed text-slate-600 max-w-xl">Pratique compras, MRP, homologação, negociação e recebimento em uma indústria simulada. O professor orquestra a operação em tempo real.</p><div className="mt-8 grid grid-cols-2 gap-3 max-w-xl">{['7 módulos integrados','Demandas da turma','Progresso individual','Painel docente'].map(t=><div key={t} className="p-4 bg-white border border-slate-200 rounded-xl text-sm font-semibold">{t}</div>)}</div></section>
    <section className={panel+' space-y-5'}><div className="flex gap-2 p-1 rounded-xl bg-slate-100">{[['student','Aluno'],['teacher','Professor']].map(([id,title])=><button key={id} onClick={()=>{setMode(id);setError('');setMessage('')}} className={'flex-1 rounded-lg px-3 py-2 font-semibold '+(mode===id?'bg-white shadow text-emerald-800':'text-slate-500')}>{title}</button>)}</div>
      <h2 className="font-bold text-2xl">{mode==='student'?'Entrar na turma':'Acesso docente'}</h2>
      <form onSubmit={submit} className="space-y-4">
        {mode==='student'?<><label className="block text-sm font-medium">Nome ou apelido<input required maxLength={80} className={input+' mt-1'} value={name} onChange={e=>setName(e.target.value)} placeholder="Como o professor identifica você"/></label><label className="block text-sm font-medium">Código da turma<input required maxLength={10} className={input+' mt-1 uppercase tracking-widest'} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Código informado pelo professor"/></label></>:<><label className="block text-sm font-medium">E-mail autorizado<input required type="email" className={input+' mt-1'} autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="block text-sm font-medium">Senha<input minLength={8} required type="password" className={input+' mt-1'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password"/></label></>}
        <ErrorMessage error={error}/>{message&&<p role="status" className="text-sm text-emerald-700">{message}</p>}
        <button className={button+' w-full'} disabled={busy||!supabase}>{busy?'Conectando…':mode==='student'?'Entrar no laboratório':'Entrar no painel'}</button>
        {mode==='teacher'&&<button type="button" className={secondary+' w-full'} disabled={busy||!supabase||!email||password.length<8} onClick={e=>submit(e,true)}>Primeiro acesso — criar conta</button>}
      </form>
      {!supabase&&<ErrorMessage error="Banco não configurado neste ambiente. O modo demonstração continua disponível."/>}
      {session?.user&&!session.user.is_anonymous&&<button className={secondary+' w-full'} onClick={()=>supabase.auth.signOut()}>Sair da conta atual</button>}
      <button className="text-sm text-slate-600 underline w-full" onClick={onPractice}>Abrir demonstração individual (sem turma)</button>
    </section>
  </div></Shell>;
}
function Evaluation({member,previous,roomId,onSaved}) {
  const [score,setScore]=useState(previous?.score??''),[notes,setNotes]=useState(previous?.notes??''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{setScore(previous?.score??'');setNotes(previous?.notes??'')},[previous?.score,previous?.notes]);
  async function save(e){e.preventDefault();setBusy(true);setError('');try{await checked(supabase.from('lab_evaluations').upsert({room_id:roomId,user_id:member.user_id,score:score===''?null:Number(score),notes}));onSaved()}catch(e){setError(errorText(e))}finally{setBusy(false)}}
  return <form onSubmit={save} className="space-y-2 min-w-48"><label className="text-xs">Nota (0–100)<input type="number" min={0} max={100} step={1} value={score} onChange={e=>setScore(e.target.value)} className={input+' py-1 text-sm'}/></label><textarea aria-label="Observações" placeholder="Observações" value={notes} maxLength={3000} onChange={e=>setNotes(e.target.value)} rows={2} className={input+' text-sm'}/><button className={secondary+' text-xs py-1'} disabled={busy}>Salvar avaliação</button><ErrorMessage error={error}/></form>;
}
function Teacher({session,onExit}) {
  const [rooms,setRooms]=useState([]),[roomId,setRoomId]=useState(null),[title,setTitle]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[rates,setRates]=useState({usd:'5.10',eur:'6.00'}),[now,setNow]=useState(Date.now());
  const {room,setRoom,members,evaluations,connected,refresh,error:syncError}=useRoom(roomId,true,session.user.id);
  const roomsLoad=useCallback(async()=>{try{setRooms(await checked(supabase.from('lab_rooms').select('*').eq('owner_id',session.user.id).order('created_at',{ascending:false})))}catch(e){setError(errorText(e))}},[session.user.id]);
  useEffect(()=>{roomsLoad()},[roomsLoad]);
  useEffect(()=>{if(room)setRates({usd:String(room.usd_rate),eur:String(room.eur_rate)})},[room?.id,room?.usd_rate,room?.eur_rate]);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[]);
  const locking=useRef(false);
  const update=useCallback(async changes=>{
    if(!room?.active||locking.current)return false;
    locking.current=true;setBusy(true);setError('');
    try{
      const next=await checked(supabase.from('lab_rooms').update({...changes,revision:room.revision+1}).eq('id',room.id).eq('revision',room.revision).select().maybeSingle());
      if(!next)throw new Error('A turma foi alterada em outra sessão. Atualizando; tente novamente.');
      setRoom(next);roomsLoad();return true;
    }catch(e){setError(errorText(e));refresh();return false}
    finally{setBusy(false);locking.current=false}
  },[room,setRoom,refresh,roomsLoad]);
  const advance=useCallback(()=>{
    if(!room||room.inbound_stage>=5)return;
    const stage=room.inbound_stage+1;
    update({inbound_stage:stage,auto_transit:stage<5&&room.auto_transit,next_stage_at:stage<5&&room.auto_transit?new Date(Date.now()+35000).toISOString():null});
  },[room,update]);
  useEffect(()=>{if(room?.active&&room.auto_transit&&room.next_stage_at&&now>=Date.parse(room.next_stage_at)&&!busy)advance()},[now,room,busy,advance]);
  async function create(e){e.preventDefault();setBusy(true);setError('');try{const r=await checked(supabase.from('lab_rooms').insert({owner_id:session.user.id,title:title.trim()}).select().single());setTitle('');setRoomId(r.id);setRoom(r);roomsLoad()}catch(e){setError(errorText(e))}finally{setBusy(false)}}
  function demand(kind){
    const rc=kind==='cacau'?{dept:'Produção / PCP',item:'Cacau em Pó Alcalino Premium',itemType:'cacau',qty:'2.500 kg'}:{dept:'Logística / MRO',item:'Filme Stretch Automático 500mm',itemType:'filme',qty:'150 bobinas'};
    update({demands:[...room.demands,{...rc,id:'RC-T-'+crypto.randomUUID().slice(0,8).toUpperCase(),urgency:'Alta',status:'Pendente',date:new Date().toLocaleString('pt-BR')}]});
  }
  function download(){
    const esc=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
    const data=[['Aluno','Módulo','Progresso (%)','Orçamento','Saving','Nota','Observações'],...members.map(m=>{const ev=evaluations.find(e=>e.user_id===m.user_id);const s=m.snapshot||{};return [m.display_name,names[s.currentTab]||'Dossiê',s.trailProgress??0,s.kpis?.budget,s.kpis?.saving,ev?.score,ev?.notes]})].map(row=>row.map(esc).join(';')).join('\r\n');
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}));link.download='avaliacao-nutrivita-'+room.code+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  return <Shell subtitle="Mission Control · Painel do professor" right={<button className="text-sm underline" onClick={onExit}>Sair</button>}>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5"><div><h1 className="text-3xl font-bold tracking-tight">Controle de turmas</h1><p className="text-sm text-slate-500">Orquestre as atividades e acompanhe cada aluno.</p></div>{roomId&&<button className={secondary} onClick={()=>{setRoomId(null);setRoom(null)}}>Voltar às turmas</button>}</div>
    <ErrorMessage error={error||syncError}/>
    {!roomId?<div className="grid md:grid-cols-[340px_1fr] gap-5"><form className={panel+' space-y-3'} onSubmit={create}><h2 className="font-bold text-lg">Nova turma</h2><label className="block text-sm font-semibold">Nome da sessão<input required maxLength={120} className={input+' mt-1'} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Logística — Aula 01"/></label><button className={button+' w-full'} disabled={busy}>Criar turma</button></form><div className={panel+' space-y-3'}><h2 className="font-bold text-lg">Minhas turmas</h2>{rooms.length===0&&<p className="text-slate-500">Nenhuma turma criada.</p>}{rooms.map(r=><button key={r.id} onClick={()=>{setRoomId(r.id);setRoom(r)}} className="w-full text-left border border-slate-200 hover:border-emerald-500 rounded-xl p-4 flex items-center justify-between gap-3"><div><p className="font-bold">{r.title}</p><p className="text-xs text-slate-500">{r.code}</p></div><span className={'text-sm font-semibold '+(r.active?'text-emerald-700':'text-slate-500')}>{r.active?'Aberta':'Encerrada'}</span></button>)}</div></div>:room?.id===roomId?<div className="space-y-5">
      <div className="bg-slate-950 text-white rounded-2xl px-6 py-5 flex flex-wrap gap-5 items-center justify-between"><div><h2 className="text-2xl font-bold">{room.title}</h2><p className="text-xs text-slate-300 mt-1">{room.active?'Turma aberta':'Turma encerrada'} · {connected?'Tempo real ativo':'Sincronização periódica'} · {members.length} participante(s)</p></div><div><p className="text-xs text-slate-300">Código para os alunos</p><div className="flex items-center gap-3"><strong className="font-mono text-2xl tracking-widest text-emerald-300">{room.code}</strong><button className="text-xs underline" onClick={()=>navigator.clipboard.writeText(room.code).catch(()=>setError('Copie o código manualmente.'))}>Copiar</button></div></div>{room.active&&<button className="border border-red-300 text-red-200 rounded-lg px-3 py-2 text-sm" disabled={busy} onClick={()=>{if(confirm('Encerrar a turma? Os alunos deixarão de editar.'))update({active:false,auto_transit:false,next_stage_at:null})}}>Encerrar turma</button>}</div>
      <div className="grid lg:grid-cols-3 gap-4"><section className={panel+' space-y-3'}><h3 className="font-bold">Disparar requisições</h3><p className="text-sm text-slate-500">{room.demands.length} demanda(s) enviadas</p><button disabled={busy||!room.active} className={button+' w-full'} onClick={()=>demand('cacau')}>+ RC matéria-prima</button><button disabled={busy||!room.active} className={secondary+' w-full'} onClick={()=>demand('filme')}>+ RC indiretos (MRO)</button></section><section className={panel+' space-y-3'}><h3 className="font-bold">Torre Inbound</h3><p className="text-sm">Marco {room.inbound_stage}/5 · <b>{stages[room.inbound_stage]}</b></p><div className="h-2 rounded-full bg-slate-200 overflow-hidden"><div className="h-full bg-emerald-600" style={{width:(room.inbound_stage/5*100)+'%'}}/></div><button className={button+' w-full'} disabled={busy||!room.active||room.inbound_stage>=5} onClick={advance}>Avançar marco</button><button className={secondary+' w-full'} disabled={busy||!room.active||room.inbound_stage>=5} onClick={()=>update({auto_transit:!room.auto_transit,next_stage_at:room.auto_transit?null:new Date(Date.now()+35000).toISOString()})}>{room.auto_transit?'Pausar automático':'Ativar automático (35s)'}</button><p className="text-xs text-slate-500">O automático depende deste painel aberto.</p></section><form className={panel+' space-y-3'} onSubmit={e=>{e.preventDefault();update({usd_rate:Number(rates.usd),eur_rate:Number(rates.eur)})}}><h3 className="font-bold">Câmbio simulado</h3><label className="text-sm">USD/BRL<input required min=".01" max="100" step=".001" type="number" value={rates.usd} onChange={e=>setRates(x=>({...x,usd:e.target.value}))} className={input+' mt-1'}/></label><label className="text-sm">EUR/BRL<input required min=".01" max="100" step=".001" type="number" value={rates.eur} onChange={e=>setRates(x=>({...x,eur:e.target.value}))} className={input+' mt-1'}/></label><button className={button+' w-full'} disabled={busy||!room.active}>Atualizar câmbio</button></form></div>
      <section className={panel}><div className="flex flex-wrap justify-between items-center gap-3 mb-4"><div><h3 className="font-bold text-xl">Acompanhamento individual</h3><p className="text-sm text-slate-500">A atividade recente é estimada pelo último salvamento (até 45 s).</p></div><button className={secondary} disabled={!members.length} onClick={download}>Exportar CSV</button></div>
        {!members.length?<p className="p-5 bg-slate-50 rounded-xl text-slate-500">Aguardando alunos. Compartilhe o código da turma.</p>:<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{['Aluno / atividade','Módulo','Progresso','Indicadores','Avaliação docente'].map(t=><th key={t} className="p-3">{t}</th>)}</tr></thead><tbody>{members.map(m=>{const s=m.snapshot||{};const active=room.active&&now-Date.parse(m.updated_at)<45000;return <tr key={m.user_id} className="border-b border-slate-100 align-top"><td className="p-3 font-semibold">{m.display_name}<p className={'text-xs font-normal '+(active?'text-emerald-700':'text-slate-500')}>{active?'Atividade recente':'Sem atividade recente'}</p></td><td className="p-3">{names[s.currentTab]||'Dossiê'}</td><td className="p-3"><b>{s.trailProgress??0}%</b><div className="mt-2 h-2 w-28 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-600" style={{width:Math.min(100,Math.max(0,Number(s.trailProgress)||0))+'%'}}/></div></td><td className="p-3 text-xs">Orçamento: {money(s.kpis?.budget)}<br/>Saving: {money(s.kpis?.saving)}<br/>RCs: {s.requisitions?.length??0} · MRP: {s.isMrpValidated?'Validado':'Pendente'}</td><td className="p-3"><Evaluation member={m} previous={evaluations.find(x=>x.user_id===m.user_id)} roomId={room.id} onSaved={refresh}/></td></tr>})}</tbody></table></div>}</section>
    </div>:<p>Carregando turma…</p>}
  </Shell>;
}
function Student({roomId,session,onExit}){
  const {room,connected,error}=useRoom(roomId,false,session.user.id);
  const [member,setMember]=useState(null),[loadError,setLoadError]=useState(''),[saveStatus,setSaveStatus]=useState('Carregando…');
  useEffect(()=>{let alive=true;checked(supabase.from('lab_members').select('*').eq('room_id',roomId).eq('user_id',session.user.id).single()).then(m=>{if(alive)setMember(m)}).catch(e=>{if(alive)setLoadError(errorText(e))});return()=>{alive=false}},[roomId,session.user.id]);
  const save=useCallback(async snapshot=>{
    try{await checked(supabase.from('lab_members').update({snapshot}).eq('room_id',roomId).eq('user_id',session.user.id).select('updated_at').single());setSaveStatus('Salvo');return true}
    catch(e){setSaveStatus('Erro ao salvar: '+errorText(e));return false}
  },[roomId,session.user.id]);
  if(loadError||!member||!room)return <Shell right={<button className="underline" onClick={onExit}>Voltar</button>}><ErrorMessage error={error||loadError}/>{!(error||loadError)&&<p>Carregando operação…</p>}</Shell>;
  if(!room.active)return <Shell right={<button className="underline" onClick={onExit}>Voltar</button>}><div className={panel}><h1 className="text-2xl font-bold">Turma encerrada</h1><p>O professor concluiu a sessão. Os dados salvos permanecem no sistema.</p></div></Shell>;
  return <App key={roomId+'-'+session.user.id} lab={{room,member,connected,saveStatus,save,onExit}}/>;
}

export default function Classroom(){
  const [session,setSession]=useState(null),[role,setRole]=useState('login'),[roomId,setRoomId]=useState(null),[ready,setReady]=useState(!supabase),[error,setError]=useState('');
  useEffect(()=>{
    if(!supabase)return;
    let alive=true;
    // Keep auth callbacks synchronous. Resolve the authorized role outside the callback.
    let authVersion=0;
    const apply=async next=>{
      const v=++authVersion;
      if(!alive)return;
      setSession(next);
      try {
        if(next&&!next.user.is_anonymous&&await checked(supabase.rpc('lab_is_teacher'))){if(alive&&v===authVersion)setRole('teacher')}
        else if(next?.user.is_anonymous){const rid=localStorage.getItem(roomKey(next.user.id));if(alive&&v===authVersion&&rid){setRoomId(rid);setRole('student')}}
      }catch(e){if(alive)setError(errorText(e))}
      finally{if(alive)setReady(true)}
    };
    supabase.auth.getSession().then(({data,error})=>{if(error)setError(error.message);apply(data.session)});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,next)=>{if(event==='SIGNED_OUT'){setSession(null);setRole('login');setRoomId(null);authVersion++}else if(event==='TOKEN_REFRESHED'){setSession(next)}else setTimeout(()=>apply(next),0)});
    return()=>{alive=false;subscription.unsubscribe()};
  },[]);
  async function exitTeacher(){await supabase.auth.signOut();setRole('login')}
  function exitStudent(){if(session)localStorage.removeItem(roomKey(session.user.id));setRole('login');setRoomId(null)}
  if(!ready)return <Shell><p>Conectando ao laboratório…</p><ErrorMessage error={error}/></Shell>;
  if(role==='practice')return <><div className="bg-amber-100 text-amber-900 px-4 py-2 flex justify-between text-sm"><span>Demonstração individual — sem sincronização</span><button onClick={()=>setRole('login')} className="underline">Voltar</button></div><App/></>;
  if(role==='teacher'&&session)return <Teacher session={session} onExit={exitTeacher}/>;
  if(role==='student'&&session&&roomId)return <Student session={session} roomId={roomId} onExit={exitStudent}/>;
  return <Login session={session} onTeacher={()=>setRole('teacher')} onStudent={(id,next)=>{setSession(next);setRoomId(id);setRole('student')}} onPractice={()=>setRole('practice')}/>;
}
