import React, {useState} from 'react';
import {Package, Search, CalendarDays} from 'lucide-react';
import {CATEGORIES} from './procurement.js';
import {INVENTORY_HISTORY,inventoryPosition} from './inventoryHistory.js';
import InventoryABC from './InventoryABC.jsx';
import InventoryOperations from './InventoryOperations.jsx';
import InventoryIndicators from './InventoryIndicators.jsx';
const money=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const qty=n=>n.toLocaleString('pt-BR');
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const sumCosts=rows=>rows.reduce((n,r)=>n+r.totalCostCents,0);
const stat='bg-white border border-slate-200 rounded-xl p-4';
function HistoryDetail({orders=[]}){
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('Todas');
  const [sku,setSku]=useState(INVENTORY_HISTORY[0].id);
  const positions=inventoryPosition(orders);
  const filtered=INVENTORY_HISTORY.filter(p=>(category==='Todas'||category===p.category)&&normalize(p.id+' '+p.name).includes(normalize(query.trim())));
  const selected=filtered.find(p=>p.id===sku)||filtered[0];
  const position=positions.find(p=>p.id===selected?.id);
  const annual=selected?.months.reduce((n,m)=>n+m.quantity,0);
  return <section className="space-y-5" aria-label="Histórico de consumo e custos">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Inteligência de estoques</p><h1 className="text-2xl font-bold text-slate-900 mt-1">Histórico de consumo e custos</h1><p className="text-sm text-slate-500 mt-1">Consulte o saldo simulado e o histórico de consumo de cada material.</p></div>
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700"><CalendarDays size={18} className="text-emerald-700"/> 12 meses · cenário fictício</div>
    </header>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
      <div className={stat}><p className="text-sm text-slate-500">Materiais cadastrados</p><p className="text-2xl font-bold text-slate-900">{INVENTORY_HISTORY.length}</p></div>
      <div className={stat}><p className="text-sm text-slate-500">Registros mensais</p><p className="text-2xl font-bold text-slate-900">{INVENTORY_HISTORY.reduce((n,p)=>n+p.months.length,0)}</p></div>
      <div className={stat}><p className="text-sm text-slate-500">Valor total do estoque simulado</p><p className="text-2xl font-bold text-emerald-800 tabular-nums">{money(sumCosts(positions))}</p><p className="text-xs text-slate-500">A custo de referência</p></div>
    </div>
    <div className="grid xl:grid-cols-[minmax(240px,1fr)_minmax(0,2.4fr)] gap-4 items-start">
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden"><div className="p-4 border-b border-slate-200 space-y-3"><h2 className="font-bold text-slate-800 flex items-center gap-2"><Package size={17}/> Catálogo de materiais</h2><label className="block text-sm text-slate-600 font-medium">Buscar SKU ou descrição<div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 mt-1"><Search size={16} className="text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ex.: cacau" className="w-full py-2 outline-none bg-transparent"/></div></label><label className="block text-sm font-medium text-slate-600">Categoria<select value={category} onChange={e=>setCategory(e.target.value)} className="w-full mt-1 border border-slate-300 rounded-lg px-3 py-2 bg-white"><option>Todas</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label><p className="text-xs text-slate-500" role="status">{filtered.length} materiais encontrados</p></div><div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100">{filtered.map(p=><button type="button" key={p.id} aria-pressed={selected?.id===p.id} onClick={()=>setSku(p.id)} className={'w-full text-left p-3 border-l-4 hover:bg-slate-50 '+(selected?.id===p.id?'bg-emerald-50 border-emerald-600':'border-transparent')}><span className="text-xs font-semibold text-slate-500">{p.id} · {p.category}</span><span className="block text-sm font-semibold text-slate-800">{p.name}</span></button>)}{!filtered.length&&<p className="p-4 text-sm text-slate-500">Nenhum material encontrado.</p>}</div></div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden min-w-0">{selected?<><div className="p-4 border-b border-slate-200"><p className="text-xs font-bold text-emerald-700">{selected.id} · {selected.category}</p><h2 className="text-lg font-bold text-slate-900 mt-1">{selected.name}</h2><p className="text-sm text-slate-500">Unidade: {selected.unit} · custos em BRL</p>
      <div className="grid sm:grid-cols-3 gap-2 mt-4 rounded-lg bg-slate-50 border border-slate-200 p-3">
        <div><p className="text-xs text-slate-500">Saldo simulado</p><p className="font-bold text-slate-900">{qty(position.quantity)} {selected.unit}</p></div>
        <div><p className="text-xs text-slate-500">Custo unitário de referência</p><p className="font-bold text-slate-900">{money(position.unitCostCents)}</p></div>
        <div><p className="text-xs text-slate-500">Valor total em estoque</p><p className="font-bold text-emerald-800">{money(position.totalCostCents)}</p></div>
      </div><p className="mt-2 text-xs text-slate-500">Saldo inicial simulado + recebimentos concluídos ({qty(position.receiptQty)} {selected.unit}). Não inclui baixas de produção; valorização a custo de referência.</p>
      </div><div className="overflow-x-auto"><table className="w-full text-sm text-left whitespace-nowrap"><thead className="bg-slate-50 text-slate-600"><tr><th className="px-3 py-3">Período</th><th className="px-3 py-3 text-right">Dias úteis</th><th className="px-3 py-3 text-right">Consumo ({selected.unit})</th><th className="px-3 py-3 text-right">Custo unitário</th><th className="px-3 py-3 text-right">Custo total do consumo</th></tr></thead><tbody className="divide-y divide-slate-100">{selected.months.map(m=><tr key={m.monthNumber}><td className="px-3 py-2.5 font-medium">{m.month}</td><td className="px-3 py-2.5 text-right tabular-nums">{m.workingDays}</td><td className="px-3 py-2.5 text-right tabular-nums">{qty(m.quantity)}</td><td className="px-3 py-2.5 text-right tabular-nums">{money(m.unitCostCents)}</td><td className="px-3 py-2.5 text-right tabular-nums font-medium">{money(m.totalCostCents)}</td></tr>)}</tbody><tfoot className="bg-emerald-50 font-bold text-slate-900"><tr><td className="px-3 py-3">Total anual</td><td className="px-3 py-3 text-right">{selected.months.reduce((n,m)=>n+m.workingDays,0)}</td><td className="px-3 py-3 text-right">{qty(annual)}</td><td className="px-3 py-3 text-right">—</td><td className="px-3 py-3 text-right text-emerald-800">{money(sumCosts(selected.months))}</td></tr></tfoot></table></div><p className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">Consumo histórico × custo unitário do mês. A base fictícia de consumo não altera o saldo atual, orçamento ou pedidos existentes.</p></>:<p className="p-8 text-sm text-slate-500">Selecione um material para consultar o histórico.</p>}</div>
    </div>
  </section>
}

export default function InventoryHistory({orders=[]}){
 const [view,setView]=useState('history');
 const [period,setPeriod]=useState({start:1,end:12});
 return <div className="space-y-5">
   <nav aria-label="Inteligência de estoques" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
    {[['history','Histórico e saldo'],['operations','Histórico operacional'],['abc','Curva ABC'],['indicators','Indicadores']].map(([id,label])=><button type="button" key={id} aria-current={view===id?'page':undefined} className={'rounded-lg px-4 py-2 text-sm font-semibold border '+(view===id?'bg-emerald-100 border-emerald-500 text-emerald-900':'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')} onClick={()=>setView(id)}>{label}</button>)}
   </nav>
   {view==='history'?<HistoryDetail orders={orders}/>:view==='operations'?<InventoryOperations/>:view==='abc'?<InventoryABC period={period} onPeriodChange={setPeriod}/>:<InventoryIndicators period={period} onPeriodChange={setPeriod}/>}
 </div>
}
