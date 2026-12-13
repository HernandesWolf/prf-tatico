<p align="center"><a href="https://prf-tatico.vercel.app"><img src="assets/prf-tatico-capa-oficial.svg" alt="PRF TÁTICO — Estude com método. Avance com precisão. Clique para testar a plataforma" width="100%" /></a></p>

# PRF TÁTICO

<p align="center">
  <strong>ESTRATÉGIA. CONSISTÊNCIA. EVOLUÇÃO.</strong><br/>
  Uma plataforma inteligente de preparação para concursos públicos, começando pela PRF 2027.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-em%20desenvolvimento-orange?style=for-the-badge" alt="Status: em desenvolvimento"/>
  <a href="https://github.com/HernandesWolf/prf-tatico/actions/workflows/quality.yml"><img src="https://github.com/HernandesWolf/prf-tatico/actions/workflows/quality.yml/badge.svg" alt="CI"/></a>
  <img src="https://img.shields.io/badge/primeiro%20foco-PRF%202027-173f35?style=for-the-badge" alt="Primeiro foco: PRF 2027"/>
  <img src="https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react&logoColor=white" alt="React 19"/>
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Bun-1.4-f9f1e1?style=for-the-badge&logo=bun&logoColor=black" alt="Bun"/>
</p>

<p align="center">
  <a href="#-visão">Visão</a> ·
  <a href="#-experiência-do-candidato">Experiência</a> ·
  <a href="#-módulos-do-produto">Módulos</a> ·
  <a href="#-tecnologias">Tecnologias</a> ·
  <a href="#-execução-local">Executar</a> ·
  <a href="#-roadmap">Roadmap</a>
</p>

<p align="center">
  <strong>▶ Plataforma ao vivo:</strong> <a href="https://prf-tatico.vercel.app">prf-tatico.vercel.app</a> — crie sua conta e teste
</p>

---

## 🧭 Visão

O **PRF TÁTICO** é um projeto independente que está sendo desenvolvido para transformar a preparação para concursos em um processo estruturado, mensurável e adaptativo.

O primeiro cenário de aplicação é a preparação para a **Polícia Rodoviária Federal — PRF 2027**. A visão de longo prazo, porém, é construir uma plataforma capaz de atender diferentes concursos, cargos, editais e bancas sem precisar recriar o produto a cada novo certame.

Mais do que reunir materiais, a plataforma pretende conectar todas as etapas da preparação: entender o edital, diagnosticar o candidato, organizar o estudo, oferecer conteúdo confiável, treinar com questões e simulados, analisar resultados e orientar a próxima ação.

> **Princípio central:** cada sessão de estudo deve ter propósito, cada resultado deve gerar evidência e cada recomendação deve ajudar o candidato a tomar uma decisão melhor.

## 🎯 Experiência do candidato

A jornada que orienta o produto é:

1. **Conhecer o ponto de partida** — selecionar concurso e edital, informar disponibilidade e realizar um diagnóstico.
2. **Saber o que fazer agora** — receber prioridades e um plano de estudos compatível com objetivos, tempo e desempenho.
3. **Estudar com contexto** — navegar por disciplinas, assuntos, materiais e referências relacionados ao edital.
4. **Praticar com qualidade** — resolver questões, registrar respostas, tempo, confiança e dificuldades.
5. **Aprender com os erros** — revisar conteúdos, acompanhar recorrências e fortalecer pontos frágeis.
6. **Treinar para a prova** — realizar simulados configurados conforme as regras aplicáveis ao edital e à banca.
7. **Medir a evolução** — acompanhar cobertura do edital, retenção, precisão, ritmo e desempenho.
8. **Receber orientação** — contar com um mentor contextual que explique prioridades e sugira ações justificadas.

A tela inicial deve responder a quatro perguntas: **o que estudar, por que isso importa, quanto tempo reservar e como avaliar o resultado.**

## 🧩 Módulos do produto

A arquitetura funcional está organizada em módulos integrados. A tabela descreve a direção do produto; não significa que todos os recursos estejam concluídos ou disponíveis em produção.

| Módulo | Responsabilidade |
|---|---|
| **Central de Comando** | Visão da preparação, indicadores, prioridades e próxima ação recomendada. |
| **Edital Verticalizado** | Disciplinas, tópicos, subtópicos e acompanhamento da cobertura do edital. |
| **Planejamento Inteligente** | Ciclos, metas, disponibilidade, distribuição de tempo e ajustes de rota. |
| **Biblioteca** | Editais, retificações, provas, gabaritos, legislação e materiais com origem identificada. |
| **Banco de Questões** | Questões oficiais, licenciadas e autorais claramente identificadas, com histórico e explicações. |
| **Simulados** | Provas completas ou personalizadas, com regras configuráveis e correção rastreável. |
| **PDFs e Impressão** | Cadernos de questões, folhas de resposta, gabaritos e relatórios em formatos imprimíveis. |
| **Revisão e Caderno de Erros** | Revisões espaçadas, registro de dificuldades e retomada direcionada. |
| **Inteligência de Banca** | Análises de provas e padrões observados, sempre acompanhados de amostra e nível de confiança. |
| **Mentor e Coach de Prova** | Explicações, recomendações e orientação contextual apoiadas nos dados permitidos do candidato. |
| **Acompanhamento** | Histórico, métricas de evolução e recomendações explicáveis. |

### Estado atual dos módulos (2026-12-11)

Implementado e testado localmente (branch `feat/visao-total-hoje`, aguardando revisão e deploy):

- **TAF** (`/taf`): calculadora de pontuação dos 5 testes a partir de `taf-prf.csv` do acervo, por sexo (a tabela não traz faixa etária).
- **Inteligência de Banca** (`/banca`): peso por disciplina/bloco, nota de corte, margem de erro e concorrência da PRF 2021, com fonte e amostra (uma prova) explícitas.
- **Mentor IA** (`/mentor`): recomendações determinísticas e explicáveis dos dados reais do aluno. A conversa com IA generativa fica desligada até um provedor ser registrado com `AI_PROVIDER_API_KEY` no servidor; nenhuma chamada externa é feita sem isso.
- **Redação** (`/redacao`): temas de treino autorais (não oficiais), editor com contagem de palavras/linhas, cronômetro, rubrica de autoavaliação e histórico no banco (migration `0021_essay_attempts`, aplicar no deploy do banco).
- **PWA**: manifest instalável, ícones e service worker de cache do app shell. Estudo offline com sincronização ainda não existe.
- **Impressão/PDF**: botão imprimir (salvar como PDF pelo navegador) em questões, simulado e folha de respostas, com CSS de impressão sem navegação. PDF gerado no servidor ainda não existe.

### Princípios pedagógicos e de confiabilidade

- **Edital como referência:** o planejamento deve estar vinculado ao conteúdo programático e às suas versões.
- **Origem explícita:** distinguir questões oficiais, licenciadas, autorais e geradas com IA.
- **Gabarito rastreável:** preservar fonte, versão, retificações e situação de cada resposta.
- **Simulado reproduzível:** uma tentativa iniciada deve manter o conjunto de questões e as regras aplicadas.
- **Recomendação explicável:** apresentar a evidência que motivou uma prioridade, sem prometer previsão de prova.
- **IA sob controle:** a IA auxilia a aprendizagem; regras de pontuação, autorização e integridade permanecem determinísticas e auditáveis.
- **Direitos respeitados:** disponibilizar arquivos somente quando houver autorização de uso e redistribuição; nos demais casos, referenciar a fonte legítima.

## 🏗️ Arquitetura em alto nível

O projeto preserva a fundação atual e evolui incrementalmente. A arquitetura abaixo é conceitual e representa os limites de responsabilidade desejados, não uma declaração de que todos os fluxos já estejam implementados.

```mermaid
flowchart TD
    C[ Candidato ] --> UI[Interface React ]
    UI --> APP[TanStack Start / Router]
    APP --> AUTH[Autenticação e autorização]
    APP --> STUDY[Módulos de aprendizagem]
    STUDY --> PLAN[Planejamento e edital]
    STUDY --> LIB[Biblioteca e documentos]
    STUDY --> Q[Questões e simulados]
    STUDY --> REVIEW[Revisões e desempenho]
    APP --> MENTOR[Mentor IA com contexto controlado]
    AUTH --> DB[(Supabase / PostgreSQL)]
    STUDY --> DB
    MENTOR --> DB
    STUDY --> FILES[Armazenamento de arquivos]
```

**Diretriz arquitetural:** primeiro consolidar módulos de domínio bem definidos na aplicação existente. Não introduzir microserviços ou trocar a stack sem evidência técnica que justifique a mudança.

## 🛠️ Tecnologias

A stack abaixo foi conferida no `package.json` do repositório.

| Camada | Tecnologias |
|---|---|
| Interface | React 19, TypeScript 5, Tailwind CSS 4, Radix UI |
| Aplicação e rotas | TanStack Start, TanStack Router |
| Desenvolvimento e build | Vite 8, Bun |
| Dados e autenticação | Supabase, PostgreSQL |
| Consultas e formulários | TanStack Query, React Hook Form, Zod |
| Persistência e migrations | Drizzle ORM, Drizzle Kit, Postgres |
| Revisão espaçada | ts-fsrs |
| Qualidade | ESLint, Prettier, Vitest, Testing Library |

As versões efetivamente instaladas e o lockfile do projeto são a referência para a execução. A stack deve ser preservada enquanto atender aos requisitos do produto.

## 💻 Execução local

### Pré-requisitos

- Git
- [Bun](https://bun.sh/) 1.4.x
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) quando utilizar a infraestrutura local do Supabase
- Supabase CLI quando necessário para operar o ambiente local
- Projeto Supabase configurado, local ou remoto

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

Crie o arquivo local a partir do modelo versionado:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**Linux / macOS**
```bash
cp .env.example .env
```

Preencha os valores de acordo com o mesmo projeto Supabase:

```env
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_PUBLISHABLE_KEY=sua-chave-publicavel
SUPABASE_SERVICE_ROLE_KEY=CHAVE_PRIVILEGIADA_SO_NO_SERVIDOR
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sua-chave-publicavel
DATABASE_URL=postgresql://usuario:senha@localhost:5432/postgres
```

| Variável | Uso |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase no ambiente do servidor. |
| `SUPABASE_PUBLISHABLE_KEY` | Chave publicável utilizada pela aplicação. |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave privilegiada, exclusivamente no servidor. |
| `VITE_SUPABASE_URL` | URL do projeto disponibilizada ao cliente. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave publicável disponibilizada ao cliente. |
| `DATABASE_URL` | Conexão PostgreSQL utilizada pelo Drizzle para operações de banco e migrations. |

- Os valores devem apontar para o projeto correto.
- A chave privilegiada nunca pode ser exposta no navegador ou em variáveis `VITE_*`.
- Não versione o arquivo `.env`, tokens, senhas ou credenciais.
- O arquivo `.env.example` deve conter somente nomes e exemplos sem segredos.
- Antes de executar migrations, confirme cuidadosamente o banco de destino.

### 4. Aplicar migrations do banco

As migrations SQL versionadas em `drizzle/migrations` são aplicadas pelo Drizzle Kit. Antes de executar, confirme que `DATABASE_URL` aponta para o banco Supabase correto (local ou remoto). O comando aplica somente as migrations ainda não registradas no histórico do Drizzle:

```bash
bun run db:migrate
```

Não use a URL do Studio (`:54323`) como conexão PostgreSQL. Em uma instalação local padrão do Supabase, a conexão PostgreSQL usa a porta `:54322`; confira a URL efetiva exibida por `supabase status`. Nunca compartilhe nem versione a senha contida em `DATABASE_URL`.

### 5. Iniciar o ambiente

Com as dependências e variáveis configuradas:

```bash
bun run dev
```

Abra o endereço local informado pelo Vite, normalmente:

```text
http://localhost:5173/
```

## ⚙️ Scripts disponíveis

Scripts conferidos no `package.json`:

| Comando | Finalidade |
|---|---|
| `bun run dev` | Inicia o servidor de desenvolvimento. |
| `bun run build` | Gera a build de produção. |
| `bun run build:dev` | Gera a build no modo development. |
| `bun run preview` | Executa uma prévia local da build. |
| `bun run lint` | Executa o ESLint. |
| `bun run test` | Executa os testes com Vitest. |
| `bun run test:watch` | Executa os testes em modo de observação. |
| `bun run format` | Formata os arquivos com Prettier. |
| `bun run catalog:check-links` | Verifica links do catálogo por meio do script dedicado. |

### Verificações recomendadas

Antes de integrar mudanças relevantes:

```bash
bun run lint
bun run test
bun run build
```

Execute também verificações específicas dos módulos alterados. Registre falhas e resultados reais: a existência de um script não significa que ele tenha sido executado ou aprovado.

## 🗺️ Roadmap de evolução

O MVP em andamento é a experiência completa da **PRF 2021**: edital verticalizado, banco de questões, resolução com caderno de erros, simulado sob regras CEBRASPE e painel diário. As fases abaixo são a direção de evolução depois do MVP.

A implementação deve avançar em entregas pequenas, testáveis e compatíveis com a base existente.

| Fase | Prioridade | Direção |
|---|---|---|
| **P0 — Fundação** | Integridade | Identidade do produto, autenticação, autorização, RLS, migrations, dependências, testes e ambientes. |
| **P1 — Biblioteca** | Proveniência | Modelo multi-concurso, editais, documentos, armazenamento seguro e ingestão auditável. |
| **P2 — Questões** | Confiabilidade | Taxonomia, questões versionadas, fontes, gabaritos, revisão editorial e resolução. |
| **P3 — Simulados** | Experiência de prova | Motor configurável, tentativas resilientes, correção, PDFs e folha de respostas. |
| **P4 — Aprendizagem adaptativa** | Evolução | Revisão espaçada, domínio, métricas, planejamento e recomendações explicáveis. |
| **P5 — Inteligência** | Diferenciação | Geração validada de questões, análise de banca, coach de prova e mentor contextual. |
| **P6 — Expansão** | Escala | Novos concursos, cargos, bancas, modelos de prova e melhoria operacional. |

O roadmap é uma direção de trabalho, não um relatório de funcionalidades concluídas. O estado de cada entrega deve ser atualizado somente com evidências de implementação e validação.

## 🔐 Segurança, qualidade e transparência

- Aplicar isolamento de dados por usuário e políticas RLS no Supabase.
- Validar autorização no servidor; não confiar apenas em controles de interface.
- Manter arquivos privados quando o conteúdo exigir controle de acesso.
- Proteger credenciais e dados pessoais em logs, variáveis e respostas.
- Registrar origem, versão e situação editorial de documentos e questões.
- Não alterar gabaritos oficiais ou regras de pontuação por decisão livre da IA.
- Tratar conteúdo extraído por OCR como passível de erro e manter referência ao documento original.
- Testar fluxos críticos, persistência, permissões, responsividade e acessibilidade.
- Não declarar build, teste, sincronização ou publicação sem execução e evidência correspondentes.

## 📚 Documentação do produto

A visão funcional e técnica completa está no **[Master Plan do Produto](docs/MASTER-PLAN-PRODUTO.md)**. Esse documento detalha a experiência do candidato, biblioteca e ingestão documental, banco de questões, motor de simulados, geração de PDFs, inteligência de banca, aprendizagem adaptativa, mentor IA, arquitetura, roadmap e critérios de aceite.

## ⚖️ Aviso institucional e direitos

O PRF TÁTICO é um projeto independente, sem vínculo institucional com a Polícia Rodoviária Federal, o Ministério da Justiça e Segurança Pública ou qualquer banca organizadora.

Marcas, editais, provas, documentos e demais materiais de terceiros pertencem aos respectivos titulares. A utilização e eventual disponibilização desses materiais devem respeitar direitos autorais, licenças e condições de redistribuição. Informações oficiais sobre concursos devem ser conferidas nas publicações dos órgãos responsáveis.

## 👨‍💻 Projeto

Idealizado e desenvolvido por **Hernandes**.

- **GitHub:** [@HernandesWolf](https://github.com/HernandesWolf)
- **Repositório:** [HernandesWolf/prf-tatico](https://github.com/HernandesWolf/prf-tatico)

---

<p align="center">
  <strong>PRF TÁTICO</strong><br/>
  <em>Disciplina para executar. Inteligência para ajustar. Estratégia para chegar mais longe.</em>
</p>
