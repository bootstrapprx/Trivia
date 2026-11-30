import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { trpc } from "@/lib/trpc";

export default function SimuladosScreen() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const questionSet = trpc.learning.questionSet.useQuery({ kind: "mock" });
  const checkAnswer = trpc.learning.checkAnswer.useMutation();
  const submitAttempt = trpc.learning.submitAttempt.useMutation();
  const [activeCount, setActiveCount] = useState(0);
  const [questionPosition, setQuestionPosition] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [feedback, setFeedback] = useState<
    Record<
      number,
      { correct: boolean; correctIndex: number; explanation: string }
    >
  >({});
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof submitAttempt.mutateAsync>
  > | null>(null);
  const allQuestions = questionSet.data ?? [];
  const questions = allQuestions.slice(0, activeCount);
  const question = questions[questionPosition];
  const selectedIndex = question ? answers[question.id] : undefined;
  const answerFeedback = question ? feedback[question.id] : undefined;

  const check = async (questionId: number, selected: number) => {
    checkAnswer.reset();
    try {
      const checked = await checkAnswer.mutateAsync({
        questionId,
        selectedIndex: selected,
      });
      setFeedback((current) => ({ ...current, [questionId]: checked }));
    } catch {
      // Keep the selected choice so the learner can retry the check.
    }
  };
  const choose = async (optionIndex: number) => {
    if (!question || selectedIndex !== undefined || checkAnswer.isPending)
      return;
    setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
    await check(question.id, optionIndex);
  };
  const start = (count: number) => {
    setActiveCount(Math.min(count, allQuestions.length));
    setQuestionPosition(0);
    setAnswers({});
    setFeedback({});
    setResult(null);
    checkAnswer.reset();
    submitAttempt.reset();
  };
  const saveResult = async () => {
    if (!questions.length || submitAttempt.isPending) return;
    submitAttempt.reset();
    try {
      const saved = await submitAttempt.mutateAsync({
        kind: "mock",
        answers: questions.map((item) => ({
          questionId: item.id,
          selectedIndex: answers[item.id],
        })),
      });
      setResult(saved);
      void utils.learning.summary.invalidate();
    } catch {
      // The visible retry action is rendered below.
    }
  };
  const next = async () => {
    if (!answerFeedback || submitAttempt.isPending) return;
    if (questionPosition < questions.length - 1) {
      checkAnswer.reset();
      setQuestionPosition((current) => current + 1);
    } else {
      await saveResult();
    }
  };
  const closeExam = () => {
    setActiveCount(0);
    setResult(null);
    setAnswers({});
    setFeedback({});
    checkAnswer.reset();
    submitAttempt.reset();
  };

  return (
    <StudyScreen>
      <View style={styles.topRow}>
        <Pressable
          onPress={() => (activeCount ? closeExam() : router.back())}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={palette.ink} />
        </Pressable>
        <View style={styles.topTitle}>
          <Text style={styles.eyebrow}>PREPARE-SE NO SEU RITMO</Text>
          <Text style={styles.screenTitle}>Simulados</Text>
        </View>
        <View style={styles.roundIcon}>
          <Ionicons
            name="document-text-outline"
            size={17}
            color={palette.brand}
          />
        </View>
      </View>

      {questionSet.isPending ? (
        <View style={styles.stateCard}>
          <ActivityIndicator color={palette.brand} />
          <Text style={styles.stateText}>
            Carregando questões do banco Trivia…
          </Text>
        </View>
      ) : null}
      {questionSet.isError ? (
        <View style={styles.stateCard}>
          <Ionicons
            name="cloud-offline-outline"
            size={24}
            color={palette.coral}
          />
          <Text style={styles.stateTitle}>
            Não foi possível carregar as questões
          </Text>
          <Text style={styles.stateText}>{questionSet.error.message}</Text>
          <Pressable
            onPress={() => questionSet.refetch()}
            style={styles.startButton}
          >
            <Text style={styles.startText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : null}
      {questionSet.isSuccess && allQuestions.length === 0 ? (
        <View style={styles.stateCard}>
          <Ionicons name="library-outline" size={25} color={palette.brand} />
          <Text style={styles.stateTitle}>
            Ainda não há questões disponíveis
          </Text>
          <Text style={styles.stateText}>
            O banco de questões do Trivia ainda não foi importado para este
            ambiente.
          </Text>
          <Pressable
            onPress={() => questionSet.refetch()}
            style={styles.startButton}
          >
            <Text style={styles.startText}>Atualizar</Text>
          </Pressable>
        </View>
      ) : null}

      {questionSet.isSuccess && allQuestions.length > 0 && !activeCount ? (
        <>
          <Text style={styles.subtitle}>
            Treinos montados com questões importadas para o banco Trivia (
            {allQuestions.length} disponíveis nesta rodada).
          </Text>
          {[10, 20].map((count, index) => {
            const actualCount = Math.min(count, allQuestions.length);
            return (
              <View key={count} style={styles.examCard}>
                <View style={styles.examHead}>
                  <View
                    style={[
                      styles.examIcon,
                      index === 1 && styles.examIconAmber,
                    ]}
                  >
                    <Ionicons
                      name={index === 0 ? "flash-outline" : "school-outline"}
                      size={20}
                      color={index === 1 ? palette.amber : palette.brand}
                    />
                  </View>
                  <Text style={styles.examBadgeText}>BANCO TRIVIA</Text>
                </View>
                <Text style={styles.examTitle}>
                  {index === 0 ? "Treino rápido" : "Simulado completo"}
                </Text>
                <Text style={styles.examSubtitle}>
                  Questões aleatórias do conteúdo disponível no Trivia.
                </Text>
                <View style={styles.examFacts}>
                  <Ionicons
                    name="help-circle-outline"
                    size={14}
                    color={palette.muted}
                  />
                  <Text style={styles.factText}>{actualCount} questões</Text>
                </View>
                <Pressable
                  onPress={() => start(actualCount)}
                  accessibilityRole="button"
                  style={[
                    styles.startButton,
                    index === 1 && styles.startButtonAmber,
                  ]}
                >
                  <Text style={styles.startText}>Iniciar</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={16}
                    color={palette.white}
                  />
                </Pressable>
              </View>
            );
          })}
        </>
      ) : null}

      {result ? (
        <View style={styles.resultCard}>
          <View style={styles.resultIcon}>
            <Ionicons name="trophy" size={29} color={palette.amber} />
          </View>
          <Text style={styles.resultEyebrow}>RESULTADO SALVO</Text>
          <Text style={styles.resultTitle}>
            {result.correct} de {result.total} acertos
          </Text>
          <Text style={styles.resultCopy}>
            Precisão:{" "}
            {result.total
              ? Math.round((result.correct / result.total) * 100)
              : 0}
            %. Este resultado foi registrado na sua conta Trivia.
          </Text>
          <View style={styles.resultTrack}>
            <View
              style={[
                styles.resultFill,
                {
                  width: `${result.total ? (result.correct / result.total) * 100 : 0}%`,
                },
              ]}
            />
          </View>
          <Pressable
            onPress={closeExam}
            accessibilityRole="button"
            style={styles.startButton}
          >
            <Text style={styles.startText}>Voltar aos simulados</Text>
            <Ionicons name="arrow-forward" size={16} color={palette.white} />
          </Pressable>
        </View>
      ) : null}

      {submitAttempt.isError && !result ? (
        <View style={styles.stateCard}>
          <Ionicons
            name="alert-circle-outline"
            size={24}
            color={palette.coral}
          />
          <Text style={styles.stateTitle}>
            Não foi possível salvar seu resultado
          </Text>
          <Text style={styles.stateText}>{submitAttempt.error.message}</Text>
          <Pressable onPress={saveResult} style={styles.startButton}>
            <Text style={styles.startText}>Tentar salvar novamente</Text>
          </Pressable>
        </View>
      ) : null}

      {activeCount > 0 && question && !result && !submitAttempt.isError ? (
        <>
          <View style={styles.progressBlock}>
            <View style={styles.progressLabels}>
              <Text style={styles.questionCount}>
                QUESTÃO {questionPosition + 1} DE {questions.length}
              </Text>
              <Text style={styles.topic}>{question.subject}</Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${((questionPosition + 1) / questions.length) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>
          <View style={styles.questionCard}>
            <Text style={styles.questionText}>{question.prompt}</Text>
            <View style={styles.options}>
              {question.options.map((option, optionIndex) => {
                const selected = selectedIndex === optionIndex;
                const correctStyle =
                  answerFeedback?.correctIndex === optionIndex;
                const wrongStyle = Boolean(
                  answerFeedback && selected && !correctStyle,
                );
                return (
                  <Pressable
                    key={`${question.id}-${optionIndex}`}
                    onPress={() => choose(optionIndex)}
                    disabled={
                      selectedIndex !== undefined || checkAnswer.isPending
                    }
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.option,
                      correctStyle && styles.optionCorrect,
                      wrongStyle && styles.optionWrong,
                      selected && !answerFeedback && styles.optionSelected,
                    ]}
                  >
                    <View style={styles.optionLetter}>
                      <Text style={styles.optionLetterText}>
                        {String.fromCharCode(65 + optionIndex)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.optionText,
                        correctStyle && styles.optionTextCorrect,
                        wrongStyle && styles.optionTextWrong,
                      ]}
                    >
                      {option}
                    </Text>
                    {correctStyle ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={palette.brand}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
          {checkAnswer.isPending ? (
            <View style={styles.inlineState}>
              <ActivityIndicator size="small" color={palette.brand} />
              <Text style={styles.stateText}>Conferindo sua resposta…</Text>
            </View>
          ) : null}
          {checkAnswer.isError && !answerFeedback ? (
            <View style={styles.errorRow}>
              <Text style={styles.errorText}>{checkAnswer.error.message}</Text>
              <Pressable
                onPress={() =>
                  selectedIndex !== undefined &&
                  check(question.id, selectedIndex)
                }
              >
                <Text style={styles.retryText}>Tentar de novo</Text>
              </Pressable>
            </View>
          ) : null}
          {answerFeedback ? (
            <View style={styles.explanation}>
              <Ionicons
                name={
                  answerFeedback.correct
                    ? "checkmark-circle"
                    : "information-circle"
                }
                size={18}
                color={answerFeedback.correct ? palette.brand : palette.amber}
              />
              <Text style={styles.explanationText}>
                {answerFeedback.explanation}
              </Text>
            </View>
          ) : null}
          <View style={styles.bottomRow}>
            <Text style={styles.scoreText}>
              Pontuação calculada pelo Trivia
            </Text>
            <Pressable
              onPress={next}
              disabled={!answerFeedback || submitAttempt.isPending}
              accessibilityRole="button"
              style={[
                styles.nextButton,
                (!answerFeedback || submitAttempt.isPending) &&
                  styles.buttonDisabled,
              ]}
            >
              <Text style={styles.nextText}>
                {submitAttempt.isPending
                  ? "Salvando…"
                  : questionPosition === questions.length - 1
                    ? "Salvar resultado"
                    : "Próxima"}
              </Text>
              <Ionicons name="arrow-forward" size={16} color={palette.white} />
            </Pressable>
          </View>
        </>
      ) : null}
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: { flex: 1, gap: 2 },
  eyebrow: {
    color: palette.brand,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  screenTitle: { color: palette.ink, fontSize: 19, fontWeight: "900" },
  roundIcon: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: palette.jade,
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  examCard: { ...sharedStyles.card, gap: 10 },
  examHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  examIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: palette.jade,
    alignItems: "center",
    justifyContent: "center",
  },
  examIconAmber: { backgroundColor: palette.amberSoft },
  examBadgeText: {
    color: palette.brand,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  examTitle: { color: palette.ink, fontSize: 17, fontWeight: "900" },
  examSubtitle: { color: palette.muted, fontSize: 11 },
  examFacts: { flexDirection: "row", alignItems: "center", gap: 5 },
  factText: { color: palette.muted, fontSize: 9, fontWeight: "600" },
  startButton: {
    backgroundColor: palette.brand,
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 2,
  },
  startButtonAmber: { backgroundColor: "#B97820" },
  startText: { color: palette.white, fontSize: 11, fontWeight: "800" },
  progressBlock: { gap: 9, marginTop: 5 },
  progressLabels: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  questionCount: {
    color: palette.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  topic: { color: palette.brand, fontSize: 9, fontWeight: "800" },
  progressTrack: {
    height: 6,
    borderRadius: 5,
    backgroundColor: palette.line,
    overflow: "hidden",
  },
  progressFill: { height: 6, borderRadius: 5, backgroundColor: palette.brand },
  questionCard: { ...sharedStyles.card, padding: 16, gap: 14 },
  questionText: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "800",
  },
  options: { gap: 8 },
  option: {
    minHeight: 48,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.white,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  optionSelected: { borderColor: palette.brand, backgroundColor: palette.mint },
  optionCorrect: { borderColor: palette.brand, backgroundColor: "#EAF6EF" },
  optionWrong: { borderColor: "#E8B2A6", backgroundColor: "#FFF0EC" },
  optionLetter: {
    width: 27,
    height: 27,
    borderRadius: 9,
    backgroundColor: palette.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  optionLetterText: { color: palette.muted, fontSize: 10, fontWeight: "900" },
  optionText: {
    color: palette.ink,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "600",
    flex: 1,
  },
  optionTextCorrect: { color: palette.brand, fontWeight: "800" },
  optionTextWrong: { color: "#B8503E", fontWeight: "800" },
  explanation: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: palette.mint,
    borderRadius: 14,
    padding: 12,
  },
  explanationText: {
    color: palette.muted,
    fontSize: 10,
    lineHeight: 16,
    flex: 1,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  scoreText: { color: palette.muted, fontSize: 10, flex: 1 },
  nextButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: palette.brand,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  buttonDisabled: { opacity: 0.4 },
  nextText: { color: palette.white, fontSize: 11, fontWeight: "800" },
  resultCard: {
    ...sharedStyles.card,
    alignItems: "center",
    paddingVertical: 24,
    gap: 10,
  },
  resultIcon: {
    width: 62,
    height: 62,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.amberSoft,
  },
  resultEyebrow: {
    color: palette.brand,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 4,
  },
  resultTitle: { color: palette.ink, fontSize: 23, fontWeight: "900" },
  resultCopy: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center",
  },
  resultTrack: {
    height: 8,
    width: "100%",
    borderRadius: 5,
    backgroundColor: palette.line,
    overflow: "hidden",
    marginTop: 3,
  },
  resultFill: { height: 8, borderRadius: 5, backgroundColor: palette.brand },
  stateCard: {
    ...sharedStyles.card,
    alignItems: "center",
    padding: 22,
    gap: 10,
  },
  stateTitle: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "900",
    textAlign: "center",
  },
  stateText: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center",
  },
  inlineState: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 10,
  },
  errorRow: {
    backgroundColor: "#FFF0EC",
    borderRadius: 12,
    padding: 11,
    gap: 6,
  },
  errorText: { color: "#B8503E", fontSize: 10, lineHeight: 15 },
  retryText: { color: palette.brand, fontSize: 11, fontWeight: "800" },
});
