import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { palette } from "@/components/study-screen";
import { CURRENT_TERMS_VERSION } from "@/shared/terms";

const CONSENT_STORAGE_KEY = "trivia-cookie-consent";

export type MobilePrivacyConsent = {
  essential: true;
  preferences: boolean;
  analytics: boolean;
  version: string;
  updatedAt: string;
};

async function loadConsent(): Promise<MobilePrivacyConsent | null> {
  try {
    const raw = await AsyncStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MobilePrivacyConsent>;
    if (parsed.essential !== true) return null;
    return {
      essential: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
      version: parsed.version || CURRENT_TERMS_VERSION,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function saveConsent(consent: MobilePrivacyConsent): Promise<void> {
  await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
  if (Platform.OS === "web" && typeof document !== "undefined") {
    const mode =
      consent.preferences && consent.analytics
        ? "all"
        : !consent.preferences && !consent.analytics
          ? "essential"
          : "custom";
    document.cookie = `trivia_cookie_consent=${mode}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [preferences, setPreferences] = useState(true);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    let active = true;
    void loadConsent().then((existing) => {
      if (active && !existing) setVisible(true);
    });
    return () => {
      active = false;
    };
  }, []);

  if (Platform.OS !== "web" || !visible) return null;

  const commit = async (nextPrefs: boolean, nextAnalytics: boolean) => {
    await saveConsent({
      essential: true,
      preferences: nextPrefs,
      analytics: nextAnalytics,
      version: CURRENT_TERMS_VERSION,
      updatedAt: new Date().toISOString(),
    });
    setVisible(false);
    setManageOpen(false);
  };

  return (
    <>
      <View style={styles.banner}>
        <View style={styles.bannerTextWrap}>
          <Text style={styles.bannerTitle}>Privacidade e Cookies (LGPD)</Text>
          <Text style={styles.bannerBody}>
            Usamos cookies essenciais para sessão e, com sua permissão,
            preferências locais e análise de estudo.
          </Text>
        </View>
        <View style={styles.bannerActions}>
          <Pressable
            onPress={() => setManageOpen(true)}
            style={styles.outlineBtn}
          >
            <Text style={styles.outlineBtnText}>Gerenciar</Text>
          </Pressable>
          <Pressable
            onPress={() => void commit(false, false)}
            style={styles.outlineBtn}
          >
            <Text style={styles.outlineBtnText}>Essenciais</Text>
          </Pressable>
          <Pressable
            onPress={() => void commit(true, true)}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Aceitar todos</Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={manageOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Preferências de Cookies</Text>
            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Essenciais</Text>
                <Text style={styles.toggleSub}>Sessão e segurança (sempre ativo)</Text>
              </View>
              <Switch value disabled />
            </View>
            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Preferências</Text>
                <Text style={styles.toggleSub}>Tema e camada de estudo</Text>
              </View>
              <Switch value={preferences} onValueChange={setPreferences} />
            </View>
            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Análise pedagógica</Text>
                <Text style={styles.toggleSub}>Métricas agregadas de uso</Text>
              </View>
              <Switch value={analytics} onValueChange={setAnalytics} />
            </View>
            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => void commit(preferences, analytics)}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>Salvar seleção</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

export function PrivacyPreferencesSection() {
  const [preferences, setPreferences] = useState(true);
  const [analytics, setAnalytics] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    let active = true;
    void loadConsent().then((existing) => {
      if (!active || !existing) return;
      setPreferences(existing.preferences);
      setAnalytics(existing.analytics);
    });
    return () => {
      active = false;
    };
  }, []);

  const update = async (nextPrefs: boolean, nextAnalytics: boolean) => {
    setPreferences(nextPrefs);
    setAnalytics(nextAnalytics);
    await saveConsent({
      essential: true,
      preferences: nextPrefs,
      analytics: nextAnalytics,
      version: CURRENT_TERMS_VERSION,
      updatedAt: new Date().toISOString(),
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <View style={styles.privacyCard}>
      <View style={styles.privacyHeader}>
        <Ionicons name="shield-checkmark-outline" size={18} color={palette.brand} />
        <Text style={styles.privacyTitle}>
          {Platform.OS === "web"
            ? "Cookies & Privacidade (LGPD)"
            : "Privacidade & Armazenamento (LGPD)"}
        </Text>
      </View>
      <Text style={styles.privacySub}>
        {Platform.OS === "web"
          ? "Controle cookies opcionais de preferências e análise no navegador."
          : "Dados essenciais de sessão permanecem no dispositivo. Ajuste preferências opcionais abaixo."}
      </Text>
      <View style={styles.toggleRow}>
        <View style={styles.toggleCopy}>
          <Text style={styles.toggleTitle}>Preferências locais</Text>
          <Text style={styles.toggleSub}>Lembra metas e ajustes da estação</Text>
        </View>
        <Switch
          value={preferences}
          onValueChange={(v) => void update(v, analytics)}
        />
      </View>
      <View style={styles.toggleRow}>
        <View style={styles.toggleCopy}>
          <Text style={styles.toggleTitle}>Análise pedagógica</Text>
          <Text style={styles.toggleSub}>Métricas agregadas para melhoria</Text>
        </View>
        <Switch
          value={analytics}
          onValueChange={(v) => void update(preferences, v)}
        />
      </View>
      {savedFlag ? (
        <Text style={styles.savedNote}>Preferências de privacidade salvas.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.white,
    padding: 14,
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  bannerTextWrap: { gap: 4 },
  bannerTitle: { color: palette.ink, fontSize: 13, fontWeight: "800" },
  bannerBody: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  bannerActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
  },
  outlineBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  outlineBtnText: { color: palette.ink, fontSize: 12, fontWeight: "600" },
  primaryBtn: {
    borderRadius: 10,
    backgroundColor: palette.coral,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: palette.white,
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  modalTitle: { color: palette.ink, fontSize: 17, fontWeight: "800" },
  modalFooter: { flexDirection: "row", justifyContent: "flex-end", paddingTop: 4 },
  privacyCard: {
    backgroundColor: palette.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 16,
    gap: 10,
  },
  privacyHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  privacyTitle: { color: palette.ink, fontSize: 15, fontWeight: "800" },
  privacySub: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 4,
  },
  toggleCopy: { flex: 1 },
  toggleTitle: { color: palette.ink, fontSize: 13, fontWeight: "700" },
  toggleSub: { color: palette.muted, fontSize: 11 },
  savedNote: { color: palette.brand, fontSize: 11, fontWeight: "700" },
});
