import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { useAuth } from "@/hooks/use-auth";

export default function LoginScreen() {
  const router = useRouter();
  const { login, loading } = useAuth({ autoFetch: false });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const trimmed = username.trim();
    if (!trimmed || !password) {
      setError("Informe o usuário e a senha do LMS.");
      return;
    }

    setError(null);
    try {
      await login(trimmed, password);
      setPassword("");
      router.replace("/(tabs)/perfil");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível entrar.");
    }
  };

  return (
    <StudyScreen>
      <View style={styles.heading}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={palette.ink} />
        </Pressable>
        <Text style={styles.eyebrow}>CONTA TRIVIA</Text>
        <Text style={sharedStyles.title}>Entre com o LMS</Text>
        <Text style={sharedStyles.caption}>
          Use as mesmas credenciais do LMS Trivia. A senha é validada pelo servidor do Trivia.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Usuário do LMS</Text>
        <TextInput
          value={username}
          onChangeText={setUsername}
          placeholder="seu.usuario"
          placeholderTextColor="#9AA69F"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="username"
          style={styles.input}
          editable={!loading}
        />

        <Text style={styles.label}>Senha</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Sua senha do LMS"
          placeholderTextColor="#9AA69F"
          secureTextEntry
          textContentType="password"
          style={styles.input}
          editable={!loading}
          onSubmitEditing={submit}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          onPress={submit}
          accessibilityRole="button"
          disabled={loading}
          style={({ pressed }) => [styles.submit, pressed && styles.pressed]}
        >
          {loading ? (
            <ActivityIndicator color={palette.white} />
          ) : (
            <Text style={styles.submitText}>Entrar</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.footnote}>
        Seu progresso e suas interações continuam no Trivia; o LMS é a origem da sua conta.
      </Text>
      <Pressable
        onPress={() => router.push("/ajuda")}
        accessibilityRole="button"
        style={{ alignItems: "center", paddingVertical: 8 }}
      >
        <Text style={{ color: palette.brand, fontSize: 13, fontWeight: "700" }}>
          Precisa de ajuda para entrar? Central de Ajuda
        </Text>
      </Pressable>
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 6 },
  backButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  eyebrow: { color: palette.brand, fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  card: { ...sharedStyles.card, gap: 10 },
  label: { color: palette.ink, fontSize: 12, fontWeight: "800", marginTop: 4 },
  input: { backgroundColor: palette.paper, borderWidth: 1, borderColor: palette.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, color: palette.ink, fontSize: 14 },
  error: { color: palette.coral, fontSize: 12, lineHeight: 17 },
  submit: { backgroundColor: palette.brand, borderRadius: 15, paddingVertical: 15, alignItems: "center", marginTop: 6 },
  submitText: { color: palette.white, fontSize: 14, fontWeight: "800" },
  pressed: { opacity: 0.85 },
  footnote: { color: palette.muted, fontSize: 11, lineHeight: 16, textAlign: "center" },
});
