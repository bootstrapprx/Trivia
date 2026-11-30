import { type LearningLayer } from "@/app/types";

export const layerMeta: Record<
  LearningLayer,
  {
    label: string;
    eyebrow: string;
    title: string;
    description: string;
    accent: string;
  }
> = {
  "180": {
    label: "180",
    eyebrow: "CAMADA 180 · PRÁTICA",
    title: "Aprofunde a prática.",
    description:
      "Questões, revisão e ritmo de prova para transformar base em desempenho.",
    accent: "pratica",
  },
  trivia: {
    label: "Trivia",
    eyebrow: "CAMADA TRIVIA · BASE",
    title: "Comece pelo essencial.",
    description:
      "Conteúdo estruturado, aulas e hábito de estudo para abrir sua rota de aprovação.",
    accent: "fundacao",
  },
  "360": {
    label: "360",
    eyebrow: "CAMADA 360 · APROVAÇÃO",
    title: "Avance com visão completa.",
    description:
      "Sua preparação integrada: rota, simulados, desempenho, revisão e consistência em um só lugar.",
    accent: "aprovacao",
  },
};
