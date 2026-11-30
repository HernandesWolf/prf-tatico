# Catálogo institucional de questões

**Status:** fundação de catálogo integrada; endurecimento editorial em revisão.  
**Escopo inicial:** PRF, com modelo preparado para múltiplos concursos e editais.

## Regra de produto

O catálogo é mantido pela plataforma. O candidato consome questões, resolve, favorita e registra sua evolução. O candidato não precisa nem deve cadastrar questões para abastecer o banco institucional.

Questões pessoais legadas permanecem privadas. Elas não são promovidas automaticamente ao catálogo.

## Modelo atualmente implementado

A primeira etapa reutiliza `public.practice_questions` para evitar quebrar as relações existentes de tentativas, favoritos, caderno de erros e flashcards. O carregamento inicial do candidato omite `correct_index` e `explanation`; as permissões SQL também revogam a leitura direta dessas colunas. O servidor só as entrega por RPC depois de confirmar uma tentativa persistida do próprio aluno. A distinção é feita por metadados:

- `user_id`: preenchido para questão privada do aluno; nulo para registro institucional.
- `origin_type`: `official`, `adapted`, `platform_authored`, `ai_generated` ou `student_private`.
- `editorial_status`: `private`, `draft`, `in_review`, `published`, `rejected` ou `retired`.
- `created_by`, `reviewed_by`, `reviewed_at`: autoria e revisão.
- `source`, `source_url`: proveniência.
- `rights`, `rights_evidence`, `license_name`: situação e evidência de direitos.
- `answer_key_version`: marcador inicial da versão do gabarito.

**Importante:** `answer_key_version` ainda não é um histórico completo de versões. O histórico de gabaritos, retificações e anulações precisa de uma estrutura própria antes de oferecer provas históricas completas.

## Acesso e segurança

- Usuário autenticado lê questões institucionais publicadas e suas próprias questões privadas.
- Usuário comum não cadastra, edita, publica ou exclui itens do catálogo institucional.
- Admin/moderator pode inserir rascunhos.
- A migration de hardening restringe update/delete editorial a linhas institucionais (`user_id IS NULL`).
- A publicação exige revisor, data de revisão, fonte e evidência de direitos; conteúdo licenciado também exige identificação da licença.
- Tentativas, favoritos, caderno de erros e flashcards continuam vinculados ao usuário.
- Flashcards pessoais podem referenciar questões institucionais publicadas.
- Não expor chaves de serviço no cliente. RLS é a fronteira de autorização do banco.

## Migrations

- `0005_platform_owned_question_catalog.sql`: fundação do catálogo. É uma migration integrada e deve ser tratada como imutável.
- `0006_catalog_editorial_hardening.sql`: hardening das políticas e requisitos de publicação. Só considerar concluída após revisão, aplicação em banco de teste e validação de RLS.
- `0007_editorial_catalog_read.sql`: leitura de rascunhos e itens não publicados restrita à equipe editorial.
- `0008_protect_question_answer_keys.sql`: remove leitura direta das colunas de gabarito pelo candidato e cria RPCs protegidas para fila editorial e revelação pós-tentativa.

Aplicar as migrations em ordem. A 0005, integrada inicialmente, não deve ser usada isoladamente para habilitar a operação editorial: aplicar também a 0006 para endurecer as políticas, a 0007 para a fila de revisão e a 0008 para proteger gabaritos no banco.

Nunca editar uma migration já aplicada. Correções posteriores devem ser novas migrations incrementais.

## Fluxo editorial alvo

1. Ingestão de prova/documento ou criação de questão autoral/assistida por IA.
2. Registro de concurso, edital, banca, ano, prova, disciplina e tópico.
3. Registro da fonte original e situação de direitos.
4. Normalização e validação estrutural (alternativas, gabarito, formato, duplicidade).
5. Revisão pedagógica e jurídica/editorial quando necessária.
6. Publicação somente após revisão e evidência de redistribuição permitida.
7. Retirada ou correção com trilha de auditoria quando houver erro, retificação ou anulação.

A criação de registros em rascunho está protegida por papel editorial. A Central Editorial só aparece para admin/moderator e a rota também valida o papel antes de carregar a fila. A interface administrativa para executar o ciclo completo ainda precisa ser construída.

## Direitos autorais e fontes oficiais

A existência de um PDF em um site público não significa automaticamente que a plataforma pode republicar seu conteúdo. Para cada documento/questão:

- armazenar URL e metadados de origem;
- registrar licença ou fundamento de uso;
- não copiar/republicar conteúdo sem permissão ou base legal validada;
- quando a redistribuição não estiver autorizada, disponibilizar referência e link à fonte oficial, em vez de hospedar cópia;
- identificar questões autorais e geradas por IA de forma explícita;
- nunca rotular questão gerada por IA como questão oficial.

## Lacunas conhecidas

- Não existe ainda painel editorial completo.
- Não há pipeline de ingestão/OCR.
- Não há acervo histórico importado/publicado.
- Não há entidade de prova/documento ligada a questões nem versão histórica completa de gabarito.
- O carregamento de questões ainda precisa de paginação e filtros no servidor; paginação apenas no cliente não escala.
- A suíte atual não substitui testes de integração de RLS e RPC em Supabase.

## Critério para considerar o catálogo pronto

Um catálogo só pode ser anunciado como disponível quando houver conteúdo real publicado com proveniência e direitos verificados, busca/paginação, correção confiável e testes cobrindo aluno, moderador e administrador. A estrutura de banco, sozinha, não constitui um banco de questões utilizável.
