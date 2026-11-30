# Acervo PRF TÁTICO — mapa do que existe

Visão única dos catálogos de conteúdo do repositório. Cada catálogo tem uma regra de direitos diferente; não misturar.

| Catálogo                                       | Arquivo                                     | Direitos                                  | Pode hospedar o arquivo?                                 |
| ---------------------------------------------- | ------------------------------------------- | ----------------------------------------- | -------------------------------------------------------- |
| Provas, gabaritos e editais históricos         | `data/catalog/prf-historical-sources.json`  | `reference_only`                          | Não. Só metadados e link oficial até revisão de direitos |
| Legislação de referência                       | `data/catalog/legislation-sources.json`     | Ato oficial (Lei 9.610/1998, art. 8º, IV) | Sim, com fonte e data de coleta                          |
| Blueprint da prova 2021 (itens por disciplina) | `data/catalog/prf-2021-exam-blueprint.json` | CC BY 4.0 (Escuta Policial)               | Sim, com atribuição visível                              |
| Dados abertos do concurso                      | `data/open-data/escuta-policial/*.csv`      | CC BY 4.0 (Escuta Policial)               | Sim, com atribuição visível                              |

## Números atuais

- 5 edições de prova de ingresso mapeadas: 2002, 2003, 2013, 2018/2019 e 2021.
- 19 documentos importáveis (2013, 2018/2019, 2021) + 14 pendentes (2002, 2003).
- 23 normas federais com link oficial do Planalto.
- Prova 2021 mapeada item a item: 120 itens em 14 disciplinas.

## Tela Biblioteca (`/biblioteca`)

Já disponível para o aluno autenticado. Lê os catálogos estáticos via `src/lib/library-catalog.ts`, sem depender do Supabase: provas e editais com link oficial, raio-X da prova 2021, legislação com busca e filtro, e dados do concurso com atribuição.

## Como cada peça vira funcionalidade

1. **Biblioteca documental**: a Central Editorial importa o manifesto histórico (`import_exam_source_registry`). Só entram as edições de `competitions`.
2. **Simulado no formato real**: o blueprint diz quantos itens de cada disciplina e em que posição. O motor de simulados (Fase 3) pode montar uma prova 2021-like com questões autorais da plataforma, na mesma proporção.
3. **Leitor de legislação**: o texto legal pode ser armazenado e exibido; vincular artigos a itens do edital depois de conferir o conteúdo programático.
4. **Painel de metas**: notas de corte e acertos necessários (2021) dão referência para a meta do aluno. Exibir como dado compilado, com atribuição.

## Questões: de onde vão vir

O banco de questões tem três fontes possíveis, em ordem de segurança jurídica:

1. **Questões autorais da plataforma** (`platform_authored`): escritas e revisadas pela equipe. Caminho principal.
2. **Questões assistidas por IA** (`ai_generated`): sempre rotuladas, em rascunho, com revisão humana antes de publicar.
3. **Questões oficiais Cebraspe** (`official`): só depois de definir a base legal de uso. Até lá, o aluno resolve a prova oficial pelo link do Cebraspe e a plataforma registra respostas e corrige pelo gabarito versionado.

## Verificação

- `bun run test`: valida estrutura, colisões, direitos e cobertura dos 120 itens.
- `bun run catalog:check-links`: testa se todas as URLs ainda respondem. Rodar em máquina com internet aberta antes de publicar qualquer link ao aluno.

## Próximos passos

1. Rodar `catalog:check-links` e corrigir links quebrados.
2. Confirmar as datas de aplicação de 2002 e 2003 e mover essas edições para `competitions`.
3. Localizar o Edital nº 1 de 2018 e os gabaritos preliminares de 2021 no portal do Cebraspe (aberto no navegador).
4. Conferir o conteúdo programático do Edital nº 1/2021 e fechar o vínculo norma → disciplina → item do edital.
5. Definir a política jurídica para questões oficiais.
