import {isDelivered} from './reportDocuments.js';
export function operationalAlerts(reports,rcs,knownRcIds,now=Date.now()){
 const items=[];
 for(const d of reports){
  if(isDelivered(d))continue;
  if(!d.read_at&&!d.replied_at)items.push({key:'report:'+d.id,type:'report',id:d.id,title:'Nova demanda gerencial',detail:d.subject,level:'info'});
  const remaining=Date.parse(d.due_at)-now;
  if(remaining<=86400000)items.push({key:(remaining<0?'late:':'due:')+d.id,type:'report',id:d.id,title:remaining<0?'Prazo vencido':'Prazo nas próximas 24 horas',detail:d.subject,level:remaining<0?'danger':'warning'});
 }
 for(const r of rcs)if(!knownRcIds.has(r.id))items.push({key:'rc:'+r.id,type:'rc',id:r.id,title:'Nova requisição de compra',detail:r.id+' · '+r.item,level:'info'});
 return items;
}
