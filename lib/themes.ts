// Theme definitions with 10 beautiful themes (5 light + 5 dark)

export interface Theme {
  name: string;
  mode: 'light' | 'dark';
  colors: {
    primary: string;
    primaryLight: string;
    primaryDark: string;
    secondary: string;
    background: string;
    surface: string;
    border: string;
    text: string;
    textMuted: string;
    accent: string;
    success: string;
    warning: string;
    error: string;
  };
}

const baseThemes: Theme[] = [
  // LIGHT THEMES
  {
    name: 'SABAT Blue Light',
    mode: 'light',
    colors: {
      primary: '#1E40AF',
      primaryLight: '#3B82F6',
      primaryDark: '#1E3A8A',
      secondary: '#06B6D4',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      border: '#E2E8F0',
      text: '#0F172A',
      textMuted: '#64748B',
      accent: '#06B6D4',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  {
    name: 'Emerald Garden',
    mode: 'light',
    colors: {
      primary: '#059669',
      primaryLight: '#10B981',
      primaryDark: '#047857',
      secondary: '#84CC16',
      background: '#F0FDF4',
      surface: '#FFFFFF',
      border: '#DCFCE7',
      text: '#1B4332',
      textMuted: '#6B7280',
      accent: '#84CC16',
      success: '#059669',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  {
    name: 'Rose Sunset',
    mode: 'light',
    colors: {
      primary: '#DB2777',
      primaryLight: '#EC4899',
      primaryDark: '#BE123C',
      secondary: '#F97316',
      background: '#FDF2F8',
      surface: '#FFFFFF',
      border: '#FBCFE8',
      text: '#500724',
      textMuted: '#6B7280',
      accent: '#F97316',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#DB2777',
    },
  },
  {
    name: 'Indigo Dreams',
    mode: 'light',
    colors: {
      primary: '#4F46E5',
      primaryLight: '#6366F1',
      primaryDark: '#4338CA',
      secondary: '#8B5CF6',
      background: '#F5F3FF',
      surface: '#FFFFFF',
      border: '#E9D5FF',
      text: '#2D1B4E',
      textMuted: '#6B7280',
      accent: '#8B5CF6',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  {
    name: 'Amber Glow',
    mode: 'light',
    colors: {
      primary: '#D97706',
      primaryLight: '#F59E0B',
      primaryDark: '#B45309',
      secondary: '#FBBF24',
      background: '#FFFBEB',
      surface: '#FFFFFF',
      border: '#FEE2E2',
      text: '#78350F',
      textMuted: '#6B7280',
      accent: '#FBBF24',
      success: '#10B981',
      warning: '#D97706',
      error: '#EF4444',
    },
  },
  // DARK THEMES
  {
    name: 'SABAT Blue Dark',
    mode: 'dark',
    colors: {
      primary: '#3B82F6',
      primaryLight: '#60A5FA',
      primaryDark: '#1E40AF',
      secondary: '#06B6D4',
      background: '#0F172A',
      surface: '#1E293B',
      border: '#334155',
      text: '#F1F5F9',
      textMuted: '#CBD5E1',
      accent: '#06B6D4',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  {
    name: 'Midnight Black',
    mode: 'dark',
    colors: {
      primary: '#00D9FF',
      primaryLight: '#22D3EE',
      primaryDark: '#0891B2',
      secondary: '#EC4899',
      background: '#0A0E27',
      surface: '#1A1F3A',
      border: '#2D3748',
      text: '#E2E8F0',
      textMuted: '#A0AEC0',
      accent: '#00D9FF',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#F87171',
    },
  },
  {
    name: 'Deep Purple',
    mode: 'dark',
    colors: {
      primary: '#A78BFA',
      primaryLight: '#C4B5FD',
      primaryDark: '#7C3AED',
      secondary: '#E879F9',
      background: '#2D1B4E',
      surface: '#3F2463',
      border: '#553399',
      text: '#F3E8FF',
      textMuted: '#D8BFD8',
      accent: '#E879F9',
      success: '#6EE7B7',
      warning: '#FCD34D',
      error: '#FCA5A5',
    },
  },
  {
    name: 'Forest Night',
    mode: 'dark',
    colors: {
      primary: '#6EE7B7',
      primaryLight: '#A7F3D0',
      primaryDark: '#059669',
      secondary: '#4ADE80',
      background: '#0F2818',
      surface: '#1B3D26',
      border: '#2D5A3D',
      text: '#ECFDF5',
      textMuted: '#A7F3D0',
      accent: '#4ADE80',
      success: '#6EE7B7',
      warning: '#FBBF24',
      error: '#F87171',
    },
  },
  {
    name: 'Ocean Depth',
    mode: 'dark',
    colors: {
      primary: '#38BDF8',
      primaryLight: '#7DD3FC',
      primaryDark: '#0284C7',
      secondary: '#22D3EE',
      background: '#082F49',
      surface: '#164E63',
      border: '#2D5A7B',
      text: '#E0F2FE',
      textMuted: '#A5D8FF',
      accent: '#22D3EE',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#F87171',
    },
  },
];

export const CUSTOM_THEMES_STORAGE_KEY = 'custom-themes';
export let themes: Theme[] = [...baseThemes];

export function getCurrentUserId(): number | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem('user');
    if (!raw) return null;

    const parsed = JSON.parse(raw) as { id?: number | string } | null;
    const userId = Number(parsed?.id ?? NaN);
    return Number.isFinite(userId) ? userId : null;
  } catch {
    return null;
  }
}

export function getCustomThemesStorageKey(userId?: number | null) {
  const resolvedUserId = userId ?? getCurrentUserId();
  return resolvedUserId ? `custom-themes-user-${resolvedUserId}` : 'custom-themes-guest';
}

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '');
  const full = normalized.length === 3
    ? normalized.split('').map((char) => char + char).join('')
    : normalized;

  const num = Number.parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((channel) => Math.max(0, Math.min(255, channel)).toString(16).padStart(2, '0'))
    .join('')}`;
}

function blendHex(hexA: string, hexB: string, amount: number) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const mix = (start: number, end: number) => Math.round(start + (end - start) * amount);

  return rgbToHex(mix(a.r, b.r), mix(a.g, b.g), mix(a.b, b.b));
}

function isDarkColor(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return (r + g + b) / 3 < 160;
}

function getCustomThemeDefaults() {
  return {
    primary: '#3B82F6',
    secondary: '#06B6D4',
    accent: '#06B6D4',
    background: '#0F172A',
    surface: '#1E293B',
    border: '#334155',
    text: '#F1F5F9',
    textMuted: '#CBD5E1',
  };
}

export function buildCustomTheme(
  name: string,
  colors: Partial<{ primary: string; secondary: string; accent: string; background: string; surface: string; border: string; text: string; textMuted: string; }> = {}
): Theme {
  const palette = { ...getCustomThemeDefaults(), ...colors };
  const mode = isDarkColor(palette.background) ? 'dark' : 'light';

  return {
    name,
    mode,
    colors: {
      primary: palette.primary,
      primaryLight: blendHex(palette.primary, '#FFFFFF', 0.22),
      primaryDark: blendHex(palette.primary, '#000000', 0.18),
      secondary: palette.secondary,
      background: palette.background,
      surface: palette.surface,
      border: palette.border,
      text: palette.text,
      textMuted: palette.textMuted,
      accent: palette.accent,
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  };
}

export function getSavedCustomThemes(userId?: number | null): Theme[] {
  if (typeof window === 'undefined') return [];

  try {
    const activeKey = getCustomThemesStorageKey(userId);
    const raw = window.localStorage.getItem(activeKey);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as Theme[];
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((theme) => theme && theme.name && theme.colors);
  } catch {
    return [];
  }
}

export function refreshThemes(userId?: number | null) {
  const activeUserId = userId ?? getCurrentUserId();
  themes = [...baseThemes, ...getSavedCustomThemes(activeUserId)];
  return themes;
}

export const lightThemes = themes.filter((t) => t.mode === 'light');
export const darkThemes = themes.filter((t) => t.mode === 'dark');

export function getThemeByName(name: string): Theme | undefined {
  return themes.find((t) => t.name === name);
}

export function saveCustomTheme(theme: Theme, previousName?: string) {
  if (typeof window === 'undefined') return themes;

  const userId = getCurrentUserId();
  const storageKey = getCustomThemesStorageKey(userId);
  const list = getSavedCustomThemes(userId);
  const nextList = previousName && previousName !== theme.name
    ? list.filter((item) => item.name !== previousName)
    : list;

  const cleaned = nextList.filter((item) => item.name !== theme.name);
  const next = [...cleaned, theme];

  window.localStorage.setItem(storageKey, JSON.stringify(next));
  refreshThemes(userId);
  window.dispatchEvent(new CustomEvent('custom-themes-updated'));
  return themes;
}

export function deleteCustomTheme(themeName: string, userId?: number | null) {
  if (typeof window === 'undefined') return themes;

  const activeUserId = userId ?? getCurrentUserId();
  const storageKey = getCustomThemesStorageKey(activeUserId);
  const list = getSavedCustomThemes(activeUserId).filter((theme) => theme.name !== themeName);

  window.localStorage.setItem(storageKey, JSON.stringify(list));
  refreshThemes(activeUserId);
  window.dispatchEvent(new CustomEvent('custom-themes-updated'));
  return themes;
}

export function applyTheme(theme: Theme, targetElement: HTMLElement | null = document.documentElement) {
  const root = targetElement ?? document.documentElement;

  Object.entries(theme.colors).forEach(([key, value]) => {
    root.style.setProperty(`--color-${key}`, value);
  });

  root.style.setProperty('--primary', theme.colors.primary);
  root.style.setProperty('--primary-foreground', theme.colors.surface);
  root.style.setProperty('--secondary', theme.colors.secondary);
  root.style.setProperty('--secondary-foreground', theme.colors.text);
  root.style.setProperty('--accent', theme.colors.accent);
  root.style.setProperty('--accent-foreground', theme.colors.text);

  if (theme.mode === 'light') {
    root.style.setProperty('--background', theme.colors.background);
    root.style.setProperty('--foreground', theme.colors.text);
    root.style.setProperty('--card', theme.colors.surface);
    root.style.setProperty('--card-foreground', theme.colors.text);
    root.style.setProperty('--border', theme.colors.border);
    root.style.setProperty('--muted', theme.colors.background);
    root.style.setProperty('--muted-foreground', theme.colors.textMuted);
  } else {
    root.style.setProperty('--background', theme.colors.background);
    root.style.setProperty('--foreground', theme.colors.text);
    root.style.setProperty('--card', theme.colors.surface);
    root.style.setProperty('--card-foreground', theme.colors.text);
    root.style.setProperty('--border', theme.colors.border);
    root.style.setProperty('--muted', theme.colors.surface);
    root.style.setProperty('--muted-foreground', theme.colors.textMuted);
  }

  if (root === document.documentElement) {
    document.body.style.backgroundColor = theme.colors.background;
    document.body.style.color = theme.colors.text;
  } else {
    root.style.backgroundColor = theme.colors.background;
    root.style.color = theme.colors.text;
  }

  root.setAttribute('data-theme', theme.name);
  root.setAttribute('data-theme-mode', theme.mode);

  root.classList.toggle('dark', theme.mode === 'dark');
  root.classList.toggle('light', theme.mode === 'light');

  if (theme.mode === 'light') {
    root.classList.remove('dark');
  } else {
    root.classList.add('dark');
  }
}

export function getThemeFromStorage(userId?: number | null): Theme | null {
  if (typeof window === 'undefined') return null;
  const activeUserId = userId ?? getCurrentUserId();
  const stored = localStorage.getItem(`theme-name-user-${activeUserId ?? 'guest'}`);
  if (!stored) return null;
  return getThemeByName(stored) || null;
}

export function saveThemeToStorage(theme: Theme, userId?: number | null) {
  const activeUserId = userId ?? getCurrentUserId();
  localStorage.setItem(`theme-name-user-${activeUserId ?? 'guest'}`, theme.name);
}

refreshThemes(getCurrentUserId());
