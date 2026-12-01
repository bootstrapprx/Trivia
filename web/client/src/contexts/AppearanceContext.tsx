import { createContext, useContext } from "react";
import {
  DEFAULT_APPEARANCE,
  type AppearancePreferences,
} from "@/app/appearance";

export type AppearanceContextValue = {
  preferences: AppearancePreferences;
  updatePreferences: (patch: Partial<AppearancePreferences>) => void;
  resetPreferences: () => void;
};

const defaultValue: AppearanceContextValue = {
  preferences: DEFAULT_APPEARANCE,
  updatePreferences: () => undefined,
  resetPreferences: () => undefined,
};

export const AppearanceContext =
  createContext<AppearanceContextValue>(defaultValue);

export function useAppearance() {
  return useContext(AppearanceContext);
}
