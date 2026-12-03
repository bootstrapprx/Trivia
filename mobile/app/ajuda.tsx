import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import {
  HELP_ARTICLES,
  HELP_CATEGORIES,
  SUPPORT_TICKET_CATEGORIES,
  type HelpCategoryId,
  type SupportTicketCategory,
} from "@/shared/helpCenter";
import { hasAcceptedCurrentTerms } from "@/shared/terms";

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function HelpCenterScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const canQueryMyTickets = Boolean(user) && hasAcceptedCurrentTerms(user);

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<HelpCategoryId | "all">("all");
  const [openId, setOpenId] = useState<string | null>(HELP_ARTICLES[0]?.id ?? null);

  const [name, setName] = useState(() => user?.name ?? "");
  const [email, setEmail] = useState(() => user?.email ?? "");
  const [category, setCategory] = useState<SupportTicketCategory>("acesso");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const myTicketsQuery = trpc.help.myTickets.useQuery(undefined, {
    enabled: canQueryMyTickets,
  });

  const submitMutation = trpc.help.submitTicket.useMutation({
    onSuccess: (data) => {
      setSubmittedId(data.ticket.id);
      setSubject("");
      setMessage("");
      void myTicketsQuery.refetch();
      Alert.alert(
        "Chamado enviado",
        `Registramos o chamado #${data.ticket.id}. Responderemos no seu e-mail.`,
      );
    },
    onError: (cause) => {
      Alert.alert(
        "Erro ao enviar",
        cause.message || "Não foi possível registrar o chamado.",
      );
    },
  });

  const filteredArticles = useMemo(() => {
    const q = normalizeText(query.trim());
    return HELP_ARTICLES.filter((article) => {
      if (selectedCategory !== "all" && article.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const hay = normalizeText(
        `${article.question} ${article.answer} ${article.tags.join(" ")}`,
      );
      return hay.includes(q);
    });
  }, [query, selectedCategory]);

  const handleSubmit = () => {
    const effectiveName = (name || user?.name || "").trim();
    const effectiveEmail = (email || user?.email || "").trim();
    if (effectiveName.length < 2 || !effectiveEmail.includes("@")) {
      Alert.alert("Dados incompletos", "Informe seu nome e um e-mail válido.");
      return;
    }
    if (subject.trim().length < 4 || message.trim().length < 10) {
      Alert.alert(
        "Dados incompletos",
        "Informe assunto (mín. 4 caracteres) e descrição (mín. 10 caracteres).",
      );
      return;
    }
    submitMutation.mutate({
      name: effectiveName,
      email: effectiveEmail,
      category,
      subject: subject.trim(),
      message: message.trim(),
      platform: "mobile",
    });
  };

  return (
    <StudyScreen>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={palette.ink} />
        </Pressable>
        <Text style={styles.eyebrow}>CENTRAL DE AJUDA · SUPORTE</Text>
        <Text style={sharedStyles.title}>Como podemos ajudar?</Text>
        <Text style={styles.subtitle}>
          Tire dúvidas sobre o método em 3 camadas, conta LMS e privacidade, ou abra um chamado.
        </Text>
      </View>

      <View style={styles.searchCard}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={17} color={palette.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar por login, camada 180, simulados..."
            placeholderTextColor="#9AA69F"
            style={styles.searchInput}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Pressable
            onPress={() => setSelectedCategory("all")}
            style={[
              styles.chip,
              selectedCategory === "all" && styles.chipActive,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                selectedCategory === "all" && styles.chipTextActive,
              ]}
            >
              Todas
            </Text>
          </Pressable>
          {HELP_CATEGORIES.map((cat) => (
            <Pressable
              key={cat.id}
              onPress={() => setSelectedCategory(cat.id)}
              style={[
                styles.chip,
                selectedCategory === cat.id && styles.chipActive,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedCategory === cat.id && styles.chipTextActive,
                ]}
              >
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <Text style={styles.sectionTitle}>
        Perguntas frequentes ({filteredArticles.length})
      </Text>
      {filteredArticles.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="help-buoy-outline" size={24} color={palette.coral} />
          <Text style={styles.emptyTitle}>Nenhum tópico encontrado</Text>
          <Text style={styles.emptySub}>
            Tente outro termo ou envie sua dúvida no formulário abaixo.
          </Text>
        </View>
      ) : (
        <View style={styles.faqList}>
          {filteredArticles.map((article) => {
            const isOpen = openId === article.id;
            return (
              <View key={article.id} style={styles.faqCard}>
                <Pressable
                  onPress={() => setOpenId(isOpen ? null : article.id)}
                  style={styles.faqHeader}
                >
                  <Text style={styles.faqQuestion}>{article.question}</Text>
                  <Ionicons
                    name={isOpen ? "chevron-up" : "chevron-down"}
                    size={18}
                    color={palette.muted}
                  />
                </Pressable>
                {isOpen ? (
                  <Text style={styles.faqAnswer}>{article.answer}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.formCard}>
        <Text style={styles.eyebrow}>ABRIR CHAMADO</Text>
        <Text style={styles.formTitle}>Fale com o suporte</Text>
        {submittedId !== null ? (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={16} color={palette.brand} />
            <Text style={styles.successText}>
              Chamado #{submittedId} registrado com sucesso.
            </Text>
          </View>
        ) : null}

        <Text style={styles.label}>Nome</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Seu nome"
          placeholderTextColor="#9AA69F"
          style={styles.input}
        />

        <Text style={styles.label}>E-mail</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="voce@exemplo.com"
          placeholderTextColor="#9AA69F"
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />

        <Text style={styles.label}>Categoria</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {SUPPORT_TICKET_CATEGORIES.map((cat) => (
            <Pressable
              key={cat.id}
              onPress={() => setCategory(cat.id)}
              style={[styles.chip, category === cat.id && styles.chipActive]}
            >
              <Text
                style={[
                  styles.chipText,
                  category === cat.id && styles.chipTextActive,
                ]}
              >
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.label}>Assunto</Text>
        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="Resumo da dúvida ou problema"
          placeholderTextColor="#9AA69F"
          style={styles.input}
        />

        <Text style={styles.label}>Mensagem</Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Descreva o que aconteceu..."
          placeholderTextColor="#9AA69F"
          multiline
          numberOfLines={4}
          style={[styles.input, styles.textArea]}
        />

        <Pressable
          onPress={handleSubmit}
          disabled={submitMutation.isPending}
          style={styles.submitButton}
        >
          {submitMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.submitButtonText}>Enviar chamado</Text>
          )}
        </Pressable>
      </View>

      {canQueryMyTickets ? (
        <View style={styles.historyCard}>
          <Text style={styles.sectionTitle}>Meus chamados</Text>
          {myTicketsQuery.isLoading ? (
            <ActivityIndicator color={palette.brand} />
          ) : !myTicketsQuery.data || myTicketsQuery.data.length === 0 ? (
            <Text style={styles.emptySub}>
              Você ainda não enviou nenhum chamado.
            </Text>
          ) : (
            myTicketsQuery.data.map((ticket) => (
              <View key={ticket.id} style={styles.ticketRow}>
                <View style={styles.ticketHeader}>
                  <Text style={styles.ticketTitle}>
                    #{ticket.id} · {ticket.subject}
                  </Text>
                  <Text style={styles.ticketStatus}>{ticket.status}</Text>
                </View>
                <Text style={styles.ticketMsg} numberOfLines={2}>
                  {ticket.message}
                </Text>
              </View>
            ))
          )}
        </View>
      ) : null}
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  eyebrow: {
    color: palette.coral,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  subtitle: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  searchCard: { ...sharedStyles.card, gap: 10 },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, color: palette.ink, fontSize: 14 },
  chipsRow: { gap: 8 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.paper,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: palette.coral,
    borderColor: palette.coral,
  },
  chipText: { color: palette.ink, fontSize: 12, fontWeight: "600" },
  chipTextActive: { color: "#FFFFFF" },
  sectionTitle: { color: palette.ink, fontSize: 16, fontWeight: "800" },
  faqList: { gap: 8 },
  faqCard: {
    backgroundColor: palette.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 14,
    gap: 8,
  },
  faqHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  faqQuestion: { flex: 1, color: palette.ink, fontSize: 13, fontWeight: "700" },
  faqAnswer: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  emptyCard: { ...sharedStyles.card, alignItems: "center", gap: 6 },
  emptyTitle: { color: palette.ink, fontSize: 14, fontWeight: "700" },
  emptySub: { color: palette.muted, fontSize: 12, textAlign: "center" },
  formCard: { ...sharedStyles.card, gap: 8 },
  formTitle: { color: palette.ink, fontSize: 18, fontWeight: "800" },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#E4F3EF",
    borderRadius: 10,
    padding: 10,
  },
  successText: { color: palette.brand, fontSize: 12, fontWeight: "700" },
  label: { color: palette.ink, fontSize: 12, fontWeight: "700", marginTop: 4 },
  input: {
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: palette.ink,
    fontSize: 14,
  },
  textArea: { minHeight: 90, textAlignVertical: "top" },
  submitButton: {
    backgroundColor: palette.coral,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 6,
  },
  submitButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  historyCard: { ...sharedStyles.card, gap: 10 },
  ticketRow: {
    backgroundColor: palette.paper,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  ticketHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  ticketTitle: { flex: 1, color: palette.ink, fontSize: 13, fontWeight: "700" },
  ticketStatus: {
    color: palette.coral,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  ticketMsg: { color: palette.muted, fontSize: 12 },
});
