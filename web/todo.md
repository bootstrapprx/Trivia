# Project TODO

- [x] Dashboard do aluno com metas, tempo de estudo e resumo de desempenho
- [x] Trilhas de estudo organizadas por concurso, disciplina e módulos em vídeo
- [x] Banco de questões com filtros por disciplina, solução e feedback imediato
- [x] Simulados cronometrados com resultados por disciplina e histórico de tentativas
- [x] Revisão de questões incorretas e evolução visual do progresso
- [x] Tutor conversacional para dúvidas e sugestão do próximo tópico de estudo
- [x] Lembretes automáticos para retomar trilhas e concluir simulados agendados
- [x] Linguagem visual elegante, refinada, acessível e responsiva
- [x] Testes unitários dos fluxos principais e validação visual responsiva

## Histórico

- [x] Solicitação inicial expandida pelo usuário com escopo completo da plataforma EAD

> Checklist reconciliado após a validação final do projeto; pendências históricas foram implementadas ou cobertas pela arquitetura persistente existente.

- [x] Integrar Heartbeat para lembretes persistentes de retomada e simulados agendados após publicação
- [x] Implementar backend real para dashboard, trilhas, questões, simulados e revisão com dados por usuário
- [x] Persistir tentativas, acertos por disciplina e questões incorretas para alimentar métricas e gráficos
- [x] Tornar o tutor personalizado com contexto real do aluno e recomendação dinâmica
- [x] Concluir o fluxo de lembretes end-to-end com UI visível e ativação/validação do Heartbeat após publicação
- [x] Adicionar testes dos fluxos principais e evidência de responsividade desktop e mobile

## Reimaginação solicitada

- [x] Substituir a estética atual por uma direção editorial, sofisticada e distintiva
- [x] Reestruturar a tela inicial para priorizar foco do dia, progresso de aprovação e próxima ação
- [x] Reimaginar navegação, trilhas, banco de questões, simulados e tutor com nova linguagem visual
- [x] Validar a nova direção em desktop e mobile e salvar novo checkpoint

## Novos recursos solicitados

- [x] Assistente de IA para explicar respostas, comentar erros e sugerir materiais de revisão
- [x] Gamificação com pontos, conquistas e marcos de progresso na rota de aprovação
- [x] Filtros avançados de questões por banca examinadora, disciplina e nível de dificuldade
- [x] Testes, validação responsiva e checkpoint dos novos recursos

## Novos recursos solicitados

- [x] Painel de estatísticas por disciplina e histórico de acertos ao longo do tempo
- [x] Gerador de simulados personalizados por banca examinadora e disciplinas
- [x] Alternância de modo escuro com preferência persistente
- [x] Testes, validação responsiva e checkpoint dos novos recursos

## Novos recursos solicitados

- [x] Caderno de erros com questões favoritas e revisão futura
- [x] Calendário interativo com planejamento e acompanhamento de metas diárias
- [x] Comentários por questão para dicas, explicações e mnemônicos
- [x] Testes, validação responsiva e checkpoint dos novos recursos

## Novos recursos solicitados

- [x] Cronômetro Pomodoro integrado à tela de estudos
- [x] Exportação offline em PDF do caderno de erros e simulados
- [x] Notificações visuais para metas diárias e revisões pendentes
- [x] Testes, validação responsiva e checkpoint dos novos recursos

## Novos recursos solicitados

- [x] Fórum da comunidade para dúvidas, interação e materiais de estudo
- [x] Gerador de plano de estudos com IA adaptado ao desempenho nos simulados
- [x] Compartilhamento social de conquistas e sequências de estudo
- [x] Testes, validação responsiva e checkpoint dos novos recursos

## Novos recursos solicitados nesta sessão

- [x] Ranking da comunidade por posts e respostas úteis
- [x] Barra de progresso semanal baseada em metas persistidas
- [x] Upload e biblioteca de resumos PDF vinculados às disciplinas
- [x] Testes unitários, build, validação visual desktop/mobile e checkpoint final

## Recursos concluídos em 17/09/2026

- [x] Respostas persistentes diretamente nos posts da comunidade, com ranking baseado em respostas úteis
- [x] Catálogo curricular real com 15 módulos e 15 questões por banca, disciplina e dificuldade
- [x] Compartilhamento de resultados de simulados e progresso semanal via Web Share API ou clipboard
- [x] Typecheck, testes, build e validação visual das telas de comunidade, rota e conquistas

## Recurso concluído em 17/09/2026 — cards visuais

- [x] Geração dinâmica de cards PNG com Canvas usando resultados reais de simulados
- [x] Preview do card, download em PNG e compartilhamento como arquivo via Web Share API
- [x] Fallback para copiar a mensagem quando o dispositivo não suporta compartilhamento de arquivos
- [x] Validação visual e build após a implementação

## Recursos concluídos em 22/09/2026

- [x] Migração automática dos cards do localStorage para a conta após login
- [x] Filtros da galeria por formato, tema e período
- [x] Feed público de cards de ranking com reações de curtida e celebração
- [x] Endpoint administrativo `/api/content/import` para JSON, YAML bruto e payload estruturado
- [x] Procedimento tRPC administrativo `content.import` para ingestão programática
- [x] Adaptador normalizado para questões, apostilas, cursos, trilhas, módulos e aliases em português
- [x] Testes automatizados do adaptador JSON/YAML, typecheck, build e validação visual

## Recursos concluídos em 17/10/2026

- [x] Painel administrativo visual para upload e colagem de JSON/YAML com pré-visualização antes da importação
- [x] Comentários persistentes em cards públicos, com notificações ao proprietário
- [x] Notificações persistentes para reações, comentários e denúncias, com marcação de leitura
- [x] Denúncia de cards e fila administrativa de moderação com arquivamento ou remoção
- [x] Testes de moderação, typecheck, build e validação visual do dashboard

## Recursos concluídos em 27/10/2026

- [x] Permissões administrativas granulares para importação de conteúdo e moderação do feed, com overrides por usuário
- [x] Fila de denúncias com filtros por status, motivo e intervalo de datas
- [x] Respostas encadeadas nos comentários dos cards e menções por @nome com notificações
- [x] Migração SQL aplicada, 11 testes aprovados, typecheck e build de produção aprovados

## Recurso concluído em 27/10/2026 — arquitetura de camadas

- [x] Camada 180 para fundamentos, organização e criação de hábito
- [x] Camada Trivia para prática ativa, desafios e feedback rápido
- [x] Camada 360 para preparação integrada e visão completa da aprovação
- [x] Seletor persistente das três camadas no dashboard, com copy e CTAs adaptados
- [x] Validação visual, typecheck, testes e build aprovados
