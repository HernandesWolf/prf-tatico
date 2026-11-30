# Inventário oficial de fontes históricas PRF

Este inventário é uma lista de descoberta e proveniência para o pipeline editorial. Ele **não é um acervo de PDFs hospedados** e não declara direitos de redistribuição.

## Situação confirmada em 29/11/2026

| Edição        | Prova aplicada | Caderno oficial                       | Gabarito definitivo                    | Situação                                               |
| ------------- | -------------- | ------------------------------------- | -------------------------------------- | ------------------------------------------------------ |
| PRF 2013      | 11/08/2013     | Tipo I localizado                     | Tipo I localizado                      | Fonte oficial confirmada                               |
| PRF 2018/2019 | 03/02/2019     | Matriz 440 localizada                 | Matriz 440 localizada                  | Fonte oficial confirmada; separar do Curso de Formação |
| PRF 2021      | 09/05/2021     | Comum + Inglês + Espanhol localizados | Três gabaritos definitivos localizados | Fonte oficial confirmada                               |

## Ampliação em 30/11/2026

| Edição        | Situação no manifesto                      | O que entrou                                                                                   |
| ------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| PRF 2002      | `pendingCompetitions` (fora do importador) | Edital de abertura, cadernos ALFA/BETA/GAMA/DELTA, gabarito preliminar e definitivo            |
| PRF 2003      | `pendingCompetitions` (fora do importador) | Edital nº 1, retificação nº 2, cadernos Verde/Laranja/Branca, gabarito preliminar e definitivo |
| PRF 2013      | importável                                 | + Edital nº 1, retificações nº 2 e nº 5, justificativas de alteração de gabarito               |
| PRF 2018/2019 | importável                                 | + Edital nº 2 (retificação)                                                                    |
| PRF 2021      | importável                                 | + Edital nº 5 (reabertura)                                                                     |

- 2002 e 2003 ficam em `pendingCompetitions` porque a data de aplicação ainda não foi confirmada e o importador exige `applicationDate`. Também usam um único arquivo de gabarito para todos os tipos de caderno (`ALL_TYPES`), que precisa ser separado na revisão editorial.
- A edição de 2003 era de nível intermediário; sinalizar ao aluno como edição histórica de outro perfil de cargo.
- `verificationStatus = official_portal_listing_verified`: o arquivo aparece na listagem do portal oficial do Cebraspe. `official_cdn_search_index_only`: a URL oficial foi encontrada por busca, mas o portal (dinâmico) não pôde ser lido.
- Lacunas conhecidas de cada edição ficam em `knownGaps` dentro do manifesto.
- Não são catalogados: listas de resultado/convocação/isenção (dados pessoais de candidatos) e provas do Curso de Formação (sessão distinta).
- PRF 2009 (FUNRIO) e PRF Administrativo 2014 (FUNCAB): sem host oficial ativo identificado.

## Regras de ingestão

1. Usar primeiro o portal/CDN oficial do Cebraspe.
2. Registrar cada caderno e gabarito como documento independente, com o mesmo código de caderno.
3. No PRF 2021, uma prova individual usa o caderno comum (itens 9–120) e apenas uma opção de idioma (itens 1–8). Inglês e Espanhol não podem ser somados.
4. Separar prova de ingresso e provas do Curso de Formação em sessões distintas.
5. Registrar gabarito preliminar, definitivo e retificações como versões distintas; nunca sobrescrever o histórico.
6. Registrar X/anulada como estado do item, não como resposta C/E.
7. A existência de URL pública não autoriza copiar ou hospedar o arquivo. O manifesto marca as fontes como `reference_only`, registra a evidência de que a autorização de redistribuição não foi confirmada e bloqueia armazenamento até revisão de direitos.
8. Não gerar questões a partir de OCR sem revisão humana, conferência do gabarito e classificação por edital/disciplina/tópico.

## Fontes oficiais

### PRF 2013

- Portal: https://cdn.cebraspe.org.br/concursos/DPRF_13/
- Caderno Tipo I: https://cdn.cebraspe.org.br/concursos/DPRF_13/arquivos/DPRF13_001_01.pdf
- Gabarito definitivo Tipo I: https://cdn.cebraspe.org.br/concursos/DPRF_13/arquivos/Gab_definitivo_DPRF13_001_01.PDF

### PRF 2018/2019

- Portal: https://www.cebraspe.org.br/concursos/prf_18
- Caderno objetivo Matriz 440: https://cdn.cebraspe.org.br/concursos/prf_18/arquivos/440_PRF_001_00_PAG_9.PDF
- Gabarito definitivo Matriz 440: https://cdn.cebraspe.org.br/concursos/prf_18/arquivos/GAB_DEFINITIVO_MATRIZ_440_PRF_001_00_PAG_9.PDF
- Os dois arquivos foram identificados no CDN oficial. Não usar cadernos do Curso de Formação como substitutos.

### PRF 2021

- A prova discursiva está classificada como `question_booklet`; o padrão definitivo de resposta está classificado como `answer_key_final`, com códigos de caderno distintos da prova objetiva.
- Portal: https://www.cebraspe.org.br/concursos/prf_21
- Edital de abertura: https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/ED_1_PRF_2021_ABERTURA.PDF
- Caderno comum (9–120): https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/578_PRF_001_01.PDF
- Gabarito definitivo comum: https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/GAB_DEFINITIVO_578_PRF_001_01.PDF
- Caderno Inglês (1–8): https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/578_PRF_ING_01.PDF
- Gabarito definitivo Inglês: https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/GAB_DEFINITIVO_578_PRF_ING_01.PDF
- Caderno Espanhol (1–8): https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/578_PRF_ESP_02.PDF
- Gabarito definitivo Espanhol: https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/GAB_DEFINITIVO_578_PRF_ESP_02.PDF
- Prova discursiva: https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/PRF_21_PROVA_DISCURSIVA.PDF
- Padrão definitivo discursiva: https://cdn.cebraspe.org.br/concursos/PRF_21/arquivos/PRF_21_PADRAO_DE_RESPOSTA_DEFINITIVO.PDF

## Próxima etapa de ingestão

1. Confirmar o caderno principal de 2018/2019 no portal oficial.
2. Registrar os metadados das três sessões (2013, 2018/2019 e 2021).
3. Coletar apenas referências e metadados permitidos; calcular SHA-256 apenas quando houver autorização para obter o arquivo.
4. Fazer OCR em ambiente controlado quando os direitos permitirem.
5. Revisar manualmente enunciado, alternativas/itens, numeração, idioma, caderno e gabarito definitivo.
6. Vincular cada item ao edital histórico e ao tópico pedagógico.
7. Só então publicar as questões que tenham base legal de uso documentada.
