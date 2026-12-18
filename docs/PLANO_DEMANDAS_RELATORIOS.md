# NutriVita ERP — Plano de demandas e relatórios gerenciais

Decisões validadas pelo docente: geração automática e manual; editor de relatório interno; avaliação híbrida (cálculos pelo sistema e análise pelo docente); distribuição configurável pelo professor. O aluno receberá a demanda pelo Webmail simulado, consultará os registros de estoque, elaborará um relatório e responderá ao superior. Os modos profissional e aprendizagem serão configuráveis pela turma em etapa posterior.

## Fase 1 — Ampliação da base (operacional-v1)

- 48 materiais, 576 registros mensais e 12.672 fechamentos diários de estoque (22 dias úteis simulados por mês, não datas civis).
- 7.895 registros operacionais: 1.306 entradas, 6.459 saídas, 52 baixas por perdas e 78 ocorrências de ruptura. 6.384 requisições distintas; uma requisição pode gerar atendimento parcial e complemento.
- Saldo inicial do mês = saldo final do mês anterior; saldo final = saldo inicial + entradas − consumo − perdas. Saldos não negativos; o saldo de dezembro reconcilia com a posição inicial do exercício atual por SKU. Nenhuma transação real ou dado de turma é criado.
- As saídas de consumo reconciliam exatamente com as quantidades e os custos históricos da versão anterior (R$ 10.758.553,48 no total anual; Curva ABC inalterada). Perdas não compõem o consumo histórico da ABC. Valores históricos de posição usam o custo unitário de referência de cada mês, não custo contábil médio de aquisição.
- Entradas, perdas, requisições, rupturas e fechamentos são dados sintéticos determinísticos. Avarias/perdas têm justificativa; rupturas indicam demanda não atendida imediatamente, e a quantidade pendente é atendida no próximo dia útil, sem duplicar saídas ou reduzir o estoque pela ocorrência. O identificador de requisição permite distinguir frequência de pedidos da frequência de saídas.
- Evidências de criticidade para cada SKU: efeito operacional da falta, existência/necessidade de homologação de alternativa, tolerância em dias e contexto técnico; ainda não há classificação XYZ/VED.
- Dados preparados para giro (soma do saldo diário / dias úteis, por SKU ou valor financeiro), cobertura (saldo final e consumo médio), frequência, consumo, perdas e ruptura por intervalo inclusivo de meses. Não somar quantidades entre unidades diferentes.
- Na interface: Inteligência de Estoques > Histórico operacional, busca por SKU/categoria, período inicial/final, resumo reconciliado, tabela mensal, livro por mês e tipo, saldos diários e evidências. O indicador visual da ABC foi substituído por texto descritivo para evitar aparência de botão.
- Validação automatizada: 24 testes aprovados, build Vite aprovado. Teste manual: conferir a equação de saldo para uma seleção, alterar período, abrir o mês no livro e filtrar por tipo; verificar que as rupturas não baixam estoque e as saídas posteriores correspondem; consultar saldos diários e evidências; confirmar ABC e fluxo de compras inalterados.

## Fases seguintes, após validação

2. Motor de indicadores e seleção de períodos: ABC por período, cobertura, giro, frequência e evidências para criticidade; regras e unidades documentadas; filtros e gráficos.
3. Central de demandas e Webmail: geração manual e automática, seleção de período/indicadores/prazo/solicitante, distribuição geral/individual/selecionada pelo professor, recebimento e resposta no email simulado.
4. Editor interno: identificação, metodologia, cálculos/tabelas, gráficos, análise e recomendações, rascunho e entrega.
5. Modo aprendizagem versus profissional: visibilidade configurável, cálculo manual, validação e correção, sem alterar o fluxo MRP.
6. Avaliação híbrida: pesos editáveis; sugestão inicial de 50 pontos de validação objetiva e 50 de análise, recomendações e apresentação pelo professor. Persistir e autorizar acesso por turma/membro, com revisão das políticas de segurança e testes.
7. Exportação PDF e histórico de desempenho.
8. Testes integrados e aceite, antes de publicação em produção.

As fases posteriores ainda não foram implementadas. Manter a branch de testes separada, sem alterar os dados de turma.

## Fase 2 — Indicadores por período (implementada e aguardando aceite manual)

- O docente validou a fase 1. ABC e Indicadores compartilham o intervalo inclusivo de meses (1 a 12); o padrão é janeiro a dezembro. O motor `analyzeInventoryPeriod` centraliza resultados e será reutilizado nas futuras demandas e correções.
- Giro físico por SKU = consumo / média dos saldos diários de fechamento. Giro financeiro global = consumo valorizado / média da posição financeira diária. Cobertura, em dias úteis = saldo final / consumo médio diário. Não anualizar o giro do intervalo.
- PQR por requisições distintas por mês: P ≥ 14, Q ≥ 7 e < 14, R < 7. Limites inteiros editáveis (1 ≤ Q < P ≤ 22). Regra didática inicial proposta, não universal; atendimentos parciais não contam como novas requisições.
- Perdas por SKU = perdas em quantidade / (consumo + perdas). Global: mesma relação em valor histórico. Ruptura = requisições atrasadas / requisições distintas. Não arredondar antes de calcular/classificar; sem denominador, resultado não aplicável.
- Interface: Curva ABC por período e nova aba Indicadores (giro e cobertura, frequência PQR, perdas e rupturas), gráficos de oito materiais, busca, categoria, ordenação e filtros PQR. Totais globais independentes dos filtros. Criticidade continua baseada nas evidências do histórico operacional, sem atribuição automática de XYZ/VED nesta fase.
- Referências anuais: R$ 10.758.553,48 de consumo, giro financeiro 39,96, 6.384 requisições, 78 rupturas (1,22%), R$ 6.687,51 de perdas. Em janeiro: MP-001, 1.980 kg consumidos, consumo diário 90 kg, saldo final 945 kg, cobertura 10,50 dias úteis, giro físico 3,20.
- 29 testes automatizados aprovados (inclusive todos os 78 intervalos possíveis e renderização dos três painéis); build Vite aprovado. Validação manual sugerida: selecionar janeiro, conferir MP-001, alternar para ABC e verificar período preservado; mudar PQR para 10/4, restaurar e filtrar; verificar perdas/rupturas e o fluxo de compras. O modo de aprendizagem e o Webmail serão etapas posteriores.

## Fase 3 — Central de demandas e Webmail (implementada, aguardando aceite)

- No painel docente da turma, nova Central de demandas e relatórios, independente das RCs de compras. Composição livre ou geração automática de um cenário entre quatro modelos (priorização, cobertura, perdas/atrasos e fechamento financeiro), editável antes do envio. Solicitação inclui remetente corporativo fictício, assunto, contexto, intervalo de meses, categoria, indicadores e prazo de 1 a 30 dias corridos.
- Distribuição geral aos participantes atuais, individual ou seleção de vários alunos. Cada destinatário recebe uma cópia vinculada por group_id. Nenhuma mensagem externa é enviada; alunos que entram posteriormente não recebem retroativamente.
- Webmail preserva negociação de compras e possui a seção Demandas gerenciais: contador de não lidas, pastas caixa de entrada/pendentes/respondidas, busca, situação (não lida/lida/em atraso/respondida), mensagem com período e análises solicitadas, atalho para inteligência de estoque e uma resposta textual definitiva. Atrasos são registrados, não impedem envio. Rascunho textual em memória durante a sessão; editor persistente e relatório estruturado serão fase 4.
- Em demonstração, uma demanda inicial e opção Simular nova demanda (manual ou automática); dados locais à sessão, não sincronizados.
- Banco: migração aditiva supabase/report_demands.sql, tabela lab_report_demands com RLS, vínculo composto com membro da turma, leitura por titular ou professor dono da turma, envio por professor em turma aberta, alteração limitada à leitura/resposta do próprio destinatário, carimbos do servidor e resposta imutável. Não altera registros de turma existentes. Poll de cinco segundos independente do fluxo de compras.
- Validação: 34 testes locais e build aprovados. No Supabase, teste transacional com rollback confirmou envio docente, acesso segregado, bloqueio de envio discente e alteração de outro destinatário, carimbos de leitura/resposta, resposta imutável e leitura docente. Aviso de acesso anônimo autenticado esperado para alunos; proteção de senhas vazadas é aviso preexistente, não alterado.
- Aceite manual: abrir demonstração, acessar Webmail > Demandas gerenciais, abrir e responder mensagem, testar geração e composição. Em turma de teste, professor envia a todos e depois a um aluno; testar com duas sessões discentes, verificar isolamento, resposta e acompanhamento docente.
