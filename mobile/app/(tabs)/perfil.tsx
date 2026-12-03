import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { PrivacyPreferencesSection } from "@/components/cookie-consent";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { useAuth } from "@/hooks/use-auth";
import {
  getProfessorOverview,
  type ProfessorOverviewSummary,
} from "@/lib/_core/api";
import { useStudy } from "@/lib/study-store";
import { trpc } from "@/lib/trpc";
import { hasAcceptedCurrentTerms } from "@/shared/terms";

export default function ProfileScreen() {
  const { state, adjustGoal } = useStudy();
  const { user, refresh, logout } = useAuth();
  const router = useRouter();
  const learningSummary = trpc.learning.summary.useQuery(undefined, {
    enabled: !!user && hasAcceptedCurrentTerms(user),
  });
  const [saved, setSaved] = useState(false);
  const [profSummary, setProfSummary] =
    useState<ProfessorOverviewSummary | null>(null);
  const isProfessor = user?.role === "professor" || user?.role === "admin";

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  useEffect(() => {
    if (!isProfessor) return;
    let active = true;
    getProfessorOverview()
      .then((res) => {
        if (active) setProfSummary(res);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isProfessor, user?.openId]);

  const initials = (user?.name || "Visitante")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const changeGoal = (delta: number) => {
    adjustGoal(delta);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <StudyScreen>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>SEU ESPAÇO</Text>
        <Text style={sharedStyles.title}>Perfil</Text>
        <Text style={styles.subtitle}>Um plano que acompanha seu ritmo.</Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarLetters}>{initials}</Text>
          <View style={styles.avatarCheck}>
            <Ionicons name="checkmark" size={10} color={palette.white} />
          </View>
        </View>
        <View style={styles.profileCopy}>
          <Text style={styles.name}>{user?.name || "Visitante"}</Text>
          <Text style={styles.profileSub}>
            {user
              ? `${isProfessor ? (user.role === "admin" ? "Professor · Admin · " : "Professor Trivia · ") : ""}${user.email || "Conta conectada"}`
              : "Estudante · jornada 180"}
          </Text>
        </View>
      </View>
      {user ? (
        <View style={styles.connectedPill}>
          <Ionicons
            name={isProfessor ? "school" : "checkmark-circle"}
            size={14}
            color={palette.brand}
          />
          <Text style={styles.demoPillText}>
            {isProfessor
              ? "Acesso Professor ativo (trivia.kodoo.online)"
              : "Conta conectada ao LMS"}
          </Text>
          <Pressable
            onPress={() => void logout()}
            accessibilityRole="button"
            style={styles.logoutButton}
          >
            <Text style={styles.logoutText}>Sair</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.loginBlock}>
          <View style={styles.demoPill}>
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={palette.brand}
            />
            <Text style={styles.demoPillText}>
              Perfil demonstrativo — sem conta conectada
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/login")}
            accessibilityRole="button"
            style={styles.loginButton}
          >
            <Ionicons name="log-in-outline" size={16} color={palette.white} />
            <Text style={styles.loginButtonText}>Entrar com o LMS</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.goalCard}>
        <View style={styles.goalHeader}>
          <View style={styles.goalIcon}>
            <Ionicons name="flag-outline" size={19} color={palette.brand} />
          </View>
          <View style={styles.goalCopy}>
            <Text style={styles.goalTitle}>Meta diária de estudo</Text>
            <Text style={styles.goalSub}>
              Ajuste para o que funciona para você.
            </Text>
          </View>
        </View>
        <View style={styles.goalAdjust}>
          <Pressable
            onPress={() => changeGoal(-15)}
            accessibilityRole="button"
            accessibilityLabel="Diminuir meta em 15 minutos"
            style={styles.adjustButton}
          >
            <Ionicons name="remove" size={20} color={palette.brand} />
          </Pressable>
          <View style={styles.goalValueBox}>
            <Text style={styles.goalValue}>{state.goalMinutes}</Text>
            <Text style={styles.goalUnit}>minutos por dia</Text>
          </View>
          <Pressable
            onPress={() => changeGoal(15)}
            accessibilityRole="button"
            accessibilityLabel="Aumentar meta em 15 minutos"
            style={[styles.adjustButton, styles.adjustPlus]}
          >
            <Ionicons name="add" size={20} color={palette.white} />
          </Pressable>
        </View>
        <Text style={styles.goalFootnote}>
          Mínimo de 25 min · máximo de 4 horas
        </Text>
      </View>
      {saved ? (
        <View style={styles.saved}>
          <Ionicons name="checkmark-circle" size={16} color={palette.brand} />
          <Text style={styles.savedText}>
            Meta atualizada e salva neste dispositivo.
          </Text>
        </View>
      ) : null}

      {isProfessor ? (
        <View style={styles.profCard}>
          <View style={styles.goalHeader}>
            <View style={styles.goalIcon}>
              <Ionicons
                name="analytics-outline"
                size={19}
                color={palette.brand}
              />
            </View>
            <View style={styles.goalCopy}>
              <Text style={styles.goalTitle}>Visão do Professor · Turma</Text>
              <Text style={styles.goalSub}>
                Resumo ao vivo sincronizado com trivia.kodoo.online
              </Text>
            </View>
          </View>
          <View style={styles.profStatsRow}>
            <View style={styles.profStatItem}>
              <Text style={styles.profStatValue}>
                {profSummary?.activeStudents7d ?? 0}
              </Text>
              <Text style={styles.goalUnit}>ativos (7d)</Text>
            </View>
            <View style={styles.profStatItem}>
              <Text style={styles.profStatValue}>
                {profSummary?.totalAttempts ?? 0}
              </Text>
              <Text style={styles.goalUnit}>simulados</Text>
            </View>
            <View style={styles.profStatItem}>
              <Text style={styles.profStatValue}>
                {profSummary?.totalAttempts
                  ? `${profSummary.averageAccuracy}%`
                  : "—"}
              </Text>
              <Text style={styles.goalUnit}>acerto médio</Text>
            </View>
          </View>
          <View style={styles.profLinksRow}>
            <Pressable
              onPress={() =>
                void Linking.openURL("https://trivia.kodoo.online")
              }
              accessibilityRole="button"
              style={styles.profLinkPrimary}
            >
              <Text style={styles.loginButtonText}>Painel Web Completo</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                void Linking.openURL("https://kodoo.online/app/concursos")
              }
              accessibilityRole="button"
              style={styles.profLinkSecondary}
            >
              <Text style={styles.logoutText}>Estúdio kodoo.online</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Sua jornada</Text>
      <View style={styles.journeyRow}>
        <View style={styles.journeyIcon}>
          <Ionicons name="school-outline" size={18} color={palette.brand} />
        </View>
        <View style={styles.journeyCopy}>
          <Text style={styles.journeyTitle}>Atividades registradas</Text>
          <Text style={styles.journeySub}>
            {learningSummary.data
              ? `${learningSummary.data.attemptCount} atividades · ${learningSummary.data.totalAnswers} respostas`
              : learningSummary.isError
                ? "Histórico indisponível"
                : "Carregando histórico da conta"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={palette.muted} />
      </View>
      <View style={styles.journeyRow}>
        <View
          style={[styles.journeyIcon, { backgroundColor: palette.amberSoft }]}
        >
          <Ionicons name="trophy-outline" size={18} color={palette.amber} />
        </View>
        <View style={styles.journeyCopy}>
          <Text style={styles.journeyTitle}>XP e nível da conta</Text>
          <Text style={styles.journeySub}>
            {learningSummary.data
              ? `${learningSummary.data.xp.toLocaleString("pt-BR")} XP · nível ${learningSummary.data.level}`
              : learningSummary.isError
                ? "Dados indisponíveis"
                : "Carregando dados da conta"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={palette.muted} />
      </View>
      <PrivacyPreferencesSection />

      <Pressable
        onPress={() => router.push("/ajuda")}
        accessibilityRole="button"
        style={styles.journeyRow}
      >
        <View style={styles.journeyIcon}>
          <Ionicons name="help-buoy-outline" size={18} color={palette.brand} />
        </View>
        <View style={styles.journeyCopy}>
          <Text style={styles.journeyTitle}>Central de Ajuda</Text>
          <Text style={styles.journeySub}>
            Perguntas frequentes, guias e contato com suporte
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={palette.muted} />
      </Pressable>

      <View style={styles.footer}>
        <View style={styles.footerBrand}>
          <Ionicons name="book-outline" size={16} color={palette.brand} />
          <Text style={styles.footerName}>Trivia</Text>
        </View>
        <Text style={styles.version}>Seu próximo passo começa hoje.</Text>
      </View>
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
  subtitle: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  profileCard: {
    backgroundColor: palette.ink,
    borderRadius: 23,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: "#D6EBDD",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarLetters: { color: palette.brand, fontSize: 16, fontWeight: "900" },
  avatarCheck: {
    position: "absolute",
    right: -3,
    bottom: -2,
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: palette.ink,
    backgroundColor: palette.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  profileCopy: { flex: 1, gap: 4 },
  name: { color: palette.white, fontSize: 16, fontWeight: "800" },
  profileSub: { color: "#BDD2C9", fontSize: 11 },
  editCircle: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: palette.white,
    alignItems: "center",
    justifyContent: "center",
  },
  demoPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: palette.mint,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
  },
  demoPillText: { color: palette.brand, fontSize: 9, fontWeight: "700" },
  loginBlock: { gap: 9 },
  loginButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: palette.brand,
    borderRadius: 13,
    paddingVertical: 13,
  },
  loginButtonText: { color: palette.white, fontSize: 12, fontWeight: "800" },
  connectedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: palette.mint,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  logoutButton: {
    marginLeft: "auto",
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  logoutText: { color: palette.brand, fontSize: 10, fontWeight: "800" },
  goalCard: { ...sharedStyles.card, padding: 17, gap: 14 },
  goalHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  goalIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: palette.jade,
    alignItems: "center",
    justifyContent: "center",
  },
  goalCopy: { flex: 1, gap: 3 },
  goalTitle: { color: palette.ink, fontSize: 14, fontWeight: "800" },
  goalSub: { color: palette.muted, fontSize: 10 },
  goalAdjust: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: palette.paper,
    padding: 10,
    borderRadius: 17,
  },
  adjustButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: "center",
    justifyContent: "center",
  },
  adjustPlus: { backgroundColor: palette.brand, borderColor: palette.brand },
  goalValueBox: { alignItems: "center", gap: 1 },
  goalValue: { color: palette.ink, fontSize: 25, fontWeight: "900" },
  goalUnit: { color: palette.muted, fontSize: 9, fontWeight: "700" },
  goalFootnote: { color: palette.muted, fontSize: 9, textAlign: "center" },
  saved: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: palette.jade,
    borderRadius: 11,
    padding: 9,
  },
  savedText: { color: palette.brand, fontSize: 10, fontWeight: "700" },
  sectionTitle: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 2,
  },
  journeyRow: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 17,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  journeyIcon: {
    width: 37,
    height: 37,
    borderRadius: 13,
    backgroundColor: palette.jade,
    alignItems: "center",
    justifyContent: "center",
  },
  journeyCopy: { flex: 1, gap: 3 },
  journeyTitle: { color: palette.ink, fontSize: 12, fontWeight: "800" },
  journeySub: { color: palette.muted, fontSize: 10 },
  footer: { alignItems: "center", gap: 3, paddingTop: 6 },
  footerBrand: { flexDirection: "row", alignItems: "center", gap: 5 },
  footerName: { color: palette.brand, fontSize: 12, fontWeight: "900" },
  version: { color: "#9AA69F", fontSize: 9 },
  profCard: {
    ...sharedStyles.card,
    padding: 17,
    gap: 12,
    borderColor: palette.brand,
  },
  profStatsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: palette.paper,
    borderRadius: 14,
    padding: 12,
  },
  profStatItem: { flex: 1, alignItems: "center", gap: 2 },
  profStatValue: { color: palette.ink, fontSize: 18, fontWeight: "900" },
  profLinksRow: { flexDirection: "row", gap: 8 },
  profLinkPrimary: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.brand,
    borderRadius: 12,
    paddingVertical: 10,
  },
  profLinkSecondary: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.mint,
    borderRadius: 12,
    paddingVertical: 10,
  },
});
