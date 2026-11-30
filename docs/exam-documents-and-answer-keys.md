# Provas históricas, documentos e histórico de gabaritos

**Status:** modelo de dados proposto nas migrations 0009 e 0010; ainda não aplicado ao Supabase e sem documentos importados.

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
