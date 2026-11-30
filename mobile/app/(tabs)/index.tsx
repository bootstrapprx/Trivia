import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { trpc } from "@/lib/trpc";

export default function HomeScreen() {
  const router = useRouter();
  const summary = trpc.learning.summary.useQuery();
  const stats = summary.data;
  return (
    <StudyScreen>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Image
              source={require("@/assets/images/trivia-logo.png")}
              style={styles.brandLogo}
            />
          </View>
          <View>
            <Text style={styles.brandName}>Trivia</Text>
            <Text style={styles.brandCaption}>SUA JORNADA COMEÇA AQUI</Text>
          </View>
        </View>
      </View>
      <View style={styles.greeting}>
        <Text style={styles.greetingTitle}>Olá, estudante</Text>
        <Text style={styles.greetingSubtitle}>
          Seu progresso acompanha as atividades registradas na sua conta Trivia.
        </Text>
      </View>

      {summary.isPending ? (
        <View style={styles.stateCard}>
          <ActivityIndicator color={palette.brand} />
          <Text style={styles.stateText}>Carregando seu progresso…</Text>
        </View>
      ) : null}
      {summary.isError ? (
        <View style={styles.stateCard}>
          <Ionicons
            name="cloud-offline-outline"
            size={23}
            color={palette.coral}
          />
          <Text style={styles.stateTitle}>
            Seu progresso não está disponível
          </Text>
          <Text style={styles.stateText}>{summary.error.message}</Text>
          <Pressable
            onPress={() => summary.refetch()}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : null}
      {stats ? (
        <>
          <View style={styles.progressCard}>
            <View style={styles.progressTop}>
              <View>
                <Text style={styles.cardEyebrow}>RESUMO DA CONTA</Text>
                <Text style={styles.bigValue}>{stats.accuracyPercent}%</Text>
                <Text style={styles.caption}>
                  precisão nas respostas registradas
                </Text>
              </View>
              <View style={styles.progressIcon}>
                <Ionicons
                  name="analytics-outline"
                  size={22}
                  color={palette.white}
                />
              </View>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${stats.accuracyPercent}%` },
                ]}
              />
            </View>
            <Text style={styles.detail}>
              {stats.correctAnswers} acertos em {stats.totalAnswers} respostas ·{" "}
              {stats.attemptCount} atividades salvas
            </Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <View
                style={[styles.statIcon, { backgroundColor: palette.jade }]}
              >
                <Ionicons name="star" size={17} color={palette.brand} />
              </View>
              <Text style={styles.statValue}>
                {stats.xp.toLocaleString("pt-BR")}
              </Text>
              <Text style={styles.statCaption}>XP da conta</Text>
            </View>
            <View style={styles.statCard}>
              <View
                style={[
                  styles.statIcon,
                  { backgroundColor: palette.amberSoft },
                ]}
              >
                <Ionicons
                  name="ribbon-outline"
                  size={17}
                  color={palette.amber}
                />
              </View>
              <Text style={styles.statValue}>Nível {stats.level}</Text>
              <Text style={styles.statCaption}>perfil Trivia</Text>
            </View>
          </View>
        </>
      ) : null}

      <Pressable
        onPress={() => router.push("/quiz")}
        accessibilityRole="button"
        style={styles.practiceButton}
      >
        <View style={styles.practiceIcon}>
          <Ionicons name="sparkles" size={18} color={palette.brand} />
        </View>
        <View style={styles.practiceCopy}>
          <Text style={styles.practiceTitle}>Praticar agora</Text>
          <Text style={styles.practiceText}>
            Use questões importadas e salve seus resultados.
          </Text>
        </View>
        <Ionicons name="arrow-forward" size={17} color={palette.brand} />
      </Pressable>
      <Text style={styles.note}>
        Respostas, resultados e XP são consultados no banco da sua conta. Nenhum
        ponto é adicionado pelo dispositivo.
      </Text>
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: {
    width: 38,
    height: 38,
    backgroundColor: palette.brand,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  brandLogo: { width: 30, height: 30, resizeMode: "contain" },
  brandName: {
    fontSize: 18,
    fontWeight: "800",
    color: palette.ink,
    letterSpacing: -0.6,
  },
  brandCaption: {
    fontSize: 8,
    letterSpacing: 1.1,
    color: palette.muted,
    fontWeight: "700",
    marginTop: 2,
  },
  greeting: { gap: 5, paddingTop: 6 },
  greetingTitle: { ...sharedStyles.title, fontSize: 26 },
  greetingSubtitle: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
    maxWidth: 330,
  },
  progressCard: {
    backgroundColor: palette.ink,
    borderRadius: 24,
    padding: 19,
    gap: 13,
  },
  progressTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardEyebrow: {
    color: "#BDD2C9",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  bigValue: {
    color: palette.white,
    fontSize: 34,
    fontWeight: "900",
    marginTop: 4,
  },
  caption: { color: "#B9CCC4", fontSize: 11, fontWeight: "600" },
  progressIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: palette.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  progressTrack: {
    height: 7,
    backgroundColor: "#38564F",
    borderRadius: 6,
    overflow: "hidden",
  },
  progressFill: { height: 7, backgroundColor: "#79D1A2", borderRadius: 6 },
  detail: { color: "#D5E3DC", fontSize: 10, lineHeight: 15 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: palette.white,
    padding: 14,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 18,
    gap: 5,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  statValue: { color: palette.ink, fontSize: 17, fontWeight: "900" },
  statCaption: { color: palette.muted, fontSize: 10 },
  practiceButton: {
    ...sharedStyles.card,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  practiceIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: palette.jade,
    alignItems: "center",
    justifyContent: "center",
  },
  practiceCopy: { flex: 1, gap: 3 },
  practiceTitle: { color: palette.ink, fontSize: 13, fontWeight: "900" },
  practiceText: { color: palette.muted, fontSize: 10, lineHeight: 15 },
  stateCard: {
    ...sharedStyles.card,
    alignItems: "center",
    padding: 20,
    gap: 9,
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
  primaryButton: {
    backgroundColor: palette.brand,
    borderRadius: 13,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginTop: 3,
  },
  primaryButtonText: { color: palette.white, fontSize: 11, fontWeight: "800" },
  note: {
    color: palette.muted,
    fontSize: 9,
    lineHeight: 14,
    textAlign: "center",
  },
});
