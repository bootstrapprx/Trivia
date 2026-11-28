import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { getTodayIndex, useStudy } from "@/lib/study-store";

const DAYS = ["S", "T", "Q", "Q", "S", "S", "D"];
const REWARDS = [
  { icon: "flame-outline" as const, name: "Constância", detail: "5 dias estudados", active: true },
  { icon: "book-outline" as const, name: "Base forte", detail: "Trilha Trivia", active: true },
  { icon: "trophy-outline" as const, name: "Rumo ao 180", detail: "Próximo marco", active: false },
];

export default function EvolutionScreen() {
  const { state } = useStudy();
  const max = Math.max(...state.weekByDay, 60);
  const hours = Math.floor(state.weekMinutes / 60);
  const minutes = state.weekMinutes % 60;
  const today = getTodayIndex();

  return (
    <StudyScreen>
      <View style={styles.heading}><Text style={styles.eyebrow}>CADA PASSO CONTA</Text><Text style={sharedStyles.title}>Sua evolução</Text><Text style={styles.subtitle}>Olha só o caminho que você já percorreu.</Text></View>

      <View style={styles.totalCard}>
        <View style={styles.totalTop}><View><Text style={styles.totalEyebrow}>TEMPO DE ESTUDO · SEMANA</Text><Text style={styles.totalValue}>{hours}<Text style={styles.totalUnit}>h </Text>{String(minutes).padStart(2, "0")}<Text style={styles.totalUnit}>min</Text></Text></View><View style={styles.totalIcon}><Ionicons name="trending-up" size={21} color={palette.white} /></View></View>
        <View style={styles.chart}>
          {state.weekByDay.map((value, index) => {
            const height = Math.max((value / max) * 75, value > 0 ? 7 : 4);
            const isToday = index === today;
            return <View key={index} style={styles.barColumn}><View style={styles.barTrack}><View style={[styles.bar, { height }, (isToday || state.completedDays.includes(index)) && styles.barActive]} /></View><Text style={[styles.barLabel, isToday && styles.barLabelToday]}>{DAYS[index]}</Text></View>;
          })}
        </View>
      </View>

      <View style={styles.statRow}>
        <View style={styles.statCard}><View style={[styles.statIcon, { backgroundColor: palette.amberSoft }]}><Ionicons name="flame" size={18} color={palette.amber} /></View><Text style={styles.statNumber}>{state.streak}</Text><Text style={styles.statTitle}>dias seguidos</Text><Text style={styles.statSub}>Sua constância inspira</Text></View>
        <View style={styles.statCard}><View style={[styles.statIcon, { backgroundColor: palette.jade }]}><Ionicons name="star" size={18} color={palette.brand} /></View><Text style={styles.statNumber}>{state.points.toLocaleString("pt-BR")}</Text><Text style={styles.statTitle}>pontos Aprova</Text><Text style={styles.statSub}>Cada sessão soma</Text></View>
      </View>

      <View style={styles.sectionHead}><Text style={sharedStyles.sectionTitle}>Conquistas da jornada</Text><Text style={styles.smallLink}>VER TRILHA</Text></View>
      <View style={styles.rewardCard}>
        {REWARDS.map((reward, index) => <View key={reward.name} style={[styles.rewardRow, index < REWARDS.length - 1 && styles.rewardBorder]}><View style={[styles.rewardIcon, reward.active ? styles.rewardIconActive : styles.rewardIconFuture]}><Ionicons name={reward.icon} size={17} color={reward.active ? palette.brand : "#9AA69F"} /></View><View style={styles.rewardCopy}><Text style={styles.rewardName}>{reward.name}</Text><Text style={styles.rewardDetail}>{reward.detail}</Text></View><View style={[styles.rewardStatus, reward.active && styles.rewardStatusActive]}><Text style={[styles.rewardStatusText, reward.active && styles.rewardStatusTextActive]}>{reward.active ? "CONQUISTADA" : "EM BREVE"}</Text></View></View>)}
      </View>
      <View style={styles.encourage}><Ionicons name="sparkles" size={18} color={palette.amber} /><Text style={styles.encourageText}>Seu próximo marco é o 180. Continue no seu ritmo!</Text></View>
      <Text style={styles.demoNote}>INDICADORES INICIAIS DE DEMONSTRAÇÃO · SALVOS LOCALMENTE</Text>
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 4 },
  eyebrow: { color: palette.brand, fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  subtitle: { color: palette.muted, fontSize: 13, lineHeight: 19, marginTop: 2 },
  totalCard: { backgroundColor: palette.ink, borderRadius: 24, padding: 19, gap: 19 },
  totalTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalEyebrow: { color: "#B9CCC4", fontWeight: "700", fontSize: 9, letterSpacing: 1 },
  totalValue: { color: palette.white, fontSize: 32, fontWeight: "900", letterSpacing: -1, marginTop: 6 },
  totalUnit: { color: "#B9CCC4", fontSize: 14, fontWeight: "600", letterSpacing: 0 },
  totalIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: palette.brand, alignItems: "center", justifyContent: "center" },
  chart: { height: 105, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 6 },
  barColumn: { alignItems: "center", gap: 7, flex: 1 },
  barTrack: { height: 78, justifyContent: "flex-end", alignItems: "center" },
  bar: { width: 17, borderRadius: 8, backgroundColor: "#47655E" },
  barActive: { backgroundColor: "#79D1A2" },
  barLabel: { color: "#AFC4BA", fontSize: 9, fontWeight: "800" },
  barLabelToday: { color: palette.white },
  statRow: { flexDirection: "row", gap: 11 },
  statCard: { flex: 1, backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1, borderRadius: 20, padding: 15, gap: 3 },
  statIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 5 },
  statNumber: { color: palette.ink, fontSize: 22, fontWeight: "900", letterSpacing: -0.5 },
  statTitle: { color: palette.ink, fontSize: 11, fontWeight: "800" },
  statSub: { color: palette.muted, fontSize: 9, marginTop: 3 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  smallLink: { color: palette.brand, fontSize: 9, fontWeight: "900", letterSpacing: 0.6 },
  rewardCard: { ...sharedStyles.card, paddingVertical: 4, paddingHorizontal: 15 },
  rewardRow: { flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 13 },
  rewardBorder: { borderBottomWidth: 1, borderBottomColor: palette.line },
  rewardIcon: { width: 37, height: 37, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  rewardIconActive: { backgroundColor: palette.jade },
  rewardIconFuture: { backgroundColor: "#F0F2EF" },
  rewardCopy: { flex: 1, gap: 3 },
  rewardName: { color: palette.ink, fontSize: 12, fontWeight: "800" },
  rewardDetail: { color: palette.muted, fontSize: 10 },
  rewardStatus: { backgroundColor: "#F0F2EF", paddingHorizontal: 7, paddingVertical: 5, borderRadius: 7 },
  rewardStatusActive: { backgroundColor: palette.mint },
  rewardStatusText: { color: "#929F98", fontSize: 7, fontWeight: "900", letterSpacing: 0.4 },
  rewardStatusTextActive: { color: palette.brand },
  encourage: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: palette.amberSoft, borderRadius: 15, padding: 13 },
  encourageText: { flex: 1, color: palette.ink, fontSize: 11, fontWeight: "700", lineHeight: 16 },
  demoNote: { color: "#9AA69F", fontSize: 8, letterSpacing: 0.7, textAlign: "center" },
});
