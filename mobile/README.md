# Trivia Mobile

Versão móvel da plataforma **Trivia** para Android e iOS, construída com Expo Router, React Native e TypeScript. Este diretório faz parte da mesma plataforma Trivia; a versão web está em `../web/`.

## Experiência

A navegação inferior reúne **Início**, **Agenda**, **Praticar**, **Evolução** e **Perfil**. Praticar abre duas rotas próprias: **Quiz/Trivia**, com múltipla escolha, feedback, explicação e resultado; e **Simulados**, com execução das questões e resultado final.

O Início apresenta a trilha de estudo Trivia → 180 → 360, a meta diária, pontos e sequência; a Agenda mostra uma semana com sessões planejadas; Evolução reúne tempo, conquistas e sequência; Perfil permite ajustar a meta diária.

## Estado atual da implementação

Quiz e Simulados carregam questões importadas para as tabelas `questions` e `subjects` do banco Trivia. O servidor móvel verifica as respostas usando a chave armazenada no banco, grava o resultado em `attempts` e adiciona questões erradas ainda não abertas à fila `review_items`. Os resumos de atividades e XP são lidos das tabelas Trivia existentes; o cliente não escolhe pontuação ou recompensa.

A meta diária e os blocos da Agenda continuam sendo preferências/planejamento locais no AsyncStorage. Eles não são apresentados como tempo estudado, histórico sincronizado nem XP.

## Backend e conteúdo

A plataforma Trivia utiliza o backend da aplicação para autenticação, progresso e interações. O backend móvel (`server/_core/lmsAuth.ts`) valida o login no Frappe LMS e emite a sessão do Trivia. As questões são importadas pelo servidor web a partir do LMS; o Frappe não é o banco de progresso do aplicativo.

**Configuração obrigatória para aprendizagem:** `DATABASE_URL` no servidor móvel deve apontar para o mesmo banco MySQL/schema Trivia usado pelo servidor web, com as tabelas `users`, `subjects`, `questions`, `attempts`, `review_items` e `gamification_profiles`. Assim, a identidade do aluno e os registros ficam visíveis nos dois clientes. Se o banco não estiver configurado, não contiver tabelas importadas ou não reconhecer a conta, as telas mostram erro/vazio em vez de usar questões de demonstração. Não execute as migrações Drizzle próprias do mobile contra o banco compartilhado; as tabelas de aprendizagem e suas migrações pertencem ao web Trivia.

## Estrutura

- `app/(tabs)/` — telas e navegação inferior, incluindo a área Praticar.
- `app/login.tsx` — login com credenciais do LMS.
- `app/quiz.tsx` e `app/simulados.tsx` — rotas dos fluxos de Quiz/Trivia e Simulados.
- `server/learning.ts` — leituras do banco Trivia, verificação de respostas e gravação transacional de tentativas.
- `lib/study-store.tsx` — preferências e marcações de planejamento locais, sem recompensa ou métrica de desempenho.
- `components/study-screen.tsx` — composição de tela, safe areas e estilos da marca.
- `assets/images/` — ícones, splash e favicon do app.
- `app.config.ts` — configuração Expo/Android/iOS do projeto.

## Desenvolvimento

O ambiente de desenvolvimento usa Metro em `8081` e API em `3000`. No fluxo atual, os processos podem ser executados como `metro` (`pnpm dev:metro`) e `api` (`pnpm dev:server`). Para alterações de schema do starter, `pnpm db:push` sincroniza o schema base existente.

O login usa o LMS em `https://trivia.kodoo.online` por padrão; `FRAPPE_LMS_BASE_URL` sobrescreve essa URL no servidor. Em Android/iOS, defina `EXPO_PUBLIC_API_BASE_URL` com a URL da API do Trivia (ex.: `http://192.168.1.10:3000`). No Expo Web, o cliente troca automaticamente o prefixo `8081-` do hostname por `3000-`; se usar `localhost`, configure `EXPO_PACKAGER_PROXY_URL=http://localhost:8081` para liberar CORS. Configure também `DATABASE_URL` no processo do servidor mobile com a conexão do banco Trivia compartilhado; não use `DATABASE_URL` de produção em comandos locais de migração.

Verificações:

```bash
pnpm check
pnpm lint
npx expo export --platform web
```

## Builds Android/iOS e publicação

Nenhum APK/AAB, build iOS/TestFlight ou publicação em loja foi realizado. Para produzir artefatos nativos, use o fluxo de build apropriado após revisar código e configuração. A distribuição depende de credenciais/certificados de assinatura, contas de desenvolvedor Google Play e Apple, e requisitos de listagem/revisão das lojas. Isso não significa que o aplicativo esteja publicado.
