import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function StudyScreen({ children }: { children: ReactNode }) {
  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

export const palette = {
  paper: "#F7F7F2",
  card: "#FFFFFF",
  ink: "#163A35",
  brand: "#176B5B",
  brandDark: "#115648",
  jade: "#D8F1E7",
  mint: "#ECF7F1",
  amber: "#E8AA45",
  amberSoft: "#FFF2D9",
  muted: "#71817B",
  line: "#E6EAE5",
  white: "#FFFFFF",
  coral: "#E77F66",
};

export const sharedStyles = StyleSheet.create({
  title: { color: palette.ink, fontSize: 28, lineHeight: 34, fontWeight: "800", letterSpacing: -0.5 },
  sectionTitle: { color: palette.ink, fontSize: 18, lineHeight: 24, fontWeight: "700" },
  body: { color: palette.ink, fontSize: 15, lineHeight: 22 },
  caption: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  card: { backgroundColor: palette.card, borderRadius: 22, padding: 18, borderWidth: 1, borderColor: palette.line },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.paper },
  safe: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30, gap: 18 },
});
