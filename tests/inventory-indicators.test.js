import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeInventoryPeriod,classifyPQR,validPqrThresholds} from '../inventoryIndicators.js';
import {operationalPeriod} from '../inventoryOperations.js';
const near=(a,b)=>assert(Math.abs(a-b)<1e-7);
test('indicadores anuais reconciliam com base operacional e não somam unidades físicas',()=>{
 const {summary:s,rows,abc,workingDays}=analyzeInventoryPeriod();
 assert.equal(workingDays,264);
 assert.equal(rows.length,48);
 assert.equal(s.valueCents,1075855348);
 assert.equal(s.lossValueCents,668751);
 assert.equal(s.requests,6384);
 assert.equal(s.ruptures,78);
 assert.deepEqual(s.pqrCounts,{P:15,Q:25,R:8});
 near(s.portfolioAverageValueCents,rows.reduce((n,r)=>n+r.stockDaysValueCents,0)/264);
 near(s.financialTurnover,s.valueCents/s.portfolioAverageValueCents);
 near(s.ruptureRate,78*100/6384);
 near(s.lossRateFinancial,s.lossValueCents*100/(s.valueCents+s.lossValueCents));
 assert.equal(abc.rows.reduce((n,r)=>n+r.valueCents,0),s.valueCents);
});
test('janeiro: giro físico, cobertura, frequência e saldo de MP-001',()=>{
 const {rows,summary}=analyzeInventoryPeriod(1,1);
 const r=rows.find(r=>r.id==='MP-001');
 assert.equal(r.quantity,1980);
 assert.equal(r.closingQty,945);
 near(r.averageDailyConsumption,90);
 near(r.averageStockQty,13595/22);
 near(r.coverageDays,10.5);
 near(r.turnover,1980/(13595/22));
 assert.equal(r.pqr,'Q');
 assert.equal(summary.valueCents,77071408);
 assert.equal(summary.requests,532);
});
test('todos os 78 recortes preservam valores, dias e requisições distintas',()=>{
 for(let start=1;start<=12;start++)for(let end=start;end<=12;end++){
  const {rows,summary:s}=analyzeInventoryPeriod(start,end);
  assert.equal(rows[0].workingDays,22*(end-start+1));
  for(const r of rows){
   const raw=operationalPeriod(r.id,start,end);
   assert.equal(r.valueCents,raw.totalCostCents);
   assert.equal(r.requests,raw.requests);
   assert(r.issues>=r.requests);
   assert.equal(r.closingQty,r.openingQty+r.receivedQty-r.quantity-r.lossQty);
   if(r.requests)near(r.ruptureRate,100*r.ruptures/r.requests);
  }
  assert.equal(s.valueCents,rows.reduce((n,r)=>n+r.valueCents,0));
 }
});
test('limites PQR configuráveis, inclusivos e sem arredondar',()=>{
 assert.equal(classifyPQR(28,2),'P');
 assert.equal(classifyPQR(27,2),'Q');
 assert.equal(classifyPQR(14,2),'Q');
 assert.equal(classifyPQR(13,2),'R');
 assert.equal(classifyPQR(14,2,{p:7,q:4}),'P');
 assert(!validPqrThresholds(7,7));assert(!validPqrThresholds(23,7));
 assert.throws(()=>analyzeInventoryPeriod(2,1),RangeError);
 assert.throws(()=>analyzeInventoryPeriod(1,2,{pqrLimits:{p:3,q:3}}),RangeError);
 assert.notDeepEqual(analyzeInventoryPeriod(1,12,{pqrLimits:{p:10,q:4}}).summary.pqrCounts,analyzeInventoryPeriod().summary.pqrCounts);
});
