import {OPERATIONAL_HISTORY, operationalPeriod} from './inventoryOperations.js';
import {classifyABC,ABC_DEFAULTS} from './inventoryABC.js';

export const PQR_DEFAULTS=Object.freeze({p:14,q:7});
export function validPqrThresholds(p,q){return Number.isInteger(p)&&Number.isInteger(q)&&q>=1&&p>q&&p<=22}
const divide=(n,d)=>d>0?n/d:null;
const percent=(n,d)=>d>0?n*100/d:null;

// A frequência usa REQUISIÇÕES distintas, não lançamentos de saída; um
// atendimento parcial não aumenta a popularidade. Limites de cenário em
// requisições por mês operacional, não uma regra universal de PQR.
export function classifyPQR(requests,monthCount,{p=14,q=7}={}){
 if(!validPqrThresholds(p,q)||!Number.isSafeInteger(requests)||requests<0||!Number.isInteger(monthCount)||monthCount<1)throw new RangeError('Parâmetros de frequência inválidos.');
 return requests>=p*monthCount?'P':requests>=q*monthCount?'Q':'R';
}

// Motor de referência reutilizável por telas, demandas e futuras avaliações.
// Cálculos não arredondados; somente a interface arredonda para exibição.
export function analyzeInventoryPeriod(start=1,end=12,{abcLimits=ABC_DEFAULTS,pqrLimits=PQR_DEFAULTS}={}){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end>12||start>end)throw new RangeError('Período inválido.');
 if(!validPqrThresholds(pqrLimits.p,pqrLimits.q))throw new RangeError('Limites PQR inválidos.');
 const monthCount=end-start+1;
 const rows=OPERATIONAL_HISTORY.map(p=>{
  const r=operationalPeriod(p.id,start,end);
  const averageStockQty=divide(r.stockDaysQty,r.workingDays),averageStockValueCents=divide(r.stockDaysValueCents,r.workingDays),averageDailyConsumption=divide(r.issuedQty,r.workingDays);
  const lossValueCents=r.months.reduce((n,m)=>n+m.lossQty*m.unitCostCents,0);
  return {id:p.id,name:p.name,category:p.category,unit:p.unit,evidence:p.evidence,workingDays:r.workingDays,monthCount,
   openingQty:r.openingQty,closingQty:r.closingQty,receivedQty:r.receivedQty,quantity:r.issuedQty,valueCents:r.totalCostCents,
   stockDaysQty:r.stockDaysQty,stockDaysValueCents:r.stockDaysValueCents,averageStockQty,averageStockValueCents,averageDailyConsumption,
   turnover:divide(r.issuedQty,averageStockQty),financialTurnover:divide(r.totalCostCents,averageStockValueCents),coverageDays:divide(r.closingQty,averageDailyConsumption),
   entries:r.entries,issues:r.issues,requests:r.requests,requestsPerMonth:divide(r.requests,monthCount),pqr:classifyPQR(r.requests,monthCount,pqrLimits),
   lossQty:r.lossQty,losses:r.losses,lossValueCents,lossRate:percent(r.lossQty,r.issuedQty+r.lossQty),
   ruptures:r.ruptures,delayedQty:r.delayedQty,ruptureRate:percent(r.ruptures,r.requests)
  };
 });
 const abc=classifyABC(rows,abcLimits);
 const abcById=new Map(abc.rows.map(r=>[r.id,r.abc]));
 const items=rows.map(r=>({...r,abc:abcById.get(r.id)}));
 const sum=k=>items.reduce((n,r)=>n+r[k],0);
 const workingDays=items[0]?.workingDays||0;
 const portfolioAverageValueCents=divide(sum('stockDaysValueCents'),workingDays);
 const valueCents=sum('valueCents'),lossValueCents=sum('lossValueCents'),requests=sum('requests'),ruptures=sum('ruptures');
 return {start,end,monthCount,workingDays,rows:items,abc,pqrLimits:{...pqrLimits},
  summary:{valueCents,portfolioAverageValueCents,financialTurnover:divide(valueCents,portfolioAverageValueCents),lossValueCents,lossRateFinancial:percent(lossValueCents,valueCents+lossValueCents),requests,ruptures,ruptureRate:percent(ruptures,requests),entries:sum('entries'),issues:sum('issues'),losses:sum('losses'),pqrCounts:Object.fromEntries(['P','Q','R'].map(c=>[c,items.filter(r=>r.pqr===c).length]))}};
}
