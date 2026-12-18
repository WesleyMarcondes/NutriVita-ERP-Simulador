import React, { useState, useEffect, useRef } from 'react';
import {INITIAL_RCS,CATEGORIES,productFor} from './procurement.js';
import {DemandForm,ProcurementFlow,Inbound} from './ProcurementFlow.jsx';
import InventoryHistory from './InventoryHistory.jsx';
import {ReportInbox,useStudentReportMail} from './ReportMail.jsx';
import OperationalAlerts,{useOperationalAlerts} from './OperationalAlerts.jsx';
import { 
  LayoutDashboard, Calculator, Globe, Mail, ShoppingCart, Truck, FileText, 
  CheckCircle, XCircle, Info, Send, ArrowRight, Search, Building2, Package, 
  ShieldCheck, AlertTriangle, Clock, BookOpen, Plus, Compass
} from 'lucide-react';

// DADOS INSTITUCIONAIS E CONSTANTES
const TAB_NAMES = [
  "0. Dossiê Inicial",
  "1. Dashboard & RCs",
  "2. Calculadora MRP",
  "3. Homologação & IQF",
  "4. Webmail Corporativo",
  "5. Emissão de Pedidos (PO)",
  "6. Torre de Follow-up",
  "Inteligência de Estoques"
];

const KPI_HELP = {
  budget: {
    title: 'Orçamento Disponível (Budget de Compras)',
    desc: 'Representa o teto financeiro autorizado pela diretoria executiva para aquisição de matérias-primas e suprimentos no ciclo corrente. Toda ordem de compra validada abate seu custo estimado (produto + frete do comprador) desta cota de capital de giro.'
  },
  saving: {
    title: 'Saving Acumulado (Economia Gerada)',
    desc: 'Indicador estratégico de performance de suprimentos. Mede a diferença financeira positiva conquistada pelo analista entre a cotação inicial de referência (baseline) e o valor final homologado após rodadas de contraproposta no Webmail.'
  },
  serviceLevel: {
    title: 'Nível de Serviço (OTIF - On-Time In-Full)',
    desc: 'Métrica de excelência logística que avalia o percentual de pedidos entregues rigorosamente dentro da janela acordada e em conformidade estrita com o laudo de Controle de Qualidade (CQ). Meta de classe mundial: >= 95%.'
  },
  occupation: {
    title: 'Taxa de Ocupação do Armazém Fabril',
    desc: 'Espelho volumétrico físico da planta de Extrema/MG. É atualizado organicamente de forma automatizada apenas quando as cargas são liberadas da doca de descarga e Controle de Qualidade para guarda física nas posições porta-paletes (+12% por lote de matéria-prima).'
  }
};

export default function App({lab=null}) {
  const saved=lab?.member?.snapshot||{},room=lab?.room,studentName=lab?.member?.display_name||'Analista de Suprimentos';
  const [currentTab,setCurrentTab]=useState(saved.currentTab??0);
  const [mailSection,setMailSection]=useState('purchases');
  const [selectedReport,setSelectedReport]=useState(null),[reportEditor,setReportEditor]=useState(false);
  const reportMail=useStudentReportMail(lab);
  const unreadReports=reportMail.rows.filter(d=>!d.read_at&&!d.replied_at).length;
  const [isMissionControlOpen,setIsMissionControlOpen]=useState(false);
  const [activeKpiModal,setActiveKpiModal]=useState(null);
  const [kpis,setKpis]=useState(saved.kpis||{budget:150000,saving:14500,serviceLevel:98,occupation:45});
  const [requisitions,setRequisitions]=useState(()=>saved.requisitions?(saved.operations?saved.requisitions:saved.requisitions.map(r=>({...r,status:'Pendente'}))):INITIAL_RCS);
  const alerts=useOperationalAlerts(reportMail.rows,requisitions);
  const [selectedRcId,setSelectedRcId]=useState(saved.selectedRcId||INITIAL_RCS[0].id);
  const [operations,setOperations]=useState(saved.operations||{});
  const [inboundStage,setInboundStage]=useState(saved.inboundStage??room?.inbound_stage??1);
  const [inboundSecondsLeft,setInboundSecondsLeft]=useState(saved.inboundSecondsLeft??35);
  const [isAutoTransitActive,setIsAutoTransitActive]=useState(saved.isAutoTransitActive??true);
  const [hasFollowupBadge,setHasFollowupBadge]=useState(false);
  const [toastMsg,setToastMsg]=useState(null);
  const [filter,setFilter]=useState('');
  const activeRc=requisitions.find(r=>r.id===selectedRcId)||requisitions[0];
  const op=operations[activeRc?.id]||{};
  const qualified=Object.values(op.audits||{}).some(a=>a.approved);
  const isMrpValidated=!!op.mrpValid;
  const trailStage=op.po?.stage===5?6:op.po?5:op.agreement?4:qualified?3:op.mrpValid?2:1;
  const trailProgress=Math.round(trailStage/6*100);
  const trailText=(activeRc?.id||'RC')+' · '+['','Análise da demanda','MRP validado','Fornecedor homologado','Negociação concluída','Pedido emitido','Mercadoria recebida'][trailStage];
  const orders=Object.values(operations).flatMap(o=>o.po?[o.po]:[]);
  const showToast=setToastMsg;
  const statusOf=o=>o.po?.stage===5?'Atendido / Concluído ✓':o.po?'PO Emitida':o.agreement?'Acordo comercial aceito':Object.values(o.audits||{}).some(a=>a.approved)?'Fornecedor homologado':o.mrpValid?'MRP validado':'Em Análise no MRP';
  function setStatus(id,status){setRequisitions(prev=>prev.map(r=>r.id===id&&r.status!==status?{...r,status}:r))}
  function onUpdate(patch){
    if(!activeRc)return;const next={...op,...patch};
    setOperations(prev=>({...prev,[activeRc.id]:{...prev[activeRc.id],...patch}}));
    setStatus(activeRc.id,statusOf(next));
  }
  function handleSwitchTab(idx){setCurrentTab(idx);if(idx===6)setHasFollowupBadge(false)}
  function selectRC(id){setSelectedRcId(id);const r=requisitions.find(x=>x.id===id);if(r?.status==='Pendente')setStatus(id,'Em Análise no MRP')}
  function handleSelectRcForMrp(rc){setMailSection('purchases');selectRC(rc.id);const o=operations[rc.id]||{};handleSwitchTab(o.po?5:o.agreement?5:Object.values(o.audits||{}).some(a=>a.approved)?4:o.mrpValid?3:2)}
  const issueLock=useRef(new Set());
  function issueOrder(po){
    if(!activeRc||op.po||issueLock.current.has(po.rcId)||po.total>kpis.budget)return;
    issueLock.current.add(po.rcId);
    onUpdate({po});
    setKpis(prev=>({...prev,budget:Math.max(0,Math.round((prev.budget-po.total)*100)/100),saving:Math.round((prev.saving+po.saving)*100)/100}));
    if(!room&&inboundStage===5){setInboundStage(1);setInboundSecondsLeft(35)}
    showToast(po.number+' emitido e vinculado à torre de follow-up.');
  }
  // Shared transit clock moves each issued order independently. A new cycle only resets the classroom clock.
  const lastStage=useRef(inboundStage);
  useEffect(()=>{
    const prev=lastStage.current;lastStage.current=inboundStage;
    if(inboundStage<=prev)return;
    const delta=inboundStage-prev,done=[],next={...operations};let advanced=0;
    const labels=['','Despachado na origem','Em trânsito','Portaria / descarga','Laudo de CQ','Guardado no estoque'];
    Object.entries(operations).forEach(([id,o])=>{
      if(!o.po||o.po.stage>=5)return;
      const end=Math.min(5,o.po.stage+delta),log=[...o.po.log];
      for(let i=o.po.stage+1;i<=end;i++)log.push(new Date().toLocaleString('pt-BR')+' · '+labels[i]+(i===5?' — recebimento confirmado.':''));
      next[id]={...o,po:{...o.po,stage:end,log}};advanced++;
      if(end===5)done.push(id)
    });
    if(advanced){setOperations(next);setHasFollowupBadge(currentTab!==6);showToast(advanced+' pedido(s) avançaram na torre inbound.')}
    if(done.length){setKpis(prev=>({...prev,occupation:Math.min(100,prev.occupation+12*done.length)}));setRequisitions(prev=>prev.map(r=>done.includes(r.id)?{...r,status:'Atendido / Concluído ✓'}:r))}
  },[inboundStage]);
  useEffect(()=>{
    if(!room)return;
    setRequisitions(prev=>{const ids=new Set(prev.map(r=>r.id));const additions=(room.demands||[]).filter(r=>!ids.has(r.id));return additions.length?[...additions.reverse(),...prev]:prev});
    setInboundStage(room.inbound_stage);
  },[room?.id,room?.revision,room?.inbound_stage]);
  useEffect(()=>{
    if(room||!isAutoTransitActive||inboundStage>=5||!orders.some(o=>o.stage<5))return;
    if(inboundSecondsLeft<=0){setInboundSecondsLeft(35);setInboundStage(s=>Math.min(5,s+1));return}
    const t=setTimeout(()=>setInboundSecondsLeft(s=>s-1),1000);return()=>clearTimeout(t)
  },[room?.id,isAutoTransitActive,inboundStage,inboundSecondsLeft,orders.length]);
  function advanceKanbanMilestone(){setInboundStage(s=>Math.min(5,s+1));setInboundSecondsLeft(35)}

  // Preserve the previous test snapshot for reference and save the integrated workflow by RC.
  const legacySnapshot=useRef(saved.operations?saved.legacySnapshot:(saved.requisitions?{requisitions:saved.requisitions,mrpInputs:saved.mrpInputs,emails:saved.emails,trailProgress:saved.trailProgress}:undefined));
  const liveSnapshot=useRef({});
  liveSnapshot.current={workflowVersion:2,currentTab,kpis,trailStage,trailText,trailProgress,requisitions,selectedRcId,operations,isMrpValidated,inboundStage,inboundSecondsLeft,isAutoTransitActive,issuedOrders:orders.length,completedOrders:orders.filter(o=>o.stage===5).length,legacySnapshot:legacySnapshot.current};
  const savedJson=useRef(JSON.stringify(saved)),lastSave=useRef(0),inFlight=useRef(null);
  const flushSave=async force=>{
    if(!lab)return true;
    if(inFlight.current){if(!force)return false;await inFlight.current}
    const snapshot=liveSnapshot.current,json=JSON.stringify(snapshot);
    if(!force&&json===savedJson.current&&Date.now()-lastSave.current<20000)return true;
    const pending=lab.save(snapshot);inFlight.current=pending;
    try{const ok=await pending;if(ok){savedJson.current=json;lastSave.current=Date.now()}return ok}finally{if(inFlight.current===pending)inFlight.current=null}
  };
  useEffect(()=>{if(!room)return;const timer=setInterval(()=>void flushSave(false),2500);void flushSave(false);return()=>clearInterval(timer)},[room?.id]);
  const exitLab=async()=>{if(await flushSave(true)||confirm('Não foi possível salvar. Sair mesmo assim?'))lab.onExit()};
  const pendingRcsCount=requisitions.filter(r=>!r.status.includes('Concluído')&&!r.status.includes('PO')).length;
  const visibleRcs=requisitions.filter(r=>!filter||productFor(r).category===filter);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800 antialiased">
      
      {/* TOAST DE NOTIFICAÇÃO FLUTUANTE */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border-2 border-emerald-500 text-white p-4 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-slate-900 font-bold">
            <Truck size={18} />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">Atualização Logística</span>
            <p className="text-sm font-medium">{toastMsg}</p>
          </div>
          <button onClick={() => setToastMsg(null)} className="ml-3 text-slate-400 hover:text-white font-bold text-xs bg-slate-800 p-1.5 rounded">✕</button>
        </div>
      )}

      {/* HEADER INSTITUCIONAL COM USUÁRIO PERSONALIZADO */}
      <header className="bg-white border-b border-slate-200 px-6 py-2.5 flex items-center justify-between shadow-xs shrink-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center text-white font-black text-lg shadow-sm">N</div>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">NutriVita Foods ERP</h1>
            <p className="text-xs text-emerald-700 font-semibold">Simulador de Suprimentos & Logística Integrada</p>
          </div>
        </div>

        {/* Indicador Orgânico do Módulo / Tab Ativa */}
        <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 bg-slate-100 rounded-full border border-slate-200 text-xs shadow-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-slate-500 font-medium">Módulo Atual:</span>
          <strong className="text-slate-800 font-bold">{TAB_NAMES[currentTab]}</strong>
        </div>

        {/* Perfil do Usuário / Analista */}
        <div className="flex items-center gap-4">
          <OperationalAlerts alerts={alerts} onOpen={a=>{if(a.type==='report'){setSelectedReport(a.id);setReportEditor(false);setMailSection('reports');handleSwitchTab(4)}else{const rc=requisitions.find(r=>r.id===a.id);if(rc)handleSelectRcForMrp(rc)}}}/>
          <div className="text-right hidden sm:block">
            <span className="font-bold text-slate-800 text-xs block">{studentName}</span>
            <span className="text-xs text-slate-500">{room ? room.title : "Analista de Suprimentos Pleno • Matrícula #4829"}</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold flex items-center justify-center text-xs">
            {studentName.split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase()}
          </div>
          {room ? <button onClick={exitLab} className="bg-slate-800 text-white px-3 py-2 rounded-lg text-xs font-bold">Sair da turma</button> : <button 
            onClick={() => setIsMissionControlOpen(true)}
            className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
          >
            <Clock size={16} className="text-emerald-400" />
            Mission Control
          </button>}
        </div>
      </header>

      {room && <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border-y border-emerald-200 text-emerald-900 text-xs font-semibold px-5 py-2"><span>Turma {room.code} · {lab.connected ? "Tempo real ativo" : "Sincronização periódica"}</span><span>USD R$ {Number(room.usd_rate).toFixed(2)} · EUR R$ {Number(room.eur_rate).toFixed(2)}</span><span role="status">{lab.saveStatus}</span></div>}
      <div className="flex-1 flex overflow-hidden">
        {/* SIDEBAR DE NAVEGAÇÃO */}
        <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
          <div className="p-4 border-b border-slate-100">
            <span className="text-xs uppercase font-bold text-slate-500 tracking-wider">Módulos da Simulação</span>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto text-sm">
            <button 
              onClick={() => handleSwitchTab(0)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition ${currentTab === 0 ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
            >
              <BookOpen size={16} className={currentTab === 0 ? 'text-emerald-700' : 'text-slate-500'} />
              0. Dossiê Inicial
            </button>

            <button 
              onClick={() => handleSwitchTab(1)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition ${currentTab === 1 ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard size={16} className={currentTab === 1 ? 'text-emerald-700' : 'text-slate-500'} />
                <span>1. Dashboard & RCs</span>
              </div>
              {pendingRcsCount > 0 && (
                <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">{pendingRcsCount}</span>
              )}
            </button>

            <button onClick={() => handleSwitchTab(7)} aria-current={currentTab===7?'page':undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition ${currentTab===7?'bg-emerald-50 text-emerald-800 font-semibold':'text-slate-700 hover:bg-slate-50 font-medium'}`}>
              <Package size={16} className={currentTab===7?'text-emerald-700':'text-slate-500'}/> Inteligência de Estoques
            </button>

            <button 
              onClick={() => handleSwitchTab(2)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition ${currentTab === 2 ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
            >
              <Calculator size={16} className={currentTab === 2 ? 'text-emerald-700' : 'text-slate-500'} />
              2. Calculadora MRP
            </button>

            <button 
              onClick={() => handleSwitchTab(3)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition ${currentTab === 3 ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
            >
              <Globe size={16} className={currentTab === 3 ? 'text-emerald-700' : 'text-slate-500'} />
              3. Homologação & IQF
            </button>

            <button 
              onClick={() => handleSwitchTab(4)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition relative ${currentTab === 4 ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
            >
              <div className="flex items-center gap-3">
                <Mail size={16} className={currentTab === 4 ? 'text-emerald-700' : 'text-slate-500'} />
                <span>4. Webmail Corporativo</span>
                {unreadReports>0&&<span aria-label={unreadReports+' demandas não lidas'} className="rounded-full bg-blue-100 text-blue-800 text-xs px-2 py-0.5">{unreadReports}</span>}
              </div>
  
            </button>

            <button 
              onClick={() => handleSwitchTab(5)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition ${currentTab === 5 ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
            >
              <ShoppingCart size={16} className={currentTab === 5 ? 'text-emerald-700' : 'text-slate-500'} />
              5. Emissão de Pedidos (PO)
            </button>

            <button 
              onClick={() => handleSwitchTab(6)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition relative ${currentTab === 6 ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
            >
              <div className="flex items-center gap-3">
                <Truck size={16} className={currentTab === 6 ? 'text-emerald-700' : 'text-slate-500'} />
                <span>6. Torre de Follow-up</span>
              </div>
              {hasFollowupBadge && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
              )}
            </button>
          </nav>

          <div className="p-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-500 text-center">
            Fábrica Extrema / MG
          </div>
        </aside>

        {/* ÁREA PRINCIPAL */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">

          {/* TAB 0: DOSSIÊ E ONBOARDING */}
          {currentTab === 0 && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-emerald-800 to-teal-900 rounded-2xl p-7 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <span className="px-2.5 py-1 bg-white/20 text-emerald-200 text-xs font-bold rounded-md uppercase tracking-wider">Dossiê Corporativo & Onboarding</span>
                  <h2 className="text-2xl font-black">NutriVita Foods S/A - Indústria de Alimentos</h2>
                  <p className="text-sm text-emerald-100 leading-relaxed">
                    Bem-vindo ao departamento de Suprimentos & Planejamento Logístico da fábrica de Extrema/MG. Como analista responsável, sua missão é assegurar o abastecimento ininterrupto das linhas produtivas, garantindo os melhores custos (Saving) e máxima conformidade técnica.
                  </p>
                </div>
                <button 
                  onClick={() => handleSwitchTab(1)}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-bold px-6 py-3 rounded-xl text-sm transition shadow-lg shrink-0 flex items-center gap-2"
                >
                  Iniciar Turno Operacional →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                    <ShieldCheck size={18} /> Metas do Trimestre
                  </div>
                  <ul className="text-sm text-slate-700 space-y-2">
                    <li className="flex justify-between border-b pb-1.5"><span>Saving Mínimo:</span> <strong className="text-emerald-700">R$ 15.000</strong></li>
                    <li className="flex justify-between border-b pb-1.5"><span>Nível de Serviço (OTIF):</span> <strong className="text-purple-700">&ge; 95%</strong></li>
                    <li className="flex justify-between border-b pb-1.5"><span>Teto Ocupação Armazém:</span> <strong className="text-amber-700">80%</strong></li>
                    <li className="flex justify-between"><span>Budget Total Aprovado:</span> <strong className="text-slate-900">R$ 150.000</strong></li>
                  </ul>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-blue-700 font-bold text-sm">
                    <BookOpen size={18} /> Políticas de Compras (SOP)
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    1. Todo fornecedor para matérias-primas críticas exige nota <strong>IQF &ge; 80, sem falhas críticas</strong>.<br />
                    2. A negociação deve considerar custo total, pagamento, prazo de entrega e responsabilidades de transporte.<br />
                    3. O Ponto de Pedido no MRP deve obedecer rigorosamente às Recomendações da Linha.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-purple-700 font-bold text-sm">
                    <Compass size={18} /> Ciclo Operacional do Aluno
                  </div>
                  <div className="text-xs text-slate-700 space-y-1.5">
                    <div className="p-2 bg-slate-50 rounded border">1. Analisar Demanda no Dashboard</div>
                    <div className="p-2 bg-slate-50 rounded border">2. Dimensionar Necessidade no MRP</div>
                    <div className="p-2 bg-slate-50 rounded border">3. Homologar & Negociar no Webmail</div>
                    <div className="p-2 bg-slate-50 rounded border">4. Emitir Pedido de Compra (PO)</div>
                    <div className="p-2 bg-slate-50 rounded border">5. Monitorar na Torre de Follow-up</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: DASHBOARD & REQUISIÇÕES */}
          {currentTab === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Painel do Analista de Suprimentos</h2>
                <p className="text-sm text-slate-500">Monitore KPIs corporativos e acompanhe o ciclo individual de cada requisição.</p>
              </div>

              {/* KPIs com Modais de Letramento */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-slate-200 relative shadow-sm">
                  <button onClick={() => setActiveKpiModal('budget')} className="absolute top-4 right-4 text-slate-400 hover:text-emerald-600 transition" title="Letramento Técnico">
                    <Info size={18} />
                  </button>
                  <p className="text-xs font-bold uppercase text-slate-500 tracking-wider">Orçamento Disponível</p>
                  <p className="text-2xl font-black text-emerald-700 mt-1">R$ {kpis.budget.toLocaleString('pt-BR')}</p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 relative shadow-sm">
                  <button onClick={() => setActiveKpiModal('saving')} className="absolute top-4 right-4 text-slate-400 hover:text-emerald-600 transition" title="Letramento Técnico">
                    <Info size={18} />
                  </button>
                  <p className="text-xs font-bold uppercase text-slate-500 tracking-wider">Saving Obtido</p>
                  <p className="text-2xl font-black text-blue-700 mt-1">R$ {kpis.saving.toLocaleString('pt-BR')}</p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 relative shadow-sm">
                  <button onClick={() => setActiveKpiModal('serviceLevel')} className="absolute top-4 right-4 text-slate-400 hover:text-emerald-600 transition" title="Letramento Técnico">
                    <Info size={18} />
                  </button>
                  <p className="text-xs font-bold uppercase text-slate-500 tracking-wider">Nível de Serviço (OTIF)</p>
                  <p className="text-2xl font-black text-purple-700 mt-1">{kpis.serviceLevel}%</p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 relative shadow-sm">
                  <button onClick={() => setActiveKpiModal('occupation')} className="absolute top-4 right-4 text-slate-400 hover:text-emerald-600 transition" title="Letramento Técnico">
                    <Info size={18} />
                  </button>
                  <p className="text-xs font-bold uppercase text-slate-500 tracking-wider">Ocupação do Armazém</p>
                  <p className="text-2xl font-black text-amber-700 mt-1">{kpis.occupation}%</p>
                </div>
              </div>

              {/* Trilha Pedagógica Integrada */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <Compass size={16} className="text-emerald-600" /> Trilha de Aprendizagem do Ciclo de Compras
                  </span>
                  <span className="text-emerald-700">{trailText}</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-full transition-all duration-500 rounded-full" style={{ width: `${trailProgress}%` }}></div>
                </div>
              </div>

              {/* Caixa de Entrada de RCs */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-sm">Caixa de Entrada de Requisições de Compras (RCs)</h3>
                    <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2.5 py-0.5 rounded-full">{pendingRcsCount} pendentes</span>
                  </div>
                  <select aria-label="Filtrar requisições por categoria" value={filter} onChange={e=>setFilter(e.target.value)} className="text-xs border border-slate-300 bg-white rounded-lg p-2"><option value="">Todas as categorias</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
                </div>

                <div className="divide-y divide-slate-100">
                  {visibleRcs.length===0&&<p className="p-4 text-sm text-slate-500">Nenhuma requisição nesta categoria.</p>}{visibleRcs.map(rc => (
                    <div key={rc.id} className="p-4 hover:bg-slate-50/80 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{rc.id} • {rc.item}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">{rc.dept}</span>
                          <span className={`text-xs px-2 py-0.5 rounded font-semibold ${rc.urgency === 'Alta' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{rc.urgency}</span>
                        </div>
                        <p className="text-xs text-slate-500">{productFor(rc).id} · {productFor(rc).category} · Lote: <strong>{rc.qty}</strong> · Entrada: {rc.date}</p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-bold px-3 py-1 rounded-full ${rc.status.includes('Concluído') ? 'bg-emerald-100 text-emerald-800' : (rc.status.includes('PO') ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800')}`}>
                          {rc.status}
                        </span>
                        {rc.status !== 'Atendido / Concluído ✓' ? (
                          <button 
                            onClick={() => handleSelectRcForMrp(rc)}
                            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition shadow-xs flex items-center gap-1"
                          >
                            {operations[rc.id]?.po?"Abrir pedido":operations[rc.id]?.mrpValid?"Continuar processo":"Calcular MRP"} <ArrowRight size={14} />
                          </button>
                        ) : (
                          <span className="text-xs text-emerald-700 font-bold px-3 py-1 bg-emerald-50 rounded border border-emerald-200">
                            Estoque Abastecido ✓
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentTab===4&&<nav className="flex flex-wrap gap-2 mb-5 border-b border-slate-200 pb-3" aria-label="Seções do Webmail"><button type="button" onClick={()=>setMailSection('purchases')} className={'rounded-lg px-4 py-2 text-sm font-semibold border '+(mailSection==='purchases'?'bg-emerald-100 text-emerald-900 border-emerald-500':'bg-white border-slate-200')}>Negociação de compras</button><button type="button" onClick={()=>setMailSection('reports')} className={'rounded-lg px-4 py-2 text-sm font-semibold border '+(mailSection==='reports'?'bg-emerald-100 text-emerald-900 border-emerald-500':'bg-white border-slate-200')}>Demandas gerenciais {unreadReports>0&&'('+unreadReports+')'}</button></nav>}
          {currentTab===4&&mailSection==='reports'&&<ReportInbox mail={reportMail} studentName={studentName} selectedId={selectedReport} onSelect={setSelectedReport} editorOpen={reportEditor} onEditor={setReportEditor} onInventory={()=>handleSwitchTab(7)}/>}
          {currentTab>=2&&currentTab<=5&&(currentTab!==4||mailSection==='purchases')&&<ProcurementFlow tab={currentTab} rc={activeRc} requisitions={requisitions} onSelect={selectRC} op={op} onUpdate={onUpdate} onAdvance={idx=>{if(idx===4)setMailSection('purchases');handleSwitchTab(idx)}} onIssue={issueOrder} room={room} budget={kpis.budget} studentName={studentName}/>}
          {currentTab===7&&<InventoryHistory orders={orders}/>}
          {currentTab===6&&<Inbound orders={orders} room={room} inboundStage={inboundStage} inboundSecondsLeft={inboundSecondsLeft} onOpenOrder={id=>{selectRC(id);handleSwitchTab(5)}}/>}
        </main>
      </div>

      {/* MODAL DE LETRAMENTO DE KPIS */}
      {activeKpiModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white p-6 rounded-2xl max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-base text-slate-900">{KPI_HELP[activeKpiModal].title}</h3>
              <button onClick={() => setActiveKpiModal(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{KPI_HELP[activeKpiModal].desc}</p>
            <button onClick={() => setActiveKpiModal(null)} className="w-full bg-slate-800 text-white font-bold text-xs py-2.5 rounded-lg">
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* MISSION CONTROL FLUTUANTE (DOCENTE) */}
      {!room && isMissionControlOpen && (
        <div className="fixed inset-y-0 right-0 w-[440px] bg-slate-950 text-white shadow-2xl p-6 overflow-y-auto z-50 border-l border-slate-800 space-y-6">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-lg font-bold text-emerald-400">Mission Control (Docente)</h2>
              <p className="text-xs text-slate-400">Injeção de crises, controle do ritmo e fluxo físico</p>
            </div>
            <button onClick={() => setIsMissionControlOpen(false)} className="text-slate-400 hover:text-white font-bold text-lg">✕</button>
          </div>

          {/* Controle do Trânsito Inbound */}
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold uppercase text-slate-300 tracking-wider">Avançar marco Inbound</h3>
              <span className="text-xs text-amber-400 font-bold">Gatilho de Estoque</span>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-200 text-xs">Ciclo de trânsito · pedidos emitidos</p>
                <span className="text-xs text-amber-300 font-bold block mt-0.5">Marco {inboundStage} de 5</span>
              </div>
              <button 
                onClick={()=>inboundStage===5?(setInboundStage(1),setInboundSecondsLeft(35)):advanceKanbanMilestone()}
                disabled={false}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold px-3 py-1.5 rounded text-xs transition"
              >
                {inboundStage===5?"Novo ciclo":"Avançar marco ➔"}
              </button>
            </div>
            <button 
              onClick={() => setIsAutoTransitActive(prev => !prev)}
              className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 font-medium flex items-center justify-center gap-1.5 transition"
            >
              ⏱ Trânsito Automático: {isAutoTransitActive ? 'Ativo (35s)' : 'Pausado'}
            </button>
          </div>

          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-white">Enviar nova demanda</h3>
            <DemandForm compact onSend={rc=>{setRequisitions(prev=>[rc,...prev]);showToast('Requisição '+rc.id+' adicionada.');return true}}/>
          </div>
        </div>
      )}

    </div>
  );
}

