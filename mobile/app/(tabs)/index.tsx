import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { getTodayIndex, useStudy } from "@/lib/study-store";

function BrandHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.brandRow}>
        <View style={styles.brandMark}>
          <Image source={require("@/assets/images/trivia-logo.png")} style={styles.brandLogo} />
        </View>
        <View>
          <Text style={styles.brandName}>Trivia</Text>
          <Text style={styles.brandCaption}>SUA JORNADA COMEÇA AQUI</Text>
        </View>
      </View>
    </View>
  );
}

function JourneyCard() {
  return (
    <View style={styles.journeyCard}>
      <View style={styles.journeyHeading}>
        <View>
          <Text style={styles.journeyEyebrow}>SUA TRILHA</Text>
          <Text style={styles.journeyTitle}>Rumo ao 360</Text>
        </View>
        <View style={styles.stageBadge}><Text style={styles.stageBadgeText}>ETAPA 2 DE 3</Text></View>
      </View>
      <View style={styles.pathRow}>
        <View style={styles.stageColumn}>
          <View style={[styles.stageCircle, styles.stageDone]}><Ionicons name="checkmark" size={16} color={palette.white} /></View>
          <Text style={styles.stageLabel}>Trivia</Text>
          <Text style={styles.stageHint}>Base concluída</Text>
        </View>
        <View style={styles.pathLine} />
        <View style={styles.stageColumn}>
          <View style={[styles.stageCircle, styles.stageCurrent]}><Text style={styles.stageNumber}>180</Text></View>
          <Text style={styles.stageLabel}>180</Text>
          <Text style={styles.stageHint}>Em progresso</Text>
        </View>
        <View style={[styles.pathLine, styles.pathMuted]} />
        <View style={styles.stageColumn}>
          <View style={[styles.stageCircle, styles.stageFuture]}><Text style={styles.stageNumberFuture}>360</Text></View>
          <Text style={[styles.stageLabel, styles.futureText]}>360</Text>
          <Text style={styles.stageHint}>Próxima etapa</Text>
        </View>
      </View>
      <View style={styles.journeyFooter}>
        <View style={styles.journeyFooterIcon}><Ionicons name="sparkles" size={14} color={palette.brand} /></View>
        <Text style={styles.journeyFooterText}>Cada sessão te aproxima da próxima conquista.</Text>
        <Ionicons name="arrow-forward" size={16} color={palette.brand} />
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { state, completeStudy } = useStudy();
  const [feedback, setFeedback] = useState("");
  const progress = Math.min(state.minutesToday / state.goalMinutes, 1);
  const remaining = Math.max(state.goalMinutes - state.minutesToday, 0);
  const recordSession = () => {
    completeStudy(`quick-${Date.now()}`, 25, getTodayIndex());
    setFeedback("+25 min e 50 pontos adicionados. Mandou bem!");
    setTimeout(() => setFeedback(""), 2500);
  };

  return (
    <StudyScreen>
      <BrandHeader />
      <View style={styles.greeting}>
        <View style={styles.helloLine}>
          <Text style={styles.greetingTitle}>Olá, futuro 360</Text>
          <Text style={styles.wave}>✦</Text>
        </View>
        <Text style={styles.greetingSubtitle}>Um bloco de cada vez. Seu próximo passo começa hoje.</Text>
      </View>

      <View style={styles.goalCard}>
        <View style={styles.goalTop}>
          <View>
            <Text style={styles.cardEyebrow}>META DE HOJE</Text>
            <Text style={styles.goalNumbers}><Text style={styles.goalCurrent}>{state.minutesToday}</Text><Text style={styles.goalSlash}> / {state.goalMinutes} min</Text></Text>
          </View>
          <View style={styles.goalRing}>
            <Text style={styles.goalPercent}>{Math.round(progress * 100)}%</Text>
          </View>
        </View>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.max(progress * 100, 4)}%` }]} /></View>
        <View style={styles.goalBottom}>
          <Text style={styles.goalHint}>{remaining > 0 ? `Mais ${remaining} min para fechar sua meta` : "Meta diária concluída. Você arrasou!"}</Text>
          <Pressable onPress={recordSession} accessibilityRole="button" style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}>
            <Ionicons name="play" size={14} color={palette.white} />
            <Text style={styles.startButtonText}>+25 min</Text>
          </Pressable>
        </View>
      </View>
      {feedback ? <View style={styles.feedback}><Ionicons name="checkmark-circle" size={17} color={palette.brand} /><Text style={styles.feedbackText}>{feedback}</Text></View> : null}

      <JourneyCard />

      <View style={styles.miniStatsRow}>
        <View style={styles.miniStatCard}>
          <View style={[styles.statIcon, { backgroundColor: palette.amberSoft }]}><Ionicons name="flame" size={17} color={palette.amber} /></View>
          <View><Text style={styles.statValue}>{state.streak} dias</Text><Text style={styles.statCaption}>de sequência</Text></View>
        </View>
        <View style={styles.miniStatCard}>
          <View style={[styles.statIcon, { backgroundColor: palette.jade }]}><Ionicons name="star" size={16} color={palette.brand} /></View>
          <View><Text style={styles.statValue}>{state.points.toLocaleString("pt-BR")} pts</Text><Text style={styles.statCaption}>conquistas</Text></View>
        </View>
      </View>

      <View style={styles.tipCard}>
        <View style={styles.tipIcon}><Ionicons name="bulb-outline" size={20} color={palette.brand} /></View>
        <View style={styles.tipCopy}><Text style={styles.tipTitle}>Seu ritmo vale ouro</Text><Text style={styles.tipText}>Constância transforma pequenas sessões em grandes aprovações.</Text></View>
        <Ionicons name="arrow-forward" size={16} color={palette.muted} />
      </View>
      <Text style={styles.demoNote}>VISÃO DE DEMONSTRAÇÃO · SEUS REGISTROS FICAM NESTE DISPOSITIVO</Text>
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: { width: 38, height: 38, backgroundColor: palette.brand, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  brandLogo: { width: 30, height: 30, resizeMode: "contain" },
  brandName: { fontSize: 18, fontWeight: "800", color: palette.ink, letterSpacing: -0.6 },
  brandCaption: { fontSize: 8, letterSpacing: 1.1, color: palette.muted, fontWeight: "700", marginTop: 2 },
  greeting: { gap: 4, paddingTop: 6 },
  helloLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  greetingTitle: { ...sharedStyles.title, fontSize: 26 },
  wave: { fontSize: 20, color: palette.amber },
  greetingSubtitle: { color: palette.muted, fontSize: 14, lineHeight: 20, maxWidth: 310 },
  goalCard: { backgroundColor: palette.ink, borderRadius: 24, padding: 19, gap: 13 },
  goalTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardEyebrow: { color: "#BDD2C9", fontSize: 10, fontWeight: "700", letterSpacing: 1.1 },
  goalNumbers: { marginTop: 4 },
  goalCurrent: { color: palette.white, fontSize: 32, fontWeight: "800", letterSpacing: -1 },
  goalSlash: { color: "#B9CCC4", fontSize: 15, fontWeight: "600" },
  goalRing: { width: 54, height: 54, borderRadius: 27, borderWidth: 3, borderColor: palette.amber, alignItems: "center", justifyContent: "center" },
  goalPercent: { color: palette.white, fontSize: 13, fontWeight: "800" },
  progressTrack: { height: 7, backgroundColor: "#38564F", borderRadius: 6, overflow: "hidden" },
  progressFill: { height: 7, backgroundColor: "#79D1A2", borderRadius: 6 },
  goalBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  goalHint: { color: "#D5E3DC", fontSize: 12, flex: 1, lineHeight: 18 },
  startButton: { backgroundColor: palette.brand, borderRadius: 13, paddingHorizontal: 13, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 6 },
  startButtonText: { color: palette.white, fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  feedback: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: palette.jade, borderRadius: 12, padding: 11 },
  feedbackText: { color: palette.brandDark, fontSize: 12, fontWeight: "700", flex: 1 },
  journeyCard: { ...sharedStyles.card, padding: 17, gap: 16 },
  journeyHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  journeyEyebrow: { color: palette.muted, fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  journeyTitle: { color: palette.ink, fontWeight: "800", fontSize: 19, marginTop: 3 },
  stageBadge: { backgroundColor: palette.mint, borderRadius: 9, paddingVertical: 7, paddingHorizontal: 9 },
  stageBadgeText: { color: palette.brand, fontWeight: "800", fontSize: 9, letterSpacing: 0.4 },
  pathRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "center" },
  stageColumn: { alignItems: "center", minWidth: 69 },
  stageCircle: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  stageDone: { backgroundColor: palette.brand },
  stageCurrent: { borderWidth: 2, borderColor: palette.brand, backgroundColor: palette.jade },
  stageFuture: { borderWidth: 1.5, borderColor: "#D7DDD8", backgroundColor: palette.white },
  stageNumber: { color: palette.brand, fontSize: 9, fontWeight: "900" },
  stageNumberFuture: { color: "#AAB4AE", fontSize: 9, fontWeight: "800" },
  stageLabel: { color: palette.ink, fontSize: 11, fontWeight: "800", marginTop: 7 },
  stageHint: { color: palette.muted, fontSize: 9, marginTop: 2 },
  futureText: { color: "#8C9B94" },
  pathLine: { flex: 1, height: 2, backgroundColor: palette.brand, marginTop: 16, marginHorizontal: 2 },
  pathMuted: { backgroundColor: "#DBE2DC" },
  journeyFooter: { borderTopWidth: 1, borderTopColor: palette.line, paddingTop: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  journeyFooterIcon: { width: 24, height: 24, borderRadius: 8, backgroundColor: palette.jade, alignItems: "center", justifyContent: "center" },
  journeyFooterText: { flex: 1, color: palette.muted, fontSize: 11 },
  miniStatsRow: { flexDirection: "row", gap: 10 },
  miniStatCard: { flex: 1, flexDirection: "row", gap: 9, alignItems: "center", backgroundColor: palette.white, padding: 12, borderWidth: 1, borderColor: palette.line, borderRadius: 17 },
  statIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  statValue: { color: palette.ink, fontSize: 13, fontWeight: "800" },
  statCaption: { color: palette.muted, fontSize: 10, marginTop: 2 },
  tipCard: { flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: "#EEF4EA", borderRadius: 18, padding: 14 },
  tipIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: palette.white, alignItems: "center", justifyContent: "center" },
  tipCopy: { flex: 1, gap: 2 },
  tipTitle: { color: palette.ink, fontSize: 13, fontWeight: "800" },
  tipText: { color: palette.muted, fontSize: 11, lineHeight: 16 },
  demoNote: { textAlign: "center", color: "#9AA69F", fontSize: 8, letterSpacing: 0.8, marginTop: -3 },
});
