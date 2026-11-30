# Frappe LMS — notas de integração

Fontes oficiais consultadas em 2026-11-02:

- https://docs.frappe.io/learning/introduction
- https://docs.frappe.io/framework/user/en/api/rest
- https://github.com/frappe/lms
- https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/lms_course/lms_course.json
- https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/course_chapter/course_chapter.json
- https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/course_lesson/course_lesson.json
- https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/lms_question/lms_question.json

## Decisões de integração

1. Frappe Learning possui hierarquia de cursos, capítulos e lições, além de vídeos, quizzes e assignments. A API REST do Frappe expõe DocTypes em `/api/resource/:doctype` e métodos em `/api/method/...`.
2. A autenticação server-to-server usa `Authorization: token api_key:api_secret`; as credenciais não devem chegar ao navegador.
3. Os DocTypes relevantes são `LMS Course`, `Course Chapter`, `Course Lesson`, `LMS Quiz` e `LMS Question`. Cursos publicados usam o campo `published`; cursos referenciam capítulos por `chapters.chapter`, capítulos referenciam lições por `lessons.lesson`, e lições carregam `title`, `body`, `content`, `youtube` e `quiz_id`.
4. A plataforma Trivia normaliza cursos publicados do Frappe em trilhas da camada `trivia`, capítulos em disciplina/contexto e lições em módulos. Os identificadores `source=frappe-lms` e `sourceId` tornam a sincronização idempotente.
5. O backend do Trivia inicia o pull. A mutação administrativa tRPC `syncTrivia` e o comando operacional `node dist/pull-lms.js` usam o mesmo cliente e gravam o catálogo no MySQL do Trivia. A prévia administrativa faz a leitura sem importar. O frontend nunca chama o Frappe diretamente.
6. O Frappe (`https://kodoo.online` com `lms` + `trivia_sync`) é o domínio master do `professoradm` e fonte externa de cursos, questões aprovadas e apostilas. Sessão, progresso, interações e o Dashboard do Professor permanecem no backend do Trivia (`https://trivia.kodoo.online`).
7. O login de alunos e professores usa `https://kodoo.online` como origem das credenciais e papéis (`trivia_sync.api.get_session_identity`): o backend do Trivia chama `POST /api/method/login` server-to-server, resolve o papel (`user`, `professor` ou `admin`) e emite a sessão unificada para Web, Mobile e AppImage. `FRAPPE_LMS_BASE_URL` sobrescreve a URL padrão (`https://kodoo.online`).
