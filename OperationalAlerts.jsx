import React,{useState,useEffect,useRef} from 'react';
import {Bell,X,AlertTriangle,Mail} from 'lucide-react';
import {operationalAlerts} from './notifications.js';
export function useOperationalAlerts(reports,rcs){
 const initial=useRef(new Set(rcs.map(r=>r.id))),seen=useRef(new Set()),[items,setItems]=useState([]),[popup,setPopup]=useState(null),[now,setNow]=useState(Date.now());
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(t)},[]);
 useEffect(()=>{
  const next=operationalAlerts(reports,rcs,initial.current,now).filter(a=>!seen.current.has(a.key));
  if(!next.length)return;
  for(const a of next)seen.current.add(a.key);
  setItems(prev=>[...next.map(a=>({...a,unseen:true})),...prev].slice(0,100));
  setPopup(next.length===1?next[0]:{...next[0],title:next.length+' novos avisos',detail:next.map(a=>a.title).join(' · '),group:true});
 },[reports,rcs,now]);
 useEffect(()=>{if(!popup)return;const t=setTimeout(()=>setPopup(null),10000);return()=>clearTimeout(t)},[popup]);
 return {items,popup,dismiss:()=>setPopup(null),mark:key=>setItems(prev=>prev.map(a=>!key||a.key===key?{...a,unseen:false}:a))};
}
export default function OperationalAlerts({alerts,onOpen}){
 const [open,setOpen]=useState(false),unseen=alerts.items.filter(a=>a.unseen).length;
 const visit=a=>{alerts.mark(a.key);alerts.dismiss();setOpen(false);onOpen(a)};
 return <div className="relative">
 <button type="button" aria-label={'Notificações: '+unseen+' novas'} aria-expanded={open} onClick={()=>setOpen(x=>!x)} className="relative p-2 text-slate-700 rounded-lg hover:bg-slate-100"><Bell size={20}/>{unseen>0&&<span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] rounded-full min-w-4 px-1">{unseen}</span>}</button>
 {open&&<section aria-label="Central de notificações" className="fixed sm:absolute sm:right-0 top-14 sm:top-10 right-2 left-2 sm:left-auto w-auto sm:w-80 bg-white border border-slate-200 shadow-xl rounded-xl z-50 overflow-hidden"><header className="flex items-center justify-between p-3 border-b border-slate-100"><b className="text-sm">Notificações</b><button className="text-xs text-emerald-800 underline" onClick={()=>alerts.mark()}>Marcar todas como lidas</button></header><div className="max-h-80 overflow-auto">{!alerts.items.length?<p className="p-4 text-sm text-slate-500">Nenhum aviso nesta sessão.</p>:alerts.items.map(a=><button key={a.key} type="button" onClick={()=>visit(a)} className={'w-full text-left p-3 border-b border-slate-100 hover:bg-slate-50 '+(a.unseen?'bg-blue-50':'')}><span className="block font-semibold text-sm">{a.title}</span><span className="text-xs text-slate-600 break-words">{a.detail}</span></button>)}</div></section>}
 {alerts.popup&&<aside role="status" aria-live="polite" className="fixed top-20 right-4 left-4 sm:left-auto sm:w-96 bg-white border border-slate-200 shadow-xl rounded-xl z-40 p-4"><div className="flex gap-3 items-start"><span className={'rounded-full p-2 '+(alerts.popup.level==='info'?'bg-blue-100 text-blue-800':'bg-amber-100 text-amber-800')}>{alerts.popup.level==='info'?<Mail size={18}/>:<AlertTriangle size={18}/>}</span><div className="flex-1"><p className="font-bold text-sm">{alerts.popup.title}</p><p className="text-sm text-slate-600 break-words mt-1">{alerts.popup.detail}</p><button className="mt-2 text-sm font-semibold text-emerald-800 underline" onClick={()=>alerts.popup.group?(setOpen(true),alerts.dismiss()):visit(alerts.popup)}>{alerts.popup.group?'Ver notificações':'Abrir solicitação'}</button></div><button type="button" className="text-slate-500" aria-label="Fechar aviso" onClick={alerts.dismiss}><X size={18}/></button></div></aside>}
 </div>
}
