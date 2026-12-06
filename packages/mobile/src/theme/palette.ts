// Cores extraídas visualmente da logo Juppi; revisar os valores finais com o mockup.
export const BRAND_COLORS = {
  blue: '#0343A4',
  brightBlue: '#066ADC',
  sky: '#84D7F7',
  orange: '#F58220',
} as const;

export const DARK_COLORS = {
  background: '#07131F',
  surface: '#102333',
  surfaceMuted: '#173044',
  text: '#F5F8FA',
  textMuted: '#9AAEBD',
  border: '#294255',
  primary: BRAND_COLORS.sky,
  primaryPressed: '#65C4EB',
  accent: BRAND_COLORS.orange,
  error: '#FF8D8D',
  success: '#BDEB8A',
} as const;

export type Palette = {
  [key in keyof typeof DARK_COLORS]: string;
};

export const LIGHT_COLORS: Palette = {
  background: '#F4F9FC',
  surface: '#FFFFFF',
  surfaceMuted: '#EAF3F8',
  text: '#12304A',
  textMuted: '#617B8D',
  border: '#C8DCE8',
  // Laranja mais fechado para preservar contraste em textos e botões claros.
  primary: '#B84E00',
  primaryPressed: '#973F00',
  accent: BRAND_COLORS.orange,
  error: '#C53F49',
  success: '#3E7D4C',
};

