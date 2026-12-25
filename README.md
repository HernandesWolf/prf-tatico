<p align="center"><a href="https://prf-tatico.vercel.app"><img src="assets/prf-tatico-capa-oficial.svg" alt="PRF TÁTICO — Estude com método. Avance com precisão. Clique para testar a plataforma" width="640" /></a></p>

# PRF TÁTICO

<p align="center">
  <strong>ESTRATÉGIA. CONSISTÊNCIA. EVOLUÇÃO.</strong><br/>
  Uma plataforma inteligente de preparação para concursos públicos, começando pela PRF 2027.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-em%20desenvolvimento-orange?style=for-the-badge" alt="Status: em desenvolvimento"/>
  <a href="https://github.com/HernandesWolf/prf-tatico/actions/workflows/quality.yml"><img src="https://github.com/HernandesWolf/prf-tatico/actions/workflows/quality.yml/badge.svg" alt="CI — Quality"/></a>
  <a href="https://github.com/HernandesWolf/prf-tatico/actions/workflows/database-tests.yml"><img src="https://github.com/HernandesWolf/prf-tatico/actions/workflows/database-tests.yml/badge.svg" alt="CI — Database tests"/></a>
  <img src="https://img.shields.io/badge/primeiro%20foco-PRF%202027-173f35?style=for-the-badge" alt="Primeiro foco: PRF 2027"/>
  <img src="https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react&logoColor=white" alt="React 19"/>
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
</p>

<p align="center">
  <a href="#-visão">Visão</a> ·
  <a href="#-estado-atual">Estado atual</a> ·
  <a href="#-experiência-do-candidato">Experiência</a> ·
  <a href="#-módulos-do-produto">Módulos</a> ·
  <a href="#-tecnologias">Tecnologias</a> ·
  <a href="#-execução-local">Executar</a> ·
  <a href="#-roadmap-de-evolução">Roadmap</a>
</p>

<p align="center">
  <strong>▶ Plataforma ao vivo:</strong> <a href="https://prf-tatico.vercel.app">prf-tatico.vercel.app</a> — crie sua conta e teste. Nesta fase, sem cobrança visível ao usuário.
</p>

---

## 🧭 Visão

O **PRF TÁTICO** é um projeto independente em desenvolvimento para transformar a preparação para concursos em um processo estruturado, mensurável e adaptativo.

O primeiro cenário de aplicação é a preparação para a **Polícia Rodoviária Federal — PRF 2027**. A visão de longo prazo é uma família de plataformas verticais — uma por concurso, sob a mesma marca e o mesmo núcleo — sem precisar recriar o produto a cada novo certame. O PRF TÁTICO é a primeira vertical e a referência de validação.

Mais do que reunir materiais, a plataforma conecta as etapas da preparação: entender o que cai na prova, diagnosticar o candidato, organizar o estudo, treinar com questões e simulados, analisar resultados e orientar a próxima ação.

O público que orienta as decisões de produto é quem tem pouca base de estudo, pouco tempo e pouco dinheiro — muitas vezes estudando num celular simples, com internet fraca, ou num notebook compartilhado. Por isso a regra de experiência é: **a pessoa nunca deve ficar sem saber o que fazer em seguida**. A complexidade (cálculos, prontidão, gráficos) continua existindo por baixo, mas fica atrás de detalhes expansíveis; na frente, linguagem simples, letra grande e um caminho claro — no celular e no notebook, onde tela larga vira respiro, não mais painéis.

> **Princípio central:** cada sessão de estudo deve ter propósito, cada resultado deve gerar evidência e cada recomendação deve ajudar o candidato a tomar uma decisão melhor.

## 📍 Estado atual

_Atualizado em 25/12/2026, a partir do código da branch `main` e da plataforma ao vivo._

### Já implementado

- **Conta e onboarding** — cadastro/login ("Criar conta grátis"), recuperação de senha, perfil e fluxo inicial de configuração em linguagem simples ("Vamos montar seu estudo", incluindo a opção de quem está começando do zero).
- **Página inicial de confiança** — acolhimento ao iniciante ("Nunca estudou para concurso? Pode começar daqui."), explicação de como funciona uma questão comentada e perguntas frequentes em acordeão acessível. Nenhum preço anunciado nesta fase.
- **Navegação curta** — seis destinos principais sempre visíveis (**Início, Matérias, Questões, Simulado, Revisar, Minha conta**), com letra maior e alvos de toque generosos; todo o resto (Seu próximo passo, Meu plano, Biblioteca, Redação, Teste físico (TAF), Caderno de Erros, Cartões de revisão, Como a banca cobra, O que mais cai etc.) continua existindo atrás de **Ver mais**, sem nenhuma rota removida.
- **Início equilibrado** — saudação simples, cartão **"Seu estudo de hoje"** com botão grande **Estudar agora**, três números claros (questões respondidas, dias estudando, revisões esperando), avanço por matéria com barra simples e frase humana, e cartão do próximo simulado sem pressão. Prontidão multidimensional, indicadores e gráficos ficam atrás de **"Ver detalhes do meu avanço"** — continuam lá, só saíram da frente.
- **Matérias da prova** — lista ordenada pelo **peso de cada matéria na prova da PRF 2021** (Legislação de Trânsito primeiro, com 30 questões), cada uma dizendo quantas questões caem na prova, com barra de avanço e frase humana; os assuntos de cada matéria abrem só ao expandir, e métricas/filtros ficam atrás de "Ver detalhes e filtros".
- **Minha conta** — ações destrutivas (apagar histórico, excluir conta) separadas visualmente numa **"Área de cuidado"**; ajustes de revisão rotulados como avançados e fora do caminho principal.
- **Banco de questões** — resolução com histórico, gabarito e explicações. Placar em 25/12/2026: **922 questões publicadas confirmadas**, mais **160 do ciclo de 25/12 publicadas pela automação com execução bem-sucedida** (total esperado de **1.082**, cerca de 15,5% da meta de 7.000). A fábrica produz **4 lotes de 40 por dia**, cada lote passando por conferência na fonte oficial (40/40) e correção cega independente (40/40) antes de entrar; ao chegar à `main`, o lote é publicado automaticamente. Esse número muda a cada novo lote; no ritmo atual, o marco intermediário de **1.400 questões está previsto para 27/12/2026** (previsão de ritmo, não garantia).
- **Simulado completo** — prova de **120 itens** no formato da banca, com **seleção e troca da língua estrangeira** (inglês/espanhol) sem perder o restante da prova.
- **Caderno de erros e revisões** — registro de dificuldades, revisão espaçada (FSRS) e cartões de revisão.
- **O que mais cai** — peso por disciplina a partir da incidência real da PRF 2021; a ordem dos tópicos reflete a presença no banco de questões publicado, **não** frequência histórica em prova (isso está declarado na própria página).
- **Como a banca cobra** — peso por disciplina/bloco, nota de corte, margem de erro e concorrência da PRF 2021, com fonte e amostra (uma prova) explícitas.
- **Biblioteca e provas** — materiais e documentos de referência organizados por disciplina.
- **Redação** — temas de treino autorais (não oficiais), editor com contagem de palavras/linhas, cronômetro, rubrica de autoavaliação e histórico.
- **Teste físico (TAF)** — calculadora de pontuação dos testes físicos a partir da tabela do acervo, por sexo.
- **Seu próximo passo** — recomendações determinísticas e explicáveis a partir dos dados reais do aluno, com o porquê de cada sugestão em linguagem simples. Conversa com IA generativa só é ativada com provedor configurado no servidor; sem isso, nenhuma chamada externa é feita.
- **Impressão/PDF** — imprimir/salvar como PDF pelo navegador em questões, simulado e folha de respostas, com CSS de impressão sem navegação.
- **PWA** — manifest instalável, ícones e service worker de cache do app shell.
- **Páginas institucionais** — termos, privacidade e uso de IA publicados na plataforma.

### Ainda em construção (não é produto completo)

- **Volume do banco de questões:** a meta de completude é de **500+ questões por disciplina** nas 14 disciplinas (**7.000+** no total, com marco intermediário de **1.400**) — hoje o banco está abaixo disso e cresce em lotes revisados, 160 questões por dia. Não trate a plataforma como cursinho completo ainda.
- Estudo offline com sincronização (o PWA atual cobre o app shell, não os dados de estudo).
- PDF gerado no servidor (hoje a impressão é pelo navegador).
- Mentor com IA generativa conversacional, dependente de provedor e guardrails.
- Novas verticais de concurso (a arquitetura é pensada para isso, mas só a vertical PRF existe).
- Comercialização: nenhuma cobrança, paywall ou preço visível nesta fase. A decisão de preço/modelo foi adiada pelo autor para depois do marco de 1.400 questões; qualquer decisão futura será comunicada antes, com valores e condições claros antes de contratar — sem surpresas.

## 🎯 Experiência do candidato

A jornada que orienta o produto é:

1. **Conhecer o ponto de partida** — selecionar concurso e edital, informar disponibilidade e realizar um diagnóstico.
2. **Saber o que fazer agora** — receber prioridades e um plano de estudos compatível com objetivos, tempo e desempenho.
3. **Estudar com contexto** — navegar por disciplinas, assuntos, materiais e referências relacionados ao edital.
4. **Praticar com qualidade** — resolver questões, registrar respostas, tempo, confiança e dificuldades.
5. **Aprender com os erros** — revisar conteúdos, acompanhar recorrências e evoluir nas áreas em desenvolvimento.
6. **Treinar para a prova** — realizar simulados configurados conforme as regras aplicáveis ao edital e à banca.
7. **Medir a evolução** — acompanhar cobertura do edital, retenção, precisão, ritmo e desempenho, com níveis motivadores (Iniciante / Intermediário / Avançado), nunca rótulos que desanimem quem está começando.
8. **Receber orientação** — contar com um mentor contextual que explique prioridades e sugira ações justificadas.

A tela inicial deve responder a quatro perguntas: **o que estudar, por que isso importa, quanto tempo reservar e como avaliar o resultado.** E a navegação inteira segue o princípio de que a pessoa nunca deve ficar sem saber o que fazer em seguida: menu curto, uma ação principal por tela e detalhes técnicos só para quem pedir.

## 🧩 Módulos do produto

| Módulo | Responsabilidade |
|---|---|
| **Início** | Estudo de hoje, botão de ação principal, números claros e avanço por matéria; indicadores e gráficos atrás de detalhes. |
| **Matérias da Prova** | Matérias ordenadas pelo peso na prova, com avanço do aluno; assuntos e tópicos ao expandir. |
| **Meu Plano** | Ciclos, metas, disponibilidade, distribuição de tempo e ajustes de rota. |
| **Biblioteca** | Editais, retificações, provas, gabaritos, legislação e materiais com origem identificada. |
| **Banco de Questões** | Questões oficiais, licenciadas e autorais claramente identificadas, com histórico e explicações. |
| **Simulados** | Provas completas ou personalizadas, com regras configuráveis e correção rastreável. |
| **O Que Mais Cai** | Peso das disciplinas e presença de tópicos, com a base de cálculo declarada na página. |
| **PDFs e Impressão** | Cadernos de questões, folhas de resposta, gabaritos e relatórios em formatos imprimíveis. |
| **Revisão e Caderno de Erros** | Revisões espaçadas, registro de dificuldades e retomada direcionada. |
| **Como a Banca Cobra** | Análises de provas e padrões observados, sempre acompanhados de amostra e nível de confiança. |
| **Seu Próximo Passo** | Recomendações explicáveis e orientação contextual apoiadas nos dados permitidos do candidato. |
| **Acompanhamento** | Histórico, métricas de evolução e recomendações explicáveis. |

### Princípios pedagógicos e de confiabilidade

- **Edital como referência:** o planejamento deve estar vinculado ao conteúdo programático e às suas versões.
- **Origem explícita:** distinguir questões oficiais, licenciadas, autorais e geradas com IA.
- **Gabarito rastreável:** preservar fonte, versão, retificações e situação de cada resposta.
- **Simulado reproduzível:** uma tentativa iniciada deve manter o conjunto de questões e as regras aplicadas.
- **Recomendação explicável:** apresentar a evidência que motivou uma prioridade, sem prometer previsão de prova.
- **IA sob controle:** a IA auxilia a aprendizagem; regras de pontuação, autorização e integridade permanecem determinísticas e auditáveis.
- **Linguagem simples e motivadora:** português direto, sem jargão na frente do aluno, e níveis de domínio (Iniciante / Intermediário / Avançado), nunca "ponto fraco" — a plataforma também é responsável pelo estado emocional de quem estuda.
- **Simplicidade com substância:** menu curto e uma ação principal por tela, sem esvaziar o produto; a complexidade fica atrás de "Ver mais"/"Ver detalhes", acessível a quem quiser.
- **Direitos respeitados:** disponibilizar arquivos somente quando houver autorização de uso e redistribuição; nos demais casos, referenciar a fonte legítima.

## 🏗️ Arquitetura em alto nível

O projeto preserva a fundação atual e evolui incrementalmente. A arquitetura abaixo é conceitual e representa os limites de responsabilidade desejados, não uma declaração de que todos os fluxos já estejam implementados.

```mermaid
flowchart TD
    C[Candidato] --> UI[Interface React]
    UI --> APP[TanStack Start / Router]
    APP --> AUTH[Autenticação e autorização]
    APP --> STUDY[Módulos de aprendizagem]
    STUDY --> PLAN[Planejamento e edital]
    STUDY --> LIB[Biblioteca e documentos]
    STUDY --> Q[Questões e simulados]
    STUDY --> REVIEW[Revisões e desempenho]
    APP --> MENTOR[Mentor com contexto controlado]
    AUTH --> DB[(Supabase / PostgreSQL)]
    STUDY --> DB
    MENTOR --> DB
    STUDY --> FILES[Armazenamento de arquivos]
```

**Diretriz arquitetural:** primeiro consolidar módulos de domínio bem definidos na aplicação existente. Não introduzir microserviços ou trocar a stack sem evidência técnica que justifique a mudança.

## 🛠️ Tecnologias

Stack conferida no `package.json` da `main` em 14/12/2026:

| Camada | Tecnologias |
|---|---|
| Interface | React 19.2, TypeScript 5.8, Tailwind CSS 4.3, Radix UI |
| Aplicação e rotas | TanStack Start, TanStack Router |
| Desenvolvimento e build | Vite 8, Bun |
| Dados e autenticação | Supabase, PostgreSQL |
| Consultas e formulários | TanStack Query, React Hook Form, Zod |
| Persistência e migrations | Drizzle ORM, Drizzle Kit, Postgres |
| Revisão espaçada | ts-fsrs |
| Qualidade | ESLint, Prettier, Vitest, Testing Library, GitHub Actions |

As versões efetivamente instaladas e o lockfile (`bun.lock`) são a referência para a execução.

## 💻 Execução local

### Pré-requisitos

- Git
- [Bun](https://bun.sh/) (versão atual)
- Projeto Supabase configurado, local ou remoto
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) e Supabase CLI apenas se for usar a infraestrutura local do Supabase

### 1. Clonar o repositório

```bash
git clone https://github.com/HernandesWolf/prf-tatico.git
cd prf-tatico
```

### 2. Instalar as dependências

```bash
bun install
```

### 3. Configurar as variáveis de ambiente

Crie o arquivo local a partir do modelo versionado [`.env.example`](.env.example):

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**Linux / macOS**
```bash
cp .env.example .env
```

Preencha os valores do seu projeto Supabase. As variáveis esperadas são `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `DATABASE_URL` — os nomes e o formato de exemplo estão no `.env.example`.

- A chave privilegiada (`SUPABASE_SERVICE_ROLE_KEY`) é **exclusivamente do servidor**: nunca pode ser exposta no navegador nem em variáveis `VITE_*`.
- Não versione o arquivo `.env`, tokens, senhas ou credenciais.
- Antes de executar migrations, confirme cuidadosamente o banco de destino.

### 4. Aplicar migrations do banco

As migrations SQL versionadas são aplicadas pelo Drizzle Kit, somente as ainda não registradas no histórico:

```bash
bun run db:migrate
```

Não use a URL do Studio (`:54323`) como conexão PostgreSQL. Em uma instalação local padrão do Supabase, a conexão PostgreSQL usa a porta `:54322`; confira a URL efetiva exibida por `supabase status`. Nunca compartilhe nem versione a senha contida em `DATABASE_URL`.

### 5. Iniciar o ambiente

```bash
bun run dev
```

Abra o endereço local informado pelo Vite, normalmente `http://localhost:5173/`.

## ⚙️ Scripts disponíveis

Scripts conferidos no `package.json`:

| Comando | Finalidade |
|---|---|
| `bun run dev` | Inicia o servidor de desenvolvimento. |
| `bun run build` | Gera a build de produção (inclui a imagem OG). |
| `bun run build:dev` | Gera a build no modo development. |
| `bun run preview` | Executa uma prévia local da build. |
| `bun run lint` | Executa o ESLint. |
| `bun run test` | Executa os testes com Vitest. |
| `bun run test:watch` | Executa os testes em modo de observação. |
| `bun run format` | Formata os arquivos com Prettier. |
| `bun run db:migrate` | Aplica as migrations do Drizzle Kit. |
| `bun run content:check-drafts` | Valida o catálogo de rascunhos de questões. |
| `bun run content:publish` | Publica lotes de questões aprovados. |
| `bun run catalog:check-links` | Verifica links do catálogo por meio do script dedicado. |

O CI ([Quality](.github/workflows/quality.yml)) roda em pull requests e pushes para `main`/`feat/**`/`fix/**`: validação do catálogo de questões, lint, type-check, testes unitários e build de produção. Há também o workflow [Database tests](.github/workflows/database-tests.yml). Lotes verificados que chegam à `main` são publicados automaticamente pelo workflow [Publish questions](.github/workflows/publish-questions.yml); o script de publicação roda a mesma validação estrutural do CI antes de qualquer escrita no banco e falha fechado — se qualquer lote violar as regras, nada é publicado.

### Verificações recomendadas

Antes de integrar mudanças relevantes:

```bash
bun run lint
bun run test
bun run build
```

Registre falhas e resultados reais: a existência de um script não significa que ele tenha sido executado ou aprovado.

## 🗺️ Roadmap de evolução

O foco em andamento é a experiência completa da **PRF 2021/2027**: matérias por peso na prova, banco de questões em volume (rumo às 7.000), resolução com caderno de erros, simulado sob regras CEBRASPE e estudo diário guiado em linguagem simples. As fases abaixo são a direção de evolução — roadmap é direção de trabalho, não relatório de funcionalidades concluídas. O detalhamento vivo está em [`roadmap.md`](roadmap.md).

| Fase | Prioridade | Direção |
|---|---|---|
| **P0 — Fundação** | Integridade | Identidade do produto, autenticação, autorização, RLS, migrations, dependências, testes e ambientes. |
| **P1 — Biblioteca** | Proveniência | Modelo multi-concurso, editais, documentos, armazenamento seguro e ingestão auditável. |
| **P2 — Questões** | Confiabilidade | Taxonomia, questões versionadas, fontes, gabaritos, revisão editorial e resolução em volume (meta: 500+ por disciplina). |
| **P3 — Simulados** | Experiência de prova | Motor configurável, tentativas resilientes, correção, PDFs e folha de respostas. |
| **P4 — Aprendizagem adaptativa** | Evolução | Revisão espaçada, domínio, métricas, planejamento e recomendações explicáveis. |
| **P5 — Inteligência** | Diferenciação | Geração validada de questões, análise de banca, coach de prova e mentor contextual. |
| **P6 — Expansão** | Escala | Novas verticais de concurso, cargos, bancas, modelos de prova e melhoria operacional. |

## 🔐 Segurança, qualidade e transparência

- Isolamento de dados por usuário e políticas RLS no Supabase.
- Autorização validada no servidor; não confiar apenas em controles de interface.
- Arquivos privados quando o conteúdo exigir controle de acesso.
- Credenciais e dados pessoais protegidos em logs, variáveis e respostas.
- Origem, versão e situação editorial registradas para documentos e questões.
- Gabaritos oficiais e regras de pontuação nunca alterados por decisão livre da IA.
- Conteúdo extraído por OCR tratado como passível de erro, com referência ao documento original.
- Fluxos críticos, persistência, permissões, responsividade e acessibilidade testados.
- Build, teste, sincronização ou publicação nunca declarados sem execução e evidência correspondentes.

## 📚 Documentação do produto

- **[Master Plan do Produto](docs/MASTER-PLAN-PRODUTO.md)** — visão funcional e técnica completa: experiência do candidato, biblioteca e ingestão documental, banco de questões, motor de simulados, PDFs, inteligência de banca, aprendizagem adaptativa, mentor, arquitetura, roadmap e critérios de aceite.
- **[Roadmap](roadmap.md)** — direção e fases de evolução.
- **[AGENTS.md](AGENTS.md)** — convenções de trabalho no repositório.

## ⚖️ Aviso institucional e direitos

O PRF TÁTICO é um projeto independente, sem vínculo institucional com a Polícia Rodoviária Federal, o Ministério da Justiça e Segurança Pública ou qualquer banca organizadora.

Marcas, editais, provas, documentos e demais materiais de terceiros pertencem aos respectivos titulares. A utilização e eventual disponibilização desses materiais devem respeitar direitos autorais, licenças e condições de redistribuição. Informações oficiais sobre concursos devem ser conferidas nas publicações dos órgãos responsáveis.

Este repositório ainda não possui licença de código definida; até que isso seja decidido, todos os direitos são reservados ao autor e o uso ou redistribuição do código requer autorização prévia.

## 👨‍💻 Projeto

Idealizado e desenvolvido por **Hernandes**.

- **GitHub:** [@HernandesWolf](https://github.com/HernandesWolf)
- **Repositório:** [HernandesWolf/prf-tatico](https://github.com/HernandesWolf/prf-tatico)
- **Plataforma:** [prf-tatico.vercel.app](https://prf-tatico.vercel.app)

---

<p align="center">
  <strong>PRF TÁTICO</strong><br/>
  <em>Disciplina para executar. Inteligência para ajustar. Estratégia para chegar mais longe.</em>
</p>
