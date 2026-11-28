# Trivia

Trivia é a plataforma de estudo para estudantes, disponível em três versões da mesma plataforma:

- **Web** (`web/`)
- **Android** (`mobile/`)
- **iOS** (`mobile/`)

O diretório `web/` concentra a versão web e o diretório `mobile/` concentra o app móvel Expo/React Native para Android e iOS.

## Arquitetura de conteúdo e backend

A plataforma Trivia separa o backend da aplicação da fonte externa de conteúdo:

- **Backend do Trivia (`https://trivia.kodoo.online`)**: endereço exclusivo do aluno (Web, Mobile e AppImage) e acesso diferenciado do Professor (página pessoal idêntica à do aluno + Dashboard Exclusivo do Professor). Responsável por sessão, progresso, simulados e comunidade.
- **Frappe LMS + `trivia_sync` (`https://kodoo.online`)**: domínio master e ponto de entrada do `professoradm` / equipe editorial para alimentar questões, cursos e materiais. A integração ocorre via BFF em `web/server/frappeLms.ts` e webhook `/api/integrations/frappe-lms/sync`; as notas técnicas estão em `web/docs/frappe-lms-api-notes.md`.

O Frappe em `https://kodoo.online` é a origem do acervo e das credenciais/papéis; o login acontece no app: o backend do Trivia em `https://trivia.kodoo.online` valida as credenciais server-to-server em `https://kodoo.online`, mapeia o papel (`user`, `professor` ou `admin`) e emite a própria sessão para Web, Mobile e AppImage. A senha nunca é enviada diretamente do navegador/app para o Frappe.

## Tarefas

O `Taskfile.yml` na raiz centraliza os comandos dos dois projetos. Execute `task --list-all` para ver tudo. Principais atalhos:

```bash
task install      # instala web e mobile com as versões pinadas de pnpm
task check        # checagem de tipos
task test         # testes
task build        # builds web e mobile-web
task appimage     # AppImage do Trivia Desktop em web/dist/appimage
task apk          # APK Android via EAS Build
task aab          # bundle Android para a Play Store via EAS Build
task ios          # app iOS (.ipa) via EAS Build
task release      # AppImage + APK + IPA
task clean        # remove artefatos de build
```

Builds nativos exigem autenticação do EAS (`EXPO_TOKEN` ou `eas login`), conta Expo e repositório git. Em Linux, o app iOS é gerado apenas na nuvem; `task apk:local` exige Android SDK e Java.

## Documentação

- [Web](web/)
- [Mobile](mobile/README.md)
- [Notas de integração com Frappe LMS](web/docs/frappe-lms-api-notes.md)
# Trivia
