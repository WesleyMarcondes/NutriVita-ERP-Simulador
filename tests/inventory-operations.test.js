import test from 'node:test';
import assert from 'node:assert/strict';
import {OPERATIONAL_HISTORY,operationalPeriod,operationalEvidence} from '../inventoryOperations.js';
import {INVENTORY_HISTORY,inventoryPosition} from '../inventoryHistory.js';
import {PRODUCTS} from '../procurement.js';
import {annualConsumption,classifyABC} from '../inventoryABC.js';

test('48 SKUs e 576 períodos com 22 fechamentos diários, IDs únicos e consumo histórico preservado',()=>{
 assert.equal(OPERATIONAL_HISTORY.length,48);
 const ids=new Set();
 for(const p of OPERATIONAL_HISTORY){
  const original=INVENTORY_HISTORY.find(x=>x.id===p.id);
  assert.equal(p.months.length,12);assert.equal(p.unit,original.unit);
  for(const [i,m] of p.months.entries()){
   assert.equal(m.quantity,original.months[i].quantity);assert.equal(m.unitCostCents,original.months[i].unitCostCents);
   assert.equal(m.totalCostCents,original.months[i].totalCostCents);
   assert.equal(m.daily.length,22);assert.equal(m.daily.at(-1).closingQty,m.closingQty);
   if(i)assert.equal(m.openingQty,p.months[i-1].closingQty);
   for(const row of m.movements){assert(!ids.has(row.id));ids.add(row.id);assert.equal(row.sku,p.id);assert.equal(row.monthNumber,i+1);assert(Number.isInteger(row.quantity)&&row.quantity>0);}
  }
  assert.equal(p.months.at(-1).closingQty,inventoryPosition().find(x=>x.id===p.id).initialQty);
 }
 assert.equal(OPERATIONAL_HISTORY.flatMap(p=>p.months).length,576);
 assert.equal(ids.size,7895);
 assert.equal(classifyABC(annualConsumption()).totalCents,1075855348);
});

test('reconciliação em cada movimento e dia: não há estoque negativo nem alteração por ruptura',()=>{
 for(const p of OPERATIONAL_HISTORY)for(const m of p.months){
  let balance=m.openingQty,prevDay=0;
  for(const day of m.daily){
   assert.equal(day.day,prevDay+1);prevDay=day.day;
   for(const r of m.movements.filter(x=>x.day===day.day)){
    balance+=r.type==='receipt'?r.quantity:r.type==='issue'||r.type==='loss'?-r.quantity:0;
    assert.equal(r.balanceAfter,balance);assert(balance>=0);
    if(r.type==='rupture')assert.equal(balance,0);
   }
   assert.equal(day.closingQty,balance);assert.equal(day.valueCents,balance*m.unitCostCents);
  }
  assert.equal(balance,m.closingQty);
  assert.equal(m.openingQty+m.receivedQty-m.issuedQty-m.lossQty,m.closingQty);
  assert.equal(m.issuedQty,m.quantity);
  assert.equal(m.stockDaysQty,m.daily.reduce((n,d)=>n+d.closingQty,0));
  assert.equal(m.stockDaysValueCents,m.daily.reduce((n,d)=>n+d.valueCents,0));
 }
});
test('rupturas são atendidas no próximo dia, requisições não são duplicadas e perdas separadas',()=>{
 let ruptures=0,losses=0;
 for(const p of OPERATIONAL_HISTORY)for(const m of p.months){
  const issues=m.movements.filter(r=>r.type==='issue'),exception=m.movements.filter(r=>r.type==='rupture'),loss=m.movements.filter(r=>r.type==='loss');
  assert.equal(new Set(issues.map(r=>r.requestId)).size,m.requests);
  assert.equal(issues.length,m.issues);assert.equal(exception.length,m.ruptures);
  assert.equal(m.requests+exception.filter(r=>r.quantity<r.requestedQty).length,m.issues);
  assert.equal(loss.reduce((n,r)=>n+r.quantity,0),m.lossQty);
  for(const r of exception){
   const fulfilled=issues.filter(x=>x.requestId===r.requestId);
   assert.equal(fulfilled.reduce((n,x)=>n+x.quantity,0),r.requestedQty);
   assert.equal(fulfilled.find(x=>x.day===r.resolvedDay)?.quantity,r.quantity);
   assert.equal(r.resolvedDay,r.day+1);ruptures++;
  }
  losses+=loss.length;
 }
 assert(ruptures>0&&losses>0);
});
test('período parcial soma somente os meses selecionados e mantém saldo, custos e materiais independentes',()=>{
 for(const p of OPERATIONAL_HISTORY){
  const r=operationalPeriod(p.id,4,7),slice=p.months.slice(3,7);
  assert.equal(r.months.length,4);assert.equal(r.workingDays,88);
  assert.equal(r.openingQty,slice[0].openingQty);assert.equal(r.closingQty,slice.at(-1).closingQty);
  assert.equal(r.openingQty+r.receivedQty-r.issuedQty-r.lossQty,r.closingQty);
  assert.equal(r.totalCostCents,slice.reduce((n,m)=>n+m.totalCostCents,0));
  assert.equal(r.stockDaysQty,slice.reduce((n,m)=>n+m.stockDaysQty,0));
  assert.equal(r.requests,slice.reduce((n,m)=>n+m.requests,0));
 }
 assert.throws(()=>operationalPeriod('MP-001',7,4));assert.throws(()=>operationalPeriod('INVALIDO'));
});
test('evidências operacionais cobrem todo o catálogo e não dependem do valor ABC',()=>{
 const all=PRODUCTS.map(operationalEvidence);
 assert.equal(all.length,48);assert(all.every(e=>e.consequence&&e.alternative&&e.context&&Number.isInteger(e.toleranceDays)));
 assert(new Set(all.map(e=>e.toleranceDays)).size>=3);
});
