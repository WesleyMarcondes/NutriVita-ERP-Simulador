import { INVENTORY_HISTORY } from './inventoryHistory.js';

export const ABC_DEFAULTS = Object.freeze({ a:80, b:95 });

export function validThresholds(a,b) {
  return Number.isInteger(a)&&Number.isInteger(b)&&a>0&&a<b&&b<100;
}

// Valores em centavos; consumo de unidades diferentes nunca é somado entre SKUs.
export function annualConsumption(history=INVENTORY_HISTORY) {
  return history.map(({id,name,category,unit,months})=>({
    id,name,category,unit,
    quantity:months.reduce((n,m)=>n+m.quantity,0),
    valueCents:months.reduce((n,m)=>n+m.quantity*m.unitCostCents,0)
  }));
}

// O item que cruza o limite pertence à classe que está sendo completada.
// Empates de valor são resolvidos por SKU lexicográfico (crescentes).
// Comparações de fronteira em inteiros evitam mudar classe por arredondamento.
export function classifyABC(items=annualConsumption(),{a=80,b=95}={}) {
  if(!validThresholds(a,b))throw new RangeError('Informe limites inteiros com 0 < A < B < 100.');
  const seen=new Set();
  for(const i of items) {
    if(!i.id||seen.has(i.id)||!Number.isSafeInteger(i.valueCents)||i.valueCents<0)throw new Error('SKU duplicado ou valor de consumo inválido.');
    seen.add(i.id);
  }
  const sorted=[...items].sort((x,y)=>y.valueCents-x.valueCents||(x.id<y.id?-1:x.id>y.id?1:0));
  const totalCents=sorted.reduce((n,i)=>n+i.valueCents,0);
  if(!Number.isSafeInteger(totalCents*100))throw new RangeError('Total acima da faixa de cálculo segura.');
  const summary=Object.fromEntries(['A','B','C'].map(c=>[c,{count:0,valueCents:0,share:0}]));
  let accumulatedCents=0;
  const rows=sorted.map((i,index)=>{
    const abc=i.valueCents===0?'C':accumulatedCents*100<a*totalCents?'A':accumulatedCents*100<b*totalCents?'B':'C';
    accumulatedCents+=i.valueCents;
    const share=totalCents?i.valueCents/totalCents*100:0;
    const cumulative=totalCents?accumulatedCents/totalCents*100:0;
    summary[abc].count++;summary[abc].valueCents+=i.valueCents;
    return {...i,rank:index+1,abc,share,cumulative,accumulatedCents};
  });
  for(const group of Object.values(summary))group.share=totalCents?group.valueCents/totalCents*100:0;
  return {rows,totalCents,summary,thresholds:{a,b}};
}
