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

export default function QuizScreen() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const questionSet = trpc.learning.questionSet.useQuery({ kind: "quiz" });
  const checkAnswer = trpc.learning.checkAnswer.useMutation();
  const submitAttempt = trpc.learning.submitAttempt.useMutation();
  const [index, setIndex] = useState(0);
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
  const questions = questionSet.data ?? [];
  const question = questions[index];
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
      // A visible retry action keeps the selected answer intact.
    }
  };
  const choose = async (optionIndex: number) => {
    if (!question || selectedIndex !== undefined || checkAnswer.isPending)
      return;
    setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
    await check(question.id, optionIndex);
  };
  const saveResult = async () => {
    if (!questions.length || submitAttempt.isPending) return;
    submitAttempt.reset();
    try {
      const saved = await submitAttempt.mutateAsync({
        kind: "quiz",
        answers: questions.map((item) => ({
          questionId: item.id,
          selectedIndex: answers[item.id],
        })),
      });
      setResult(saved);
      void utils.learning.summary.invalidate();
    } catch {
      // A visible retry action is rendered below.
    }
  };
  const next = async () => {
    if (!answerFeedback || submitAttempt.isPending) return;
    if (index < questions.length - 1) {
      checkAnswer.reset();
      setIndex((current) => current + 1);
    } else {
      await saveResult();
    }
  };
  const restart = async () => {
    setIndex(0);
    setAnswers({});
    setFeedback({});
    setResult(null);
    checkAnswer.reset();
    submitAttempt.reset();
    await questionSet.refetch();
  };

  return (
    <StudyScreen>
      <View style={styles.topRow}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Voltar para Praticar"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={palette.ink} />
        </Pressable>
        <View style={styles.topTitle}>
          <Text style={styles.eyebrow}>PRÁTICA RÁPIDA</Text>
          <Text style={styles.screenTitle}>Quiz / Trivia</Text>
        </View>
        <View style={styles.roundIcon}>
          <Ionicons name="sparkles" size={17} color={palette.brand} />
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
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : null}
      {questionSet.isSuccess && questions.length === 0 ? (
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
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Atualizar</Text>
          </Pressable>
        </View>
      ) : null}

      {result ? (
        <View style={styles.resultCard}>
          <View style={styles.resultIcon}>
            <Ionicons name="trophy" size={30} color={palette.amber} />
          </View>
          <Text style={styles.resultEyebrow}>RODADA SALVA</Text>
          <Text style={styles.resultTitle}>
            {result.correct} de {result.total} acertos
          </Text>
          <Text style={styles.resultCopy}>
            Precisão nesta rodada:{" "}
            {result.total
              ? Math.round((result.correct / result.total) * 100)
              : 0}
            %. Seu resultado foi registrado na sua conta Trivia.
          </Text>
          <Pressable
            onPress={restart}
            accessibilityRole="button"
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Jogar novamente</Text>
            <Ionicons name="refresh" size={17} color={palette.white} />
          </Pressable>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            style={styles.textButton}
          >
            <Text style={styles.textButtonText}>Voltar para Praticar</Text>
          </Pressable>
        </View>
      ) : submitAttempt.isError ? (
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
          <Pressable
            onPress={saveResult}
            disabled={submitAttempt.isPending}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>
              {submitAttempt.isPending
                ? "Salvando…"
                : "Tentar salvar novamente"}
            </Text>
          </Pressable>
        </View>
      ) : question && !result ? (
        <>
          <View style={styles.progressBlock}>
            <View style={styles.progressLabels}>
              <Text style={styles.questionLabel}>
                QUESTÃO {index + 1} DE {questions.length}
              </Text>
              <Text style={styles.topic}>{question.subject}</Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${((index + 1) / questions.length) * 100}%` },
                ]}
              />
            </View>
          </View>
          <View style={styles.questionCard}>
            <View style={styles.questionMark}>
              <Ionicons name="help" size={17} color={palette.brand} />
            </View>
            <Text style={styles.questionText}>{question.prompt}</Text>
            <View style={styles.options}>
              {question.options.map((option, optionIndex) => {
                const selected = selectedIndex === optionIndex;
                const rightAnswer =
                  answerFeedback?.correctIndex === optionIndex;
                const optionStyle =
                  answerFeedback && rightAnswer
                    ? styles.optionCorrect
                    : answerFeedback && selected
                      ? styles.optionWrong
                      : selected
                        ? styles.optionSelected
                        : null;
                const textStyle =
                  answerFeedback && rightAnswer
                    ? styles.optionTextCorrect
                    : answerFeedback && selected
                      ? styles.optionTextWrong
                      : null;
                return (
                  <Pressable
                    key={`${question.id}-${optionIndex}`}
                    onPress={() => choose(optionIndex)}
                    disabled={
                      selectedIndex !== undefined || checkAnswer.isPending
                    }
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[styles.option, optionStyle]}
                  >
                    <View
                      style={[
                        styles.optionLetter,
                        answerFeedback &&
                          rightAnswer &&
                          styles.optionLetterCorrect,
                        answerFeedback &&
                          selected &&
                          !rightAnswer &&
                          styles.optionLetterWrong,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionLetterText,
                          answerFeedback &&
                            rightAnswer &&
                            styles.optionTextCorrect,
                        ]}
                      >
                        {String.fromCharCode(65 + optionIndex)}
                      </Text>
                    </View>
                    <Text style={[styles.optionText, textStyle]}>{option}</Text>
                    {answerFeedback && rightAnswer ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={palette.brand}
                      />
                    ) : answerFeedback && selected ? (
                      <Ionicons
                        name="close-circle"
                        size={18}
                        color={palette.coral}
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
            <View
              style={[
                styles.explanation,
                answerFeedback.correct
                  ? styles.explanationRight
                  : styles.explanationWrong,
              ]}
            >
              <Ionicons
                name={
                  answerFeedback.correct
                    ? "checkmark-circle"
                    : "information-circle"
                }
                size={18}
                color={answerFeedback.correct ? palette.brand : palette.amber}
              />
              <View style={styles.explanationCopy}>
                <Text style={styles.explanationTitle}>
                  {answerFeedback.correct ? "Resposta certa!" : "Vamos revisar"}
                </Text>
                <Text style={styles.explanationText}>
                  {answerFeedback.explanation}
                </Text>
              </View>
            </View>
          ) : null}
          <View style={styles.bottomRow}>
            <Text style={styles.scoreText}>Banco de questões Trivia</Text>
            <Pressable
              onPress={next}
              disabled={!answerFeedback || submitAttempt.isPending}
              accessibilityRole="button"
              style={[
                styles.nextButton,
                (!answerFeedback || submitAttempt.isPending) &&
                  styles.nextDisabled,
              ]}
            >
              <Text style={styles.nextText}>
                {submitAttempt.isPending
                  ? "Salvando…"
                  : index === questions.length - 1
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
  progressBlock: { gap: 9, marginTop: 8 },
  progressLabels: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  questionLabel: {
    color: palette.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  topic: { color: palette.brand, fontSize: 9, fontWeight: "800" },
  track: {
    height: 6,
    backgroundColor: palette.line,
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: { height: 6, backgroundColor: palette.brand, borderRadius: 4 },
  questionCard: { ...sharedStyles.card, padding: 17, gap: 15 },
  questionMark: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: palette.jade,
    alignItems: "center",
    justifyContent: "center",
  },
  questionText: {
    color: palette.ink,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "800",
  },
  options: { gap: 9 },
  option: {
    minHeight: 52,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.white,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  optionSelected: { borderColor: palette.brand, backgroundColor: palette.mint },
  optionCorrect: { borderColor: palette.brand, backgroundColor: "#EAF6EF" },
  optionWrong: { borderColor: "#E8B2A6", backgroundColor: "#FFF0EC" },
  optionLetter: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: palette.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  optionLetterCorrect: { backgroundColor: palette.jade },
  optionLetterWrong: { backgroundColor: "#F9DDD5" },
  optionLetterText: { color: palette.muted, fontSize: 10, fontWeight: "900" },
  optionText: {
    flex: 1,
    color: palette.ink,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
  },
  optionTextCorrect: { color: palette.brand, fontWeight: "800" },
  optionTextWrong: { color: "#B8503E", fontWeight: "800" },
  explanation: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    borderRadius: 15,
    padding: 12,
  },
  explanationRight: { backgroundColor: palette.mint },
  explanationWrong: { backgroundColor: palette.amberSoft },
  explanationCopy: { flex: 1, gap: 3 },
  explanationTitle: { color: palette.ink, fontSize: 11, fontWeight: "900" },
  explanationText: { color: palette.muted, fontSize: 10, lineHeight: 15 },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  scoreText: { color: palette.muted, fontSize: 10, fontWeight: "600", flex: 1 },
  nextButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: palette.brand,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  nextDisabled: { opacity: 0.4 },
  nextText: { color: palette.white, fontSize: 11, fontWeight: "800" },
  resultCard: {
    ...sharedStyles.card,
    alignItems: "center",
    paddingVertical: 26,
    gap: 10,
  },
  resultIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: palette.amberSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  resultEyebrow: {
    color: palette.brand,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.1,
    marginTop: 4,
  },
  resultTitle: {
    color: palette.ink,
    fontSize: 23,
    fontWeight: "900",
    textAlign: "center",
  },
  resultCopy: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: 4,
  },
  primaryButton: {
    alignSelf: "stretch",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: palette.brand,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginTop: 5,
  },
  primaryButtonText: { color: palette.white, fontSize: 12, fontWeight: "800" },
  textButton: { padding: 9 },
  textButtonText: { color: palette.brand, fontSize: 11, fontWeight: "800" },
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
