import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultDraft,generateDraft,makeDemand,distributionRows,demoDemand,mailStatus,METRICS} from '../reportDemands.js';
const now=Date.UTC(2026,11,18,20),draft={...defaultDraft(),subject:'  Relatório trimestral  ',context:'  Explique as prioridades.  '},members=[{user_id:'A'},{user_id:'B'},{user_id:'C'}];
test('demanda manual válida e prazo em dias corridos, sem gabarito',()=>{
 const row=makeDemand(draft,now);
 assert.equal(row.subject,'Relatório trimestral');assert.equal(row.context,'Explique as prioridades.');
 assert.equal(row.due_at,'2026-12-21T20:00:00.000Z');assert.equal(row.start_month,1);assert.equal(row.end_month,3);
 assert(!('reply' in row));assert(!('answers' in row));
 for(const patch of [{subject:''},{context:''},{start:4,end:3},{end:13},{dueDays:0},{dueDays:31},{metrics:[]},{metrics:['abc','abc']},{metrics:['invalid']},{category:'invalid'}])assert.throws(()=>makeDemand({...draft,...patch},now));
});
test('geração automática produz cenários válidos, editáveis, com períodos variados',()=>{
 const cases=new Set();
 for(let i=0;i<100;i++){const d=generateDraft(()=>i/100);makeDemand(d,now);assert.equal(d.origin,'automatic');assert(d.metrics.every(k=>Object.hasOwn(METRICS,k)));cases.add(d.subject)}
 assert.equal(cases.size,4);
});
test('distribuição geral, individual e selecionada, sem duplicar destinatários ou cruzar turmas',()=>{
 const run=(mode,ids)=>distributionRows(draft,'room',members,mode,ids,'group',now);
 assert.deepEqual(run('all',[]).map(r=>r.user_id),['A','B','C']);
 assert.deepEqual(run('individual',['B']).map(r=>r.user_id),['B']);
 const rows=run('selected',['A','C','A']);assert.deepEqual(rows.map(r=>r.user_id),['A','C']);assert(rows.every(r=>r.group_id==='group'&&r.room_id==='room'));
 for(const [mode,ids] of [['individual',['A','B']],['selected',[]],['selected',['Z']],['bad',['A']]])assert.throws(()=>run(mode,ids));
});
test('status de leitura, prazo e resposta na demonstração',()=>{
 const mail=demoDemand(draft,now,'id');assert.equal(mailStatus(mail,now),'Não lida');assert.equal(mailStatus({...mail,read_at:mail.created_at},now),'Lida');assert.equal(mailStatus(mail,now+4*86400000),'Em atraso');assert.equal(mailStatus({...mail,replied_at:mail.created_at},now),'Respondida');
});
