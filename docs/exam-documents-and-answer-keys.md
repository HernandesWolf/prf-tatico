# Provas históricas, documentos e histórico de gabaritos

**Status:** modelo proposto na migration 0009; ainda não aplicado ao Supabase e sem documentos importados.

## Objetivo

Separar quatro entidades: concurso/prova; documento-fonte; questão normalizada; e versão oficial do gabarito. A relação entre documento e questão usa número do item e página, sem duplicar o enunciado para cada PDF ou caderno.

## Estruturas

- `exam_sessions`: concurso, banca, ano, fase, edital e caderno/sessão.
- `exam_documents`: URL de origem, tipo documental, versão, checksum SHA-256, formato, direitos, licença, estado editorial e eventual caminho de armazenamento.
- `exam_document_questions`: associação da questão normalizada ao item do caderno.
- `answer_key_versions`: versões preliminares, definitivas, retificadas e anuladas; somente uma versão atual por sessão/caderno.
- `answer_key_items`: valor oficial por número de questão, situação do item, associação opcional à questão e fundamentação.

## Direitos e publicação

- URL pública não equivale a autorização para republicar PDF ou texto.
- `reference_only` permite registrar a referência e apontar para a fonte, sem hospedar cópia.
- `licensed` exige nome da licença e evidência.
- `permission_pending` e `restricted` não podem ter arquivo armazenado pela plataforma.
- O checksum identifica o arquivo e permite detectar substituições; não concede direito de redistribuição.
- Questões oficiais, adaptadas, autorais e geradas por IA continuam identificadas separadamente.

## Segurança

- Alunos autenticados podem consultar metadados de provas publicadas e documentos de estudo publicados que não sejam gabaritos.
- Gabaritos versionados e seus itens são restritos à equipe editorial por RLS.
- A leitura do gabarito pelo candidato deverá ocorrer por RPC própria, após tentativa persistida e validada, sem SELECT direto nas tabelas de gabarito.
- Escrita editorial exige papel admin/moderator; a UI não é a fronteira de segurança.

## Integração ainda necessária

A migration 0009 cria o histórico documental, mas **não altera ainda** a correção que lê `practice_questions.correct_index`. Antes de importar e publicar provas históricas, a próxima etapa deve:

1. criar função única para resolver a resposta vigente a partir do gabarito atual associado ao caderno;
2. fazer submissão, correção, flashcards e caderno de erros usarem a mesma versão;
3. preservar o gabarito anterior ao retificar ou anular um item;
4. impedir publicação de versão sem fonte e revisão registradas;
5. testar RLS e RPC com aluno, moderador e administrador;
6. implementar ingestão por metadados/checksum/OCR, com revisão humana e sem republicação não autorizada.

## Plano inicial PRF

Começar por 2013, 2018 e 2021. Para cada ano, registrar edital e retificações; prova/caderno e variações; gabarito preliminar e definitivo; recursos, retificações e anulações; fonte oficial, data de coleta, checksum e situação de direitos.

Nenhum desses anos deve ser anunciado como acervo disponível até haver documentos catalogados, questões revisadas, gabaritos conferidos e permissões de uso verificadas.
