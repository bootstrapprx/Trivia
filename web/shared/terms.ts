export const CURRENT_TERMS_VERSION = "2026-12-01";

export const TERMS_REQUIRED_ERR_MSG = "TERMS_ACCEPTANCE_REQUIRED";

export type TermsStatus = "pending" | "accepted";

export type TermsGateUser = {
  termsStatus?: TermsStatus | null;
  termsVersion?: string | null;
} | null | undefined;

export function hasAcceptedCurrentTerms(user: TermsGateUser): boolean {
  if (!user) return false;
  return (
    user.termsStatus === "accepted" &&
    user.termsVersion === CURRENT_TERMS_VERSION
  );
}

export type PresentationStep = {
  id: string;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
};

export const TRIVIA_PRESENTATION_STEPS: PresentationStep[] = [
  {
    id: "estacao",
    badge: "01 · ESTAÇÃO TRIVIA",
    title: "Sua preparação para concursos em uma via única",
    description:
      "O Trivia reúne trilhas guiadas, banco de questões comentadas, simulados e revisão inteligente sincronizados com sua conta do LMS Trivia / Kodoo.",
    highlights: [
      "Metas diárias objetivas e calendário de estudos",
      "Progresso salvo na sua conta em Web e Mobile",
      "Acompanhamento de desempenho por disciplina e banca",
    ],
  },
  {
    id: "camadas",
    badge: "02 · MÉTODO EM 3 CAMADAS",
    title: "Evolua por prontidão: Trivia → 180 → 360",
    description:
      "Comece consolidando a base na camada Trivia, avance para a prática dirigida na camada 180 e chegue aos simulados integrados na camada 360 ao atingir 70% de prontidão.",
    highlights: [
      "Camada Trivia: teoria essencial, aulas e apostilas",
      "Camada 180: baterias por banca e caderno de erros",
      "Camada 360: simulados cronometrados, Plano IA e Tutor",
    ],
  },
  {
    id: "comunidade",
    badge: "03 · REVISÃO & CORPO DOCENTE",
    title: "Aprenda com comentários de professores e revisão espaçada",
    description:
      "Questões erradas alimentam automaticamente sua fila de revisão e seu caderno de erros, com explicações detalhadas e resoluções fixadas por docentes.",
    highlights: [
      "Revisão priorizada pelos pontos de hesitação",
      "Comentários fixados e materiais publicados por professores",
      "Conquistas e cartões de progresso para manter o ritmo",
    ],
  },
];

export type AgreementSection = {
  title: string;
  paragraphs: string[];
};

export const USER_AGREEMENT_SECTIONS: AgreementSection[] = [
  {
    title: "1. Objeto e Aceitação do Acordo",
    paragraphs: [
      "Este Acordo do Usuário regula o acesso e o uso do portal e aplicativo Trivia Concursos (Web, Desktop e Mobile), operado em integração com o ambiente educacional Trivia / Kodoo.",
      "Ao rolar este documento até o final, marcar a caixa de confirmação e selecionar 'Aceitar e continuar', você declara ter lido, compreendido e concordado integralmente com as regras aqui estabelecidas.",
    ],
  },
  {
    title: "2. Conta de Acesso e Autenticação Unificada",
    paragraphs: [
      "O acesso ao Trivia utiliza suas credenciais cadastradas no LMS oficial (trivia.kodoo.online / kodoo.online). Você é responsável por manter a confidencialidade de sua senha e por todas as atividades realizadas em sua sessão.",
      "Perfis com atribuição docente no LMS recebem acesso adicional ao Painel do Professor para acompanhamento de turmas, publicação de materiais e curadoria pedagógica.",
    ],
  },
  {
    title: "3. Uso Educacional, Conteúdo e Propriedade Intelectual",
    paragraphs: [
      "Todo o acervo de trilhas, aulas, apostilas, comentários, questões comentadas, simulados, identidade visual e código da plataforma é protegido por direitos autorais e destinado exclusivamente ao seu estudo pessoal.",
      "É proibido copiar em massa, redistribuir, comercializar, realizar engenharia reversa ou automatizar a extração de questões e materiais sem autorização expressa por escrito.",
    ],
  },
  {
    title: "4. Conduta na Comunidade e Interações",
    paragraphs: [
      "Nos espaços de comentários, dúvidas e compartilhamento de conquistas, o usuário compromete-se a manter respeito mútuo, não publicar conteúdo ofensivo, spam, desinformação ou material protegido de terceiros.",
      "A moderação poderá ocultar ou remover publicações que violem estas diretrizes, bem como restringir funcionalidades em casos de abuso recorrente.",
    ],
  },
  {
    title: "5. Privacidade, Dados Pessoais e LGPD",
    paragraphs: [
      "Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD), tratamos apenas os dados necessários para autenticar sua conta, registrar seu histórico de estudos, calcular prontidão por camada e personalizar recomendações.",
      "Registros de aceite deste acordo (versão e data/hora) são mantidos para fins de segurança, auditoria e conformidade. Você pode solicitar esclarecimentos ou revisão de dados pelos canais oficiais da plataforma.",
    ],
  },
  {
    title: "6. Cookies, Sessão e Preferências Locais",
    paragraphs: [
      "Utilizamos cookies estritamente necessários para manter sua sessão autenticada (como o cookie de sessão app_session_id) e armazenamento local para lembrar preferências de interface, tema, camada ativa e consentimento de cookies.",
      "Cookies e armazenamentos opcionais de preferências avançadas ou análise de uso somente são ativados mediante seu consentimento explícito no banner de cookies, podendo ser ajustados a qualquer momento.",
    ],
  },
  {
    title: "7. Disponibilidade, Atualizações e Disposições Finais",
    paragraphs: [
      "O Trivia pode evoluir continuamente com novos recursos, simulados e ajustes pedagógicos. Caso este Acordo do Usuário passe por atualização relevante de versão, um novo aceite poderá ser solicitado no próximo acesso.",
      "Se você não concordar com os termos vigentes, poderá recusar o acordo, encerrando sua sessão atual sem acesso às funcionalidades autenticadas do portal.",
    ],
  },
];
