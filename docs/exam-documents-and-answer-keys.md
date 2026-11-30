# Provas históricas, documentos e histórico de gabaritos

**Status:** modelo de dados proposto na migration 0009; ainda não aplicado ao Supabase e sem documentos importados.

## Objetivo

Separar quatro coisas que não devem ser confundidas:

1. **Concurso/prova:** edição, ano, banca, fase, caderno e edital.
2. **Documento-fonte:** caderno de questões, gabarito preliminar, definitivo, retificado, edital ou comunicado.
3. **Questão normalizada:** registro pedagógico reutilizável no catálogo, com origem e direitos próprios.
4. **Versão do gabarito:** resposta oficial publicada em determinado momento, preservando versões anteriores e anulações.

A relação entre documento e questão é feita por número do item e página, sem duplicar o enunciado para cada PDF ou caderno.

## Estruturas introduzidas

- `exam_sessions`: identifica concurso, banca, ano, fase, edital e caderno/sessão.
- `exam_documents`: registra URL de origem, tipo documental, versão, checksum SHA-256, formato, direitos, licença, estado editorial e eventual caminho de armazenamento.
- `exam_document_questions`: associa a questão normalizada ao item do caderno.
- `answer_key_versions`: preserva gabaritos preliminares, definitivos, retificados e anulados; somente uma versão pode ser marcada como atual por sessão e caderno.
- `answer_key_items`: registra o valor oficial por número de questão, a situação do item (respondido, anulado ou não aplicável), associação opcional à questão normalizada e fundamentação.

## Regras de direitos e publicação

- URL pública não equivale a autorização para republicar o PDF ou o texto.
- `reference_only` permite registrar a referência e apontar para a fonte, sem hospedar cópia.
- `licensed` exige nome da licença e evidência registrada.
- `permission_pending` e `restricted` não podem ter arquivo armazenado pela plataforma.
- O checksum identifica o arquivo recebido e permite detectar substituições; não concede direito de redistribuição.
- Questões oficiais, adaptadas, autorais e geradas por IA continuam identificadas separadamente no catálogo.

## Segurança

- Alunos autenticados podem consultar metadados de provas publicadas e documentos de estudo publicados que não sejam gabaritos.
- Gabaritos versionados e seus itens são restritos à equipe editorial por RLS.
- A leitura do gabarito pelo candidato deverá ocorrer por RPC própria, após tentativa persistida e validada, sem conceder SELECT direto nas tabelas de gabarito.
- Escrita editorial exige papel admin/moderator; a UI não é a fronteira de segurança.

## Integração ainda necessária

A migration 0009 cria o histórico documental, mas **não altera ainda** o mecanismo de correção que lê `practice_questions.correct_index`. Antes de importar e publicar provas históricas, a próxima etapa deve:

1. criar uma função única para resolver a resposta vigente a partir do gabarito atual associado ao caderno;
2. fazer submissão, correção, flashcards e caderno de erros usarem a mesma versão de resposta;
3. preservar o gabarito anterior ao retificar ou anular um item;
4. impedir publicação de versão sem fonte e revisão registradas;
5. testar RLS e RPC com aluno, moderador e administrador;
6. implementar ingestão por metadados/checksum/OCR, com revisão humana e sem republicação não autorizada.

## Plano inicial de catalogação PRF

Começar por 2013, 2018 e 2021. Para cada ano, registrar separadamente:
- edital e retificações;
- prova/caderno e variações de tipo;
- gabarito preliminar;
- gabarito definitivo;
- recursos, retificações e anulações;
- fonte oficial, data de coleta, checksum e situação de direitos.

Nenhum desses anos deve ser anunciado como acervo disponível até haver documentos catalogados, questões revisadas, gabaritos conferidos e permissões de uso verificadas.
