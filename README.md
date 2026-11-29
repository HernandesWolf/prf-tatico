# PRF TÁTICO

<p align="center">
  <img src="src/assets/hero-highway.jpg" alt="Rodovia ao amanhecer — identidade visual do PRF TÁTICO" width="100%" />
</p>

<p align="center">
  <strong>Preparação estratégica para a Polícia Rodoviária Federal.</strong><br />
  Um ambiente de estudos orientado por dados, consistência e evolução mensurável.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-em%20desenvolvimento-orange" alt="Status: em desenvolvimento" />
  <img src="https://img.shields.io/badge/ciclo-PRF%202027+-blue" alt="Ciclo PRF 2027+" />
  <img src="https://img.shields.io/badge/idioma-Portugu%C3%AAs-brightgreen" alt="Idioma: Português" />
  <img src="https://img.shields.io/badge/licen%C3%A7a-a%20definir-lightgrey" alt="Licença a definir" />
</p>

---

## Visão do produto

O **PRF TÁTICO** está sendo desenvolvido para transformar a preparação para concursos em um processo organizado, rastreável e orientado por prioridades.

A proposta não é oferecer apenas um repositório de materiais. É construir uma plataforma que ajude o candidato a entender o edital, planejar o ciclo de preparação, registrar a execução e identificar onde precisa concentrar esforço.

O projeto considera referências históricas de editais da PRF e um ciclo-base futuro (2027+). Conteúdos e previsões de um edital ainda não publicado devem ser tratados como planejamento, nunca como informação oficial.

## O que já existe

### Fase 1 — Fundação

- Catálogo de referências de editais históricos (2013, 2018 e 2021) e ciclo-base 2027+.
- Autenticação e estrutura de dados com políticas de segurança por usuário (RLS).
- Onboarding estratégico com geração de uma estratégia inicial persistente.
- **Central de Comando:** indicadores, gráficos, registro de sessões e próxima ação estratégica.
- **Edital Verticalizado:** referência de edital, filtros e acompanhamento de progresso.
- Perfil, metas, segurança e recursos relacionados à LGPD.
- Testes unitários para regras do motor de prontidão, prioridades e estratégia.

### Fase 2 — Core Pedagógico (em desenvolvimento)

- Banco de questões autorais com filtros, favoritos e histórico.
- Correção e caderno de erros.
- Flashcards e revisão espaçada adaptativa.
- Indicadores pedagógicos, exportação e testes dos fluxos completos.

Consulte o [roadmap de execução](roadmap.md) para acompanhar o escopo registrado.

## Princípios de produto

1. **Evidência antes de estimativa:** separar dados registrados, resultados calculados e projeções.
2. **Prioridade antes de volume:** transformar desempenho e lacunas em próximas ações claras.
3. **Consistência mensurável:** registrar sessões e evolução ao longo do tempo.
4. **Segurança por usuário:** proteger os dados e validar o isolamento entre contas.
5. **Transparência:** não apresentar conteúdo previsto como se fosse parte de edital oficial.

## Tecnologias

O projeto utiliza atualmente:

| Camada | Tecnologias |
|---|---|
| Interface | React 19, TypeScript |
| Aplicação e rotas | TanStack Start, TanStack Router |
| Build e desenvolvimento | Vite 8 |
| Estilização | Tailwind CSS 4, Radix UI |
| Estado e dados | TanStack Query |
| Formulários e validação | React Hook Form, Zod |
| Persistência e serviços | Supabase, PostgreSQL |
| ORM e migrações | Drizzle ORM, Drizzle Kit |
| Revisão espaçada | ts-fsrs |
| Testes | Vitest, Testing Library |

> **Nota de arquitetura:** essa é a stack identificada na configuração atual do repositório. A independência completa dos serviços e ferramentas originalmente integrados ao Lovable ainda precisa ser concluída e validada. Não considere a migração de infraestrutura concluída apenas porque o código está no GitHub.

## Executar localmente

### Pré-requisitos

- Node.js compatível com a versão das dependências do projeto.
- npm.
- Git.

### Instalação

```bash
git clone https://github.com/HernandesWolf/prf-plataforma-de-estudos.git
cd prf-plataforma-de-estudos
npm install
npm run dev
```

O Vite informará no terminal o endereço local para abrir no navegador.

### Scripts disponíveis

| Comando | Finalidade |
|---|---|
| `npm run dev` | Inicia o ambiente de desenvolvimento |
| `npm run build` | Gera a compilação de produção |
| `npm run preview` | Serve localmente a compilação gerada |
| `npm run lint` | Executa o ESLint |
| `npm test` | Executa os testes com Vitest |
| `npm run test:watch` | Executa os testes em modo de observação |

### Variáveis de ambiente

A aplicação depende de configuração de serviços externos. Antes de executar fluxos que dependam desses serviços, configure as variáveis exigidas pelo código em um arquivo local de ambiente.

**Não compartilhe nem versione credenciais, tokens ou arquivos de ambiente com valores reais.** A lista definitiva de variáveis e o processo de configuração local serão documentados após a revisão da integração atual e a criação de um arquivo de exemplo seguro.

## Estrutura de desenvolvimento

O trabalho está organizado em fases para permitir evolução incremental:

- **Fundação:** autenticação, estrutura de dados, onboarding, painel e edital verticalizado.
- **Core pedagógico:** questões, correção, caderno de erros e revisão espaçada.
- **Confiabilidade:** testes de regras, segurança, isolamento de dados e fluxos responsivos.

As próximas decisões técnicas devem priorizar a execução local, a rastreabilidade das alterações e a redução de dependências desnecessárias de plataformas externas.

## Situação atual e próximos passos

- [x] Fundação da aplicação e fluxos principais da Fase 1.
- [x] Catálogo inicial de editais e ciclo-base 2027+.
- [ ] Concluir o Core Pedagógico.
- [ ] Revisar arquivos de ambiente e remover configurações sensíveis do versionamento.
- [ ] Documentar configuração local com um `.env.example` seguro.
- [ ] Revisar e desacoplar integrações específicas do Lovable.
- [ ] Validar instalação, build, lint e testes em ambiente local independente.
- [ ] Consolidar a transferência para o repositório definitivo `prf-tatico`.

## Transparência

O PRF TÁTICO é um projeto independente de preparação para concursos. Não é produto oficial da Polícia Rodoviária Federal, do Ministério da Justiça e Segurança Pública ou da banca organizadora de qualquer concurso.

Informações sobre editais, legislação, cronogramas e provas devem ser conferidas nas fontes oficiais. O ciclo 2027+ é uma referência de planejamento e não representa anúncio ou confirmação de novo concurso.

---

<p align="center">
  Desenvolvido por <a href="https://github.com/HernandesWolf">HernandesWolf</a>
</p>
