# Trivia

Trivia é a plataforma de estudo para estudantes, disponível em três versões da mesma plataforma:

- **Web** (`web/`)
- **Android** (`mobile/`)
- **iOS** (`mobile/`)

O diretório `web/` concentra a versão web e o diretório `mobile/` concentra o app móvel Expo/React Native para Android e iOS.

## Arquitetura de conteúdo e backend

A plataforma Trivia separa o backend da aplicação da fonte externa de conteúdo:

- **Backend do Trivia**: responsável por autenticação, progresso e interações dos usuários na plataforma.
- **Frappe LMS**: sistema externo que fornece cursos, questões e conteúdos de estudo. A integração é feita no servidor web em `web/server/frappeLms.ts`; as notas técnicas estão em `web/docs/frappe-lms-api-notes.md`.

O Frappe LMS é a origem do conteúdo e das credenciais dos alunos; ele não é o backend do Trivia. O login acontece no app: o backend do Trivia recebe usuário e senha, valida no LMS publicado em `https://trivia.kodoo.online` e emite a sessão do Trivia. A senha nunca é enviada diretamente do navegador/app para o LMS.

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
