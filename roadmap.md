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

## Próxima entrega vertical prioritária

Entregar uma disciplina completa para o candidato: conteúdo didático, legislação e fontes, documentos de apoio, questões oficiais ou autorais corretamente identificadas, gabaritos conferidos, comentários, resolução, histórico, caderno de erros e revisão. A quantidade será determinada pelo acervo efetivamente validado, nunca por números inventados.
