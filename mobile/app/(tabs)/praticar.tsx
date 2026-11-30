import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";

export default function PracticeScreen() {
  const router = useRouter();
  return (
    <StudyScreen>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>APRENDA FAZENDO</Text>
        <Text style={sharedStyles.title}>Praticar</Text>
        <Text style={styles.subtitle}>
          Escolha seu próximo desafio. Cada questão é um passo a mais.
        </Text>
      </View>

      <Pressable
        onPress={() => router.push("/quiz")}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.featureCard,
          styles.quizCard,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.quizTop}>
          <View style={styles.quizIcon}>
            <Ionicons name="sparkles" size={20} color={palette.brand} />
          </View>
          <View style={styles.tag}>
            <Text style={styles.tagText}>RODADA RÁPIDA</Text>
          </View>
        </View>
        <Text style={styles.cardTitle}>Quiz / Trivia</Text>
        <Text style={styles.cardDescription}>
          Pratique com questões importadas para o Trivia. Respostas e
          explicações são conferidas pelo servidor.
        </Text>
        <View style={styles.cardFooter}>
          <Text style={styles.cardMeta}>
            Até 5 questões · resultados salvos
          </Text>
          <View style={styles.arrowButton}>
            <Ionicons name="arrow-forward" size={17} color={palette.white} />
          </View>
        </View>
      </Pressable>

      <Pressable
        onPress={() => router.push("/simulados")}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.featureCard,
          styles.mockCard,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.quizTop}>
          <View style={styles.mockIcon}>
            <Ionicons
              name="document-text-outline"
              size={20}
              color={palette.amber}
            />
          </View>
          <View style={styles.mockTag}>
            <Text style={styles.mockTagText}>MODO TREINO</Text>
          </View>
        </View>
        <Text style={styles.cardTitle}>Simulados</Text>
        <Text style={styles.cardDescription}>
          Monte um treino com questões reais disponíveis no banco do Trivia e
          salve seu resultado.
        </Text>
        <View style={styles.cardFooter}>
          <Text style={styles.cardMeta}>Treinos de até 10 ou 20 questões</Text>
          <View style={[styles.arrowButton, styles.arrowAmber]}>
            <Ionicons name="arrow-forward" size={17} color={palette.white} />
          </View>
        </View>
      </Pressable>

      <View style={styles.note}>
        <Ionicons
          name="information-circle-outline"
          size={16}
          color={palette.brand}
        />
        <Text style={styles.noteText}>
          O conteúdo aparece quando questões tiverem sido importadas no banco
          compartilhado do Trivia. Seus resultados são gravados na sua conta.
        </Text>
      </View>
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 5 },
  eyebrow: {
    color: palette.brand,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  subtitle: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  featureCard: { borderRadius: 24, padding: 19, gap: 11, borderWidth: 1 },
  quizCard: { backgroundColor: palette.white, borderColor: palette.line },
  mockCard: { backgroundColor: palette.ink, borderColor: palette.ink },
  quizTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quizIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.jade,
  },
  mockIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#46564A",
  },
  tag: {
    backgroundColor: palette.mint,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  tagText: {
    color: palette.brand,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  mockTag: {
    backgroundColor: "#344D45",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  mockTagText: {
    color: "#DCE9E1",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  cardTitle: {
    color: palette.ink,
    fontSize: 21,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  cardDescription: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 3,
  },
  cardMeta: { color: palette.muted, fontSize: 10, fontWeight: "700" },
  arrowButton: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: palette.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowAmber: { backgroundColor: palette.amber },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: palette.mint,
    borderRadius: 14,
    padding: 12,
  },
  noteText: { flex: 1, color: palette.muted, fontSize: 10, lineHeight: 16 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
});
