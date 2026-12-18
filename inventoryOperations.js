import { PRODUCTS } from './procurement.js';
import { INVENTORY_HISTORY, inventoryPosition, DAYS_PER_MONTH } from './inventoryHistory.js';

export const OPERATIONS_VERSION='operacional-v1';
export const MOVEMENT_TYPES=Object.freeze({receipt:'Entrada por compra',issue:'Saída para consumo',loss:'Baixa por perda',rupture:'Ruptura / atendimento pendente'});
const baseline=inventoryPosition();
const criticalSkus=new Set(['MP-001','MP-002','MP-003','MP-004','MP-012','MP-013','EM-003','EM-004','EM-006','EM-008','EM-009','EM-010','MRO-005','MRO-007','MRO-008','HIG-001','HIG-002','HIG-005','HIG-003']);
const flexibleSkus=new Set(['MP-008','MP-011','MP-022','EM-001','EM-005','EM-011','MRO-001','HIG-006']);
const reasons={
 'Matéria-prima':'A fórmula ou o plano de produção exige verificar substituição aprovada pela Qualidade.',
 'Embalagem':'O envase ou a expedição depende de dimensões, rotulagem ou compatibilidade da embalagem.',
 'MRO':'A indisponibilidade pode afetar manutenção e disponibilidade de equipamento.',
 'Higiene e segurança':'A operação depende do cumprimento dos procedimentos de higiene e segurança.'
};
export function operationalEvidence(p){
 const critical=criticalSkus.has(p.id),flexible=flexibleSkus.has(p.id);
 return {
  consequence:critical?'Interrupção da operação dependente ou impedimento da liberação do produto.':flexible?'Reprogramação local ou utilização de alternativa aprovada.':'Redução de capacidade, atraso ou necessidade de reprogramar a operação.',
  alternative:critical?'Não há substituto homologado disponível no cenário.':flexible?'Há alternativa homologada com disponibilidade prevista.':'Alternativa requer validação técnica e confirmação de disponibilidade.',
  context:reasons[p.category],
  toleranceDays:critical?0:flexible?5:2
 };
}
function issueDays(p,index,month){
 // Uso frequente em produção, expedição e higienização; manutenção é mais intermitente.
 const base=p.category==='MRO'?2+index%4:p.category==='Matéria-prima'?8+index%12:p.category==='Embalagem'?8+index%10:5+index%8;
 return Math.min(20,Math.max(1,base+(month%3)-1));
}
function spreadDemand(total,count){
 const days=new Map();let prior=0;
 for(let i=0;i<count;i++){
  const day=1+Math.floor(i*20/count),cum=Math.round(total*(i+1)/count),amount=cum-prior;
  prior=cum;if(amount)days.set(day,amount);
 }
 return days;
}
// Livro-razão histórico separado da operação em andamento. Cada dia útil
// fecha com saldo >= 0; um pedido atrasado não é uma saída fictícia.
function buildProduct(p,index,history){
 const targetFinal=baseline.find(x=>x.id===p.id).initialQty;
 let balance=Math.max(1,Math.round(targetFinal*.88)),seq=0;
 const months=history.months.map(m=>{
  const openingQty=balance,month=m.monthNumber;
  const target=month===12?targetFinal:Math.max(1,Math.round(targetFinal*[.65,.9,1.15,.8,1.35,1.05][(index+month)%6]));
  // Ocorrências esparsas, identificadas por motivo. Não compõem o consumo normal.
  const lossQty=(index+month*3)%11===0?Math.max(1,Math.round(m.quantity*.006)):0;
  const lossDay=10+(index%7);
  let receiptsLeft=Math.max(0,m.quantity+lossQty+target-openingQty);
  const plan=spreadDemand(m.quantity,Math.min(m.quantity,issueDays(p,index,month)));
  const movements=[],daily=[];let delayed=0,delayedFrom=0,hadRupture=false,entries=0,issues=0,losses=0,ruptures=0,delayedQty=0,receivedQty=0,issuedQty=0;
  function record(day,type,quantity,note,extra={}){
   if(type==='receipt'){balance+=quantity;entries++;receivedQty+=quantity;receiptsLeft-=quantity}
   if(type==='issue'){balance-=quantity;issues++;issuedQty+=quantity}
   if(type==='loss'){balance-=quantity;losses++}
   if(type==='rupture'){ruptures++;delayedQty+=quantity}
   if(balance<0||receiptsLeft<0)throw Error('Saldo ou recebimento inválido em '+p.id);
   movements.push({id:p.id+'-'+String(month).padStart(2,'0')+'-'+String(++seq).padStart(4,'0'),sku:p.id,monthNumber:month,day,type,quantity,balanceAfter:balance,unitCostCents:m.unitCostCents,note,...extra});
  }
  function receive(day,needed,note='Recebimento de reposição programada.'){
   const q=Math.min(receiptsLeft,Math.max(p.lot,needed));
   if(q>0)record(day,'receipt',q,note);
   if(balance<needed)throw Error('Reposição insuficiente em '+p.id);
  }
  for(let day=1;day<=DAYS_PER_MONTH;day++){
   if(delayed){const q=delayed;delayed=0;if(balance<q)receive(day,q,'Recebimento após atraso de entrega.');record(day,'issue',q,'Atendimento da requisição pendente do dia anterior.',{requestId:p.id+'-'+month+'-RQ-'+delayedFrom});}
   if(day===lossDay&&lossQty){
    if(balance<lossQty)receive(day,lossQty);
    const why=p.group==='congelados'?'Desvio de conservação':p.category==='Embalagem'?'Avaria de embalagem':p.category==='Matéria-prima'?'Perda em inspeção ou validade':'Avaria constatada em conferência';
    record(day,'loss',lossQty,why+'.');
   }
   const q=plan.get(day)||0;
   if(q){
    const delayEligible=!hadRupture&&(index+month*3)%7===0&&day<DAYS_PER_MONTH&&balance<q;
    if(delayEligible){
     const requestId=p.id+'-'+month+'-RQ-'+day;const available=balance;if(available>0)record(day,'issue',available,'Atendimento parcial da requisição.',{requestId});
     delayed=q-available;delayedFrom=day;hadRupture=true;
     record(day,'rupture',delayed,'Entrega atrasada; saldo insuficiente para atender a requisição. Atendimento previsto no próximo dia útil.',{resolvedDay:day+1,requestedQty:q,requestId});
    }else{
     if(balance<q)receive(day,q);
     record(day,'issue',q,'Requisição atendida para consumo operacional.',{requestId:p.id+'-'+month+'-RQ-'+day});
    }
   }
   // Fechamento de período: entrega de lote final programado, inclusive dezembro.
   if(day===DAYS_PER_MONTH&&receiptsLeft>0){record(day,'receipt',receiptsLeft,'Recebimento programado no fechamento do período.');}
   daily.push({day,closingQty:balance,valueCents:balance*m.unitCostCents});
  }
  if(delayed||receiptsLeft||issuedQty!==m.quantity||balance!==openingQty+receivedQty-issuedQty-lossQty)throw Error('Histórico não reconciliado em '+p.id);
  return {...m,openingQty,receivedQty,issuedQty,lossQty,closingQty:balance,entries,issues,requests:plan.size,losses,ruptures,delayedQty,movements,daily,
    stockDaysQty:daily.reduce((n,d)=>n+d.closingQty,0),stockDaysValueCents:daily.reduce((n,d)=>n+d.valueCents,0),
    openingValueCents:openingQty*m.unitCostCents,closingValueCents:balance*m.unitCostCents
  };
 });
 return {id:p.id,name:p.name,category:p.category,unit:p.unit,evidence:operationalEvidence(p),months};
}
export const OPERATIONAL_HISTORY=PRODUCTS.map((p,i)=>buildProduct(p,i,INVENTORY_HISTORY.find(h=>h.id===p.id)));
export function operationalPeriod(id,start=1,end=12){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end>12||start>end)throw new RangeError('Período inválido.');
 const p=OPERATIONAL_HISTORY.find(x=>x.id===id);if(!p)throw new Error('SKU desconhecido.');
 const months=p.months.slice(start-1,end),sum=k=>months.reduce((n,m)=>n+m[k],0);
 return {id:p.id,unit:p.unit,openingQty:months[0].openingQty,closingQty:months.at(-1).closingQty,openingValueCents:months[0].openingValueCents,closingValueCents:months.at(-1).closingValueCents,
  receivedQty:sum('receivedQty'),issuedQty:sum('issuedQty'),lossQty:sum('lossQty'),totalCostCents:sum('totalCostCents'),workingDays:sum('workingDays'),entries:sum('entries'),issues:sum('issues'),requests:sum('requests'),losses:sum('losses'),ruptures:sum('ruptures'),delayedQty:sum('delayedQty'),stockDaysQty:sum('stockDaysQty'),stockDaysValueCents:sum('stockDaysValueCents'),months,movements:months.flatMap(m=>m.movements)};
}
