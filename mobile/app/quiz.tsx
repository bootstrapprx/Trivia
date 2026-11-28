import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { PRACTICE_QUESTIONS } from "@/lib/practice-content";

export default function QuizScreen() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const question = PRACTICE_QUESTIONS[index];
  const answer = answers[index];
  const answered = answer !== undefined;
  const correct = answer === question.correctIndex;
  const score = answers.reduce((sum, selected, questionIndex) => sum + (selected === PRACTICE_QUESTIONS[questionIndex]?.correctIndex ? 1 : 0), 0);

  const choose = (optionIndex: number) => {
    if (answered) return;
    setAnswers((current) => {
      const next = [...current];
      next[index] = optionIndex;
      return next;
    });
  };
  const next = () => {
    if (index === PRACTICE_QUESTIONS.length - 1) setFinished(true);
    else setIndex((current) => current + 1);
  };
  const restart = () => {
    setIndex(0);
    setAnswers([]);
    setFinished(false);
  };

  return (
    <StudyScreen>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar para Praticar" style={styles.backButton}><Ionicons name="arrow-back" size={20} color={palette.ink} /></Pressable>
        <View style={styles.topTitle}><Text style={styles.eyebrow}>PRÁTICA RÁPIDA</Text><Text style={styles.screenTitle}>Quiz / Trivia</Text></View>
        <View style={styles.roundIcon}><Ionicons name="sparkles" size={17} color={palette.brand} /></View>
      </View>

      {finished ? (
        <View style={styles.resultCard}>
          <View style={styles.resultIcon}><Ionicons name={score >= 3 ? "trophy" : "school"} size={30} color={score >= 3 ? palette.amber : palette.brand} /></View>
          <Text style={styles.resultEyebrow}>FIM DA RODADA</Text>
          <Text style={styles.resultTitle}>{score} de {PRACTICE_QUESTIONS.length} acertos</Text>
          <Text style={styles.resultCopy}>{score >= 4 ? "Mandou muito bem!" : score >= 2 ? "Boa rodada. Cada questão ensina algo novo." : "Valeu pela prática. Revise as explicações e tente mais uma vez."}</Text>
          <Pressable onPress={restart} accessibilityRole="button" style={styles.primaryButton}><Text style={styles.primaryButtonText}>Jogar novamente</Text><Ionicons name="refresh" size={17} color={palette.white} /></Pressable>
          <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.textButton}><Text style={styles.textButtonText}>Voltar para Praticar</Text></Pressable>
          <Text style={styles.disclaimer}>Resultado demonstrativo · não é salvo em uma conta</Text>
        </View>
      ) : (
        <>
          <View style={styles.progressBlock}>
            <View style={styles.progressLabels}><Text style={styles.questionLabel}>QUESTÃO {index + 1} DE {PRACTICE_QUESTIONS.length}</Text><Text style={styles.topic}>{question.subject}</Text></View>
            <View style={styles.track}><View style={[styles.fill, { width: `${((index + 1) / PRACTICE_QUESTIONS.length) * 100}%` }]} /></View>
          </View>

          <View style={styles.questionCard}>
            <View style={styles.questionMark}><Ionicons name="help" size={17} color={palette.brand} /></View>
            <Text style={styles.questionText}>{question.prompt}</Text>
            <View style={styles.options}>
              {question.options.map((option, optionIndex) => {
                const selected = answer === optionIndex;
                const rightAnswer = optionIndex === question.correctIndex;
                const optionStyle = answered && rightAnswer ? styles.optionCorrect : answered && selected ? styles.optionWrong : selected ? styles.optionSelected : null;
                const textStyle = answered && rightAnswer ? styles.optionTextCorrect : answered && selected ? styles.optionTextWrong : null;
                return (
                  <Pressable key={option} onPress={() => choose(optionIndex)} accessibilityRole="button" accessibilityState={{ selected }} style={[styles.option, optionStyle]}>
                    <View style={[styles.optionLetter, answered && rightAnswer && styles.optionLetterCorrect, answered && selected && !rightAnswer && styles.optionLetterWrong]}><Text style={[styles.optionLetterText, answered && rightAnswer && styles.optionTextCorrect]}>{String.fromCharCode(65 + optionIndex)}</Text></View>
                    <Text style={[styles.optionText, textStyle]}>{option}</Text>
                    {answered && rightAnswer ? <Ionicons name="checkmark-circle" size={18} color={palette.brand} /> : answered && selected ? <Ionicons name="close-circle" size={18} color={palette.coral} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {answered ? <View style={[styles.explanation, correct ? styles.explanationRight : styles.explanationWrong]}><Ionicons name={correct ? "checkmark-circle" : "information-circle"} size={18} color={correct ? palette.brand : palette.amber} /><View style={styles.explanationCopy}><Text style={styles.explanationTitle}>{correct ? "Resposta certa!" : "Vamos revisar"}</Text><Text style={styles.explanationText}>{question.explanation}</Text></View></View> : null}
          <View style={styles.bottomRow}><Text style={styles.scoreText}>Pontos nesta rodada: <Text style={styles.scoreNumber}>{score}</Text></Text><Pressable onPress={next} disabled={!answered} accessibilityRole="button" style={[styles.nextButton, !answered && styles.nextDisabled]}><Text style={styles.nextText}>{index === PRACTICE_QUESTIONS.length - 1 ? "Ver resultado" : "Próxima"}</Text><Ionicons name="arrow-forward" size={16} color={palette.white} /></Pressable></View>
          <Text style={styles.disclaimer}>Questões de demonstração para explorar a experiência.</Text>
        </>
      )}
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  backButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1, gap: 2 },
  eyebrow: { color: palette.brand, fontSize: 9, fontWeight: "800", letterSpacing: 1.1 },
  screenTitle: { color: palette.ink, fontSize: 19, fontWeight: "900" },
  roundIcon: { width: 36, height: 36, borderRadius: 13, backgroundColor: palette.jade, alignItems: "center", justifyContent: "center" },
  progressBlock: { gap: 9, marginTop: 8 },
  progressLabels: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  questionLabel: { color: palette.muted, fontSize: 9, fontWeight: "900", letterSpacing: 0.7 },
  topic: { color: palette.brand, fontSize: 9, fontWeight: "800" },
  track: { height: 6, backgroundColor: palette.line, borderRadius: 4, overflow: "hidden" },
  fill: { height: 6, backgroundColor: palette.brand, borderRadius: 4 },
  questionCard: { ...sharedStyles.card, padding: 17, gap: 15 },
  questionMark: { width: 32, height: 32, borderRadius: 11, backgroundColor: palette.jade, alignItems: "center", justifyContent: "center" },
  questionText: { color: palette.ink, fontSize: 17, lineHeight: 24, fontWeight: "800" },
  options: { gap: 9 },
  option: { minHeight: 52, borderRadius: 15, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, paddingHorizontal: 11, flexDirection: "row", alignItems: "center", gap: 10 },
  optionSelected: { borderColor: palette.brand, backgroundColor: palette.mint },
  optionCorrect: { borderColor: palette.brand, backgroundColor: "#EAF6EF" },
  optionWrong: { borderColor: "#E8B2A6", backgroundColor: "#FFF0EC" },
  optionLetter: { width: 28, height: 28, borderRadius: 9, backgroundColor: palette.paper, alignItems: "center", justifyContent: "center" },
  optionLetterCorrect: { backgroundColor: palette.jade },
  optionLetterWrong: { backgroundColor: "#F9DDD5" },
  optionLetterText: { color: palette.muted, fontSize: 10, fontWeight: "900" },
  optionText: { flex: 1, color: palette.ink, fontSize: 12, lineHeight: 17, fontWeight: "600" },
  optionTextCorrect: { color: palette.brand, fontWeight: "800" },
  optionTextWrong: { color: "#B8503E", fontWeight: "800" },
  explanation: { flexDirection: "row", alignItems: "flex-start", gap: 9, borderRadius: 15, padding: 12 },
  explanationRight: { backgroundColor: palette.mint },
  explanationWrong: { backgroundColor: palette.amberSoft },
  explanationCopy: { flex: 1, gap: 3 },
  explanationTitle: { color: palette.ink, fontSize: 11, fontWeight: "900" },
  explanationText: { color: palette.muted, fontSize: 10, lineHeight: 15 },
  bottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  scoreText: { color: palette.muted, fontSize: 10, fontWeight: "600", flex: 1 },
  scoreNumber: { color: palette.brand, fontWeight: "900" },
  nextButton: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: palette.brand, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 11 },
  nextDisabled: { opacity: 0.4 },
  nextText: { color: palette.white, fontSize: 11, fontWeight: "800" },
  resultCard: { ...sharedStyles.card, alignItems: "center", paddingVertical: 26, gap: 10 },
  resultIcon: { width: 64, height: 64, borderRadius: 22, backgroundColor: palette.amberSoft, alignItems: "center", justifyContent: "center" },
  resultEyebrow: { color: palette.brand, fontSize: 9, fontWeight: "900", letterSpacing: 1.1, marginTop: 4 },
  resultTitle: { color: palette.ink, fontSize: 23, fontWeight: "900", textAlign: "center" },
  resultCopy: { color: palette.muted, fontSize: 12, lineHeight: 19, textAlign: "center", marginBottom: 4 },
  primaryButton: { alignSelf: "stretch", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, backgroundColor: palette.brand, borderRadius: 14, paddingVertical: 13, marginTop: 5 },
  primaryButtonText: { color: palette.white, fontSize: 12, fontWeight: "800" },
  textButton: { padding: 9 },
  textButtonText: { color: palette.brand, fontSize: 11, fontWeight: "800" },
  disclaimer: { color: "#94A19A", fontSize: 9, textAlign: "center", marginTop: 3 },
});
