import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StudyScreen, palette, sharedStyles } from "@/components/study-screen";
import {
  dateKey,
  getTodayIndex,
  getWeekDates,
  useStudy,
} from "@/lib/study-store";

const WEEKDAYS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];
const SESSION_TEMPLATES = [
  {
    id: "revision",
    title: "Bloco de revisão",
    subject: "Tempo reservado para leitura",
    time: "09:00",
    duration: 25,
    icon: "refresh-outline" as const,
    color: palette.brand,
  },
  {
    id: "questions",
    title: "Bloco de prática",
    subject: "Escolha questões no Trivia",
    time: "18:30",
    duration: 30,
    icon: "help-circle-outline" as const,
    color: palette.amber,
  },
];

export default function AgendaScreen() {
  const { state, completeStudy } = useStudy();
  const dates = useMemo(() => getWeekDates(), []);
  const [selectedIndex, setSelectedIndex] = useState(getTodayIndex());
  const selectedDate = dates[selectedIndex];
  const dayName = selectedDate.toLocaleDateString("pt-BR", { weekday: "long" });
  const formattedDate = selectedDate.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
  });
  const completionId = (date: Date, id: string) => `${dateKey(date)}-${id}`;
  const completedForDate = (date: Date) =>
    SESSION_TEMPLATES.filter((session) =>
      state.completedSessions.includes(completionId(date, session.id)),
    ).length;
  const selectedCompleted = completedForDate(selectedDate);
  const plannedCount = dates.reduce(
    (count, date) => count + completedForDate(date),
    0,
  );

  return (
    <StudyScreen>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.eyebrow}>PLANEJE COM LEVEZA</Text>
          <Text style={sharedStyles.title}>Agenda</Text>
        </View>
        <View style={styles.monthPill}>
          <Ionicons name="calendar-outline" size={15} color={palette.brand} />
          <Text style={styles.monthText}>
            {selectedDate
              .toLocaleDateString("pt-BR", { month: "short" })
              .replace(".", "")}
          </Text>
        </View>
      </View>
      <Text style={styles.subtitle}>
        Organize blocos de estudo no seu ritmo.
      </Text>
      <View style={styles.weekCard}>
        <View style={styles.weekHeader}>
          <Text style={styles.weekTitle}>Esta semana</Text>
          <Text style={styles.weekSmall}>{plannedCount} blocos marcados</Text>
        </View>
        <View style={styles.daysRow}>
          {dates.map((date, index) => {
            const active = index === selectedIndex;
            const done = completedForDate(date) > 0;
            return (
              <Pressable
                key={dateKey(date)}
                onPress={() => setSelectedIndex(index)}
                accessibilityRole="button"
                accessibilityLabel={`${WEEKDAYS[index]} ${date.getDate()}`}
                style={[styles.dayButton, active && styles.dayActive]}
              >
                <Text style={[styles.dayName, active && styles.dayTextActive]}>
                  {WEEKDAYS[index]}
                </Text>
                <Text
                  style={[styles.dayNumber, active && styles.dayTextActive]}
                >
                  {date.getDate()}
                </Text>
                <View
                  style={[
                    styles.dayDot,
                    done && !active && styles.dayDotDone,
                    active && styles.dayDotActive,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.selectedHeading}>
        <View>
          <Text style={styles.selectedDate}>
            {dayName.charAt(0).toUpperCase() + dayName.slice(1)}
          </Text>
          <Text style={styles.selectedSub}>{formattedDate}</Text>
        </View>
        <View style={styles.dayTotal}>
          <Text style={styles.dayTotalValue}>{selectedCompleted}/2</Text>
          <Text style={styles.dayTotalUnit}>marcados</Text>
        </View>
      </View>
      <View style={styles.timeline}>
        {SESSION_TEMPLATES.map((session, index) => {
          const complete = state.completedSessions.includes(
            completionId(selectedDate, session.id),
          );
          return (
            <View key={session.id} style={styles.sessionRow}>
              <View style={styles.timeColumn}>
                <Text style={styles.timeText}>{session.time}</Text>
                <View
                  style={[
                    styles.timelineDot,
                    complete && styles.timelineDotDone,
                  ]}
                />
                {index === 0 ? <View style={styles.timelineLine} /> : null}
              </View>
              <View
                style={[styles.sessionCard, complete && styles.sessionComplete]}
              >
                <View
                  style={[
                    styles.sessionIcon,
                    {
                      backgroundColor:
                        session.color === palette.brand
                          ? palette.jade
                          : palette.amberSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name={session.icon}
                    size={18}
                    color={session.color}
                  />
                </View>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle}>{session.title}</Text>
                  <Text style={styles.sessionSubject}>{session.subject}</Text>
                  <View style={styles.durationRow}>
                    <Ionicons
                      name="time-outline"
                      size={12}
                      color={palette.muted}
                    />
                    <Text style={styles.durationText}>
                      {session.duration} min planejados
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() =>
                    completeStudy(completionId(selectedDate, session.id))
                  }
                  disabled={complete}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.checkButton,
                    complete && styles.checkComplete,
                    pressed && !complete && { opacity: 0.7 },
                  ]}
                >
                  <Ionicons
                    name={complete ? "checkmark" : "arrow-forward"}
                    size={17}
                    color={complete ? palette.brand : palette.white}
                  />
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
      <Pressable
        style={styles.addPlan}
        accessibilityRole="button"
        onPress={() => setSelectedIndex(getTodayIndex())}
      >
        <Ionicons name="add-circle-outline" size={18} color={palette.brand} />
        <Text style={styles.addPlanText}>Voltar para hoje</Text>
      </Pressable>
      <View style={styles.noteCard}>
        <Ionicons
          name="information-circle-outline"
          size={18}
          color={palette.brand}
        />
        <Text style={styles.noteText}>
          Os blocos marcados ficam neste dispositivo e são apenas planejamento.
          Eles não alteram seu histórico, tempo estudado ou XP.
        </Text>
      </View>
    </StudyScreen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    color: palette.brand,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  subtitle: { color: palette.muted, fontSize: 14, marginTop: -12 },
  monthPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: palette.mint,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  monthText: {
    color: palette.brand,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  weekCard: { ...sharedStyles.card, padding: 16, gap: 15 },
  weekHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  weekTitle: { color: palette.ink, fontSize: 15, fontWeight: "800" },
  weekSmall: { color: palette.muted, fontSize: 10, fontWeight: "600" },
  daysRow: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  dayButton: {
    width: 39,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 14,
    gap: 5,
  },
  dayActive: { backgroundColor: palette.brand },
  dayName: { color: palette.muted, fontSize: 8, fontWeight: "800" },
  dayNumber: { color: palette.ink, fontSize: 15, fontWeight: "800" },
  dayTextActive: { color: palette.white },
  dayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "transparent",
  },
  dayDotDone: { backgroundColor: palette.brand },
  dayDotActive: { backgroundColor: palette.amber },
  selectedHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 2,
  },
  selectedDate: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  selectedSub: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 2,
    textTransform: "capitalize",
  },
  dayTotal: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
    backgroundColor: palette.jade,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
  },
  dayTotalValue: { color: palette.brand, fontWeight: "900", fontSize: 14 },
  dayTotalUnit: { color: palette.brand, fontSize: 10, fontWeight: "700" },
  timeline: { gap: 11 },
  sessionRow: { flexDirection: "row", gap: 12, minHeight: 113 },
  timeColumn: { width: 45, alignItems: "center", position: "relative" },
  timeText: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 18,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.amber,
    marginTop: 10,
    zIndex: 1,
  },
  timelineDotDone: { backgroundColor: palette.brand },
  timelineLine: {
    position: "absolute",
    width: 1,
    height: 102,
    backgroundColor: palette.line,
    top: 46,
  },
  sessionCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: palette.white,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: 19,
    padding: 13,
    gap: 10,
  },
  sessionComplete: { backgroundColor: "#F5FBF7", borderColor: "#CBE8D9" },
  sessionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  sessionInfo: { flex: 1, gap: 3 },
  sessionTitle: { color: palette.ink, fontSize: 13, fontWeight: "800" },
  sessionSubject: { color: palette.muted, fontSize: 10 },
  durationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  durationText: { color: palette.muted, fontSize: 9 },
  checkButton: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: palette.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  checkComplete: { backgroundColor: palette.jade },
  addPlan: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingVertical: 5,
  },
  addPlanText: { color: palette.brand, fontSize: 12, fontWeight: "800" },
  noteCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    backgroundColor: palette.mint,
    borderRadius: 15,
    padding: 13,
  },
  noteText: { flex: 1, color: palette.muted, fontSize: 11, lineHeight: 17 },
});
