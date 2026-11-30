# PRF TÁTICO — Roadmap de Produto e Execução

> O produto é uma plataforma de preparação: a plataforma fornece e mantém o conteúdo; o candidato estuda, pratica e acompanha sua evolução. Este roadmap distingue fundação existente de entregas pedagógicas ainda necessárias.

## Princípios de produto

- O aluno não deve precisar cadastrar questões para ter material de estudo.
- O acervo principal é mantido pela plataforma: editais, documentos, provas históricas, questões oficiais quando permitido e questões autorais.
- Questões particulares, anotações e registros pessoais são recursos complementares, nunca o núcleo do banco de questões.
- Questões geradas por IA devem ser identificadas, validadas e submetidas ao fluxo editorial antes de serem tratadas como conteúdo publicado.
- Provas e questões precisam de origem, direitos de uso, gabarito versionado e histórico de revisão.
- O PRF 2027 é o primeiro foco; o modelo deve permitir outros concursos, bancas, cargos e editais.
- Não publicar conteúdo, gabaritos ou estatísticas sem evidência verificável.

## Fundação existente — Fase 1

- [x] Identidade visual própria e estrutura de navegação.
- [x] Autenticação e área autenticada.
- [x] Onboarding e seleção de ciclo/edital.
- [x] Catálogo inicial de referências de edital e matriz verticalizada.
- [x] Progresso individual por item do edital.
- [x] Painel com indicadores e registro de sessões de estudo.
- [x] Perfil, preferências e fluxos de privacidade implementados no código.
- [ ] Independência operacional completa do ambiente Lovable: projeto Supabase próprio, autenticação, storage e deploy externo validados.

## Fase 2 — Central de Estudos e acervo da plataforma

### Biblioteca de conteúdo

- [ ] Catálogo de concursos, cargos, bancas, editais, disciplinas, assuntos e subassuntos com taxonomia versionada.
- [ ] Biblioteca de materiais didáticos próprios, organizada por disciplina e vinculada ao edital.
- [ ] Legislação e normas com fonte, vigência, versão, atualização e histórico.
- [ ] Biblioteca documental com editais, retificações, provas, gabaritos, comunicados e referências.
- [ ] Leitor de documentos/PDF, busca e vínculo entre documentos, tópicos e questões.
- [ ] Pipeline de ingestão com hash, extração/OCR, classificação, revisão editorial e trilha de auditoria.
- [ ] Controle de direitos e redistribuição: quando não houver permissão, oferecer referência/link à fonte oficial em vez de republicar o arquivo.

### Banco compartilhado de questões

- [ ] Separar definitivamente o catálogo editorial compartilhado dos dados pessoais do candidato.
- [ ] Importar e catalogar questões históricas com origem, prova, ano, banca, disciplina, tópico, identificação original e situação de direitos.
- [ ] Preservar gabaritos preliminares, definitivos, retificações e anulações por versão.
- [ ] Criar questões autorais da plataforma, com revisão pedagógica e editorial.
- [ ] Implementar fluxo de rascunho, revisão, validação, publicação e retirada.
- [ ] Busca e filtros por concurso, edital, banca, ano, disciplina, assunto, dificuldade, origem e status.
- [ ] Comentários pedagógicos, fundamento legal, fonte e explicação dos distratores.
- [ ] Manter resolução, tentativas, favoritos, caderno de erros e histórico como dados individuais do aluno.
- [ ] Paginação, busca eficiente e carregamento incremental; não carregar o acervo inteiro em memória.

### Recursos pedagógicos já iniciados

- [x] Base de resolução de questões próprias do usuário e registro persistente de tentativas.
- [x] Favoritos, caderno de erros e flashcards pessoais.
- [x] Revisão espaçada com FSRS e preferências individuais.
- [ ] Adaptar esses recursos ao catálogo compartilhado da plataforma sem quebrar o isolamento dos dados pessoais.
- [ ] Validar o fluxo completo com questões publicadas e gabaritos verificados.

## Fase 3 — Provas e simulados

- [ ] Resolver provas históricas completas, preservando caderno, tipo/cor, instruções e gabarito correspondente.
- [ ] Motor de simulados por edital, disciplina, assunto, banca, diagnóstico e modo adaptativo.
- [ ] Configurações versionadas de duração, navegação, quantidade e distribuição de itens.
- [ ] Regras de pontuação específicas da prova/edital, incluindo branco, penalidade, anulação e arredondamento.
- [ ] Congelar questões e regras no início de cada tentativa.
- [ ] Autosave, retomada, idempotência e registro de eventos.
- [ ] Relatório de desempenho por disciplina, tópico, tempo, confiança e tipo de erro.
- [ ] Gerar caderno, folha de respostas, gabarito e relatório em PDF com testes de integridade e renderização.

## Fase 4 — Aprendizagem adaptativa

- [ ] Plano de estudo baseado em disponibilidade, edital, prioridade e desempenho.
- [ ] Revisões espaçadas integradas ao conteúdo e às questões do acervo.
- [ ] Diagnóstico de lacunas, retenção, consistência e domínio com amostra e confiança explícitas.
- [ ] Recomendações justificadas e acompanhamento de evolução.
- [ ] Caderno de erros com classificação de causa e ações de recuperação.

## Fase 5 — IA pedagógica e inteligência de banca

- [ ] Geração assistida de questões por edital, tópico, banca, formato e dificuldade.
- [ ] Validação estrutural, de aderência, ambiguidade, duplicidade, fontes e gabarito.
- [ ] Revisão humana conforme risco e política editorial antes da publicação.
- [ ] Mentor contextual com respostas fundamentadas em fontes rastreáveis.
- [ ] Inteligência de banca baseada em provas catalogadas, amostras identificadas e metodologia explícita.
- [ ] Distinguir frequência observada de hipótese; nunca prometer prever questões futuras.
- [ ] Limites de custo, rate limiting, timeout, fallback, logs e avaliação de qualidade.

## Fase 6 — Expansão e operação

- [ ] Suportar novos concursos, cargos, bancas, editais e modelos de prova.
- [ ] Painel administrativo/editorial para catálogo, documentos, questões, gabaritos e revisões.
- [ ] Observabilidade, monitoramento, backups, recuperação e gestão de custos.
- [ ] Acessibilidade, responsividade, PWA/offline quando justificado e testes end-to-end.
- [ ] Processo contínuo de atualização de legislação, editais, questões e materiais.

## Critérios de aceite

Uma tela ou tabela não significa entrega concluída. Cada módulo precisa de fluxo ponta a ponta, persistência real, autorização no servidor, testes das regras críticas, estados de erro/vazio/carregamento, documentação e evidência dos comandos de validação executados.

## Próxima entrega vertical prioritária — PRF 2021

A primeira entrega concreta será uma experiência completa de estudo baseada na prova anterior da PRF, sem confundir o edital de 2021 com um futuro edital de 2027.

Escopo funcional:

1. Catálogo do concurso PRF, cargo, banca CEBRASPE e edital de 2021, com metadados e links para fontes oficiais.
2. Biblioteca dos documentos disponíveis: edital, retificações, cadernos de prova e gabaritos preliminar/definitivo, respeitando direitos de uso e disponibilidade das fontes.
3. Organização da prova por caderno, disciplina e questão, preservando numeração e identificação original.
4. Banco compartilhado de questões com origem, texto, alternativas/itens, disciplina, assunto, situação editorial, referência documental e situação de direitos.
5. Gabaritos versionados, incluindo alterações e anulações; cada correção deve indicar qual versão foi usada.
6. Resolução pelo candidato, com gravação de respostas, tempo, resultado, comentários e fundamento rastreável quando disponível.
7. Integração da questão resolvida com favoritos, caderno de erros, histórico e revisão espaçada.
8. Simulado da prova com instruções, duração, navegação, autosave e regra de pontuação correspondente ao edital.
9. Painel de desempenho por disciplina e tópico, sem apresentar estatísticas sem amostra identificada.

Critérios específicos de aceite:

- O aluno encontra conteúdo publicado pela plataforma sem precisar cadastrar/importar suas próprias questões.
- O conteúdo oficial é identificado como tal; conteúdo autoral e conteúdo assistido por IA são rotulados separadamente.
- Nenhum gabarito ou comentário é publicado sem fonte e revisão.
- Documentos sem permissão de redistribuição são referenciados por link oficial, não copiados para distribuição.
- O catálogo editorial é compartilhado; respostas, tentativas, favoritos e erros permanecem isolados por usuário.
- Há testes para autorização, isolamento de dados, versionamento de gabarito, pontuação, autosave e retomada.
- A entrega é considerada concluída somente após validação ponta a ponta com dados reais e evidências registradas.

## Ordem de execução técnica

1. Auditar o schema, migrations, políticas RLS, funções e componentes já existentes. Reutilizar o que for correto; não criar tabelas duplicadas nem apagar dados/migrations existentes.
2. Desenhar o modelo editorial compartilhado e suas relações com concurso, edital, documento, prova, caderno, questão, assunto e versão de gabarito.
3. Implementar migrations incrementais, índices, constraints, RLS e testes antes de popular o acervo.
4. Construir ingestão/catalogação editorial com rastreabilidade, deduplicação, direitos e revisão humana.
5. Entregar catálogo e biblioteca navegáveis para o aluno, com estados de carregamento, vazio e erro.
6. Integrar resolução, histórico e recursos pessoais ao identificador estável da questão publicada.
7. Implementar prova/simulado e regras de pontuação versionadas.
8. Validar o fluxo completo e documentar as evidências antes de marcar qualquer item como concluído.

## Evidência técnica registrada em 30/11/2026

- [x] Build local de produção executado com sucesso (bun run build).
- [x] Preview local iniciado pelo script existente (bun run preview).
- [x] Requisição HTTP local à rota inicial retornou status 200.
- [ ] Autenticação e persistência ponta a ponta validadas no ambiente local.
- [ ] Integração Supabase de produção, storage e deploy externo validados.

> Build, preview e HTTP 200 comprovam que o artefato pode ser servido localmente; não comprovam que o acervo editorial, provas, questões, autenticação ou todos os fluxos do produto estejam funcionais.
