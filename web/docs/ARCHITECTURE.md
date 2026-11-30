# Arquitetura do Trivia Web

Mapa central para localizar qualquer tela, rota, arquivo de estilo, endpoint tRPC e tabela do banco sem precisar caçar em arquivos monolíticos.

## Visão geral

```
web/
  client/src/
    app/            Shell, Portal, nav.ts (fonte única das rotas/menu), layers.ts, storage.ts, types.ts
    features/       Uma pasta por área do produto (View + subcomponentes + CSS da área)
    components/     Componentes compartilhados (ui/, Mark, PageHeader, LmsLoginDialog, ErrorBoundary)
    styles/         tokens.css (Tailwind, variáveis, fontes) e base.css (classes compartilhadas)
    lib/            trpc.ts, lms-auth.ts, exportStudyPdf.ts, utils.ts
  server/
    _core/          Infra (index.ts, trpc.ts, context.ts, cookies.ts, env.ts, db.ts, sdk.ts, lmsAuth.ts, vite.ts)
    modules/        Um diretório por domínio: router.ts (tRPC) + queries.ts (Drizzle)
    integrations/   frappe/ (client.ts, contentAdapter.ts, router.ts)
    services/       Serviços externos isolados (llm.ts, storage.ts, reminders.ts, notify.ts)
    routers.ts      Composição do appRouter
  drizzle/schema.ts Definição das tabelas MySQL
```

## Mapa: Tela → Rota → Client → Server → Tabelas

| Tela | Rota (`wouter`) | Pasta do client | Módulo(s) do server | Tabelas (`drizzle/schema.ts`) |
|---|---|---|---|---|
| Apresentação | `/apresentacao` (e `/` deslogado) | `features/landing/` | — (consulta `/api/downloads/desktop-info`) | — |
| Hoje (Dashboard) | `/hoje` (e `/` logado → redireciona) | `features/dashboard/` | `layers`, `gamification`, `attempts`, `calendar`, `content`, `reminders` | `attempts`, `gamification_profiles`, `study_goals`, `tracks`, `modules`, `study_reminders` |
| Minha rota | `/rota` | `features/route/` | `content` | `tracks`, `modules`, `subjects` |
| Questões | `/questoes` | `features/questions/` | `content`, `questions`, `attempts`, `review` | `questions`, `question_comments`, `subjects`, `attempts`, `review_items` |
| Simulados | `/simulados` | `features/mock-exams/` | `content`, `attempts`, `gamification` | `questions`, `attempts`, `gamification_profiles` |
| Montar simulado | `/montar-simulado` | `features/exam-builder/` | `content` (`generateExam`), `materials` (`subjects`) | `questions`, `subjects` |
| Revisar | `/revisar` | `features/review/` | `review` | `review_items`, `questions` |
| Caderno de erros | `/caderno` | `features/notebook/` | — (estado local em `trivia-notebook`) | — |
| Tutor de estudos | `/tutor` | `features/tutor/` | `tutor`, `services/llm.ts` | `attempts` |
| Plano IA | `/plano` | `features/plan/` | `layers`, `attempts`, `calendar` | `attempts`, `study_goals` |
| Estatísticas | `/estatisticas` | `features/stats/` | `attempts`, `gamification` | `attempts`, `gamification_profiles` |
| Evolução | `/evolucao` | `features/evolution/` | `layers`, `attempts`, `content` | `attempts`, `tracks`, `modules` |
| Meus resumos | `/resumos` | `features/materials/` | `materials`, `services/storage.ts` | `study_summaries`, `professor_materials`, `subjects` |
| Calendário | `/calendario` | `features/calendar/` | `calendar`, `reminders`, `services/reminders.ts` | `study_goals`, `study_reminders`, `attempts` |
| Comunidade | `/comunidade` | `features/community/` | `community` | `community_posts`, `community_replies`, `users` |
| Conquistas | `/conquistas` | `features/achievements/` | `achievements` (`shareCards`), `gamification` | `share_cards`, `share_card_posts`, `share_card_reactions`, `share_card_comments`, `share_card_reports`, `achievements` |
| Notificações | `/notificacoes` | `features/notifications/` | `notifications` | `notifications`, `layer_alert_preferences` |
| Painel do Professor | `/professor` | `features/professor/` | `professor`, `materials`, `questions`, `integrations/frappe/` | `users`, `attempts`, `questions`, `question_comments`, `professor_materials`, `tracks`, `modules` |
| Administração | `/admin` | `features/admin/` | `admin` (`adminAccess`, `moderation`), `content`, `integrations/frappe/` | `admin_permissions`, `share_card_reports`, `share_card_posts`, `subjects`, `tracks`, `modules`, `questions` |

## Roteamento e Navegação

- `client/src/app/nav.ts` é a fonte única de verdade para `VIEW_ROUTES`, grupos do menu lateral (`NAV_GROUPS`) e visibilidade por papel (`visibleNavGroups`).
- `client/src/App.tsx` registra todas as rotas dentro do `<Switch>` do `wouter` (preservando `window.__WOUTER_ROUTES__`).
- `client/src/app/Portal.tsx` lê a rota atual via `useLocation()`, redireciona `/` para `/hoje` quando autenticado (ou em prévia), e renderiza a view correspondente dentro do `Shell`.

## Serviços isolados (`server/services/`)

Estes serviços encapsulam integrações que ainda usam o gateway legado Forge/Heartbeat (`BUILT_IN_FORGE_API_URL`, `BUILT_IN_FORGE_API_KEY`, `OAUTH_SERVER_URL`). Cada arquivo tem `TODO(replace-manus)` indicando o ponto exato de substituição:

- `server/services/llm.ts` — `invokeLLM` (usado pelo `tutor`)
- `server/services/storage.ts` — `storagePut` e rotas `/storage/*` + `/manus-storage/*` (usado por `materials`)
- `server/services/reminders.ts` — `scheduleReminder` e `authenticateReminderCallback` em `/api/scheduled/studyReminder` (usado por `reminders`)
- `server/services/notify.ts` — `notifyOwner` (usado por `_core/systemRouter.ts`)
