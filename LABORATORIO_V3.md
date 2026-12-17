# NutriVita ERP — versão de laboratório (V3)

A versão de laboratório preserva os sete módulos React. O modo demonstração não usa o banco e continua disponível na tela inicial; o HTML standalone original também permanece no repositório.

## Configuração
1. Crie um projeto Supabase dedicado e execute `supabase/laboratorio.sql` **uma única vez**. No projeto NutriVita ERP criado para a V3, a migração já foi aplicada.
2. Cadastre o e-mail do docente na tabela privada `nutrivita_private.teacher_emails` (minúsculas, via SQL Editor).
3. No Supabase, habilite **Authentication > Sign In / Providers > Allow anonymous sign-ins** para o aluno entrar por nome e código. Mantenha a confirmação de e-mail ativada para professores. Em URL Configuration, configure Site URL e Redirect URLs com o domínio de produção e os ambientes autorizados. Revise CAPTCHA, limites de login por IP e políticas de retenção antes de usar com turmas reais; 30 alunos no mesmo IP podem atingir o limite padrão.
4. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (chave publicável, nunca service role) na Vercel. .env.example documenta as variáveis para desenvolvimento.
5. O professor entra usando o e-mail autorizado, cria sua senha no primeiro acesso e confirma o e-mail. Cria uma turma, copia o código e o distribui aos alunos. Alunos entram com apelido/nome e código; cada navegador mantém sua sessão anônima. Em laboratório compartilhado, limpe a sessão/dados do navegador entre usuários. Uma conta anônima não é recuperável após limpar o armazenamento ou trocar de dispositivo.
6. Abra o painel para disparar RCs, avançar o trânsito, ajustar o USD/EUR, acompanhar estados e registrar notas/observações; exporte CSV quando necessário. O automático inbound (35 s) depende do painel docente permanecer aberto. O Cacau Global tem os preços em BRL convertidos proporcionalmente ao USD simulado (referência 5,10); EUR aparece como cotação informativa, pois não há catálogo europeu.

## Dados e segurança
- Turmas, participantes e avaliações estão em tabelas separadas com RLS. Apenas o responsável da turma lê todos os registros e altera os comandos compartilhados.
- Alunos recebem as demandas e os marcos da turma via Supabase Realtime, com consulta de recuperação a cada cinco segundos. Seu snapshot é salvo a cada 2,5 s quando há mudanças e a cada 20 s para atividade recente.
- O progresso é um indicador formativo produzido pelo simulador no cliente, não uma avaliação de alta segurança. Notas docentes ficam separadas. Encerrar uma turma impede novas alterações de estudantes.
- Evite coletar nomes completos quando apelidos identificáveis pelo professor bastarem. Defina política de retenção, teste o acesso de cada papel e limites de rede antes de aplicar a atividade.
- A branch V3 é um ambiente de teste: não substituir o deploy de produção antes de validar o fluxo professor + dois alunos em navegadores separados.

## Desenvolvimento
`npm ci`, copie .env.example para .env.local e configure as variáveis, então `npm run dev`; `npm run build` compila o projeto.
