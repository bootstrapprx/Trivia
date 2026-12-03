export const learningLayerOrder = ["trivia", "180", "360"] as const;
export type LearningLayer = (typeof learningLayerOrder)[number];

export const layerPassPercent = 70;
export const layerMinQuestions = 10;
export const layerDifficulty = {
  trivia: "Básica",
  "180": "Intermediária",
  "360": "Avançada",
} as const satisfies Record<LearningLayer, string>;
