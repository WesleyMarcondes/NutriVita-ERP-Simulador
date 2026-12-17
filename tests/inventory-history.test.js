import test from 'node:test';
import assert from 'node:assert/strict';
import {PRODUCTS} from '../procurement.js';
import {INVENTORY_HISTORY, historyFor, DAYS_PER_MONTH} from '../inventoryHistory.js';

test('24 SKUs canônicos, 12 meses por SKU e 288 registros únicos',()=>{
 assert.equal(INVENTORY_HISTORY.length,24);
 assert.deepEqual(INVENTORY_HISTORY.map(p=>p.id),PRODUCTS.map(p=>p.id));
 assert.equal(INVENTORY_HISTORY.flatMap(p=>p.months).length,288);
 for(const row of INVENTORY_HISTORY){
   assert.equal(row.months.length,12);
   assert.equal(new Set(row.months.map(m=>m.monthNumber)).size,12);
   assert.equal(row.category,PRODUCTS.find(p=>p.id===row.id).category);
   assert.equal(row.unit,PRODUCTS.find(p=>p.id===row.id).unit);
 }
});
test('consumo anual reconcilia exatamente com CM de cada material e dias úteis',()=>{
 for(const p of PRODUCTS){
   const months=historyFor(p);
   assert.equal(months.reduce((a,m)=>a+m.quantity,0),p.cm*DAYS_PER_MONTH*12);
   assert(months.every(m=>Number.isInteger(m.quantity)&&m.quantity>0&&m.workingDays===22));
   assert(new Set(months.map(m=>m.quantity)).size>1);
 }
});
test('custos inteiros em centavos, positivos e próximos do referencial',()=>{
 for(const p of PRODUCTS){
   const months=historyFor(p);
   assert(months.every(m=>Number.isInteger(m.unitCostCents)&&m.unitCostCents>0&&Math.abs(m.unitCostCents-p.basePrice*100)<=p.basePrice*100*.05+1));
   assert(new Set(months.map(m=>m.unitCostCents)).size>1);
   assert(months.reduce((a,m)=>a+m.quantity*m.unitCostCents,0)>0);
 }
});
test('base reproduzível e SKU desconhecido rejeitado; não modifica catálogo',()=>{
 for(const p of PRODUCTS){assert.deepEqual(historyFor(p),historyFor({...p,cm:999,basePrice:999}));}
 assert.throws(()=>historyFor({id:'INVALIDO'}),/SKU desconhecido/);
 assert.deepEqual(historyFor(PRODUCTS[0]),INVENTORY_HISTORY[0].months);
});
