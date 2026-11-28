import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "trivia.study-state.v1";

type StudyState = {
  goalMinutes: number;
  minutesToday: number;
  weekMinutes: number;
  weekByDay: number[];
  completedDays: number[];
  completedSessions: string[];
  streak: number;
  points: number;
};

type StudyContextValue = {
  state: StudyState;
  hydrated: boolean;
  adjustGoal: (delta: number) => void;
  completeStudy: (sessionId: string, minutes: number, dayIndex: number) => void;
};

const INITIAL_STATE: StudyState = {
  goalMinutes: 90,
  minutesToday: 45,
  weekMinutes: 215,
  weekByDay: [30, 45, 20, 55, 45, 20, 0],
  completedDays: [0, 1, 2, 3, 4],
  completedSessions: [],
  streak: 5,
  points: 1240,
};

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StudyState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!active) return;
        if (value) {
          const stored = JSON.parse(value) as Partial<StudyState>;
          setState({ ...INITIAL_STATE, ...stored });
        }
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
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [hydrated, state]);

  const adjustGoal = useCallback((delta: number) => {
    setState((current) => ({
      ...current,
      goalMinutes: Math.max(25, Math.min(240, current.goalMinutes + delta)),
    }));
  }, []);

  const completeStudy = useCallback((sessionId: string, minutes: number, dayIndex: number) => {
    setState((current) => {
      if (current.completedSessions.includes(sessionId)) return current;
      const completedDays = current.completedDays.includes(dayIndex)
        ? current.completedDays
        : [...current.completedDays, dayIndex];
      const weekByDay = [...current.weekByDay];
      weekByDay[dayIndex] = (weekByDay[dayIndex] ?? 0) + minutes;
      return {
        ...current,
        minutesToday:
          dayIndex === getTodayIndex() ? current.minutesToday + minutes : current.minutesToday,
        weekMinutes: current.weekMinutes + minutes,
        weekByDay,
        completedDays,
        completedSessions: [...current.completedSessions, sessionId],
        streak: completedDays.length > current.completedDays.length ? current.streak + 1 : current.streak,
        points: current.points + minutes * 2,
      };
    });
  }, []);

  const value = useMemo(
    () => ({ state, hydrated, adjustGoal, completeStudy }),
    [state, hydrated, adjustGoal, completeStudy],
  );
  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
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
