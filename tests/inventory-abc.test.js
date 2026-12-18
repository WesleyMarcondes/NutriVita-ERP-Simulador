import test from 'node:test';
import assert from 'node:assert/strict';
import {annualConsumption,classifyABC,validThresholds} from '../inventoryABC.js';
import {INVENTORY_HISTORY} from '../inventoryHistory.js';
const item=(id,valueCents)=>({id,valueCents});
test('ABC usa os 48 SKUs, reconcilia consumo e valor anual com cada mês e acumula 100%',()=>{
  const annual=annualConsumption(),r=classifyABC(annual);
  assert.equal(r.rows.length,48);
  assert.equal(r.totalCents,INVENTORY_HISTORY.flatMap(p=>p.months).reduce((n,m)=>n+m.quantity*m.unitCostCents,0));
  assert.equal(r.rows.at(-1).cumulative,100);
  for(const [i,row] of r.rows.entries()){const p=INVENTORY_HISTORY.find(p=>p.id===row.id);assert.equal(row.quantity,p.months.reduce((n,m)=>n+m.quantity,0));assert.equal(row.valueCents,p.months.reduce((n,m)=>n+m.quantity*m.unitCostCents,0));assert.equal(row.rank,i+1);if(i)assert(r.rows[i-1].valueCents>=row.valueCents);}
  assert.equal(Object.values(r.summary).reduce((n,s)=>n+s.count,0),48);
  assert.equal(Object.values(r.summary).reduce((n,s)=>n+s.valueCents,0),r.totalCents);
  assert(Math.abs(Object.values(r.summary).reduce((n,s)=>n+s.share,0)-100)<1e-8);
});
test('limites exatos 80/95, item que cruza o limite e empates por SKU',()=>{
  assert.deepEqual(classifyABC([item('C',5),item('A',80),item('B',15)]).rows.map(r=>r.abc),['A','B','C']);
  const rows=classifyABC([item('Z',10),item('C',15),item('A',75)]).rows;
  assert.deepEqual(rows.map(r=>[r.id,r.abc]),[['A','A'],['C','A'],['Z','B']]);
  assert.deepEqual(classifyABC([item('Z',50),item('A',50)]).rows.map(r=>r.id),['A','Z']);
});
test('limites configuráveis, zero, validação e dados originais intactos',()=>{
  const inRows=[item('B',30),item('A',70),item('C',0)];
  assert.deepEqual(classifyABC(inRows,{a:60,b:90}).rows.map(r=>r.abc),['A','B','C']);
  assert.deepEqual(inRows.map(r=>r.id),['B','A','C']);
  assert.equal(classifyABC([]).totalCents,0);
  const z=classifyABC([item('A',0)]);assert.equal(z.rows[0].abc,'C');assert.equal(z.rows[0].cumulative,0);
  assert(!validThresholds(95,80));assert.throws(()=>classifyABC(inRows,{a:95,b:80}));
  assert.throws(()=>classifyABC([item('A',1),item('A',2)]));assert.throws(()=>classifyABC([item('A',-1)]));
});
