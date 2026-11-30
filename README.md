# PRF TÁTICO

<p align="center">
  <strong>Preparação estratégica para a Polícia Rodoviária Federal</strong><br/>
  Uma plataforma de estudos orientada por dados, planejamento e evolução contínua.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-em%20desenvolvimento-orange?style=for-the-badge" alt="Status: em desenvolvimento"/>
  <img src="https://img.shields.io/badge/foco-PRF%202027-red?style=for-the-badge" alt="Foco: PRF 2027"/>
  <img src="https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react&logoColor=white" alt="React 19"/>
  <img src="https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Bun-1.4-f9f1e1?style=for-the-badge&logo=bun&logoColor=black" alt="Bun"/>
</p>

<p align="center">
  <a href="https://github.com/HernandesWolf/prf-tatico">Repositório</a>
  ·
  <a href="#-visão-do-produto">Produto</a>
  ·
  <a href="#-tecnologias">Tecnologias</a>
  ·
  <a href="#-execução-local">Instalação</a>
  ·
  <a href="#-roadmap">Roadmap</a>
</p>

---

## 🧭 Visão do produto

O **PRF TÁTICO** é uma plataforma independente de apoio à preparação para concursos da Polícia Rodoviária Federal. Seu propósito é transformar uma rotina de estudos dispersa em um processo organizado, mensurável e orientado por prioridades.

A plataforma busca conectar planejamento, conteúdo programático, execução diária e acompanhamento de desempenho em um único ambiente.

**Princípio central:** estudar com estratégia, medir a evolução e ajustar o plano com base em evidências.

## 🎯 Objetivos

- Organizar o conteúdo programático em uma estrutura de acompanhamento.
- Dar visibilidade à evolução e à consistência dos estudos.
- Apoiar a definição de prioridades e próximos passos.
- Oferecer uma base para questões, revisões, flashcards e análise de erros.
- Permitir uma evolução técnica independente do ambiente visual em que o projeto foi inicialmente concebido.

## 🖥️ Produto e módulos

O produto está organizado em módulos que evoluem de forma incremental:

| Módulo | Propósito |
|---|---|
| **Central de Comando** | Visão geral da preparação, indicadores e orientação da próxima ação. |
| **Edital Verticalizado** | Organização do conteúdo por disciplinas e tópicos, com acompanhamento. |
| **Planejamento** | Estruturação de ciclos, metas e rotina de estudos. |
| **Acompanhamento** | Registro e leitura da evolução ao longo do tempo. |
| **Núcleo Pedagógico** | Questões, tentativas, favoritos, revisões, flashcards e caderno de erros. |
| **Perfil e acesso** | Autenticação e recursos associados à conta do usuário. |

> O projeto está em desenvolvimento. Esta lista descreve o escopo do produto e não significa que todos os módulos estejam concluídos ou disponíveis em produção.

## 🧱 Tecnologias

<p>
  <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19"/>
  <img src="https://img.shields.io/badge/TypeScript-5-blue?logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/TanStack_Start-1-ff4154" alt="TanStack Start"/>
  <img src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white" alt="Vite 8"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
  <img src="https://img.shields.io/badge/Supabase-2-3ecf8e?logo=supabase&logoColor=white" alt="Supabase"/>
  <img src="https://img.shields.io/badge/Vitest-4-6e9f18?logo=vitest&logoColor=white" alt="Vitest"/>
</p>

| Camada | Tecnologias |
|---|---|
| Interface | React 19, TypeScript, Tailwind CSS 4, Radix UI |
| Aplicação e rotas | TanStack Start, TanStack Router |
| Build e desenvolvimento | Vite 8, Bun |
| Dados e autenticação | Supabase, Supabase JS |
| Estado e formulários | TanStack Query, React Hook Form, Zod |
| Revisão espaçada | ts-fsrs |
| Qualidade | ESLint, Prettier, Vitest, Testing Library |

As dependências instaladas são a referência definitiva da stack. O projeto continua sujeito a ajustes durante a evolução.

## 🗺️ Arquitetura em alto nível

O diagrama representa a organização conceitual da aplicação. Não substitui a documentação técnica detalhada nem implica que todos os fluxos estejam concluídos.

```mermaid
flowchart TD
    USER[Usuário] --> WEB[Interface React]
    WEB --> APP[TanStack Start]
    APP --> AUTH[Autenticação]
    APP --> MODULES[Módulos de estudo]
    MODULES --> DASH[Central de Comando]
    MODULES --> EDITAL[Edital e Planejamento]
    MODULES --> PED[Questões e Revisões]
    AUTH --> SB[(Supabase)]
    MODULES --> DATA[Camada de dados]
    DATA --> SB
```

## 💻 Execução local

### Pré-requisitos

- Git
- [Bun](https://bun.sh/) — versão utilizada no desenvolvimento: 1.4.x
- Docker Desktop (para Supabase local)
- Supabase CLI (`supabase`)
- Ou credenciais de um projeto Supabase remoto

### 1. Clonar o repositório

```bash
git clone https://github.com/HernandesWolf/prf-tatico.git
cd prf-tatico
```

### 2. Instalar as dependências

```bash
bun install
```

### 3. Configurar o Supabase

Crie o arquivo local de ambiente a partir do modelo:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**Linux / macOS**
```bash
cp .env.example .env
```

Preencha as variáveis abaixo com os dados do mesmo projeto Supabase (incluindo `SUPABASE_SERVICE_ROLE_KEY` apenas no servidor e `DATABASE_URL` para migrations):

```env
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_PUBLISHABLE_KEY=sua-chave-publicavel
SUPABASE_SERVICE_ROLE_KEY=CHAVE_PRIVILEGIADA_SO_NO_SERVIDOR
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sua-chave-publicavel
DATABASE_URL=postgresql://usuario:senha@localhost:5432/postgres
```

- `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`: configuração utilizada no ambiente do servidor.
- `SUPABASE_SERVICE_ROLE_KEY`: chave privilegiada exclusivamente server-side; nunca deve ser exposta ou commitada.
- `DATABASE_URL`: conexão PostgreSQL usada pelo Drizzle para migrations.
- `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`: configuração exposta ao cliente pelo Vite.
- Os pares devem apontar para o mesmo projeto e usar a mesma chave publicável.
- A chave publicável (ou anon, em projetos que ainda usam o formato legado) pode ser usada no cliente quando as políticas de segurança do banco estiverem corretamente configuradas.
- **Nunca** coloque uma chave `service_role`, chave secreta, senha ou token em variáveis `VITE_*`, no navegador ou no Git.

O arquivo `.env` é local e está listado no `.gitignore`. O arquivo versionado é apenas o `.env.example`, sem credenciais reais.

### 4. Aplicar migrations (quando necessário)

Com o banco local em execução e `DATABASE_URL` configurado, use o fluxo de migrations documentado no projeto/Drizzle. Não execute migrations em banco remoto sem revisar o destino e o conteúdo.

### 5. Iniciar a aplicação

```bash
bun run dev
```

Abra o endereço informado pelo Vite, normalmente:

```text
http://localhost:5173/
```

## 🧰 Comandos disponíveis

Os scripts abaixo estão definidos no `package.json`:

| Comando | Finalidade |
|---|---|
| `bun run dev` | Inicia o servidor de desenvolvimento. |
| `bun run build` | Gera a build de produção. |
| `bun run build:dev` | Gera uma build usando o modo development. |
| `bun run preview` | Serve localmente a build gerada. |
| `bun run lint` | Executa o ESLint. |
| `bun run test` | Executa os testes com Vitest. |
| `bun run test:watch` | Executa os testes em modo de observação. |
| `bun run format` | Formata os arquivos com Prettier. |

A existência de um script não significa que todos os testes ou verificações tenham sido executados com sucesso em cada alteração. Registre os resultados reais durante o desenvolvimento.

## 🧪 Qualidade e validação

Antes de integrar mudanças relevantes, a sequência recomendada é:

```bash
bun run lint
bun run test
bun run build
```

Investigue falhas e avisos antes de considerar uma entrega validada. Avisos de APIs obsoletas, por exemplo, devem ser acompanhados e corrigidos de forma planejada.

## 🧭 Roadmap

O desenvolvimento segue uma estratégia incremental:

- [x] Preservação da base inicial do produto no repositório independente.
- [x] Fundação de execução local com Bun e configuração Vite/TanStack Start independente.
- [x] Remoção das dependências de autenticação e configuração específicas do ambiente Lovable.
- [x] Modelo de variáveis de ambiente com `.env.example` e proteção do `.env` pelo Git.
- [ ] Revisão e consolidação dos fluxos de autenticação e persistência no Supabase.
- [ ] Evolução e integração dos módulos de estudo.
- [ ] Ampliação da cobertura de testes e validação dos fluxos críticos.
- [ ] Preparação de uma versão estável para uso contínuo.

O roadmap registra a direção do projeto. Itens concluídos representam entregas de fundação e não equivalem, por si só, a uma versão de produção.

## 🔐 Segurança e transparência

- Não versionar `.env`, tokens, senhas ou credenciais.
- Manter no repositório somente modelos de configuração sem segredos.
- Nunca expor chaves secretas ou `service_role` no frontend.
- Revisar políticas RLS e permissões do Supabase para proteger os dados de cada usuário.
- Validar autenticação e autorização também no servidor.
- Distinguir funcionalidades planejadas, implementadas e efetivamente testadas.

## ⚖️ Aviso institucional

Este é um projeto independente, desenvolvido para fins de organização e apoio aos estudos. **Não possui vínculo institucional com a Polícia Rodoviária Federal, com o Ministério da Justiça e Segurança Pública ou com a banca organizadora de qualquer concurso.**

Editais, cronogramas, conteúdos e regras oficiais devem sempre ser conferidos nas publicações dos órgãos responsáveis.

## 👨‍💻 Desenvolvimento

Projeto idealizado e mantido por **Hernandes**.

- GitHub: [@HernandesWolf](https://github.com/HernandesWolf)
- Repositório: [HernandesWolf/prf-tatico](https://github.com/HernandesWolf/prf-tatico)

---

<p align="center">
  <strong>PRF TÁTICO</strong><br/>
  Estratégia. Consistência. Evolução.
</p>


## Direção do produto

A visão funcional e técnica de evolução para uma plataforma adaptativa e multi-concurso está documentada no [Master Plan do Produto](docs/MASTER-PLAN-PRODUTO.md). Ele orienta a biblioteca documental, ingestão de provas, banco de questões, simulados, PDFs, inteligência de banca, acompanhamento adaptativo e mentor IA.
