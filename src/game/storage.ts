import { DEFAULT_SETTINGS, GameSettings, SavedGameState } from './types';

const SAVE_KEY = 'az_crazy_3d_oggy_save_v1';
const SETTINGS_KEY = 'az_crazy_3d_oggy_settings_v2';

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      cameraSensitivity: clampNum(parsed.cameraSensitivity, 0.3, 2.5, DEFAULT_SETTINGS.cameraSensitivity),
      cameraDistance: clampNum(parsed.cameraDistance, 2.2, 7.5, DEFAULT_SETTINGS.cameraDistance),
      fov: clampNum(parsed.fov, 55, 85, DEFAULT_SETTINGS.fov),
      masterVolume: clampNum(parsed.masterVolume, 0, 1, DEFAULT_SETTINGS.masterVolume),
      sfxVolume: clampNum(parsed.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume),
      ambientVolume: clampNum(parsed.ambientVolume, 0, 1, DEFAULT_SETTINGS.ambientVolume),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedGame(): SavedGameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameState;
    if (!parsed || typeof parsed.playerPos?.x !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveGameState(state: SavedGameState): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function hasSavedGame(): boolean {
  return loadSavedGame() !== null;
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}
