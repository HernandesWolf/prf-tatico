# Provas históricas, documentos e histórico de gabaritos

**Status (2026-12-02):** migrations 0009–0015 estão versionadas no repositório e a sequência foi validada em PostgreSQL 16 descartável via GitHub Actions. Isso não comprova aplicação no projeto Supabase de produção. A importação do manifesto registra metadados; não baixa nem hospeda PDFs.

## Objetivo

Separar quatro entidades: concurso/prova; documento-fonte; questão normalizada; e versão oficial do gabarito. A relação entre documento e questão usa número do item e página, sem duplicar o enunciado para cada PDF ou caderno.

## Estruturas

- `exam_sessions`: concurso, banca, ano, fase, edital e caderno/sessão.
- `exam_documents`: URL de origem, tipo documental, versão, checksum SHA-256, formato, direitos, licença, estado editorial e eventual caminho de armazenamento.
- `exam_document_questions`: associação da questão normalizada ao item do caderno.
- `answer_key_versions`: versões preliminares, definitivas, retificadas e anuladas; somente uma versão atual por sessão e caderno.
- `answer_key_items`: valor oficial por número de questão, situação do item, associação opcional à questão e fundamentação.

## Regras de direitos e publicação

- URL pública não equivale a autorização para republicar PDF ou texto.
- `reference_only` permite registrar a referência e apontar para a fonte, sem hospedar cópia.
- `licensed` exige nome da licença e evidência não vazia.
- `permission_pending` e `restricted` não podem ter arquivo armazenado pela plataforma.
- O checksum identifica o arquivo e permite detectar substituições; não concede direito de redistribuição.
- Provas e documentos só podem ser publicados após revisão registrada.
- Questões oficiais, adaptadas, autorais e geradas por IA continuam identificadas separadamente.

## Segurança

- Alunos autenticados podem consultar metadados de provas publicadas e documentos de estudo publicados que não sejam gabaritos.
- A associação pública documento/questão só aparece quando o documento, a prova e a questão estão publicados.
- Gabaritos versionados e seus itens são restritos à equipe editorial por RLS.
- A leitura do gabarito pelo candidato deverá ocorrer por RPC própria, após tentativa persistida e validada, sem SELECT direto nas tabelas de gabarito.
- Versões e itens de gabarito revisados são imutáveis; retificações devem gerar nova versão.
- Escrita editorial exige papel admin/moderator; a UI não é a fronteira de segurança.

## Migrations

- `0009_exam_documents_answer_key_history.sql`: estrutura documental e versões de gabarito.
- `0010_exam_catalog_security_hardening.sql`: valida URL/direitos, exige revisão antes da publicação, corrige visibilidade da associação questão/prova e protege a imutabilidade do histórico.
- O diário Drizzle mantém timestamps estritamente crescentes. A ordem antiga de 0006–0008 era incompatível com o timestamp da 0005 e foi corrigida antes de considerar a sequência aplicável.

## Integração ainda necessária

A migration 0010 endurece o modelo documental, mas **não altera ainda** a correção que lê `practice_questions.correct_index`. Antes de importar e publicar provas históricas, a próxima etapa deve:

1. criar função única para resolver a resposta vigente a partir do gabarito atual associado ao caderno;
2. fazer submissão, correção, flashcards e caderno de erros usarem a mesma versão;
3. preservar o gabarito anterior ao retificar ou anular um item;
4. testar RLS e RPC com aluno, moderador e administrador;
5. implementar ingestão por metadados/checksum/OCR, com revisão humana e sem republicação não autorizada.

## Plano inicial PRF

Começar por 2013, 2018 e 2021. Para cada ano, registrar edital e retificações; prova/caderno e variações; gabarito preliminar e definitivo; recursos, retificações e anulações; fonte oficial, data de coleta, checksum e situação de direitos.

Nenhum desses anos deve ser anunciado como acervo disponível até haver documentos catalogados, questões revisadas, gabaritos conferidos e permissões de uso verificadas.


## Integração do gabarito à correção (migration 0011)

- `answer_key_items.correct_index` guarda o índice normalizado da alternativa correta; `answer_value` preserva a representação oficial (por exemplo, C/E) e `explanation` preserva a fundamentação editorial.
- `question_attempts.answer_key_version_id` registra a versão vigente usada em cada tentativa. Uma retificação posterior não reescreve a correção histórica da tentativa anterior.
- A submissão localiza o item pelo vínculo exato questão → caderno → sessão → versão vigente do gabarito. Mais de uma versão, mais de um item ou versão vigente sem item correspondente são erros editoriais explícitos; o sistema não escolhe uma arbitrariamente nem recorre ao gabarito antigo nesses casos.
- Questões sem vínculo a gabarito histórico continuam usando `practice_questions.correct_index`, mantendo compatibilidade com questões autorais e pessoais.
- Questões anuladas no gabarito oficial são bloqueadas para pontuação comum; precisam ser retiradas do catálogo de resolução ou receber tratamento específico antes de aparecerem em simulados.
- O gabarito revelado após a tentativa é lido da mesma versão registrada na tentativa, não da versão atual, preservando consistência após retificações.
- Esta migration ainda precisa de execução em PostgreSQL/Supabase de teste e testes de integração com duas versões sucessivas de gabarito. Não foi aplicada a nenhum ambiente.


## Importação editorial do manifesto de fontes (migration 0012)

- A Central Editorial oferece a ação **Importar fontes oficiais**.
- A ação chama `import_exam_source_registry(jsonb)`, protegida por `SECURITY DEFINER` e verificação de papel `admin`/`moderator` no banco.
- A importação cria sessões em rascunho e documentos com estado `registered`; não publica sessões nem documentos.
- Documentos `discursive_*` são separados em sessão de prova discursiva; os demais ficam na sessão objetiva. Cadernos de Inglês e Espanhol continuam separados por `booklet_code`.
- O importador aceita apenas documentos `reference_only`, exige evidência de direitos e `storageAllowed: false`. Não baixa, hospeda ou republica arquivos.
- A operação é idempotente: conflitos com metadados idênticos são contabilizados como existentes; conflitos com metadados divergentes abortam a transação em vez de sobrescrever revisão editorial.
- A UI informa quantas sessões/documentos foram criados e quantos documentos já existiam. A migration 0012 precisa ser aplicada antes de usar a ação.


## Folha de respostas e workbench editorial (migrations 0013–0015)

- `0013_exam_answer_sheets.sql` registra tentativas por aluno e corrige C/E no servidor usando a versão revisada vigente do gabarito.
- `0014_exam_sheet_read_models.sql` acrescenta os modelos de leitura usados pela interface da Folha de Respostas sem reescrever a migration 0013.
- `0015_exam_answer_key_editorial_workbench.sql` oferece RPCs protegidas para listar sessões/documentos/versões editoriais e consultar os itens de uma versão. As RPCs exigem papel admin ou moderator no banco.
- A Central Editorial permite transcrever um gabarito como rascunho, conferir os itens e publicar após revisão humana. Publicar uma versão torna-a vigente para novas tentativas; tentativas anteriores preservam a versão usada.
- O workflow PostgreSQL 16 aplica todas as migrations em banco descartável e executa os testes SQL 0013, 0014 e 0015. Essa validação não substitui a aplicação controlada em staging/produção nem confirma o estado do Supabase remoto.
