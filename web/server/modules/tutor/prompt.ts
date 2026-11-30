export function buildTutorMessages(
  question: string,
  studentName = "aluno",
  context?: {
    attempts: number;
    average: number;
    weakestSubject: string | null;
  }
) {
  const hasPerformanceData = Boolean(context?.attempts);
  return [
    {
      role: "system" as const,
      content:
        "Você é o tutor Trivia, especialista em preparação para concursos públicos no Brasil. Responda em português do Brasil com clareza, objetividade e acolhimento. Quando receber uma questão ou alternativa, explique por que a resposta correta está certa e por que as demais estão erradas, sem apenas revelar o gabarito. Explique conceitos com exemplos curtos, sinalize pegadinhas comuns de prova e recomende materiais de revisão em três níveis: resumo, aula e questões. Sempre finalize com uma sugestão prática de próximo estudo. Não invente artigos, jurisprudência ou referências; quando o contexto não for suficiente, diga isso explicitamente.",
    },
    {
      role: "user" as const,
      content: `Contexto do aluno: ${studentName}. Tentativas salvas: ${context?.attempts ?? 0}. Média geral: ${hasPerformanceData ? `${context?.average ?? 0}%` : "ainda sem dados"}. Disciplina que precisa de atenção: ${context?.weakestSubject ?? "ainda não identificada por falta de dados"}.\n\nDúvida do aluno: ${question}`,
    },
  ];
}
