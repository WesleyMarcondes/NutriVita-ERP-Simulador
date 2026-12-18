// Dados e regras de negócio fictícios para a simulação educacional.
const rows = [
 ['MP-001','Massa de cacau fina 100%','Matéria-prima','kg',100,7,2,1000,21.42,'cacau','Produção / PCP'],
 ['MP-002','Cacau em pó alcalino premium','Matéria-prima','kg',250,7,3,2500,18.50,'cacau','Produção / PCP'],
 ['MP-003','Whey protein concentrado 80%','Matéria-prima','kg',80,7,3,800,29.50,'lacteos','Produção / PCP'],
 ['MP-004','Leite em pó desnatado','Matéria-prima','kg',120,5,3,1200,16.50,'lacteos','Produção / PCP'],
 ['MP-005','Açúcar cristal refinado','Matéria-prima','kg',300,4,2,3000,3.85,'ingredientes','Produção / PCP'],
 ['MP-006','Farinha de aveia integral','Matéria-prima','kg',150,6,3,1500,7.40,'ingredientes','Produção / PCP'],
 ['MP-007','Óleo de girassol refinado','Matéria-prima','L',100,7,3,1000,9.20,'ingredientes','Produção / PCP'],
 ['MP-008','Nibs de cacau torrados','Matéria-prima','kg',30,7,3,300,26.80,'cacau','Produção / PCP'],
 ['MP-009','Polpa de morango congelada','Matéria-prima','kg',60,4,2,600,12.80,'congelados','Produção / PCP'],
 ['MP-010','Castanha de caju granulada','Matéria-prima','kg',40,8,4,400,38,'ingredientes','Produção / PCP'],
 ['MP-011','Aroma natural de baunilha','Matéria-prima','L',4,9,3,40,96,'ingredientes','P&D / Qualidade'],
 ['EM-001','Filme stretch automático 500mm','Embalagem','bobinas',8,2,3,80,42,'embalagem','Logística / Almoxarifado'],
 ['EM-002','Caixa de papelão 400 × 300 mm','Embalagem','un',400,5,3,4000,2.65,'embalagem','Expedição'],
 ['EM-003','Pouch laminado 250g','Embalagem','un',600,10,4,6000,0.86,'embalagem','Produção / Envase'],
 ['EM-004','Rótulo adesivo nutricional','Embalagem','un',800,7,3,8000,0.19,'embalagem','Produção / Envase'],
 ['EM-005','Fita adesiva transparente 48mm','Embalagem','rolos',20,3,2,200,6.50,'embalagem','Expedição'],
 ['MRO-001','Palete PBR madeira tratada','MRO','un',15,4,3,150,62,'mro','Logística / MRO'],
 ['MRO-002','Rolamento inox 6205','MRO','un',2,6,3,20,98,'mro','Manutenção'],
 ['MRO-003','Lubrificante grau alimentício','MRO','L',5,7,3,50,45,'mro','Manutenção'],
 ['MRO-004','Filtro de ar industrial','MRO','un',3,5,2,30,82,'mro','Manutenção'],
 ['HIG-001','Detergente alcalino industrial','Higiene e segurança','L',20,4,3,200,14.50,'higiene','Higienização'],
 ['HIG-002','Sanitizante para superfícies','Higiene e segurança','L',10,3,2,100,18.90,'higiene','Qualidade / Higienização'],
 ['HIG-003','Luvas nitrílicas descartáveis','Higiene e segurança','caixas',8,5,3,80,29,'higiene','Segurança do Trabalho'],
 ['HIG-004','Toucas descartáveis','Higiene e segurança','pacotes',10,3,2,100,12.30,'higiene','Produção / Qualidade'],
 // Complemento do portfólio industrial de snacks proteicos, chocolates e derivados.
 ['MP-012','Manteiga de cacau desodorizada','Matéria-prima','kg',45,12,5,500,48.60,'cacau','Produção / PCP'],
 ['MP-013','Whey protein isolado 90%','Matéria-prima','kg',35,10,4,400,78.90,'lacteos','Produção / PCP'],
 ['MP-014','Proteína isolada de soja 90%','Matéria-prima','kg',65,8,3,700,25.80,'ingredientes','Produção / PCP'],
 ['MP-015','Caseinato de cálcio','Matéria-prima','kg',12,9,4,150,42.50,'lacteos','Produção / PCP'],
 ['MP-016','Xarope de glicose 80 °Brix','Matéria-prima','kg',180,5,3,2000,5.70,'ingredientes','Produção / PCP'],
 ['MP-017','Maltodextrina DE 10–12','Matéria-prima','kg',95,6,3,1000,8.30,'ingredientes','Produção / PCP'],
 ['MP-018','Inulina em pó (fibra solúvel)','Matéria-prima','kg',25,10,4,300,34.90,'ingredientes','Produção / PCP'],
 ['MP-019','Lecitina de girassol grau alimentício','Matéria-prima','kg',6,10,4,75,32.50,'ingredientes','Produção / PCP'],
 ['MP-020','Amendoim torrado granulado','Matéria-prima','kg',110,5,3,1200,13.80,'ingredientes','Produção / PCP'],
 ['MP-021','Flocos de arroz crocante','Matéria-prima','kg',75,6,3,800,11.60,'ingredientes','Produção / PCP'],
 ['MP-022','Sal refinado grau alimentício','Matéria-prima','kg',8,3,2,100,1.80,'ingredientes','Produção / PCP'],
 ['MP-023','Polpa de banana congelada','Matéria-prima','kg',45,4,2,500,9.40,'congelados','Produção / PCP'],
 ['EM-006','Filme flow-pack BOPP metalizado 180 mm','Embalagem','kg',55,12,4,600,27.50,'embalagem','Produção / Envase'],
 ['EM-007','Cartucho cartonado para 12 barras de 45 g','Embalagem','un',900,12,4,10000,1.15,'embalagem','Produção / Envase'],
 ['EM-008','Pote PET 900 g grau alimentício','Embalagem','un',350,10,4,4000,3.20,'embalagem','Produção / Envase'],
 ['EM-009','Tampa rosca PP para pote 900 g','Embalagem','un',350,9,4,4000,0.72,'embalagem','Produção / Envase'],
 ['EM-010','Selo de indução para pote 900 g','Embalagem','un',350,8,3,4000,0.24,'embalagem','Produção / Envase'],
 ['EM-011','Etiqueta logística térmica 100 × 150 mm','Embalagem','un',160,5,2,2000,0.42,'embalagem','Expedição'],
 ['MRO-005','Correia transportadora PU grau alimentício','MRO','m',1,12,3,15,285,'mro','Manutenção'],
 ['MRO-006','Junta de silicone sanitária DN 50','MRO','un',2,7,3,25,24.70,'mro','Manutenção'],
 ['MRO-007','Resistência seladora 400 mm','MRO','un',1,10,3,12,147,'mro','Manutenção'],
 ['MRO-008','Sensor fotoelétrico 24 V CC','MRO','un',1,15,4,15,385,'mro','Manutenção'],
 ['HIG-005','Ácido peracético para higienização','Higiene e segurança','L',12,5,3,150,22.40,'higiene','Qualidade / Higienização'],
 ['HIG-006','Avental impermeável lavável','Higiene e segurança','un',3,5,2,40,34.50,'higiene','Segurança do Trabalho']
];
const reasons={
 'Matéria-prima':'Repor a cobertura de produção prevista para o próximo ciclo, evitando interrupções da linha.',
 'Embalagem':'Atender o plano de envase e expedição; a cobertura atual está próxima ao ponto de reposição.',
 'MRO':'Reposição preventiva para garantir disponibilidade de equipamentos e recursos operacionais.',
 'Higiene e segurança':'Assegurar o abastecimento das rotinas de higienização e segurança da operação.'
};
export const PRODUCTS=rows.map(([id,name,category,unit,cm,lt,safety,lot,basePrice,group,dept])=>({id,name,category,unit,cm,lt,safety,lot,basePrice,group,dept,reason:reasons[category]}));
export const CATEGORIES=[...new Set(PRODUCTS.map(p=>p.category))];
const num=v=>Number(v);
export const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const normalized=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function productFor(rc){
 const exact=PRODUCTS.find(p=>p.id===rc?.productId);if(exact)return exact;
 const name=normalized(rc?.item);
 return PRODUCTS.find(p=>name===normalized(p.name))||PRODUCTS.find(p=>name.includes(normalized(p.name).slice(0,15)))||
 PRODUCTS.find(p=>name.includes('palet')&&p.id==='MRO-001')||PRODUCTS.find(p=>name.includes('cacau em po')&&p.id==='MP-002')||
 PRODUCTS.find(p=>rc?.itemType==='filme'&&p.id==='EM-001')||PRODUCTS[0];
}
export function quantityFor(rc,p=productFor(rc)){
 if(Number.isInteger(num(rc?.quantity))&&num(rc.quantity)>0)return num(rc.quantity);
 const raw=String(rc?.qty??'').match(/[\d.]+/);
 const q=raw?Number(raw[0].replaceAll('.','')):0;
 return q>0?q:p.lot;
}
export function makeRC(productId,{id,quantity,urgency='Média',reason,date}={}){
 const p=PRODUCTS.find(x=>x.id===productId);if(!p)throw new Error('Produto inválido.');
 const q=Number(quantity??p.lot);
 if(!Number.isInteger(q)||q<1||q>100000)throw new Error('Informe uma quantidade inteira de 1 a 100.000.');
 return {id:id??'RC-'+crypto.randomUUID().slice(0,8).toUpperCase(),productId:p.id,dept:p.dept,item:p.name,itemType:p.group,quantity:q,qty:q.toLocaleString('pt-BR')+' '+p.unit,urgency,reason:reason?.trim()||p.reason,status:'Pendente',date:date??new Date().toLocaleString('pt-BR')};
}
export const INITIAL_RCS=['MP-001','EM-001','MP-003','EM-002','MRO-001','HIG-001'].map((id,i)=>makeRC(id,{id:'RC-'+(101+i),urgency:i===0?'Alta':i===4?'Baixa':'Média',date:'Início da operação'}));
const companies={
 cacau:[['Cacau Global Corp','Gana · Tema','USD','Jean-Paul Mensah'],['TerraCacau Brasil','Bahia · Ilhéus','BRL','Larissa Santos'],['Origem Trading','Espírito Santo · Vitória','BRL','Marcos Duarte']],
 lacteos:[['Vale Lácteos S/A','MG · Pouso Alegre','BRL','Renata Campos'],['Serra Dairy Ingredientes','MG · Lavras','BRL','Paulo Neves'],['CampoLac Distribuidora','SP · Franca','BRL','Davi Reis']],
 ingredientes:[['BioIngredientes Brasil','SP · Campinas','BRL','Ana Ribeiro'],['AgroVale Insumos','PR · Londrina','BRL','Bruno Moraes'],['PrimeMix Distribuição','SP · Jundiaí','BRL','Célia Rocha']],
 congelados:[['FrutaSul Congelados','PR · Curitiba','BRL','Carolina Matos'],['Polpa Serra','MG · Pouso Alegre','BRL','Vinícius Melo'],['FrostVale Alimentos','SP · Sorocaba','BRL','Lúcia Andrade']],
 embalagem:[['Polipack Embalagens','SP · Campinas','BRL','Carlos Nunes'],['EcoForma Packaging','SP · Itatiba','BRL','Tatiana Lopes'],['FlexMais Distribuição','SP · Guarulhos','BRL','Felipe Ramos']],
 mro:[['TecnoMRO Industrial','SP · Jundiaí','BRL','Sérgio Lima'],['ManuParts Brasil','MG · Contagem','BRL','Mariana Costa'],['Rápido Suprimentos','SP · Osasco','BRL','João Mendes']],
 higiene:[['CleanPro Industrial','SP · Paulínia','BRL','Isabela Torres'],['Higienix Soluções','MG · Betim','BRL','Ricardo Freitas'],['ProSafe Distribuição','SP · Guarulhos','BRL','Luana Alves']]
};
export const CRITERIA=[
 {id:'cadastro',label:'Cadastro empresarial e identificação',weight:15,critical:true},
 {id:'qualidade',label:'Especificação e controle de qualidade',weight:25,critical:true},
 {id:'rastreio',label:'Rastreabilidade / documentação do lote',weight:20,critical:true},
 {id:'capacidade',label:'Capacidade de fornecimento e prazo',weight:15,critical:false},
 {id:'financeiro',label:'Regularidade e capacidade financeira',weight:15,critical:false},
 {id:'historico',label:'Histórico de entregas e atendimento',weight:10,critical:false}
];
const sectorEvidence={
 cacau:{quality:'Ficha sensorial, umidade e laudo do lote compatíveis com a especificação de cacau.',trace:'Registros de origem e identificação de lotes anexados; segregação em armazém seco.'},
 lacteos:{quality:'Laudo microbiológico e teor proteico conforme ficha de compra; amostra conferida.',trace:'Identificação do lote, validade e condições de armazenagem registradas.'},
 ingredientes:{quality:'Ficha técnica, especificação de composição e certificado de análise conferidos.',trace:'Lotes, origem, validade e controle de contaminantes registrados.'},
 congelados:{quality:'Laudo sensorial e microbiológico compatível; registros de temperatura do transporte conferidos.',trace:'Controle de lotes, validade e registros de cadeia fria disponíveis.'},
 embalagem:{quality:'Dimensões, espessura e resistência conferidas na amostra; especificação compatível com o uso previsto.',trace:'Rastreabilidade por lote de produção e identificação das bobinas/volumes disponíveis.'},
 mro:{quality:'Ficha dimensional e compatibilidade com equipamento/uso especificado verificadas na amostra.',trace:'Código de fabricante, lote ou série e certificado de conformidade documentados.'},
 higiene:{quality:'Ficha técnica, identificação e instruções de uso compatíveis com a especificação de compra.',trace:'Identificação de lote e validade; documentação de segurança disponibilizada para a área responsável.'}
};
export function suppliersFor(product){
 return (companies[product.group]||companies.ingredientes).map(([name,origin,currency,contact],i)=>({
  id:product.group+'-'+i,name,origin,currency,contact,idx:i,
  evidence:[
   {status:'ok',text:'Ficha cadastral assinada e dados empresariais conferidos pela equipe de cadastro.'},
   {status:i===2?'fail':'ok',text:i===2?'Laudo de análise apresentado não corresponde à especificação solicitada; fornecedor não enviou revisão.':(sectorEvidence[product.group]||sectorEvidence.ingredientes).quality},
   {status:'ok',text:(sectorEvidence[product.group]||sectorEvidence.ingredientes).trace},
   {status:'ok',text:i===0?'Capacidade confirmada: até duas vezes o lote solicitado; programação conforme disponibilidade.':'Capacidade confirmada para o lote solicitado, mediante reserva da produção.'},
   {status:'ok',text:'Documentos financeiros e fiscais conferidos pela área responsável; sem restrição impeditiva no cenário.'},
   {status:i===1?'pending':'ok',text:i===1?'Fornecedor novo; ainda não há histórico suficiente de entregas.':'Relatório de desempenho: entregas dentro do prazo e tratativas registradas.'}
  ]}));
}
export function auditResult(supplier,answers,justification){
 const missing=CRITERIA.filter(c=>!answers?.[c.id]);
 const errors=CRITERIA.filter((c,i)=>answers?.[c.id]!==supplier.evidence[i].status);
 const score=CRITERIA.reduce((sum,c,i)=>sum+(supplier.evidence[i].status==='ok'?c.weight:0),0);
 const critical=CRITERIA.some((c,i)=>c.critical&&supplier.evidence[i].status!=='ok');
 return {valid:!missing.length&&!errors.length&&String(justification??'').trim().length>=12,score,approved:score>=80&&!critical,errors:errors.map(c=>c.label),missing:missing.length,critical};
}
export function mrpExpected(rc,p=productFor(rc)){return {cm:p.cm,lt:p.lt,emin:p.cm*p.safety,lote:quantityFor(rc,p)}}
// Informações de origem do cenário. A decomposição em dias e complemento
// permite reconstruir qualquer quantidade inteira de RC sem arredondar.
export function mrpScenario(rc,p=productFor(rc)){
 const lot=quantityFor(rc,p),periodDays=5;
 return {periodDays,periodDemand:p.cm*periodDays,deliveryDay:p.lt,safetyDays:p.safety,lotCoverageDays:Math.floor(lot/p.cm),lotRemainder:lot%p.cm};
}

export function mrpValues(input){const {cm=0,lt=0,emin=0,lote=0}=input||{};return {cm:num(cm)||0,lt:num(lt)||0,emin:num(emin)||0,lote:num(lote)||0,pp:(num(cm)||0)*(num(lt)||0)+(num(emin)||0),emax:(num(emin)||0)+(num(lote)||0)}}
export function validateMRP(rc,input){const e=mrpExpected(rc);return Object.keys(e).every(k=>num(input[k])===e[k])}
export function termsFor(s){return s.currency==='USD'?['FOB','CIF']:['Frete incluso','Frete por conta do comprador']}
export function initialQuote(p,s,qty){
 const multiplier=[1.08,1.02,.93][s.idx];
 const price=round(p.basePrice*multiplier/(s.currency==='USD'?5.10:1));
 const lt=s.currency==='USD'?Math.max(35,p.lt):Math.max(2,Math.round(p.lt*(s.idx===0?1:0.85)));
 return {price,lead:lt,payment:s.idx===0?30:21,term:s.currency==='USD'?'FOB':'Frete por conta do comprador',qty,currency:s.currency,freight:round(p.basePrice*.055/(s.currency==='USD'?5.10:1)),round:0};
}
export function quoteTotal(q,rate=1){return round((Number(q.price)+Number(q.freight))*q.qty*rate)}
export function quoteRate(currency,room){return currency==='USD'?Number(room?.usd_rate||5.10):currency==='EUR'?Number(room?.eur_rate||6):1}
export function quoteText(q,p,s){return `Olá,\n\nConforme solicitado, segue proposta para ${q.qty.toLocaleString('pt-BR')} ${p.unit} de ${p.name}:\n• Preço unitário: ${q.currency} ${q.price.toFixed(2)}\n• Prazo de entrega: ${q.lead} dias úteis após pedido\n• Pagamento: ${q.payment} dias após faturamento\n• Condição de entrega: ${q.term}\n• Frete estimado do comprador: ${q.currency} ${q.freight.toFixed(2)} por ${p.unit}\n\nA reserva de estoque será confirmada com o aceite comercial. Fico à disposição para avaliarmos contrapropostas.\n\n${s.contact} | ${s.name}` }
export function negotiate(p,s,base,last,proposal){
 const n=last.round+1, floor=round(base.price*(s.idx===0?.94:.90));
 const leadMin=Math.max(s.currency==='USD'?28:2,Math.floor(base.lead*.75));
 const maxPayment=s.idx===0?45:35;
 const included=proposal.term==='CIF'||proposal.term==='Frete incluso';
 const freight=included?0:base.freight;
 // Frete pago pelo fornecedor tem custo embutido; não é um desconto gratuito.
 const minPrice=round(floor+(included?base.freight*.65:0));
 const price=round(Math.max(minPrice, Math.min(proposal.price,last.price+(included&&last.freight>0?base.freight*.65:0))));
 const lead=Math.max(leadMin,Math.min(proposal.lead,last.lead));
 const payment=Math.min(maxPayment,Math.max(proposal.payment,last.payment));
 const exact=Math.abs(price-proposal.price)<.005&&lead===proposal.lead&&payment===proposal.payment;
 const q={...last,price,lead,payment,term:proposal.term,freight,round:n};
 const lines=[];
 if(price>proposal.price+.004)lines.push(`Não consigo aprovar ${last.currency} ${proposal.price.toFixed(2)}/${p.unit}; o limite comercial nesta condição é ${last.currency} ${price.toFixed(2)}.`);
 else lines.push(`Consegui aprovação de ${last.currency} ${price.toFixed(2)}/${p.unit} para o volume de ${last.qty.toLocaleString('pt-BR')} ${p.unit}.`);
 if(lead!==proposal.lead)lines.push(`O prazo solicitado de ${proposal.lead} dias não cabe na nossa programação. Posso comprometer ${lead} dias úteis.`);
 else lines.push(`Reservaremos a capacidade para entrega em ${lead} dias úteis.`);
 if(payment!==proposal.payment)lines.push(`O financeiro autorizou ${payment} dias; não conseguimos assumir o prazo solicitado de ${proposal.payment} dias.`);
 else lines.push(`Confirmo pagamento em ${payment} dias após faturamento.`);
 lines.push(included?'Podemos entregar com frete incluso, refletido no preço unitário.':'O frete fica sob responsabilidade da NutriVita; a estimativa foi mantida na proposta.');
 return {quote:q,message:`${s.idx===0?'Prezado(a) analista,':'Olá, equipe de Compras!'}\n\nObrigado pelo retorno. Revisei sua contraproposta para ${p.name}.\n\n${lines.join('\n\n')}\n\n${exact?'Aceitamos as condições solicitadas.':'Esta é nossa contraproposta atualizada.'} Aguardo seu aceite formal para seguirmos com o pedido.\n\n${s.contact} | ${s.name}`,exact};
}
export function checkPO(form,rc,agreement,qualified){
 const q=agreement?.quote;
 if(!q)return ['Não há acordo comercial aprovado.'];
 const p=productFor(rc),errs=[];
 if(!qualified||form.supplier!==agreement.supplierId)errs.push('Fornecedor deve corresponder ao homologado e negociado.');
 if(form.product!==p.id)errs.push('Selecione o item da requisição.');
 if(num(form.qty)!==q.qty)errs.push('Quantidade diverge do lote negociado.');
 if(form.currency!==q.currency)errs.push('Moeda diverge da proposta.');
 if(form.price===''||round(num(form.price))!==q.price)errs.push('Preço unitário diverge da proposta.');
 if(form.freight===''||round(num(form.freight))!==q.freight)errs.push('Frete diverge da proposta.');
 if(num(form.lead)!==q.lead)errs.push('Prazo de entrega diverge do acordo.');
 if(num(form.payment)!==q.payment)errs.push('Prazo de pagamento diverge do acordo.');
 if(form.term!==q.term)errs.push('Condição de entrega diverge do acordo.');
 if(form.address!=='Extrema / MG — Unidade NutriVita')errs.push('Verifique o destino da operação.');
 if(String(form.notes??'').trim().length<10)errs.push('Registre a instrução de entrega/recebimento.');
 return errs;
}
