import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { MOCK_EXAMS, PRACTICE_QUESTIONS, type MockExam } from "@/lib/practice-content";

export default function SimuladosScreen() {
  const router = useRouter();
  const [activeExam, setActiveExam] = useState<MockExam | null>(null);
  const [questionPosition, setQuestionPosition] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const questionIndexes = activeExam?.questionIndexes ?? [];
  const question = activeExam ? PRACTICE_QUESTIONS[questionIndexes[questionPosition]] : undefined;
  const answer = answers[questionPosition];
  const answered = answer !== undefined;
  const score = answers.reduce((sum, selected, position) => {
    const correctIndex = PRACTICE_QUESTIONS[questionIndexes[position]]?.correctIndex;
    return sum + (selected === correctIndex ? 1 : 0);
  }, 0);

  const start = (exam: MockExam) => {
    setActiveExam(exam);
    setQuestionPosition(0);
    setAnswers([]);
    setFinished(false);
  };
  const choose = (optionIndex: number) => {
    if (answered) return;
    setAnswers((current) => {
      const next = [...current];
      next[questionPosition] = optionIndex;
      return next;
    });
  };
  const next = () => {
    if (questionPosition === questionIndexes.length - 1) setFinished(true);
    else setQuestionPosition((current) => current + 1);
  };
  const closeExam = () => {
    setActiveExam(null);
    setFinished(false);
    setAnswers([]);
  };

  return (
    <StudyScreen>
      <View style={styles.topRow}>
        <Pressable onPress={() => activeExam ? closeExam() : router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.backButton}><Ionicons name="arrow-back" size={20} color={palette.ink} /></Pressable>
        <View style={styles.topTitle}><Text style={styles.eyebrow}>PREPARE-SE NO SEU RITMO</Text><Text style={styles.screenTitle}>Simulados</Text></View>
        <View style={styles.roundIcon}><Ionicons name="document-text-outline" size={17} color={palette.brand} /></View>
      </View>

      {!activeExam ? (
        <>
          <Text style={styles.subtitle}>Escolha um treino demonstrativo para começar.</Text>
          <View style={styles.disclaimer}><Ionicons name="information-circle-outline" size={17} color={palette.brand} /><Text style={styles.disclaimerText}>Questões locais de exemplo; nenhum edital, prova ou banco oficial está conectado.</Text></View>
          {MOCK_EXAMS.map((exam, index) => {
            const amber = exam.accent === "amber";
            return (
              <View key={exam.id} style={styles.examCard}>
                <View style={styles.examHead}>
                  <View style={[styles.examIcon, amber && styles.examIconAmber]}><Ionicons name={index === 0 ? "school-outline" : "flash-outline"} size={20} color={amber ? palette.amber : palette.brand} /></View>
                  <View style={styles.examBadge}><Text style={styles.examBadgeText}>DEMONSTRAÇÃO</Text></View>
                </View>
                <Text style={styles.examTitle}>{exam.title}</Text>
                <Text style={styles.examSubtitle}>{exam.subtitle}</Text>
                <View style={styles.examFacts}><View style={styles.fact}><Ionicons name="help-circle-outline" size={14} color={palette.muted} /><Text style={styles.factText}>{exam.questionIndexes.length} questões</Text></View><View style={styles.fact}><Ionicons name="time-outline" size={14} color={palette.muted} /><Text style={styles.factText}>{exam.duration}</Text></View></View>
                <Pressable onPress={() => start(exam)} accessibilityRole="button" style={[styles.startButton, amber && styles.startButtonAmber]}><Text style={styles.startText}>Iniciar treino</Text><Ionicons name="arrow-forward" size={16} color={palette.white} /></Pressable>
              </View>
            );
          })}
        </>
      ) : finished ? (
        <View style={styles.resultCard}>
          <View style={styles.resultIcon}><Ionicons name="trophy" size={29} color={palette.amber} /></View>
          <Text style={styles.resultEyebrow}>TREINO CONCLUÍDO</Text>
          <Text style={styles.resultTitle}>{score} de {questionIndexes.length} acertos</Text>
          <Text style={styles.resultCopy}>Você concluiu “{activeExam.title}”. Revise os temas e volte quando quiser praticar.</Text>
          <View style={styles.resultTrack}><View style={[styles.resultFill, { width: `${(score / questionIndexes.length) * 100}%` }]} /></View>
          <Text style={styles.resultPercent}>{Math.round((score / questionIndexes.length) * 100)}% de aproveitamento nesta demonstração</Text>
          <Pressable onPress={closeExam} accessibilityRole="button" style={styles.startButton}><Text style={styles.startText}>Voltar aos simulados</Text><Ionicons name="arrow-forward" size={16} color={palette.white} /></Pressable>
        </View>
      ) : question ? (
        <>
          <View style={styles.progressBlock}>
            <View style={styles.progressLabels}><Text style={styles.questionCount}>QUESTÃO {questionPosition + 1} DE {questionIndexes.length}</Text><Text style={styles.topic}>{question.subject}</Text></View>
            <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${((questionPosition + 1) / questionIndexes.length) * 100}%` }]} /></View>
          </View>
          <View style={styles.questionCard}>
            <Text style={styles.questionText}>{question.prompt}</Text>
            <View style={styles.options}>{question.options.map((option, optionIndex) => {
              const selected = answer === optionIndex;
              const rightAnswer = optionIndex === question.correctIndex;
              const correctStyle = answered && rightAnswer;
              const wrongStyle = answered && selected && !rightAnswer;
              return <Pressable key={option} onPress={() => choose(optionIndex)} accessibilityRole="button" accessibilityState={{ selected }} style={[styles.option, correctStyle && styles.optionCorrect, wrongStyle && styles.optionWrong, selected && !answered && styles.optionSelected]}><View style={styles.optionLetter}><Text style={styles.optionLetterText}>{String.fromCharCode(65 + optionIndex)}</Text></View><Text style={[styles.optionText, correctStyle && styles.optionTextCorrect, wrongStyle && styles.optionTextWrong]}>{option}</Text>{correctStyle ? <Ionicons name="checkmark-circle" size={18} color={palette.brand} /> : null}</Pressable>;
            })}</View>
          </View>
          {answered ? <View style={styles.explanation}><Ionicons name={answer === question.correctIndex ? "checkmark-circle" : "information-circle"} size={18} color={answer === question.correctIndex ? palette.brand : palette.amber} /><Text style={styles.explanationText}>{question.explanation}</Text></View> : null}
          <View style={styles.bottomRow}><Text style={styles.scoreText}>Acertos até agora: <Text style={styles.scoreValue}>{score}</Text></Text><Pressable onPress={next} disabled={!answered} accessibilityRole="button" style={[styles.nextButton, !answered && styles.buttonDisabled]}><Text style={styles.nextText}>{questionPosition === questionIndexes.length - 1 ? "Finalizar" : "Próxima"}</Text><Ionicons name="arrow-forward" size={16} color={palette.white} /></Pressable></View>
          <Text style={styles.footerNote}>Tempo sugerido, sem cronômetro nesta versão demonstrativa.</Text>
        </>
      ) : null}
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
  subtitle: { color: palette.muted, fontSize: 13, lineHeight: 19, marginTop: -8 },
  disclaimer: { flexDirection: "row", gap: 8, alignItems: "flex-start", backgroundColor: palette.mint, borderRadius: 14, padding: 12 },
  disclaimerText: { color: palette.muted, fontSize: 10, lineHeight: 16, flex: 1 },
  examCard: { ...sharedStyles.card, gap: 10 },
  examHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  examIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: palette.jade, alignItems: "center", justifyContent: "center" },
  examIconAmber: { backgroundColor: palette.amberSoft },
  examBadge: { paddingHorizontal: 7, paddingVertical: 5, borderRadius: 7, backgroundColor: palette.mint },
  examBadgeText: { color: palette.brand, fontSize: 7, fontWeight: "900", letterSpacing: 0.6 },
  examTitle: { color: palette.ink, fontSize: 17, fontWeight: "900" },
  examSubtitle: { color: palette.muted, fontSize: 11 },
  examFacts: { flexDirection: "row", alignItems: "center", gap: 17, marginTop: 2 },
  fact: { flexDirection: "row", alignItems: "center", gap: 4 },
  factText: { color: palette.muted, fontSize: 9, fontWeight: "600" },
  startButton: { backgroundColor: palette.brand, borderRadius: 13, paddingHorizontal: 13, paddingVertical: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 2 },
  startButtonAmber: { backgroundColor: "#B97820" },
  startText: { color: palette.white, fontSize: 11, fontWeight: "800" },
  progressBlock: { gap: 9, marginTop: 5 },
  progressLabels: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  questionCount: { color: palette.muted, fontSize: 9, fontWeight: "900", letterSpacing: 0.6 },
  topic: { color: palette.brand, fontSize: 9, fontWeight: "800" },
  progressTrack: { height: 6, borderRadius: 5, backgroundColor: palette.line, overflow: "hidden" },
  progressFill: { height: 6, borderRadius: 5, backgroundColor: palette.brand },
  questionCard: { ...sharedStyles.card, padding: 16, gap: 14 },
  questionText: { color: palette.ink, fontSize: 16, lineHeight: 23, fontWeight: "800" },
  options: { gap: 8 },
  option: { minHeight: 48, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, flexDirection: "row", alignItems: "center", gap: 9 },
  optionSelected: { borderColor: palette.brand, backgroundColor: palette.mint },
  optionCorrect: { borderColor: palette.brand, backgroundColor: "#EAF6EF" },
  optionWrong: { borderColor: "#E8B2A6", backgroundColor: "#FFF0EC" },
  optionLetter: { width: 27, height: 27, borderRadius: 9, backgroundColor: palette.paper, alignItems: "center", justifyContent: "center" },
  optionLetterText: { color: palette.muted, fontSize: 10, fontWeight: "900" },
  optionText: { color: palette.ink, fontSize: 11, lineHeight: 16, fontWeight: "600", flex: 1 },
  optionTextCorrect: { color: palette.brand, fontWeight: "800" },
  optionTextWrong: { color: "#B8503E", fontWeight: "800" },
  explanation: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: palette.mint, borderRadius: 14, padding: 12 },
  explanationText: { color: palette.muted, fontSize: 10, lineHeight: 16, flex: 1 },
  bottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  scoreText: { color: palette.muted, fontSize: 10, flex: 1 },
  scoreValue: { color: palette.brand, fontWeight: "900" },
  nextButton: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: palette.brand, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 11 },
  buttonDisabled: { opacity: 0.4 },
  nextText: { color: palette.white, fontSize: 11, fontWeight: "800" },
  resultCard: { ...sharedStyles.card, alignItems: "center", paddingVertical: 24, gap: 10 },
  resultIcon: { width: 62, height: 62, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: palette.amberSoft },
  resultEyebrow: { color: palette.brand, fontSize: 9, fontWeight: "900", letterSpacing: 1, marginTop: 4 },
  resultTitle: { color: palette.ink, fontSize: 23, fontWeight: "900" },
  resultCopy: { color: palette.muted, fontSize: 11, lineHeight: 17, textAlign: "center" },
  resultTrack: { height: 8, width: "100%", borderRadius: 5, backgroundColor: palette.line, overflow: "hidden", marginTop: 3 },
  resultFill: { height: 8, borderRadius: 5, backgroundColor: palette.brand },
  resultPercent: { color: palette.muted, fontSize: 9, marginBottom: 2 },
  footerNote: { color: "#94A19A", fontSize: 9, textAlign: "center" },
});
