# PRF TÁTICO

<p align="center">
  <strong>Preparação estratégica para a Polícia Rodoviária Federal</strong><br/>
  Uma plataforma de estudos orientada por dados, planejamento e evolução contínua.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-em%20desenvolvimento-orange?style=for-the-badge" alt="Status: em desenvolvimento"/>
  <img src="https://img.shields.io/badge/foco-PRF%202027-red?style=for-the-badge" alt="Foco: PRF 2027"/>
  <img src="https://img.shields.io/badge/idioma-Portugu%C3%AAs%20(BR)-green?style=for-the-badge" alt="Idioma: Português do Brasil"/>
</p>

<p align="center">
  <a href="https://github.com/HernandesWolf/prf-tatico">Repositório</a>
  ·
  <a href="#-visão-do-produto">Visão do produto</a>
  ·
  <a href="#-tecnologias">Tecnologias</a>
  ·
  <a href="#-execução-local">Execução local</a>
  ·
  <a href="#-roadmap">Roadmap</a>
</p>

---

## 🧭 Visão do produto

O **PRF TÁTICO** é uma plataforma de apoio à preparação para concursos da Polícia Rodoviária Federal. A proposta é transformar uma rotina de estudos dispersa em um processo organizado, mensurável e orientado por prioridades.

Em vez de apenas reunir materiais, o projeto busca conectar planejamento, acompanhamento de desempenho e execução diária em um único ambiente.

**Princípio central:** estudar com estratégia, medir a evolução e ajustar o plano com base em evidências.

## 🎯 Objetivos

- Organizar o conteúdo programático em uma estrutura de acompanhamento.
- Dar visibilidade à evolução e à consistência dos estudos.
- Apoiar a definição de prioridades e próximos passos.
- Construir uma base para recursos pedagógicos, revisões e análise de desempenho.
- Manter uma arquitetura que permita evoluir o produto sem depender do ambiente visual em que ele foi inicialmente desenvolvido.

## 🖥️ Produto e módulos

O escopo do PRF TÁTICO está organizado em módulos que evoluem por fases:

| Módulo | Propósito |
|---|---|
| **Central de Comando** | Visão geral da preparação, indicadores e orientação da próxima ação. |
| **Edital Verticalizado** | Organização do conteúdo por disciplinas e tópicos, com acompanhamento. |
| **Planejamento** | Estruturação de ciclos, metas e rotina de estudos. |
| **Acompanhamento** | Registro e leitura da evolução ao longo do tempo. |
| **Núcleo Pedagógico** | Base para questões, revisões, flashcards e análise de erros. |
| **Perfil e acesso** | Experiência individual e recursos associados à conta do usuário. |

> O projeto está em desenvolvimento. A tabela representa o escopo funcional e não significa que todos os módulos estejam concluídos ou disponíveis em produção.

## 🧱 Tecnologias

Tecnologias identificadas na base atual do projeto:

<p>
  <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19"/>
  <img src="https://img.shields.io/badge/TypeScript-blue?logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white" alt="Vite 8"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
  <img src="https://img.shields.io/badge/Supabase-Backend-3ecf8e?logo=supabase&logoColor=white" alt="Supabase"/>
  <img src="https://img.shields.io/badge/Drizzle_ORM-ORM-c5f74f" alt="Drizzle ORM"/>
  <img src="https://img.shields.io/badge/Vitest-Tests-6e9f18?logo=vitest&logoColor=white" alt="Vitest"/>
</p>

- React 19 e TypeScript
- TanStack Start / TanStack Router
- Vite 8
- Tailwind CSS 4
- Supabase
- Drizzle ORM
- TanStack Query
- React Hook Form e Zod
- ts-fsrs
- Vitest
- Componentes Radix UI

As dependências e os serviços externos podem mudar durante a evolução da arquitetura.

## 🗺️ Visão de arquitetura

O diagrama abaixo representa uma visão conceitual dos principais blocos da aplicação — não substitui o mapeamento técnico detalhado do código.

```mermaid
flowchart TD
    U[Usuário] --> UI[Interface web]
    UI --> APP[Aplicação React / TypeScript]
    APP --> ROUTES[Rotas e módulos]
    ROUTES --> PLAN[Planejamento e edital]
    ROUTES --> DASH[Central de Comando]
    ROUTES --> PED[Núcleo Pedagógico]
    APP --> DATA[Camada de dados]
    DATA --> DB[(Serviços e banco de dados)]
```

## 💻 Execução local

### Pré-requisitos

- Git
- Node.js em versão compatível com as dependências do projeto
- Bun (recomendado; o repositório mantém `bun.lock`)

### Instalação

Clone o repositório:

```bash
git clone https://github.com/HernandesWolf/prf-tatico.git
cd prf-tatico
```

Instale as dependências e atualize o lockfile:

```bash
bun install
```

Crie sua configuração local a partir do modelo:

```bash
cp .env.example .env
```

Preencha `.env` com a URL e a chave publicável do seu projeto Supabase. Não use chaves `service_role` no navegador.

Inicie o ambiente de desenvolvimento:

```bash
bun run dev
```

Os comandos disponíveis e os requisitos de ambiente devem ser conferidos no `package.json` e na configuração atual do projeto. A execução completa também pode depender de variáveis de ambiente e serviços externos.

### Configuração de ambiente

Não coloque chaves, tokens, senhas ou credenciais reais no Git.

Antes de executar a aplicação, confira quais variáveis são efetivamente exigidas pelo código e pelos serviços configurados. Quando houver configuração local, mantenha os valores em um arquivo ignorado pelo Git e disponibilize apenas um modelo sem segredos (por exemplo, `.env.example`).

**Atenção:** a configuração atual de serviços externos ainda precisa ser revisada para documentar uma execução independente e reproduzível fora do ambiente de origem.

## 🧪 Qualidade e validação

A validação deve acompanhar cada alteração. Os scripts disponíveis podem ser consultados em `package.json`; entre os comandos previstos no projeto estão:

```bash
bun run build
bun run lint
bun run test
```

Execute apenas os scripts existentes na versão local do repositório. A presença de um comando neste documento não significa que a validação já tenha sido executada nesta cópia.

## 🧭 Roadmap

O desenvolvimento é organizado em fases incrementais:

- [x] Fundação inicial da plataforma — conforme o roadmap atual do projeto.
- [ ] Evolução dos módulos e fluxos da Fase 2.
- [ ] Consolidação do núcleo pedagógico.
- [ ] Revisão da arquitetura e configuração independente dos serviços.
- [ ] Ampliação da cobertura de testes e validação dos fluxos críticos.
- [ ] Preparação para uma versão estável de uso contínuo.

O roadmap será atualizado conforme cada entrega for implementada e validada.

## 🔐 Segurança e transparência

- Nunca publique arquivos de ambiente com credenciais.
- Use variáveis de ambiente para configurações sensíveis.
- Revise permissões e políticas de acesso dos serviços externos.
- Documente o que está implementado, em desenvolvimento e validado.
- Não considere funcionalidades planejadas como entregues sem evidência no código e testes.

## ⚖️ Aviso institucional

Este é um projeto independente, desenvolvido para fins de organização e apoio aos estudos. **Não possui vínculo institucional com a Polícia Rodoviária Federal, com o Ministério da Justiça e Segurança Pública ou com a banca organizadora de qualquer concurso.**

Editais, cronogramas, conteúdos e regras oficiais devem sempre ser conferidos nas publicações dos órgãos responsáveis.

## 👨‍💻 Desenvolvimento

Projeto mantido por **Hernandes**.

- GitHub: [@HernandesWolf](https://github.com/HernandesWolf)
- Repositório: [HernandesWolf/prf-tatico](https://github.com/HernandesWolf/prf-tatico)

---

<p align="center">
  <strong>PRF TÁTICO</strong><br/>
  Estratégia. Consistência. Evolução.
</p>
