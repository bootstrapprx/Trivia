import { useEffect, useState } from "react";
import { getStorage, STORAGE_KEYS } from "@/app/storage";

export const SURFACE_EFFECTS = [
  {
    id: "original",
    label: "Trivia original",
    description: "Visual limpo, sem vidro ou animações extras.",
  },
  {
    id: "quick-liquid",
    label: "QuickLiquid",
    description: "Refração leve em superfícies selecionadas.",
  },
  {
    id: "frosted",
    label: "Vidro fosco",
    description: "Desfoque e transparência sem refração pesada.",
  },
  {
    id: "aurora",
    label: "Aurora",
    description: "Luz em gradiente com movimento suave.",
  },
] as const;

export const BACKGROUND_PATTERNS = [
  { id: "none", label: "Liso", description: "Sem textura." },
  { id: "dots", label: "Pontos", description: "Pontos discretos." },
  { id: "grid", label: "Grade", description: "Linhas finas." },
  { id: "waves", label: "Ondas", description: "Linhas curvas suaves." },
  { id: "contours", label: "Contornos", description: "Curvas topográficas." },
] as const;

export const COLOR_PALETTES = [
  {
    id: "trivia",
    label: "Trivia",
    description: "Verde-petróleo, coral e marfim.",
    swatches: ["#183432", "#e76f51", "#e9b673"],
  },
  {
    id: "ocean",
    label: "Oceano",
    description: "Azul profundo, turquesa e areia.",
    swatches: ["#183947", "#348ba0", "#e5be79"],
  },
  {
    id: "orchid",
    label: "Orquídea",
    description: "Ameixa, violeta e lavanda.",
    swatches: ["#332841", "#9a71bc", "#d6a7c8"],
  },
  {
    id: "terracotta",
    label: "Terracota",
    description: "Argila, oliva e tons quentes.",
    swatches: ["#49332f", "#c76e52", "#d9aa70"],
  },
  {
    id: "night",
    label: "Noite",
    description: "Carvão, jade e menta.",
    swatches: ["#172326", "#58a9a0", "#9bcfc0"],
  },
] as const;

export type SurfaceEffect = (typeof SURFACE_EFFECTS)[number]["id"];
export type BackgroundPattern = (typeof BACKGROUND_PATTERNS)[number]["id"];
export type ColorPalette = (typeof COLOR_PALETTES)[number]["id"];
export type AppearanceTheme = "light" | "dark";

export type AppearancePreferences = {
  effect: SurfaceEffect;
  pattern: BackgroundPattern;
  palette: ColorPalette;
  theme: AppearanceTheme;
  intensity: number;
  motion: boolean;
};

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  effect: "original",
  pattern: "none",
  palette: "trivia",
  theme: "light",
  intensity: 48,
  motion: true,
};

const STORAGE_PREFIX = "trivia-appearance-v1:";
const LEGACY_THEME_MIGRATION_KEY = `${STORAGE_PREFIX}legacy-theme-migrated`;

export function appearanceStorageKey(
  userId: number | null | undefined
): string {
  return `${STORAGE_PREFIX}${userId == null ? "guest" : `user-${userId}`}`;
}

export function normalizeAppearance(value: unknown): AppearancePreferences {
  if (!value || typeof value !== "object") return { ...DEFAULT_APPEARANCE };
  const candidate = value as Partial<AppearancePreferences>;
  const effect = SURFACE_EFFECTS.some(item => item.id === candidate.effect)
    ? candidate.effect!
    : DEFAULT_APPEARANCE.effect;
  const pattern = BACKGROUND_PATTERNS.some(
    item => item.id === candidate.pattern
  )
    ? candidate.pattern!
    : DEFAULT_APPEARANCE.pattern;
  const palette = COLOR_PALETTES.some(item => item.id === candidate.palette)
    ? candidate.palette!
    : DEFAULT_APPEARANCE.palette;
  const intensity =
    typeof candidate.intensity === "number" &&
    Number.isFinite(candidate.intensity)
      ? Math.min(100, Math.max(0, Math.round(candidate.intensity)))
      : DEFAULT_APPEARANCE.intensity;

  return {
    effect,
    pattern,
    palette,
    theme: candidate.theme === "dark" ? "dark" : "light",
    intensity,
    motion: typeof candidate.motion === "boolean" ? candidate.motion : true,
  };
}

export function readAppearance(
  userId: number | null | undefined
): AppearancePreferences {
  try {
    const value = getStorage()?.getItem(appearanceStorageKey(userId));
    return value
      ? normalizeAppearance(JSON.parse(value) as unknown)
      : { ...DEFAULT_APPEARANCE };
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

export function writeAppearance(
  userId: number | null | undefined,
  preferences: AppearancePreferences
): void {
  try {
    getStorage()?.setItem(
      appearanceStorageKey(userId),
      JSON.stringify(normalizeAppearance(preferences))
    );
  } catch {
    // Keep appearance controls usable when browser storage is blocked or full.
  }
}

export function migrateLegacyAppearance(
  userId: number | null | undefined
): AppearancePreferences | null {
  if (userId == null) return null;
  try {
    const storage = getStorage();
    if (!storage || storage.getItem(LEGACY_THEME_MIGRATION_KEY) === "true") {
      return null;
    }

    const key = appearanceStorageKey(userId);
    if (storage.getItem(key)) {
      storage.setItem(LEGACY_THEME_MIGRATION_KEY, "true");
      return null;
    }

    const legacyTheme = storage.getItem(STORAGE_KEYS.theme);
    if (legacyTheme !== "dark" && legacyTheme !== "light") {
      storage.setItem(LEGACY_THEME_MIGRATION_KEY, "true");
      return null;
    }

    const migrated: AppearancePreferences = {
      ...DEFAULT_APPEARANCE,
      theme: legacyTheme,
    };
    storage.setItem(key, JSON.stringify(migrated));
    storage.setItem(LEGACY_THEME_MIGRATION_KEY, "true");
    return migrated;
  } catch {
    return null;
  }
}

export function useStudentAppearance(userId: number | null | undefined) {
  const key = appearanceStorageKey(userId);
  const [entry, setEntry] = useState(() => ({
    key,
    value: readAppearance(userId),
  }));
  const preferences = entry.key === key ? entry.value : readAppearance(userId);

  useEffect(() => {
    const migrated = migrateLegacyAppearance(userId);
    if (migrated) setEntry({ key, value: migrated });
  }, [key, userId]);

  const updatePreferences = (patch: Partial<AppearancePreferences>) => {
    const value = normalizeAppearance({ ...preferences, ...patch });
    setEntry({ key, value });
    writeAppearance(userId, value);
  };

  const resetPreferences = () => {
    const value = { ...DEFAULT_APPEARANCE };
    setEntry({ key, value });
    writeAppearance(userId, value);
  };

  return { preferences, updatePreferences, resetPreferences };
}
