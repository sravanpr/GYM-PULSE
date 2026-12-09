export interface ThemePreset {
  name: string;
  hex: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Crimson', hex: '#E11D48' },
  { name: 'Royal Blue', hex: '#2563EB' },
  { name: 'Violet', hex: '#7C3AED' },
  { name: 'Amber', hex: '#D97706' },
  { name: 'Cyan', hex: '#0891B2' },
];

export function hexToRgbTriplet(hex: string): string {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) return '16 185 129';
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return '16 185 129';
  return `${r} ${g} ${b}`;
}

export function applyGymTheme(hexColor: string, darkMode: boolean, gymName?: string, logoUrl?: string | null) {
  const root = document.documentElement;
  root.style.setProperty('--brand-rgb', hexToRgbTriplet(hexColor || '#10B981'));

  if (darkMode) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', hexColor || '#10B981');
  }

  if (gymName) {
    document.title = `${gymName} — Admin`;
  }

  if (logoUrl) {
    const favicon = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
    const appleIcon = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
    if (favicon) favicon.href = logoUrl;
    if (appleIcon) appleIcon.href = logoUrl;
  }
}
