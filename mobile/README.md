# Trivia Mobile

Versão móvel da plataforma **Trivia** para Android e iOS, construída com Expo Router, React Native e TypeScript. Este diretório faz parte da mesma plataforma Trivia; a versão web está em `../web/`.

## Experiência

A navegação inferior reúne **Início**, **Agenda**, **Praticar**, **Evolução** e **Perfil**. Praticar abre duas rotas próprias: **Quiz/Trivia**, com múltipla escolha, feedback, explicação e resultado; e **Simulados**, com execução das questões e resultado final.

O Início apresenta a trilha de estudo Trivia → 180 → 360, a meta diária, pontos e sequência; a Agenda mostra uma semana com sessões planejadas; Evolução reúne tempo, conquistas e sequência; Perfil permite ajustar a meta diária.

## Estado atual da implementação

O app compartilha a identidade e o propósito da plataforma Trivia. Na implementação atual, parte do conteúdo de prática e do estado de estudo ainda é local/demonstrativo no dispositivo:

- Conteúdos de Quiz/Trivia e Simulados estão em `lib/practice-content.ts`.
- O estado de estudo é persistido localmente no AsyncStorage deste dispositivo (`trivia.study-state.v1`) por `lib/study-store.tsx`.
- A conta é conectada com usuário e senha do LMS na tela `app/login.tsx`; o backend do app valida as credenciais no Frappe e guarda a sessão (SecureStore no nativo, cookie na web). O progresso de estudo e as respostas dos quizzes ainda não são sincronizados com a API/banco.

Esses limites são do estado atual do app móvel, não da definição da plataforma Trivia.

## Backend e conteúdo

A plataforma Trivia utiliza o backend da aplicação para autenticação, progresso e interações. O conteúdo de cursos e questões e as credenciais dos alunos vêm do Frappe LMS publicado em `https://trivia.kodoo.online`. O backend do app (`server/_core/lmsAuth.ts`) valida o login no LMS e emite a sessão do Trivia; a integração de conteúdo fica no servidor web (`../web/server/frappeLms.ts`; ver `../web/docs/frappe-lms-api-notes.md`). Frappe LMS não é o backend de progresso da aplicação.

## Estrutura

- `app/(tabs)/` — telas e navegação inferior, incluindo a área Praticar.
- `app/login.tsx` — login com credenciais do LMS.
- `app/quiz.tsx` e `app/simulados.tsx` — rotas dos fluxos de Quiz/Trivia e Simulados.
- `lib/practice-content.ts` — conteúdo de prática local/demonstrativo atual.
- `lib/study-store.tsx` — estado de estudo e persistência local.
- `components/study-screen.tsx` — composição de tela, safe areas e estilos da marca.
- `assets/images/` — ícones, splash e favicon do app.
- `app.config.ts` — configuração Expo/Android/iOS do projeto.

## Desenvolvimento

O ambiente de desenvolvimento usa Metro em `8081` e API em `3000`. No fluxo atual, os processos podem ser executados como `metro` (`pnpm dev:metro`) e `api` (`pnpm dev:server`). Para alterações de schema do starter, `pnpm db:push` sincroniza o schema base existente.

O login usa o LMS em `https://trivia.kodoo.online` por padrão; `FRAPPE_LMS_BASE_URL` sobrescreve essa URL no servidor. Em Android/iOS, defina `EXPO_PUBLIC_API_BASE_URL` com a URL da API do Trivia (ex.: `http://192.168.1.10:3000`). No Expo Web, o cliente troca automaticamente o prefixo `8081-` do hostname por `3000-`; se usar `localhost`, configure `EXPO_PACKAGER_PROXY_URL=http://localhost:8081` para liberar CORS.

Verificações:

```bash
pnpm check
pnpm lint
npx expo export --platform web
```

## Builds Android/iOS e publicação

Nenhum APK/AAB, build iOS/TestFlight ou publicação em loja foi realizado. Para produzir artefatos nativos, use o fluxo de build apropriado após revisar código e configuração. A distribuição depende de credenciais/certificados de assinatura, contas de desenvolvedor Google Play e Apple, e requisitos de listagem/revisão das lojas. Isso não significa que o aplicativo esteja publicado.
