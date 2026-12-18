import { PRODUCTS } from './procurement.js';

// Histórico fictício, fechado e reproduzível. Cada período representa um mês
// operacional de 22 dias úteis; o total anual reconcilia com o CM do MRP.
export const HISTORY_VERSION = 'historico-base-v2';
export const DAYS_PER_MONTH = 22;
const SEASON = [90,92,98,100,102,105,100,94,102,105,110,102];
const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const PRICE_VARIATION = [-4,-3,-2,0,1,2,3,2,0,-1,4,3];

export function historyFor(product) {
  if (!product || !PRODUCTS.some(p => p.id === product.id)) throw new Error('SKU desconhecido.');
  // Use somente o catálogo canônico; não aceite preços ou CM alterados pelo cliente.
  const p = PRODUCTS.find(x => x.id === product.id);
  const annual = p.cm * DAYS_PER_MONTH * MONTHS.length;
  const baseCents = Math.round(p.basePrice * 100);
  let cumulativeWeight = 0, previous = 0;
  return MONTHS.map((month,i) => {
    cumulativeWeight += SEASON[i];
    const accumulated = Math.round(annual * cumulativeWeight / 1200);
    const quantity = accumulated - previous;
    previous = accumulated;
    const unitCostCents = Math.round(baseCents * (100 + PRICE_VARIATION[i]) / 100);
    return { month, monthNumber: i+1, workingDays: DAYS_PER_MONTH, quantity, unitCostCents, totalCostCents:quantity*unitCostCents };
  });
}

export const INVENTORY_HISTORY = PRODUCTS.map(p => ({
  id:p.id, name:p.name, category:p.category, unit:p.unit, months:historyFor(p)
}));

// Saldo inicial pedagógico. Recebimentos concluídos somam ao saldo; o consumo
// histórico representa períodos anteriores, não baixas no exercício atual.
export function inventoryPosition(orders=[]) {
  return PRODUCTS.map((p,i)=>{
    const initialQty=p.cm*(p.lt+p.safety)+Math.round(p.lot*[0.15,0.35,0.05,0.5][i%4]);
    const receiptQty=orders.filter(o=>o.stage===5&&o.productId===p.id&&Number.isSafeInteger(o.qty)&&o.qty>0).reduce((sum,o)=>sum+o.qty,0);
    const quantity=initialQty+receiptQty;
    const unitCostCents=Math.round(p.basePrice*100);
    return {id:p.id,initialQty,receiptQty,quantity,unitCostCents,totalCostCents:quantity*unitCostCents};
  });
}
