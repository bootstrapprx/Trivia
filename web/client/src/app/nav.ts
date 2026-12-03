import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CircleHelp,
  Clock3,
  FileText,
  GraduationCap,
  LayoutGrid,
  LifeBuoy,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Trophy,
  TrendingUp,
  Users,
} from "lucide-react";
import type { View } from "@/app/types";

export type NavItem = {
  id: View;
  path: string;
  label: string;
  icon: typeof LayoutGrid;
  role?: "professor" | "admin";
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

export const VIEW_ROUTES: Record<View, string> = {
  home: "/hoje",
  route: "/rota",
  courses: "/cursos",
  questions: "/questoes",
  randomQuestions: "/questoes-aleatorias",
  specificQuestions: "/especificas-por-orgao",
  mock: "/simulados",
  generator: "/montar-simulado",
  review: "/revisar",
  notebook: "/caderno",
  tutor: "/tutor",
  plan: "/plano",
  stats: "/estatisticas",
  evolution: "/evolucao",
  materials: "/resumos",
  calendar: "/calendario",
  community: "/comunidade",
  share: "/conquistas",
  notifications: "/notificacoes",
  profile: "/perfil",
  help: "/ajuda",
  professor: "/professor",
  admin: "/admin",
};

const PATH_TO_VIEW = new Map<string, View>(
  (Object.entries(VIEW_ROUTES) as Array<[View, string]>).map(([view, path]) => [
    path,
    view,
  ])
);

export function pathForView(view: View): string {
  return VIEW_ROUTES[view];
}

export function viewFromPath(pathname: string): View | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return PATH_TO_VIEW.get(clean) ?? null;
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "ESTUDO",
    items: [
      { id: "home", path: VIEW_ROUTES.home, label: "Hoje", icon: LayoutGrid },
      {
        id: "route",
        path: VIEW_ROUTES.route,
        label: "Minha rota",
        icon: BookOpen,
      },
      {
        id: "courses",
        path: VIEW_ROUTES.courses,
        label: "Cursos",
        icon: GraduationCap,
      },
      {
        id: "questions",
        path: VIEW_ROUTES.questions,
        label: "Questões",
        icon: CircleHelp,
      },
      {
        id: "randomQuestions",
        path: VIEW_ROUTES.randomQuestions,
        label: "Perguntas aleatórias",
        icon: Sparkles,
      },
      {
        id: "specificQuestions",
        path: VIEW_ROUTES.specificQuestions,
        label: "Específicas por órgão",
        icon: Building2,
      },
      { id: "mock", path: VIEW_ROUTES.mock, label: "Simulados", icon: Timer },
      {
        id: "generator",
        path: VIEW_ROUTES.generator,
        label: "Montar simulado",
        icon: Sparkles,
      },
    ],
  },
  {
    title: "REVISÃO & IA",
    items: [
      {
        id: "review",
        path: VIEW_ROUTES.review,
        label: "Revisar",
        icon: Target,
      },
      {
        id: "notebook",
        path: VIEW_ROUTES.notebook,
        label: "Caderno de erros",
        icon: BookOpen,
      },
      {
        id: "tutor",
        path: VIEW_ROUTES.tutor,
        label: "Tutor de estudos",
        icon: MessageCircle,
      },
      { id: "plan", path: VIEW_ROUTES.plan, label: "Plano IA", icon: Sparkles },
    ],
  },
  {
    title: "EVOLUÇÃO & ROTINA",
    items: [
      {
        id: "stats",
        path: VIEW_ROUTES.stats,
        label: "Estatísticas",
        icon: BarChart3,
      },
      {
        id: "evolution",
        path: VIEW_ROUTES.evolution,
        label: "Evolução",
        icon: TrendingUp,
      },
      {
        id: "materials",
        path: VIEW_ROUTES.materials,
        label: "Meus resumos",
        icon: FileText,
      },
      {
        id: "calendar",
        path: VIEW_ROUTES.calendar,
        label: "Calendário",
        icon: Clock3,
      },
      {
        id: "community",
        path: VIEW_ROUTES.community,
        label: "Comunidade",
        icon: Users,
      },
      {
        id: "share",
        path: VIEW_ROUTES.share,
        label: "Conquistas",
        icon: Trophy,
      },
      {
        id: "notifications",
        path: VIEW_ROUTES.notifications,
        label: "Notificações",
        icon: Bell,
      },
      {
        id: "help",
        path: VIEW_ROUTES.help,
        label: "Central de Ajuda",
        icon: LifeBuoy,
      },
    ],
  },
  {
    title: "DOCÊNCIA & GESTÃO",
    items: [
      {
        id: "professor",
        path: VIEW_ROUTES.professor,
        label: "Painel do Professor",
        icon: GraduationCap,
        role: "professor",
      },
      {
        id: "admin",
        path: VIEW_ROUTES.admin,
        label: "Administração",
        icon: ShieldCheck,
        role: "admin",
      },
    ],
  },
];

export function visibleNavGroups(role?: string | null): NavGroup[] {
  const isProfessorOrAdmin = role === "professor" || role === "admin";
  return NAV_GROUPS.map(group => ({
    ...group,
    items: group.items.filter(item => {
      if (!item.role) return true;
      if (item.role === "professor") return isProfessorOrAdmin;
      return role === "admin";
    }),
  })).filter(group => group.items.length > 0);
}
