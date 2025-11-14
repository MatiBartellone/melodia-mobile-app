export type Theme = {
  primary: string;
  secondary: string;
  tertiary: string;
  accent: string;
  accentHover: string;
  textPrimary: string;
  textSecondary: string;
  inputBg: string;
  inputBorder: string;
  error: string;
  success: string;
  neutral: string;
  background: string;
  surface: string;
  cardBackground: string;
  placeholderBackground: string;
  melodiaPrimary?: string;
  melodiaSecondary?: string;
};

const purpleTheme: Theme = {
  primary: "#1a0b2e",
  secondary: "#16213e",
  tertiary: "#0F3460",
  accent: "#7209b7",
  accentHover: "#8b2fc7",
  textPrimary: "#ffffff",
  textSecondary: "#b3b3b3",
  inputBg: "#2a1b3d",
  inputBorder: "#3e2c5a",
  error: "#FF5A5F",
  success: "#4BB543",
  neutral: "#9A9A9A",
  background: "#0B0B0B",
  surface: "#1d1c1eff",
  cardBackground: "#1e1e1e",
  placeholderBackground: "#0004",
};

const galaxyTheme: Theme = {
  primary: "#040322",
  secondary: "#6024C0",
  tertiary: "#48308F",
  accent: "#120C4C",
  accentHover: "#13102fff",
  textPrimary: "#ffffff",
  textSecondary: "#b3b3b3",
  inputBg: "#2a1b3d",
  inputBorder: "#3e2c5a",
  error: "#FF5A5F",
  success: "#4BB543",
  neutral: "#9A9A9A",
  background: "#0B0B0B",
  surface: "#1d1c1eff",
  cardBackground: "#1e1e1e",
  placeholderBackground: "#0004",
  melodiaPrimary: "#7b48d2",
  melodiaSecondary: "#8a47ff",
};

export const THEMES: Record<"purple" | "galaxy", Theme> = {
  purple: purpleTheme,
  galaxy: galaxyTheme,
};

export const COLORS: Theme = THEMES.galaxy;
