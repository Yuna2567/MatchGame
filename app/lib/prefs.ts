import { COLOR_MODES, type ColorMode } from "../components/icons";

/** Shared by every game, so the color mode picked in one applies to all. */
export const COLOR_MODE_KEY = "matchgame:color-mode";

// Storage can throw (e.g. blocked site data); preferences just don't persist then.
export function readPref(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {}
}

export function readColorMode(): ColorMode | null {
  return COLOR_MODES.find((m) => m.id === readPref(COLOR_MODE_KEY))?.id ?? null;
}
