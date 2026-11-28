export type PracticeQuestion = {
  subject: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type MockExam = {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  questionIndexes: number[];
  accent: "green" | "amber";
};

export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  {
    subject: "Direito Constitucional",
    prompt: "Qual princípio foi acrescentado ao caput do art. 37 da Constituição pela Emenda Constitucional nº 19/1998?",
    options: ["Proporcionalidade", "Eficiência", "Razoabilidade", "Continuidade"],
    correctIndex: 1,
    explanation: "A EC nº 19/1998 incluiu o princípio da eficiência entre os princípios expressos da Administração Pública no art. 37.",
  },
  {
    subject: "Literatura Brasileira",
    prompt: "Quem é o autor do romance Dom Casmurro?",
    options: ["José de Alencar", "Machado de Assis", "Lima Barreto", "Aluísio Azevedo"],
    correctIndex: 1,
    explanation: "Dom Casmurro foi publicado em 1899 e é um dos romances mais conhecidos de Machado de Assis.",
  },
  {
    subject: "Raciocínio Matemático",
    prompt: "Quantos metros correspondem a 1,2 quilômetro?",
    options: ["120 m", "1.020 m", "1.200 m", "12.000 m"],
    correctIndex: 2,
    explanation: "Um quilômetro equivale a mil metros; portanto, 1,2 km corresponde a 1.200 m.",
  },
  {
    subject: "Língua Portuguesa",
    prompt: "Na frase “Estudou bastante, portanto resolveu as questões”, a palavra “portanto” indica ideia de:",
    options: ["Oposição", "Conclusão", "Condição", "Comparação"],
    correctIndex: 1,
    explanation: "“Portanto” é uma conjunção coordenativa conclusiva: introduz a consequência ou conclusão do que foi dito.",
  },
  {
    subject: "Direito Constitucional",
    prompt: "De acordo com o art. 1º da Constituição Federal, qual alternativa é um fundamento da República Federativa do Brasil?",
    options: ["Cidadania", "Celeridade", "Publicidade", "Eficiência"],
    correctIndex: 0,
    explanation: "A cidadania está entre os fundamentos da República no art. 1º. Publicidade e eficiência aparecem como princípios da Administração Pública no art. 37.",
  },
];

export const MOCK_EXAMS: MockExam[] = [
  {
    id: "trilha-essencial",
    title: "Trilha essencial",
    subtitle: "Constitucional, Português e Matemática",
    duration: "8 min sugeridos",
    questionIndexes: [0, 2, 3],
    accent: "green",
  },
  {
    id: "desafio-trivia",
    title: "Desafio Trivia",
    subtitle: "Uma rodada rápida de conhecimentos",
    duration: "12 min sugeridos",
    questionIndexes: [0, 1, 3, 4],
    accent: "amber",
  },
];
