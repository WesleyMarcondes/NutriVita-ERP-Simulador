import React,{useMemo,useState} from 'react';
import {Search} from 'lucide-react';
import {ABC_DEFAULTS,validThresholds} from './inventoryABC.js';
import {analyzeInventoryPeriod} from './inventoryIndicators.js';
import InventoryPeriod,{periodLabel} from './InventoryPeriod.jsx';
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const pct=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
const qty=n=>n.toLocaleString('pt-BR');
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const colors={A:'#0f766e',B:'#b45309',C:'#64748b'};
const badges={A:'bg-teal-100 text-teal-900',B:'bg-amber-100 text-amber-900',C:'bg-slate-200 text-slate-800'};
const input='rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none';
function Pareto({rows,thresholds,annual}){
  const width=960,height=292,left=83,right=60,top=24,bottom=50;
  const plotW=width-left-right,plotH=height-top-bottom,step=plotW/Math.max(1,rows.length);
  const max=rows[0]?.valueCents||1;
  // Escala esquerda em milhares de reais, arredondada para cima.
  const scale=Math.max(100000,Math.ceil(max/10000000)*10000000);
  const yVal=v=>top+plotH*(1-v/scale),yPct=v=>top+plotH*(1-v/100);
  const x=i=>left+step*(i+.5);
  const line=rows.map((r,i)=>x(i)+','+yPct(r.cumulative)).join(' ');
  return <div className="overflow-x-auto" role="region" aria-label="Gráfico de Pareto por valor de consumo do período" tabIndex={0}>
    <svg className="w-full min-w-[740px] h-auto" viewBox={'0 0 '+width+' '+height} role="img" aria-label="Barras em ordem decrescente de valor de consumo e linha de percentual acumulado">
      <text x={left} y="13" fontSize="11" fill="#475569">{annual?"Valor anual":"Valor do período"} (R$ mil)</text><text x={width-right} y="13" textAnchor="end" fontSize="11" fill="#475569">Acumulado (%)</text>
      {[0,25,50,75,100].map(p=><g key={p}><line x1={left} x2={width-right} y1={yPct(p)} y2={yPct(p)} stroke="#e2e8f0"/><text x={left-9} y={yPct(p)+4} textAnchor="end" fontSize="11" fill="#475569">{qty(scale*p/100/100000)}</text><text x={width-right+8} y={yPct(p)+4} fontSize="11" fill="#475569">{p}%</text></g>)}
      {[thresholds.a,thresholds.b].map((limit,i)=><g key={limit}><line x1={left} x2={width-right} y1={yPct(limit)} y2={yPct(limit)} stroke={i?'#b45309':'#0f766e'} strokeDasharray="4 4" opacity=".7"/></g>)}
      {rows.map((r,i)=><g key={r.id}><rect x={x(i)-step*.36} y={yVal(r.valueCents)} width={step*.72} height={Math.max(0,plotH+top-yVal(r.valueCents))} rx="1.5" fill={colors[r.abc]}><title>{r.rank+". "+r.name+": "+money(r.valueCents)+"; acumulado "+pct(r.cumulative)+"; Classe "+r.abc}</title></rect>{(i===0||(i+1)%5===0||i===rows.length-1)&&<text x={x(i)} y={height-bottom+16} textAnchor="middle" fontSize="10" fill="#64748b">{i+1}</text>}</g>)}
      {rows.length>0&&<polyline points={line} fill="none" stroke="#4338ca" strokeWidth="2.7" strokeLinejoin="round"/>}
      {rows.map((r,i)=><circle key={'p'+r.id} cx={x(i)} cy={yPct(r.cumulative)} r="2" fill="#4338ca"><title>{r.id+" · "+pct(r.cumulative)+" acumulado"}</title></circle>)}
      <text x={(left+width-right)/2} y={height-9} textAnchor="middle" fontSize="11" fill="#475569">Posição do material no ranking de consumo</text>
    </svg>
  </div>
}
export default function InventoryABC({period:sharedPeriod,onPeriodChange}={}){
  const [localPeriod,setLocalPeriod]=useState({start:1,end:12});
  const period=sharedPeriod||localPeriod,setPeriod=onPeriodChange||setLocalPeriod,annual=period.start===1&&period.end===12;
  const [limits,setLimits]=useState(ABC_DEFAULTS),[draft,setDraft]=useState({a:'80',b:'95'}),[error,setError]=useState('');
  const [filter,setFilter]=useState('Todas'),[query,setQuery]=useState('');
  const result=useMemo(()=>analyzeInventoryPeriod(period.start,period.end,{abcLimits:limits}).abc,[period.start,period.end,limits]);
  const visible=result.rows.filter(r=>(filter==='Todas'||r.abc===filter)&&normalize(r.id+' '+r.name+' '+r.category).includes(normalize(query.trim())));
  function apply(e){e.preventDefault();const a=Number(draft.a),b=Number(draft.b);if(!validThresholds(a,b)){setError('Use limites inteiros entre 1 e 99, com A menor que B.');return}setLimits({a,b});setError('')}
  return <section className="space-y-5" aria-label="Curva ABC de consumo">
    <header className="flex flex-wrap justify-between gap-3 items-start">
      <div><h1 className="text-2xl font-bold text-slate-900">Curva ABC de consumo</h1><p className="text-sm text-slate-500 mt-1">Priorize materiais pelo valor financeiro consumido no período selecionado do cenário.</p></div>
      <p className="text-xs text-slate-500">Resultados calculados automaticamente a partir do histórico.</p>
    </header>
    <div className="bg-white rounded-xl border border-slate-200 p-4"><InventoryPeriod period={period} onChange={setPeriod}/><p className="mt-2 text-xs text-slate-500">{periodLabel(period)}</p></div>
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm text-slate-500">{annual?"Valor anual de consumo":"Valor de consumo no período"} · {result.rows.length} materiais</p><p className="text-2xl font-bold text-slate-900 tabular-nums">{money(result.totalCents)}</p><p className="text-xs text-slate-500 mt-1">Quantidade consumida × custo unitário de cada mês, somados no período selecionado.</p></div>
      <form onSubmit={apply} className="flex flex-wrap items-end gap-2"><label className="text-xs font-medium text-slate-700">Limite A (%)<input type="number" min="1" max="98" step="1" required className={input+' block mt-1 w-24'} value={draft.a} onChange={e=>setDraft(d=>({...d,a:e.target.value}))}/></label><label className="text-xs font-medium text-slate-700">Limite A+B (%)<input type="number" min="2" max="99" step="1" required className={input+' block mt-1 w-28'} value={draft.b} onChange={e=>setDraft(d=>({...d,b:e.target.value}))}/></label><button type="submit" className="rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white">Aplicar</button><button type="button" className="text-sm font-medium text-slate-600 underline px-2 py-2.5" onClick={()=>{setLimits(ABC_DEFAULTS);setDraft({a:'80',b:'95'});setError('')}}>Restaurar</button>{error&&<p role="alert" className="w-full text-xs text-red-700">{error}</p>}</form>
    </div>
    <div className="grid sm:grid-cols-3 gap-3">{['A','B','C'].map(c=>{const s=result.summary[c];return <article key={c} className="bg-white border border-slate-200 rounded-xl p-4"><div className="flex items-center justify-between gap-2"><span className={'px-2 py-1 rounded font-bold text-sm '+badges[c]}>Classe {c}</span><span className="text-xs text-slate-500">{s.count} de {result.rows.length} SKUs</span></div><p className="text-xl font-bold text-slate-900 mt-3 tabular-nums">{pct(s.share)}</p><p className="text-sm text-slate-600 tabular-nums">{money(s.valueCents)}</p><div className="mt-3 rounded-full bg-slate-100 h-2 overflow-hidden"><div className="h-full rounded-full" style={{width:s.share+'%',background:colors[c]}}/></div></article>})}</div>
    <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"><div className="flex flex-wrap justify-between items-center gap-2"><h2 className="font-bold text-slate-900">Gráfico de Pareto</h2><div className="flex flex-wrap gap-3 text-xs text-slate-600">{['A','B','C'].map(c=><span key={c} className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{background:colors[c]}}/>Classe {c}</span>)}<span className="text-indigo-700 font-semibold">━ % acumulado</span></div></div><Pareto rows={result.rows} thresholds={limits} annual={annual}/><p className="text-xs text-slate-500">Linhas tracejadas: {limits.a}% e {limits.b}%. Os limites são referências acumuladas: o item que ultrapassa um limite permanece na classe que está sendo completada. Empates são ordenados pelo SKU.</p></section>
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden"><div className="p-4 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-bold text-slate-900">Classificação dos materiais</h2><p className="text-xs text-slate-500" role="status">{visible.length} de {result.rows.length} materiais · filtros não alteram a classificação</p></div><div className="flex flex-wrap gap-2"><label className="text-xs font-medium text-slate-700">Buscar material<span className="flex items-center gap-1 border border-slate-300 rounded-lg px-2 mt-1"><Search size={15} className="text-slate-400"/><input className="py-2 text-sm outline-none w-48" value={query} onChange={e=>setQuery(e.target.value)} placeholder="SKU, nome ou categoria"/></span></label><label className="text-xs font-medium text-slate-700">Classe<select className={input+' block mt-1'} value={filter} onChange={e=>setFilter(e.target.value)}>{['Todas','A','B','C'].map(c=><option key={c}>{c}</option>)}</select></label></div></div>
      <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-slate-50 text-slate-600 whitespace-nowrap"><tr><th scope="col" className="px-3 py-3">Pos.</th><th scope="col" className="px-3 py-3">Material</th><th scope="col" className="px-3 py-3 text-right">{annual?"Consumo anual":"Consumo no período"}</th><th scope="col" className="px-3 py-3 text-right">{annual?"Valor anual":"Valor no período"}</th><th scope="col" className="px-3 py-3 text-right">% individual</th><th scope="col" className="px-3 py-3 text-right">% acumulado</th><th scope="col" className="px-3 py-3 text-center">Classe</th></tr></thead><tbody className="divide-y divide-slate-100">{visible.map(r=><tr key={r.id} className="hover:bg-slate-50"><td className="px-3 py-3 text-slate-500 tabular-nums">{r.rank}</td><td className="px-3 py-3 min-w-[200px]"><span className="font-semibold text-slate-800">{r.name}</span><span className="block text-xs text-slate-500">{r.id} · {r.category}</span></td><td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{qty(r.quantity)} {r.unit}</td><td className="px-3 py-3 text-right whitespace-nowrap tabular-nums font-medium">{money(r.valueCents)}</td><td className="px-3 py-3 text-right tabular-nums">{pct(r.share)}</td><td className="px-3 py-3 text-right tabular-nums">{pct(r.cumulative)}</td><td className="px-3 py-3 text-center"><span className={'inline-flex justify-center min-w-8 rounded px-2 py-1 font-bold '+badges[r.abc]}>{r.abc}</span></td></tr>)}</tbody></table>{!visible.length&&<p className="p-5 text-sm text-slate-500">Nenhum material encontrado.</p>}</div>
    </section>
    <p className="text-xs text-slate-500">Classificação financeira, não medida de criticidade operacional. O histórico fictício é independente do saldo atual e não altera pedidos nem orçamento.</p>
  </section>
}
