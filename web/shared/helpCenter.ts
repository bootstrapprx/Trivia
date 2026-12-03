export type HelpCategoryId =
  | "conta"
  | "camadas"
  | "estudos"
  | "docentes"
  | "privacidade";

export type HelpCategory = {
  id: HelpCategoryId;
  label: string;
  summary: string;
};

export type HelpArticle = {
  id: string;
  category: HelpCategoryId;
  question: string;
  answer: string;
  tags: string[];
  actionLabel?: string;
  actionView?: "route" | "questions" | "mock" | "review" | "profile" | "cookies";
};

export const SUPPORT_TICKET_CATEGORIES = [
  { id: "acesso", label: "Acesso e Login LMS" },
  { id: "conteudo", label: "Questões, Trilhas e Simulados" },
  { id: "tecnico", label: "Erro Técnico ou Bug" },
  { id: "privacidade", label: "Termos, Cookies e LGPD" },
  { id: "outro", label: "Outros Assuntos" },
] as const;

export type SupportTicketCategory =
  (typeof SUPPORT_TICKET_CATEGORIES)[number]["id"];

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    id: "conta",
    label: "Conta & Acesso LMS",
    summary: "Login unificado com trivia.kodoo.online, senha e sincronização.",
  },
  {
    id: "camadas",
    label: "Método 3 Camadas",
    summary: "Como funciona a progressão Trivia → 180 → 360 (70% de prontidão).",
  },
  {
    id: "estudos",
    label: "Questões, Simulados & Revisão",
    summary: "Filtros por banca, caderno de erros, simulados e metas diárias.",
  },
  {
    id: "docentes",
    label: "Professores & Painel Docente",
    summary: "Perfis docentes, publicação de materiais e radar de erros.",
  },
  {
    id: "privacidade",
    label: "Termos, Cookies & LGPD",
    summary: "Acordo do usuário, consentimento de cookies e seus dados.",
  },
];

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: "login-lms",
    category: "conta",
    question: "Como faço login no Portal e no App Trivia?",
    answer:
      "O Trivia utiliza autenticação unificada com o LMS oficial (trivia.kodoo.online / kodoo.online). Use seu e-mail ou usuário cadastrado no LMS e sua senha. O servidor do Trivia valida suas credenciais de forma segura e sincroniza seu progresso entre Web, Desktop e Mobile.",
    tags: ["login", "senha", "lms", "kodoo", "entrar"],
  },
  {
    id: "esqueci-senha",
    category: "conta",
    question: "Esqueci minha senha ou não consigo acessar minha conta. O que fazer?",
    answer:
      "A redefinição de senha é gerenciada pelo provedor de identidade do LMS em trivia.kodoo.online. Se o problema persistir ou sua conta ainda não estiver vinculada, abra um chamado nesta Central de Ajuda informando seu e-mail cadastrado.",
    tags: ["senha", "recuperar", "bloqueio", "acesso"],
  },
  {
    id: "camadas-como-funciona",
    category: "camadas",
    question: "Como funcionam as camadas Trivia, 180 e 360?",
    answer:
      "A metodologia organiza sua preparação em três estágios: Trivia (Base: aulas, trilhas essenciais e metas de 25 minutos), 180 (Prática: baterias dirigidas por banca e caderno de erros) e 360 (Aprovação: simulados cronometrados, Plano IA e Tutor de estudos).",
    tags: ["camadas", "trivia", "180", "360", "metodologia"],
    actionLabel: "Ir para Minha rota",
    actionView: "route",
  },
  {
    id: "desbloqueio-70",
    category: "camadas",
    question: "Como desbloqueio a camada 180 e a camada 360?",
    answer:
      "Você começa na camada Trivia. Ao atingir pelo menos 70% de prontidão na avaliação da camada atual, a camada seguinte é desbloqueada automaticamente para sua conta.",
    tags: ["desbloqueio", "70%", "prontidao", "avaliacao"],
    actionLabel: "Ver Minha rota",
    actionView: "route",
  },
  {
    id: "questoes-bancas",
    category: "estudos",
    question: "Posso filtrar questões por banca, disciplina e órgão?",
    answer:
      "Sim. Na área de Questões você filtra por disciplina, banca (CEBRASPE, FGV, FCC, VUNESP, entre outras) e dificuldade. Também há seções dedicadas para Perguntas aleatórias e Específicas por órgão.",
    tags: ["questoes", "banca", "filtro", "orgao"],
    actionLabel: "Abrir Questões",
    actionView: "questions",
  },
  {
    id: "caderno-revisao",
    category: "estudos",
    question: "Como funciona a fila de revisão e o caderno de erros?",
    answer:
      "Sempre que você erra ou marca uma questão para revisão, ela entra no seu fluxo inteligente de revisão e no Caderno de Erros, permitindo retomar exatamente os pontos de maior hesitação.",
    tags: ["revisao", "caderno", "erros", "espacada"],
    actionLabel: "Ir para Revisar",
    actionView: "review",
  },
  {
    id: "simulados-tempo",
    category: "estudos",
    question: "Os simulados salvam meu histórico e tempo de prova?",
    answer:
      "Sim. Cada simulado finalizado registra acertos, total de questões, tempo gasto e desempenho por disciplina, alimentando suas Estatísticas e seu nível de prontidão.",
    tags: ["simulados", "tempo", "estatisticas", "historico"],
    actionLabel: "Abrir Simulados",
    actionView: "mock",
  },
  {
    id: "acesso-professor",
    category: "docentes",
    question: "Como funciona o acesso para Professores?",
    answer:
      "Usuários com papel docente no LMS (como Course Creator, Trivia Editor, Trivia Reviewer ou Moderator) recebem automaticamente acesso ao Painel do Professor no Portal Trivia, com termômetro por disciplina, radar de questões mais erradas e publicação de materiais.",
    tags: ["professor", "docente", "painel", "materiais"],
  },
  {
    id: "acordo-termos",
    category: "privacidade",
    question: "Por que preciso rolar o Acordo do Usuário até o final no primeiro acesso?",
    answer:
      "Para garantir transparência e conformidade com a LGPD, exigimos a leitura integral dos termos vigentes no primeiro acesso após a criação da conta (ou quando houver atualização de versão). O aceite registra data e versão com segurança na sua conta.",
    tags: ["termos", "acordo", "lgpd", "primeiro acesso"],
  },
  {
    id: "cookies-lgpd",
    category: "privacidade",
    question: "Quais cookies o Trivia utiliza e como posso gerenciá-los?",
    answer:
      "Utilizamos cookies essenciais para manter sua sessão autenticada (app_session_id) e, mediante seu consentimento, armazenamos preferências de interface (tema, camada ativa) e métricas agregadas de uso. Você pode ajustar suas escolhas a qualquer momento.",
    tags: ["cookies", "privacidade", "lgpd", "sessao"],
    actionLabel: "Gerenciar cookies",
    actionView: "cookies",
  },
];
