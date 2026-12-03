export const STORAGE_KEYS = {
  layer: "trivia-layer",
  railDock: "trivia-rail-dock",
  railFavorites: "trivia-rail-favorites",
  theme: "trivia-theme",
  notebook: "trivia-notebook",
  shareGallery: "trivia-share-gallery",
  cookieConsent: "trivia-cookie-consent",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export function getStorage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

export function readStoredString(key: StorageKey): string | null {
  return getStorage()?.getItem(key) ?? null;
}

export function readStoredJson<T>(key: StorageKey, fallback: T): T {
  const value = readStoredString(key);
  if (value === null) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function writeStored(key: StorageKey, value: string): void {
  getStorage()?.setItem(key, value);
}

export function clearStored(key: StorageKey): void {
  getStorage()?.removeItem(key);
}
