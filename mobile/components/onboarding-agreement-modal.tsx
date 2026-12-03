import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { palette } from "@/components/study-screen";
import { useAuth } from "@/hooks/use-auth";
import * as Auth from "@/lib/_core/auth";
import { trpc } from "@/lib/trpc";
import {
  CURRENT_TERMS_VERSION,
  TRIVIA_PRESENTATION_STEPS,
  USER_AGREEMENT_SECTIONS,
  hasAcceptedCurrentTerms,
} from "@/shared/terms";

export function OnboardingAgreementGate() {
  const router = useRouter();
  const { user, refresh, logout } = useAuth();
  const utils = trpc.useUtils();
  const acceptTermsMutation = trpc.auth.acceptTerms.useMutation();

  const [phase, setPhase] = useState<"presentation" | "agreement">("presentation");
  const [slideIndex, setSlideIndex] = useState(0);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scrollViewportHeight, setScrollViewportHeight] = useState(0);
  const [scrollContentHeight, setScrollContentHeight] = useState(0);

  const needsAgreement = Boolean(user) && !hasAcceptedCurrentTerms(user);
  const currentStep = TRIVIA_PRESENTATION_STEPS[slideIndex];
  const isLastSlide = slideIndex === TRIVIA_PRESENTATION_STEPS.length - 1;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "estudante";

  const evaluateScroll = useCallback(
    (offsetY: number, viewportH: number, contentH: number) => {
      if (viewportH <= 0 || contentH <= 0) return;
      if (offsetY + viewportH >= contentH - 24) {
        setScrolledToEnd(true);
      }
    },
    [],
  );

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    evaluateScroll(
      contentOffset.y,
      layoutMeasurement.height,
      contentSize.height,
    );
  };

  const handleAccept = async () => {
    if (!scrolledToEnd || !agreed || acceptTermsMutation.isPending) return;
    setError(null);
    try {
      const result = await acceptTermsMutation.mutateAsync({
        version: CURRENT_TERMS_VERSION,
      });
      if (user) {
        await Auth.setUserInfo({
          ...user,
          termsStatus: result.termsStatus,
          termsVersion: result.termsVersion,
          termsAcceptedAt: result.termsAcceptedAt.toISOString(),
        });
      }
      await refresh();
      await utils.invalidate();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível registrar o aceite.",
      );
    }
  };

  const handleDecline = async () => {
    await logout();
    Alert.alert(
      "Sessão encerrada",
      "Para usar o Trivia conectado à sua conta, é necessário aceitar o Acordo do Usuário.",
    );
    router.replace("/login");
  };

  if (!needsAgreement) return null;

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <View>
              <Text style={styles.eyebrow}>PRIMEIRO ACESSO · TRIVIA</Text>
              <Text style={styles.headerTitle}>Boas-vindas, {firstName}</Text>
            </View>
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>
                {phase === "presentation" ? "1/2 Apresentação" : "2/2 Acordo"}
              </Text>
            </View>
          </View>

          {phase === "presentation" ? (
            <View style={styles.card}>
              <View style={styles.slideHeader}>
                <Text style={styles.badge}>{currentStep.badge}</Text>
                <View style={styles.dots}>
                  {TRIVIA_PRESENTATION_STEPS.map((step, idx) => (
                    <Pressable
                      key={step.id}
                      onPress={() => setSlideIndex(idx)}
                      accessibilityLabel={`Apresentação ${idx + 1}`}
                      style={[
                        styles.dot,
                        idx === slideIndex && styles.dotActive,
                      ]}
                    />
                  ))}
                </View>
              </View>

              <Text style={styles.slideTitle}>{currentStep.title}</Text>
              <Text style={styles.slideDescription}>
                {currentStep.description}
              </Text>

              <View style={styles.highlights}>
                {currentStep.highlights.map((item) => (
                  <View key={item} style={styles.highlightRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={palette.brand}
                    />
                    <Text style={styles.highlightText}>{item}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  disabled={slideIndex === 0}
                  onPress={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  style={[
                    styles.secondaryButton,
                    slideIndex === 0 && styles.buttonDisabled,
                  ]}
                >
                  <Text style={styles.secondaryButtonText}>Anterior</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    if (isLastSlide) {
                      setPhase("agreement");
                    } else {
                      setSlideIndex((i) => i + 1);
                    }
                  }}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>
                    {isLastSlide ? "Ler Acordo do Usuário" : "Próximo"}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.agreementWrapper}>
              <View style={styles.agreementHeader}>
                <Text style={styles.badge}>
                  ACORDO DO USUÁRIO · {CURRENT_TERMS_VERSION}
                </Text>
                <Pressable onPress={() => setPhase("presentation")}>
                  <Text style={styles.backLink}>Rever apresentação</Text>
                </Pressable>
              </View>

              <View
                style={[
                  styles.scrollBanner,
                  scrolledToEnd && styles.scrollBannerDone,
                ]}
              >
                <Ionicons
                  name={scrolledToEnd ? "checkmark-circle" : "arrow-down-circle"}
                  size={16}
                  color={scrolledToEnd ? palette.brand : palette.ink}
                />
                <Text style={styles.scrollBannerText}>
                  {scrolledToEnd
                    ? "Leitura até o final concluída. Marque a caixa abaixo."
                    : "Role os termos até o final para habilitar o aceite."}
                </Text>
              </View>

              <ScrollView
                style={styles.termsScroll}
                contentContainerStyle={styles.termsContent}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                onLayout={(e) => {
                  const h = e.nativeEvent.layout.height;
                  setScrollViewportHeight(h);
                  evaluateScroll(0, h, scrollContentHeight);
                }}
                onContentSizeChange={(_, h) => {
                  setScrollContentHeight(h);
                  evaluateScroll(0, scrollViewportHeight, h);
                }}
              >
                {USER_AGREEMENT_SECTIONS.map((section) => (
                  <View key={section.title} style={styles.sectionBlock}>
                    <Text style={styles.sectionTitle}>{section.title}</Text>
                    {section.paragraphs.map((paragraph, idx) => (
                      <Text key={idx} style={styles.sectionParagraph}>
                        {paragraph}
                      </Text>
                    ))}
                  </View>
                ))}
                <Text style={styles.termsEndMarker}>
                  — Fim do Acordo do Usuário ({CURRENT_TERMS_VERSION}) —
                </Text>
              </ScrollView>

              <Pressable
                disabled={!scrolledToEnd || acceptTermsMutation.isPending}
                onPress={() => setAgreed((prev) => !prev)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreed, disabled: !scrolledToEnd }}
                style={[
                  styles.checkboxRow,
                  !scrolledToEnd && styles.checkboxRowDisabled,
                ]}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    agreed && styles.checkboxBoxChecked,
                  ]}
                >
                  {agreed ? (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  ) : null}
                </View>
                <Text style={styles.checkboxLabel}>
                  Li os termos até o final e concordo com o Acordo do Usuário e a
                  Política de Privacidade do Trivia.
                </Text>
              </Pressable>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <View style={styles.actionsRow}>
                <Pressable
                  disabled={acceptTermsMutation.isPending}
                  onPress={() => void handleDecline()}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>Recusar e sair</Text>
                </Pressable>

                <Pressable
                  disabled={
                    !scrolledToEnd || !agreed || acceptTermsMutation.isPending
                  }
                  onPress={() => void handleAccept()}
                  style={[
                    styles.primaryButton,
                    (!scrolledToEnd || !agreed || acceptTermsMutation.isPending) &&
                      styles.buttonDisabled,
                  ]}
                >
                  {acceptTermsMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Aceitar e continuar
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.paper,
  },
  container: {
    flex: 1,
    padding: 20,
    gap: 16,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  eyebrow: {
    color: palette.coral,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  headerTitle: {
    color: palette.ink,
    fontSize: 24,
    fontWeight: "800",
    marginTop: 2,
  },
  stepPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stepPillText: {
    color: palette.ink,
    fontSize: 11,
    fontWeight: "700",
  },
  card: {
    flex: 1,
    backgroundColor: palette.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 20,
    justifyContent: "space-between",
    gap: 16,
  },
  slideHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  badge: {
    color: palette.coral,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: palette.line,
  },
  dotActive: {
    width: 22,
    backgroundColor: palette.coral,
  },
  slideTitle: {
    color: palette.ink,
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28,
  },
  slideDescription: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  highlights: {
    gap: 10,
    flex: 1,
  },
  highlightRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: palette.paper,
    borderRadius: 12,
    padding: 12,
  },
  highlightText: {
    flex: 1,
    color: palette.ink,
    fontSize: 13,
    lineHeight: 19,
  },
  agreementWrapper: {
    flex: 1,
    backgroundColor: palette.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 16,
    gap: 12,
  },
  agreementHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backLink: {
    color: palette.brand,
    fontSize: 12,
    fontWeight: "700",
  },
  scrollBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: palette.paper,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  scrollBannerDone: {
    backgroundColor: "#E4F3EF",
  },
  scrollBannerText: {
    flex: 1,
    color: palette.ink,
    fontSize: 12,
    fontWeight: "600",
  },
  termsScroll: {
    flex: 1,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 14,
    backgroundColor: "#FCFBF8",
  },
  termsContent: {
    padding: 14,
    gap: 14,
  },
  sectionBlock: {
    gap: 6,
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  sectionParagraph: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  termsEndMarker: {
    textAlign: "center",
    color: palette.muted,
    fontSize: 11,
    paddingVertical: 8,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.paper,
  },
  checkboxRowDisabled: {
    opacity: 0.55,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: palette.ink,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxBoxChecked: {
    backgroundColor: palette.brand,
    borderColor: palette.brand,
  },
  checkboxLabel: {
    flex: 1,
    color: palette.ink,
    fontSize: 12,
    lineHeight: 17,
  },
  errorText: {
    color: palette.coral,
    fontSize: 12,
    fontWeight: "600",
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: palette.coral,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  secondaryButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.line,
    paddingVertical: 13,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "600",
  },
  buttonDisabled: {
    opacity: 0.45,
  },
});
