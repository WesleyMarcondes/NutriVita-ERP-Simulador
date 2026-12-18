import test from 'node:test';
import assert from 'node:assert/strict';
import {PRODUCTS,INITIAL_RCS,makeRC,productFor,suppliersFor,auditResult,CRITERIA,mrpExpected,mrpScenario,validateMRP,mrpValues,initialQuote,termsFor,negotiate,quoteRate,quoteTotal,checkPO} from '../procurement.js';

test('48 SKUs and 6 starter RCs have distinct IDs, groups and valid replenishment parameters',()=>{
 assert.equal(PRODUCTS.length,48);assert.equal(new Set(PRODUCTS.map(p=>p.id)).size,48);assert.equal(INITIAL_RCS.length,6);
 for(const p of PRODUCTS){
  const rc=makeRC(p.id,{id:'TEST',quantity:p.lot});
  assert.equal(productFor(rc).id,p.id);
  const expected=mrpExpected(rc,p);assert(validateMRP(rc,expected));assert(!validateMRP(rc,{...expected,emin:expected.emin+1}));
  assert.equal(mrpValues(expected).pp,expected.cm*expected.lt+expected.emin);
  assert(suppliersFor(p).length===3);
 }
});
test('legacy RC maps to the correct item and custom quantities stay linked to MRP',()=>{
 const rc={item:'Cacau em Pó Alcalino Premium',qty:'2.500 kg',itemType:'cacau'};
 assert.equal(productFor(rc).id,'MP-002');
 assert.equal(mrpExpected(rc).lote,2500);
 const custom=makeRC('EM-002',{id:'TEST',quantity:1234});
 assert.equal(mrpExpected(custom).lote,1234);
});
test('audits: each supplier needs evidence, correct classifications, justification and critical requirements',()=>{
 for(const p of PRODUCTS)for(const s of suppliersFor(p)){
  const answers=Object.fromEntries(CRITERIA.map((c,i)=>[c.id,s.evidence[i].status]));
  const result=auditResult(s,answers,'Avaliação técnica documentada.');
  assert(result.valid);assert.equal(result.approved,s.idx!==2);
  assert(!auditResult(s,{...answers,qualidade:'pending'},'Avaliação técnica documentada.').valid);
  assert(!auditResult(s,answers,'').valid);
 }
});
test('negotiation adapts pricing, lead time and payment, with cost and limit logic',()=>{
 const p=PRODUCTS[0],s=suppliersFor(p)[0],q=initialQuote(p,s,1000);
 const response=negotiate(p,s,q,q,{price:q.price*.6,lead:2,payment:90,term:'CIF'});
 assert(response.quote.price>q.price*.6);assert(response.quote.lead>=28);assert(response.quote.payment<=45);
 assert.equal(response.quote.freight,0);assert.match(response.message,/prazo solicitado/);
 assert(quoteTotal(q,quoteRate(q.currency,{usd_rate:6}))>quoteTotal(q,quoteRate(q.currency,{usd_rate:5})));
 for(const p of PRODUCTS)for(const s of suppliersFor(p)){
  const q=initialQuote(p,s,p.lot),q2=negotiate(p,s,q,q,{price:q.price*.95,lead:q.lead,payment:q.payment,term:termsFor(s)[0]}).quote;
  assert(q2.price>0);assert.equal(q2.qty,p.lot);assert.equal(q2.currency,q.currency);
 }
});
test('purchase order checks all source fields and homologation, not just a submit button',()=>{
 const p=PRODUCTS[0],rc=makeRC(p.id,{id:'TEST'}),s=suppliersFor(p)[0],q=initialQuote(p,s,p.lot),agreement={supplierId:s.id,quote:q};
 const form={supplier:s.id,product:p.id,qty:q.qty,currency:q.currency,price:q.price,freight:q.freight,lead:q.lead,payment:q.payment,term:q.term,address:'Extrema / MG — Unidade NutriVita',notes:'Agendar recebimento e enviar documentação.'};
 assert.deepEqual(checkPO(form,rc,agreement,true),[]);
 for(const [key,value] of Object.entries({supplier:'outro',product:'outro',qty:1,currency:'EUR',price:0,freight:999,lead:1,payment:1,term:'outro',address:'outro',notes:''}))assert(checkPO({...form,[key]:value},rc,agreement,true).length,key);
 assert(checkPO(form,rc,agreement,false).length);assert(checkPO(form,rc,null,true).length);
});

test('comunicados do MRP permitem recuperar dados exatos de todos os materiais e RCs personalizadas',()=>{
 for(const p of PRODUCTS) for(const quantity of [p.lot,1,p.cm+1,p.cm*7,99999]){
  const rc=makeRC(p.id,{id:'TEST',quantity}),s=mrpScenario(rc),cm=s.periodDemand/s.periodDays;
  const answer={cm,lt:s.deliveryDay,emin:cm*s.safetyDays,lote:cm*s.lotCoverageDays+s.lotRemainder};
  assert.deepEqual(answer,mrpExpected(rc));
  assert(validateMRP(rc,answer));
  assert(s.lotRemainder>=0&&s.lotRemainder<cm);
 }
});
