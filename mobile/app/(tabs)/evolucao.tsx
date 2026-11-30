import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { trpc } from "@/lib/trpc";

export default function EvolutionScreen() {
  const summary = trpc.learning.summary.useQuery();
  const stats = summary.data;
  return (
    <StudyScreen>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>SEU HISTÓRICO REAL</Text>
        <Text style={sharedStyles.title}>Sua evolução</Text>
        <Text style={styles.subtitle}>
          Os números abaixo vêm das atividades registradas na sua conta Trivia.
        </Text>
      </View>
      {summary.isPending ? (
        <View style={styles.stateCard}>
          <ActivityIndicator color={palette.brand} />
          <Text style={styles.stateText}>Carregando seu histórico…</Text>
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
            Seu histórico não está disponível
          </Text>
          <Text style={styles.stateText}>{summary.error.message}</Text>
          <Pressable
            onPress={() => summary.refetch()}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : null}
      {stats ? (
        <>
          <View style={styles.totalCard}>
            <View style={styles.totalTop}>
              <View>
                <Text style={styles.totalEyebrow}>QUESTÕES RESPONDIDAS</Text>
                <Text style={styles.totalValue}>{stats.totalAnswers}</Text>
                <Text style={styles.totalHint}>
                  {stats.correctAnswers} acertos · {stats.attemptCount}{" "}
                  atividades salvas
                </Text>
              </View>
              <View style={styles.totalIcon}>
                <Ionicons
                  name="analytics-outline"
                  size={21}
                  color={palette.white}
                />
              </View>
            </View>
            <View style={styles.chartTrack}>
              <View
                style={[
                  styles.chartFill,
                  { width: `${stats.accuracyPercent}%` },
                ]}
              />
            </View>
            <Text style={styles.chartCaption}>
              {stats.accuracyPercent}% de precisão geral
            </Text>
          </View>
          <View style={styles.statRow}>
            <View style={styles.statCard}>
              <View
                style={[
                  styles.statIcon,
                  { backgroundColor: palette.amberSoft },
                ]}
              >
                <Ionicons
                  name="document-text-outline"
                  size={18}
                  color={palette.amber}
                />
              </View>
              <Text style={styles.statNumber}>{stats.attemptCount}</Text>
              <Text style={styles.statTitle}>atividades</Text>
              <Text style={styles.statSub}>registradas no Trivia</Text>
            </View>
            <View style={styles.statCard}>
              <View
                style={[styles.statIcon, { backgroundColor: palette.jade }]}
              >
                <Ionicons name="star-outline" size={18} color={palette.brand} />
              </View>
              <Text style={styles.statNumber}>
                {stats.xp.toLocaleString("pt-BR")}
              </Text>
              <Text style={styles.statTitle}>XP da conta</Text>
              <Text style={styles.statSub}>nível {stats.level}</Text>
            </View>
          </View>
          {stats.attemptCount === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="book-outline" size={20} color={palette.brand} />
              <Text style={styles.emptyText}>
                Quando você concluir um quiz ou simulado, os resultados
                aparecerão aqui.
              </Text>
            </View>
          ) : null}
        </>
      ) : null}
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 4 },
  eyebrow: {
    color: palette.brand,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  subtitle: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  totalCard: {
    backgroundColor: palette.ink,
    borderRadius: 24,
    padding: 19,
    gap: 16,
  },
  totalTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalEyebrow: {
    color: "#B9CCC4",
    fontWeight: "700",
    fontSize: 9,
    letterSpacing: 1,
  },
  totalValue: {
    color: palette.white,
    fontSize: 35,
    fontWeight: "900",
    letterSpacing: -1,
    marginTop: 5,
  },
  totalHint: { color: "#B9CCC4", fontSize: 10, marginTop: 4 },
  totalIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: palette.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  chartTrack: {
    height: 8,
    backgroundColor: "#38564F",
    borderRadius: 6,
    overflow: "hidden",
  },
  chartFill: { height: 8, backgroundColor: "#79D1A2", borderRadius: 6 },
  chartCaption: { color: "#D5E3DC", fontSize: 10 },
  statRow: { flexDirection: "row", gap: 11 },
  statCard: {
    flex: 1,
    backgroundColor: palette.white,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: 20,
    padding: 15,
    gap: 3,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
  },
  statNumber: {
    color: palette.ink,
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  statTitle: { color: palette.ink, fontSize: 11, fontWeight: "800" },
  statSub: { color: palette.muted, fontSize: 9, marginTop: 3 },
  emptyCard: {
    ...sharedStyles.card,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  emptyText: { color: palette.muted, fontSize: 11, lineHeight: 17, flex: 1 },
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
  retryButton: {
    backgroundColor: palette.brand,
    borderRadius: 13,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginTop: 3,
  },
  retryText: { color: palette.white, fontSize: 11, fontWeight: "800" },
});
