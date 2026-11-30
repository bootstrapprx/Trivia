import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
const STORAGE_KEY = "trivia.study-state.v2";
type StudyState = {
  goalMinutes: number;
  completedSessions: string[];
};
type StudyContextValue = {
  state: StudyState;
  hydrated: boolean;
  adjustGoal: (delta: number) => void;
  completeStudy: (sessionId: string) => void;
};
const INITIAL_STATE: StudyState = { goalMinutes: 90, completedSessions: [] };
const StudyContext = createContext<StudyContextValue | null>(null);
export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StudyState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!active || !value) return;
        const stored = JSON.parse(value) as Partial<StudyState>;
        setState({
          goalMinutes:
            typeof stored.goalMinutes === "number"
              ? Math.max(25, Math.min(240, stored.goalMinutes))
              : INITIAL_STATE.goalMinutes,
          completedSessions: Array.isArray(stored.completedSessions)
            ? stored.completedSessions.filter(
                (id): id is string => typeof id === "string",
              )
            : [],
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (hydrated)
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(
        () => undefined,
      );
  }, [hydrated, state]);
  const adjustGoal = useCallback((delta: number) => {
    setState((current) => ({
      ...current,
      goalMinutes: Math.max(25, Math.min(240, current.goalMinutes + delta)),
    }));
  }, []);
  const completeStudy = useCallback((sessionId: string) => {
    setState((current) =>
      current.completedSessions.includes(sessionId)
        ? current
        : {
            ...current,
            completedSessions: [...current.completedSessions, sessionId],
          },
    );
  }, []);
  const value = useMemo(
    () => ({ state, hydrated, adjustGoal, completeStudy }),
    [state, hydrated, adjustGoal, completeStudy],
  );
  return (
    <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
  );
}
export function useStudy() {
  const context = useContext(StudyContext);
  if (!context) throw new Error("useStudy must be used within StudyProvider");
  return context;
}
export function getTodayIndex(date = new Date()) {
  return (date.getDay() + 6) % 7;
}
export function getWeekDates(date = new Date()) {
  const monday = new Date(date);
  monday.setDate(date.getDate() - getTodayIndex(date));
  monday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return day;
  });
}
export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
