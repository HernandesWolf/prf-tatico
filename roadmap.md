# PRF TÁTICO 2.0 — Roadmap de Execução (Fase 1 — Fundação)

- [x] Ativar Lovable Cloud, autenticação (E-mail/Senha, Google, Lovable) e migração inicial com RLS
- [x] Expandir catálogo de editais no banco para múltiplos concursos históricos (PRF 2013, 2018, 2021) e ciclo base 2027+
- [x] Landing page comercial com animações, metodologia, transparência, FAQ, Privacidade, Termos e Uso de IA (posicionamento histórico + 2027+)
- [x] Fluxos de autenticação completos (`/auth` e `/reset-password`)
- [x] Layout autenticado (`/_authenticated/route.tsx`) com navegação, tema escuro/claro e logout seguro
- [x] Onboarding estratégico inteligente (`/_authenticated/onboarding`) gerando estratégia inicial persistente
- [x] Central de Comando (`/_authenticated/dashboard`) com dados reais, gráficos, registro de sessão, Indicador de Prontidão e Próxima Ação Estratégica
- [x] Edital Verticalizado (`/_authenticated/edital`) com seletor de referência histórica/ciclo 2027+, filtros avançados e progresso persistente
- [x] Perfil, metas, segurança e exportação/exclusão LGPD (`/_authenticated/perfil`)
- [x] Testes unitários do motor de prontidão/prioridades/estratégia (5/5 passando) + verificação de renderização, rotas públicas e proteção de rota autenticada no navegador

## Fase 2 — Core Pedagógico
- [ ] Banco de questões próprias com filtros, resolução, favoritos e histórico persistente
- [ ] Correção segura, caderno de erros automático/manual e vínculo com edital/desempenho
- [ ] Flashcards manuais e a partir de questões, revisão espaçada adaptativa e histórico
- [ ] Navegação, indicadores pedagógicos e exportação dos novos dados
- [ ] Testes de regras, isolamento de dados e fluxo logado completo em computador/celular