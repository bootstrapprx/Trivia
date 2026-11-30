# AGENTS.md

## Produto e escopo

- O produto é **Trivia** (nome exato), uma plataforma do aluno para preparação em concursos. `web/` e `mobile/` são apenas versões do mesmo app: web, Android e iOS. Não trate o mobile como produto independente nem reintroduza nomes antigos (`trivia360`, `Aprova360`, `tri-via`).
- Backend da aplicação e origem do conteúdo são coisas distintas: auth, progresso e interações ficam no backend tRPC/Express; questões, trilhas e cursos vêm do **Frappe LMS**, integrado em `web/server/frappeLms.ts` e documentado em `web/docs/frappe-lms-api-notes.md`. Não chame o Frappe de "backend do Trivia" nem faça o browser falar com ele diretamente.
- Login: as credenciais vêm do LMS publicado em `https://trivia.kodoo.online`. `POST /api/auth/login` existe no backend web (`web/server/_core/lmsAuth.ts`) e no backend mobile (`mobile/server/_core/lmsAuth.ts`): o servidor do Trivia valida usuário/senha no Frappe e emite a sessão do Trivia (cookie `app_session_id` no web; cookie e Bearer token no mobile). Manus OAuth e o runtime de preview foram removidos.
- A marca oficial está em `Glossy Trivia Concursos Badge.png` na raiz. Derivados usados: `web/client/public/trivia-logo.png` (favicon e marca lateral) e `mobile/assets/images/` (ícone, splash, favicon, adaptive icons e logo do cabeçalho).
- Serviços legados ainda ativos (LLM, storage, lembretes/heartbeat e notify) ficam isolados em `web/server/services/` e `mobile/server/services/` com comentários `TODO(replace-manus)` para substituição futura (ainda leem `BUILT_IN_FORGE_*`; no web, `reminders.ts` também lê `OAUTH_SERVER_URL`).

## Estrutura

- Não há workspace raiz: `web/` (`name: trivia-web`) e `mobile/` (`name: trivia-mobile`) são projetos pnpm independentes, com lockfiles próprios e versões pinadas diferentes (`web`: 10.4.1, `mobile`: 9.12.0). O `Taskfile.yml` na raiz apenas orquestra comandos; use `task <nome>` de qualquer lugar do repositório.
- `mobile/.npmrc` usa `node-linker=hoisted`; mantenha isso para resolução React Native.
- Identidade mobile: `app.config.ts` e `constants/oauth.ts` usam bundle id `app.trivia.mobile` e scheme `trivia`; mantenha os dois arquivos sincronizados. `constants/oauth.ts` hoje guarda só a URL da API, as chaves de sessão e o scheme — não há mais fluxo OAuth. O app ainda usa conteúdo de prática local em `lib/practice-content.ts` e estado em `lib/study-store.tsx` (`trivia.study-state.v1`).
- Web: veja o mapa completo em `web/docs/ARCHITECTURE.md`. O frontend fica organizado em `client/src/app/` (`Portal.tsx`, `Shell.tsx`, `nav.ts` como fonte única das rotas `/hoje`, `/questoes`, `/simulados`, etc.) e `client/src/features/<área>/` (view + subcomponentes + CSS da área). O backend fica em `server/modules/<domínio>/{router,queries}.ts`, `server/integrations/frappe/`, `server/services/` e `server/routers.ts` (composição). Preferências locais usam as chaves `trivia-*` no localStorage.

## Comandos

- Raiz: `task --list-all` mostra as tarefas. `task check`, `task test`, `task build`, `task appimage`, `task apk`, `task aab`, `task ios`, `task release` e `task clean` são os atalhos oficiais; `task install` instala os dois projetos com as versões pinadas de pnpm.
- AppImage: `task appimage` depende de `build:web` e usa Electron (`web/desktop/main.cjs`, `web/electron-builder.yml`, ícone em `web/desktop/icon.png`); o artefato vai para `web/dist/appimage/`. O processo principal inicia `web/dist/index.js` com `ELECTRON_RUN_AS_NODE=1` e `PORT=3789`.
- APK/iOS: `task apk`, `task aab` e `task ios` usam EAS Build com os perfis de `mobile/eas.json` e exigem `EXPO_TOKEN` (ou `eas login`) e repositório git. Em Linux, iOS só via EAS; `task apk:local` exige Android SDK e usa `expo prebuild` + Gradle.
- Web: `pnpm dev` sobe Express/tRPC com Vite em middleware, tentando a porta 3000 e caindo para a próxima livre (até 20 portas). `pnpm build` roda `vite build` e depois empacota o servidor com esbuild em `dist/`; `pnpm start` serve o build.
- Web: `pnpm check` (tsc, exclui `**/*.test.ts`), `pnpm test`, `pnpm format`. Não existe script `lint`. Teste único: `pnpm test server/contentAdapter.test.ts`. O vitest só descobre `server/**/*.test.ts` / `*.spec.ts` em ambiente node; não há testes de client.
- O servidor de produção/AppImage não pode importar `vite` nem `vite.config.ts`: `web/server/_core/vite.ts` carrega o Vite sob demanda apenas em desenvolvimento. `dist/index.js` precisa subir sem devDependencies; o smoke test do AppImage roda o binário com `ELECTRON_RUN_AS_NODE=1` e uma porta própria.
- Web: `pnpm db:push` é `drizzle-kit generate && drizzle-kit migrate`, não `drizzle-kit push`. `DATABASE_URL` é obrigatório (drizzle.config.ts falha sem ele). Migrações ficam em `web/drizzle/`.
- Mobile: `pnpm dev` roda API e Metro web em paralelo: API na porta fixa `3000`, Metro na `8081`. Se os dois projetos subirem juntos, o web sai da 3000 mas o mobile não. `dev:metro` usa `EXPO_USE_METRO_WORKSPACE_ROOT=1` e `--web`.
- Mobile: `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm format` e a verificação do README `npx expo export --platform web`. Testes ficam em `tests/` (sem vitest.config.ts); teste único: `pnpm test tests/cors.test.ts`.

## Quirks que valem manter

- Aliases do web (`@` → `client/src`, `@shared` → `shared`, `@assets` → `attached_assets`) aparecem em vite.config.ts, vitest.config.ts e tsconfig.json; mantenha sincronizados. Tailwind v4 entra pelo plugin do Vite.
- `web/patches/wouter@3.7.1.patch` é aplicado por pnpm `patchedDependencies` para expor `window.__WOUTER_ROUTES__`; não remova em upgrades.
- Camadas de aprendizagem: `trivia` (base) → `180` (prática) → `360` (aprovação), desbloqueio aos 70% de prontidão; camada atual em localStorage `trivia-layer`. Queries autenticadas normalmente usam `enabled: Boolean(user)`.
- Importação de conteúdo é restrita a admin com capacidades por usuário (`import` / `moderate`) via `POST /api/content/import`, tRPC `content.import` ou `frappeLms.syncTrivia`.
- `app.config.ts` importa `scripts/load-env.js`: variáveis reais do ambiente vencem `.env`, e `VITE_*` / `OWNER_*` são mapeados para `EXPO_PUBLIC_*`. Só valores públicos entram em `extra` do Expo.
- No cliente tRPC v11 do mobile, `transformer: superjson` fica dentro de `httpBatchLink` (`lib/trpc.ts`); a URL da API vem de `EXPO_PUBLIC_API_BASE_URL` ou, na web, troca o prefixo `8081-` do hostname por `3000-`.
