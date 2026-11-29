# PRF TÁTICO — Master Plan do Produto

> Documento de direção funcional e técnica. Este plano amplia o produto atual sem descartar a fundação existente. A implementação deve ocorrer em incrementos verificáveis, preservando compatibilidade, segurança e funcionamento já entregue.

## 1. Visão do produto

O PRF TÁTICO será uma plataforma adaptativa de preparação para concursos públicos. O PRF 2027 é o primeiro caso de uso e validação; a arquitetura deverá suportar outros concursos, cargos, disciplinas, editais, bancas e modelos de prova sem duplicar a aplicação.

A plataforma deve conduzir o candidato do diagnóstico à preparação competitiva por meio de conteúdo estruturado, questões, provas históricas, simulados, revisões, análise de desempenho e orientação contextual.

Princípios:
- Evidência antes de afirmação: estatísticas e tendências precisam apontar amostra, origem e confiança.
- Automação com controle: IA auxilia, mas regras críticas permanecem determinísticas e auditáveis.
- Multi-concurso desde o modelo de domínio: não codificar PRF/CEBRASPE como pressuposto global.
- Segurança por padrão: isolamento por usuário, autorização no servidor, RLS e proteção de arquivos.
- Qualidade antes de volume: conteúdo importado ou gerado precisa de estado de validação.
- Transparência: diferenciar conteúdo oficial, conteúdo licenciado, referência externa e conteúdo gerado por IA.

## 2. Experiência principal do candidato

1. Cadastro, seleção do concurso/edital e diagnóstico inicial.
2. Plano individual baseado em disponibilidade, prioridade do edital e desempenho.
3. Estudo orientado por disciplina, assunto e subassunto.
4. Resolução de questões com feedback e registro de confiança/tempo.
5. Caderno de erros e revisões espaçadas.
6. Simulados com regras configuráveis conforme edital/banca.
7. Relatórios de evolução e recomendações justificadas.
8. Mentor contextual que explica, orienta e propõe ações rastreáveis.

A tela inicial deve responder: o que estudar agora, por que isso é prioritário, quanto tempo reservar e qual evidência será usada para avaliar o resultado.

## 3. Biblioteca de editais, provas e documentos

### Tipos de material
- Editais, retificações, anexos e comunicados oficiais.
- Cadernos de prova e versões por tipo/cor, quando houver.
- Gabaritos preliminares e definitivos, recursos e decisões de anulação.
- Legislação, normas, jurisprudência e materiais de referência.
- Relatórios e materiais próprios do aluno.

### Metadados mínimos
- concurso, órgão, cargo, ano/ciclo e banca;
- tipo documental, título, origem, URL de origem, data de publicação;
- versão, checksum/hash, tamanho, MIME type e número de páginas;
- titularidade/licença/condição de uso e permissão de redistribuição;
- status de ingestão, extração e revisão;
- relações com edital, disciplina, tópico, prova e questões.

### Pipeline de ingestão
1. Upload ou registro de URL de fonte autorizada.
2. Validação de tipo, tamanho, hash, malware e duplicidade.
3. Armazenamento privado e metadados no banco.
4. Extração de texto; OCR somente quando necessário.
5. Preservação da ordem, páginas, tabelas, imagens e referências.
6. Segmentação em unidades documentais.
7. Classificação assistida por IA em concurso, edital, disciplina e tópico.
8. Extração de questões e gabaritos com proveniência por página.
9. Validação automática de integridade e consistência.
10. Revisão humana para baixa confiança, divergência ou conteúdo crítico.
11. Publicação somente após aprovação; versionamento e trilha de auditoria.

Nunca apresentar extração/OCR como transcrição perfeita. Manter vínculo com página e documento original para conferência.

### Direitos e acesso
A existência pública de um PDF não implica autorização para republicá-lo. Registrar licença e permissões. Quando redistribuição não for autorizada, armazenar metadados e link para a fonte oficial, sem disponibilizar cópia. Aplicar políticas de acesso e retenção por tipo de material.

## 4. Banco de questões

Cada questão deverá suportar:
- enunciado, instruções, itens/alternativas e anexos;
- tipo de resposta (certo/errado, múltipla escolha, resposta curta etc.);
- concurso, edital, banca, prova, ano e identificação original;
- disciplina, tópico e subtema vinculados à taxonomia versionada;
- gabarito por versão e status (preliminar, definitivo, anulado, pendente);
- explicação, fundamento, fonte e referência de página;
- dificuldade estimada e método de estimativa;
- origem (oficial, licenciada, autoral, gerada por IA);
- status editorial (rascunho, em revisão, validada, publicada, retirada);
- histórico de alterações, autor/revisor e timestamps.

Questões oficiais devem preservar enunciado e gabarito conforme a fonte e suas retificações. Questões geradas devem ser identificadas como autorais/IA e nunca confundidas com questões oficiais.

## 5. Simulados e motor de provas

O motor de prova deve ser independente da interface e baseado em configuração versionada:
- formato de item e instruções;
- quantidade e distribuição por disciplina/tópico;
- duração, navegação, marcação e possibilidade de alteração;
- política de resposta em branco;
- regra de pontuação, penalidade, anulação e arredondamento;
- ordem fixa ou aleatória e critérios de seleção;
- versão da regra aplicada ao iniciar a tentativa.

Modos: prova histórica, simulado integral por edital, por disciplina, por assunto, por banca, diagnóstico, adaptativo e personalizado.

Uma tentativa iniciada deve congelar a configuração e o conjunto de questões utilizados, para que mudanças futuras não alterem retroativamente o resultado. Autosave, retomada segura, idempotência e registro de eventos são requisitos.

Não presumir que toda prova de uma banca usa a mesma regra. A regra deve vir do edital/prova específica e ser exibida ao candidato antes do início.

## 6. PDFs e impressão

Gerar documentos por templates determinísticos, não por composição visual livre da IA:
- caderno de questões;
- folha de respostas;
- gabarito separado;
- gabarito comentado;
- caderno de erros;
- relatório de desempenho;
- plano de estudos.

Requisitos: paginação estável, cabeçalhos, numeração, identificação do concurso/prova, fontes legíveis, quebras controladas, suporte a imagens/tabelas, versão do documento e opção de ocultar respostas. Validar PDFs com testes de conteúdo, integridade e renderização.

## 7. Geração assistida de questões

A geração recebe contexto delimitado: edital/tópico, fontes aprovadas, formato da banca, objetivo pedagógico, dificuldade e perfil de erro do aluno. Deve produzir questão, resposta, justificativa, explicação dos distratores/armadilha, referências e metadados.

Pipeline: gerar → validar estrutura → verificar aderência ao edital → conferir fontes e gabarito → detectar duplicidade → avaliar ambiguidade → revisão humana quando necessário → publicar com identificação de origem e versão do modelo/prompt.

Não gerar questões que simulem estatísticas ou fatos sem evidência. Não usar material protegido como base para reproduzir questões substancialmente semelhantes sem autorização.

## 8. Inteligência de banca

Construir perfis por banca e período a partir de provas catalogadas e amostras identificáveis. Análises possíveis:
- frequência e distribuição temática;
- recorrência e mudança histórica;
- formatos e complexidade observada;
- literalidade, interpretação e aplicação;
- padrões linguísticos e armadilhas classificadas;
- incidência de legislação, jurisprudência e atualidades.

Cada insight deve informar quantidade de provas/questões, período, método e nível de confiança. Distinguir estatística observada de hipótese. Não prometer previsão de questões futuras.

## 9. Coach de prova

Orientações de leitura, gestão de tempo, decisão de resposta, controle de risco, revisão e estratégia devem ser vinculadas ao formato real da prova. O sistema pode identificar padrões pessoais (pressa, troca de resposta, erro por exceção, desconhecimento, interpretação) e oferecer treinamento específico.

## 10. Evolução e domínio

Não reduzir domínio a percentual bruto de acertos. Considerar quantidade de evidências, dificuldade, recência, consistência, retenção, tempo, confiança e desempenho em simulados. Exibir metodologia, amostra e incerteza. Evitar rótulo de domínio com amostra insuficiente.

Métricas: cobertura do edital, precisão, volume, tempo por questão, retenção, recorrência de erros, consistência, desempenho por banca/disciplina/tópico, revisões e desempenho sob tempo.

## 11. Mentor IA e automações

O mentor usa somente dados permitidos do aluno e ferramentas com contratos explícitos. Deve:
- explicar questões e conceitos com fontes;
- propor plano e revisões;
- resumir evolução e justificar prioridades;
- sugerir questões e simulados;
- detectar lacunas e padrões de erro;
- executar automações permitidas com registro.

A IA não pode alterar gabaritos oficiais, pontuação, tentativas ou dados sensíveis sem regras determinísticas e autorização. Registrar modelo, versão de prompt, fontes consultadas, resultado, custo e ações executadas. Implementar limites de custo, rate limiting, timeout, fallback e monitoramento.

## 12. Arquitetura e limites de responsabilidade

Preservar a stack existente até auditoria demonstrar necessidade de mudança. Preferir módulos de domínio bem definidos no monólito atual antes de microserviços.

Motores determinísticos: provas/pontuação, persistência de tentativas, revisão, cálculo de indicadores, permissões e geração de PDF.
Camada IA: classificação assistida, explicação, geração de questões, análise textual e recomendações.
Infraestrutura: PostgreSQL/Supabase, RLS, storage privado, jobs assíncronos, logs, observabilidade e CI.

## 13. Roadmap de execução

### P0 — Identidade e integridade da fundação
- identidade visual própria (favicon, metadados, título, manifest e assets);
- auditoria de autenticação, autorização, RLS, migrations, dependências e testes;
- estabelecer ambientes e rotina de sincronização/CI.

### P1 — Modelo multi-concurso e biblioteca
- taxonomia versionada e entidades concurso/edital/banca/cargo;
- documentos e proveniência;
- storage privado e políticas de acesso;
- ingestão, extração, OCR, classificação e revisão.

### P2 — Questões confiáveis
- schema completo de questões, itens, gabaritos versionados e fontes;
- importação, revisão e publicação;
- resolução, histórico, favoritos e caderno de erros.

### P3 — Simulados e impressão
- configuração de prova por edital;
- tentativas resilientes e correção;
- templates PDF e folha de respostas;
- testes de fidelidade e pontuação.

### P4 — Aprendizagem adaptativa
- revisões, domínio, analytics e planejamento;
- recomendações explicáveis e acompanhamento de evolução.

### P5 — Inteligência e IA
- geração validada de questões;
- inteligência de banca com evidências;
- coach de prova e mentor contextual;
- automações com observabilidade e controle de custos.

### P6 — Expansão
- cadastro de novos concursos, bancas, cargos e taxonomias;
- templates de prova adicionais;
- operação, escalabilidade e melhoria contínua.

## 14. Critérios de aceite transversais

Uma funcionalidade não está concluída apenas porque a tela existe. Exigir:
- fluxo funcional de ponta a ponta;
- persistência real e isolamento entre usuários;
- validação de entradas e erros recuperáveis;
- testes unitários e integração para regras críticas;
- testes end-to-end dos fluxos principais;
- acessibilidade e responsividade;
- logs sem exposição de segredos ou dados pessoais;
- documentação de configuração e operação;
- evidência de build/teste executados;
- estado no roadmap atualizado com evidência.

## 15. Protocolo de trabalho para assistentes e colaboradores

1. Ler este plano, README, AGENTS.md e roadmap antes de alterar código.
2. Inspecionar a implementação atual; não presumir que algo não existe nem duplicar motores.
3. Declarar arquivos que serão alterados, dependências e riscos antes de mudanças grandes.
4. Fazer mudanças pequenas, coesas e revisáveis.
5. Não alterar migrations já aplicadas; criar migration incremental.
6. Não editar diretamente produção nem expor valores de .env.
7. Não inventar documentos, fontes, gabaritos, dados de desempenho ou resultados de testes.
8. Executar testes adequados e relatar exatamente comandos e resultados.
9. Atualizar documentação e roadmap na mesma entrega.
10. Não afirmar que algo foi salvo, sincronizado, implantado ou testado sem evidência.
11. Evitar conflitos: um responsável por arquivo/feature por vez; registrar commits e arquivos tocados.
12. Priorizar entrega funcional e segura sobre protótipos visuais sem integração.

## 16. Definição de pronto do produto

O produto estará operacional quando um candidato puder selecionar um concurso e edital, acessar documentos permitidos, estudar o conteúdo, resolver questões confiáveis, realizar simulados com regras corretas, imprimir materiais, acompanhar evolução baseada em evidências e receber orientação contextual — com dados protegidos, fontes rastreáveis e operação monitorada.
