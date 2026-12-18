import React from 'react';
export const MONTH_NAMES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
export function periodLabel({start,end}){return start===end?MONTH_NAMES[start-1]:MONTH_NAMES[start-1]+' a '+MONTH_NAMES[end-1]}
export default function InventoryPeriod({period,onChange}){
 const {start,end}=period,field='block mt-1 rounded-lg border border-slate-300 px-3 py-2 bg-white text-sm text-slate-800';
 return <div className="flex flex-wrap gap-3 items-end" aria-label="Período de análise">
  <label className="text-xs font-semibold text-slate-600">De<select className={field} value={start} onChange={e=>{const n=Number(e.target.value);onChange({start:n,end:Math.max(n,end)})}}>{MONTH_NAMES.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</select></label>
  <label className="text-xs font-semibold text-slate-600">Até<select className={field} value={end} onChange={e=>onChange({start,end:Number(e.target.value)})}>{MONTH_NAMES.slice(start-1).map((m,i)=><option key={m} value={start+i}>{m}</option>)}</select></label>
  <span className="text-xs text-slate-500 pb-2">{(end-start+1)*22} dias úteis simulados</span>
 </div>
}
