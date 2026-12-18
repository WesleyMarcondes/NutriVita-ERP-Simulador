# Protocolo de evolução — NutriVita ERP V3.2

**Base:** V3.1, branch `v3-laboratorio`, commit `f507807ab9442a9f002b35955f0db8acbade9036`. Wesley confirmou que a V3.1 funcionou em seu teste (requisição até follow-up, acesso aluno/docente). A confirmação é um relato do docente, não um relatório automatizado de rede.

## Processo de liberação
1. Implementar exclusivamente a etapa em uma branch de testes.
2. Executar `node --test tests/*.test.js` e `npm run build`.
3. Publicar preview Vercel, sem promover para produção; testar com turma nova para isolar os snapshots dos alunos.
4. Registrar o resultado de cada caso manual, inclusive falhas. Corrigir na mesma etapa e repetir regressão.
5. Avançar somente após aceite explícito do docente. Não modificar a versão estável nem o esquema do banco sem necessidade e teste.

## Etapa 1 — Base histórica de consumo e custos (implementada; aceite pendente)

Escopo: catálogo já existente de 24 SKUs; 12 meses operacionais com 22 dias úteis por mês (calendário simulado, não calendário civil); 288 registros fictícios de consumo e custo histórico unitário em BRL. O consumo é sazonal e reconcilia com o consumo médio diário do MRP no total anual; custos históricos são armazenados em centavos, com pequenas variações em torno do preço de referência. O histórico é fixo e reproduzível, não movimentações efetivamente realizadas na simulação. O menu Inteligência de Estoques permite consultar os dados por SKU, descrição e categoria. A consulta é somente leitura e não interfere no orçamento, nas requisições, nos pedidos ou no fluxo da V3.1.

### Testes automatizados locais
- A01: 24 SKUs canônicos, 12 registros por SKU, com código/categoria/unidade preservados — PASS.
- A02: consumo mensal inteiro e positivo, com variação; soma anual = CM × 264 dias úteis — PASS.
- A03: custos centesimais positivos, próximos ao referencial e variáveis — PASS.
- A04: repetibilidade, SKU desconhecido rejeitado, catálogo canônico não alterável por argumentos — PASS.
- A05: renderização inicial do catálogo (24 materiais, 12 linhas, 288 registros) — PASS; interação real ainda pendente.
- R01–R05: cinco testes de regressão de catálogo/requisições/MRP/auditoria/negociação/PO — PASS.
- Compilação Vite — PASS; aviso não bloqueante de bundle superior a 500 kB.

### Casos manuais para o docente
| ID | Ação | Resultado esperado | Status |
|---|---|---|---|
| M01 | Criar turma de teste e acessar como aluno em navegador separado; abrir Inteligência de Estoques | Tela abre com 24 materiais e 288 registros | Pendente |
| M02 | Buscar `cacau` e selecionar MP-001 | Somente itens correspondentes; detalhe com 12 meses e unidade kg | Pendente |
| M03 | Limpar busca, selecionar categoria MRO; abrir MRO-002 | Rolamento inox; 12 registros, unidade un; custos em BRL | Pendente |
| M04 | Buscar código inexistente; limpar a busca | Mensagem de nenhum material; catálogo volta sem erro | Pendente |
| M05 | Voltar à Dashboard, iniciar RC e alternar entre estoque e MRP | Requisição e estado MRP preservados; nenhum impacto em orçamento ou progresso | Pendente |
| M06 | Recarregar página e abrir novamente o mesmo SKU; comparar em dois alunos | Mesmo histórico fictício, sem divergência; projetos de compra individuais | Pendente |
| M07 | Completar uma RC até follow-up numa turma nova | Emissão e acompanhamento continuam operacionais; professor visualiza evolução | Pendente |

Resultado do docente: pendente. Se falhar algum caso, informar ID, descrição, navegador e mensagem/print sem dados pessoais de alunos. Não liberar a etapa 2 antes de corrigirmos e obtermos aceite.

## Etapas seguintes (planejadas)
- **2 — Motor ABC:** calcular valor anual como soma de quantidade consumida × custo unitário mensal, ordenar por valor, calcular percentuais e acumulados; limites configuráveis; convenção de fronteira e empates documentada/testada.
- **3 — Interface pedagógica:** construção pelo aluno no modo aprendizagem, cálculo automático no profissional; validação, gráfico e feedback.
- **4 — Integração de compras:** cobertura de estoque, criticidade independente da ABC, prioridades e políticas justificáveis nas requisições e MRP; homologação, cotação, PO e follow-up preservados.
- **5 — Controle docente:** configuração de turma, registro de decisões, rubrica, verificação em múltiplos navegadores; documentação final.

Cada etapa terá seu próprio protocolo automatizado, regressão, teste manual e aceite separado. Nenhuma dessas etapas posteriores foi implementada nesta entrega.

## Complemento da etapa 1 — catálogo e valorização (V3.2)

- Catálogo ampliado para 48 SKUs, com 576 registros mensais. Os 24 códigos anteriores e as respectivas regras de compra foram preservados.
- Histórico: custo mensal = consumo × custo unitário histórico; total anual = soma dos 12 meses. Valores monetários calculados em centavos.
- Posição de estoque pedagógica: saldo inicial simulado + pedidos recebidos (etapa 5), valorizado pelo preço de referência do catálogo. Não corresponde a custo contábil médio nem executa baixas de produção.
- Novos itens integrados ao cadastro de RC, planejamento e cotação com os grupos de fornecedores já existentes. Preços, consumos, lead times e lotes são hipóteses didáticas, não cotações reais.
- Validação local: 12 testes automatizados e build Vite aprovados. Os casos manuais M01–M07 passam a considerar 48 materiais e 576 registros; acrescente M08: confrontar o custo mensal e o total anual; M09: concluir um recebimento e verificar aumento do saldo e valor do SKU, sem alterar o histórico.
- Próxima etapa: motor ABC, após aceite do docente no preview integrado.

## Ajuste pedagógico da calculadora MRP

O docente informou que os testes da versão com 48 SKUs e custos funcionaram aparentemente bem. Antes do motor ABC, solicitou que a etapa 2 (calculadora) apresente os dados de modo menos explícito.

- O aluno interpreta comunicados do PCP (demanda prevista de cinco dias úteis), Suprimentos (data relativa D0 até recebimento), Almoxarifado (dias de proteção) e Área solicitante (dias completos de cobertura do lote e complemento quando necessário).
- O complemento é exato, inclusive para RCs personalizadas não divisíveis pelo consumo diário ou inferiores a um dia de consumo. A quantidade aprovada na RC, a validação e o fluxo de compras permanecem idênticos.
- Campos continuam vazios nas requisições novas; fórmulas de PP/EMax ficam recolhidas como apoio opcional; gráfico e indicadores continuam atualizando de acordo com a entrada do aluno.
- Teste manual: selecionar uma RC nova, reconstruir os quatro parâmetros sem consultar respostas, verificar rejeição de valores incorretos e validar os corretos; repetir com quantidade não múltipla do consumo e conferir a etapa de homologação.

## Etapa 2 — Motor e painel de referência ABC (implementada)

O docente confirmou o ajuste pedagógico do MRP. Esta etapa implementa a análise automática de referência, antes da interface de aprendizagem e das políticas de integração de compras.

- Base financeira: soma de quantidade mensal × custo histórico unitário do mês, em centavos, para os 12 meses. A classificação não usa o saldo atual nem soma quantidades de unidades diferentes.
- Ordenação decrescente de valor anual; empate por SKU crescente. Percentual individual = valor anual / total; percentual acumulado = soma acumulada / total. A classificação usa centavos e limites exatos, não a porcentagem arredondada na interface.
- Limites iniciais de 80% para A e 95% para A+B, ambos configuráveis em números inteiros (0 < A < B < 100). O SKU que cruza o limite permanece na classe que está sendo completada; o próximo inicia a seguinte. Zero valor vai para C. As proporções resultantes não são forçadas.
- Resultado base: R$ 10.758.553,48 de consumo anual; A: 21 SKUs (81,85%); B: 13 (13,45%); C: 14 (4,70%). A seleção de filtros não altera os percentuais nem os limites da classificação geral.
- Interface: Inteligência de Estoques > Curva ABC, com resumo por classe, Pareto (barras de valor e linha acumulada, eixos separados), ranking de 48 itens e controles de limite. A classificação continua somente leitura; não modifica Supabase, saldo, pedidos e operações existentes.
- Testes: 18 casos automatizados (incluindo 4 do ABC), compilação Vite aprovada; aviso não bloqueante de tamanho do bundle.
- Validação manual: ABC01 abrir a aba e conferir total e última linha 100%; ABC02 alterar limites para 70/90 e restaurar; ABC03 filtrar classe e buscar SKU, conferir ranking global preservado; ABC04 conferir histórico e MRP após navegar; ABC05 conferir Pareto e as classes de fronteira em desktop e mobile.
- Próxima etapa: interface pedagógica com dados parcialmente preenchidos, ordenação, cálculos e validação das respostas, antes de integrar políticas de estoque/compras e painel docente.

## Módulo de demandas e relatórios: nova sequência de desenvolvimento

O docente aprovou a análise ABC, solicitou demandas profissionais por email e escolheu geração manual/automática, editor interno, avaliação híbrida e distribuição configurável. A base foi ampliada na fase 1 conforme [Plano de demandas e relatórios](PLANO_DEMANDAS_RELATORIOS.md). A fase 2 deste novo plano é o motor de indicadores por período; a interface avaliativa e o painel docente serão implementados depois das respectivas dependências.

### Fase 2 de demandas — Indicadores por período

Implementação somente leitura sobre a base operacional validada. ABC e Indicadores compartilham a seleção de período; giro, cobertura, frequência PQR, perdas e rupturas utilizam o mesmo motor de cálculo. Novas fórmulas, condições e referências constam no plano de demandas. 29 testes e build aprovados; não há migração de banco ou alteração no fluxo MRP. A próxima fase, após aceite manual, será a central de demandas e Webmail simulado.

### Fase 3 de demandas — Central e Webmail

Nova tabela independente para solicitações gerenciais e caixas individuais, com segurança RLS testada em transação revertida. Composição manual/automática e distribuição por professor, resposta textual única e acompanhamento; demonstração local. 34 testes e build aprovados. O editor interno de relatórios fica para fase 4. Produção/main não alterada.

### Fase 4 de demandas — Editor e notificações

Alertas internos para novas demandas/RCs, prazo próximo e vencido, sem bloquear a operação. Editor estruturado com tabela manual, gráfico comparável, prévia, rascunho e entrega definitiva. Migração aditiva lab_report_documents com RLS e testes transacionais de privacidade e imutabilidade. 38 testes locais e build aprovados. A fase seguinte será modo profissional versus aprendizagem; avaliação e PDF posteriores.
