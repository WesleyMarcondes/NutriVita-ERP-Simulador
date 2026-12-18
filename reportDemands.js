import {CATEGORIES} from './procurement.js';
export const METRICS={
 abc:'Classificação ABC por valor de consumo',pqr:'Classificação PQR por frequência de requisições',turnover:'Giro de estoque',coverage:'Cobertura em dias úteis',consumption:'Consumo total e médio diário',losses:'Perdas e respectivos custos',ruptures:'Rupturas de atendimento',criticality:'Evidências de criticidade operacional'
};
export const SENDERS=['Gerência de Logística','Coordenação de Almoxarifado','Planejamento e Controle da Produção','Controladoria'];
const templates=[
 {subject:'Revisão da priorização de estoques',sender:SENDERS[0],metrics:['abc','pqr','consumption'],context:'Precisamos revisar as prioridades de controle do almoxarifado. Identifique materiais relevantes em valor e frequência, compare as classificações e recomende ações diferentes para cada perfil.'},
 {subject:'Análise de abastecimento e cobertura',sender:SENDERS[2],metrics:['turnover','coverage','consumption','criticality'],context:'O planejamento precisa avaliar os riscos de desabastecimento. Identifique materiais que merecem atenção, relacione os resultados ao histórico e proponha medidas de controle.'},
 {subject:'Diagnóstico de perdas e atrasos',sender:SENDERS[1],metrics:['losses','ruptures','coverage'],context:'A operação precisa reduzir desperdícios e atrasos de atendimento. Identifique ocorrências relevantes, investigue as evidências disponíveis e proponha ações de melhoria.'},
 {subject:'Fechamento gerencial de estoques',sender:SENDERS[3],metrics:['abc','turnover','losses'],context:'A diretoria solicitou um parecer sobre o uso dos recursos em estoque. Identifique os principais impactos financeiros e apresente recomendações justificadas.'}
];
export const defaultDraft=()=>({subject:'',sender:SENDERS[0],start:1,end:3,category:'Todas',metrics:['abc','consumption'],context:'',dueDays:3,origin:'manual'});
export function generateDraft(random=Math.random){
 const pick=n=>Math.min(n-1,Math.max(0,Math.floor(random()*n)));
 const template=templates[pick(templates.length)],length=[1,3,6,12][pick(4)],start=1+pick(13-length);
 return {...defaultDraft(),...template,metrics:[...template.metrics],start,end:start+length-1,origin:'automatic'};
}
export function makeDemand(draft,now=Date.now()){
 const {start,end,metrics,category,sender,origin}=draft,subject=String(draft.subject||'').trim(),context=String(draft.context||'').trim(),days=Number(draft.dueDays);
 if(!subject||subject.length>160||!context||context.length>2500||!SENDERS.includes(sender)||!['manual','automatic'].includes(origin)||!Number.isInteger(start)||!Number.isInteger(end)||start<1||end>12||start>end||!['Todas',...CATEGORIES].includes(category)||!Array.isArray(metrics)||!metrics.length||new Set(metrics).size!==metrics.length||metrics.some(x=>!Object.hasOwn(METRICS,x))||!Number.isInteger(days)||days<1||days>30)throw Error('Preencha assunto, contexto, indicadores, período e prazo de 1 a 30 dias.');
 return {subject,sender,start_month:start,end_month:end,category,metrics:[...metrics],context,origin,due_at:new Date(now+days*86400000).toISOString()};
}
export function distributionRows(draft,roomId,members,mode,selected,groupId,now=Date.now()){
 const ids=[...new Set(members.map(m=>m.user_id))],chosen=mode==='all'?ids:[...new Set(selected)];
 if(!['all','individual','selected'].includes(mode)||!chosen.length||(mode==='individual'&&chosen.length!==1)||chosen.some(id=>!ids.includes(id)))throw Error('Selecione destinatários válidos da turma.');
 const demand=makeDemand(draft,now);
 return chosen.map(user_id=>({...demand,room_id:roomId,user_id,group_id:groupId,distribution:mode}));
}
export function mailStatus(d,now=Date.now()){
 return d.replied_at?'Respondida':Date.parse(d.due_at)<now?'Em atraso':d.read_at?'Lida':'Não lida';
}
export function demoDemand(draft,now=Date.now(),id=globalThis.crypto.randomUUID()){
 return {...makeDemand(draft,now),id,group_id:id,created_at:new Date(now).toISOString(),read_at:null,replied_at:null,reply:'',distribution:'individual'};
}
