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

## Catálogo de questões e DocTypes (verificado em 2026-12-02)

`LMS Course` é o agregado do curso e referencia capítulos por `chapters.chapter`. `Course Chapter` liga-se ao curso e mantém a ordem por `lessons.lesson`, que aponta para `Course Lesson`; a lição também referencia seu capítulo e deriva dele o curso. `Course Lesson` contém campos de conteúdo (`content`, `body`), vídeo (`youtube`), identificador de quiz (`quiz_id`) e pergunta de atividade (`question`). `LMS Quiz` tem suas configurações e uma tabela `questions` de `LMS Quiz Question`; a pergunta associada é um registro de `LMS Question`. Os esquemas definem campos e relações, não os dados concretos de cada registro.

`LMS Question` fornece `question`, `type`, `marks`, `multiple`, até dez pares `option_1…option_10` e `is_correct_1…is_correct_10`, além de `explanation_1…explanation_10`. No Trivia Sync, campos customizados como `trivia_status`, `trivia_answer_key_pending`, `trivia_deprecated`, `trivia_source_license`, `trivia_banca`, `trivia_materia`, `trivia_assunto` e metadados de dificuldade implementam a governança editorial ausente no DocType padrão. O catálogo exporta questões `Ready`, não depreciadas, sem chave pendente e com licença. Trivia Sync projeta o conteúdo editorial; não se altera o app Frappe LMS externo.

O REST genérico oferece `GET /api/resource/{DocType}` e `GET /api/resource/{DocType}/{name}` para leitura. `POST`, `PUT` e `DELETE` também existem, sujeitos à autenticação e permissões. Limite campos com `fields`/`filters` e mantenha credenciais no servidor. O método customizado de catálogo é `GET /api/method/trivia_sync.api.export_trivia_catalog`, restrito a papéis autorizados, e retorna `subjects`, `tracks`, `questions` e, opcionalmente, `materials`. As questões exportam opções, `answerIndex` para compatibilidade, `correctAnswerIndices`, explicação, licença e `sourceId`. Trivia faz o pull server-to-server; o fallback usa REST por DocType. O backend Trivia persiste o catálogo; tentativas, progresso e interações do aluno ficam no Trivia, enquanto submissões de quizzes e avaliação nativa ficam no domínio LMS. A sincronização deve ser idempotente por `source`/`sourceId` e não apagar questões, quizzes ou submissões existentes.

Referências de esquema: [LMS Question](https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/lms_question/lms_question.json), [LMS Quiz](https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/lms_quiz/lms_quiz.json), [LMS Course](https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/lms_course/lms_course.json), [Course Chapter](https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/course_chapter/course_chapter.json), [Course Lesson](https://raw.githubusercontent.com/frappe/lms/develop/lms/lms/doctype/course_lesson/course_lesson.json) e [REST API do Frappe](https://docs.frappe.io/framework/user/en/api/rest). A política de credenciais e permissões efetiva deve ser confirmada na instância implantada.
