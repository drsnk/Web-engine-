import {
  Hct,
  SchemeExpressive,
  SchemeFidelity,
  SchemeMonochrome,
  SchemeNeutral,
  SchemeTonalSpot,
  SchemeVibrant,
  TonalPalette,
  argbFromHex,
  hexFromArgb
} from '@material/material-color-utilities';

export type ElementCategory =
  | 'CanvasShell'
  | 'SurfaceContainer'
  | 'NavigationBar'
  | 'ActionTile'
  | 'DataGridCell'
  | 'SemanticNotice';

export type MaterialSchemeVariant =
  | 'tonal-spot'
  | 'vibrant'
  | 'expressive'
  | 'fidelity'
  | 'neutral'
  | 'monochrome';

export type MaterialContrastLevel = 'standard' | 'medium' | 'high';

export interface CategoryTokenRule {
  category: ElementCategory;
  label: string;
  materialRole: string;
  description: string;
  bgToken: string;
  fgToken: string;
  borderToken: string;
  defaultLayerId: string;
}

export interface MetroTheme {
  id: string;
  name: string;
  mode: 'light' | 'dark';
  isCustom?: boolean;
  schemeVariant?: MaterialSchemeVariant;
  contrastLevel?: MaterialContrastLevel;
  seedHex?: string;
  tokens: {
    canvas: string;
    surface: string;
    tile: string;
    text: string;
    muted: string;
    accent: string;
    accentFg: string;
    secondary: string;
    border: string;
    success: string;
    warning: string;
    danger: string;
  };
  categoryMap: Record<ElementCategory, { bg: string; fg: string; border: string }>;
}

export interface TonalPaletteRamp {
  id: string;
  label: string;
  roleCode: string;
  tones: { tone: number; hex: string }[];
}

export interface GeneratedMaterialThemePair {
  seedHex: string;
  sourceHct: { h: number; c: number; t: number };
  schemeVariant: MaterialSchemeVariant;
  contrastLevel: MaterialContrastLevel;
  tonalRamps: TonalPaletteRamp[];
  light: MetroTheme;
  dark: MetroTheme;
  contrastReport: Record<
    ElementCategory,
    {
      lightRatio: number;
      darkRatio: number;
    }
  >;
}

export const MATERIAL_SCHEME_VARIANTS: {
  id: MaterialSchemeVariant;
  label: string;
  chromaSpec: string;
  description: string;
}[] = [
  {
    id: 'tonal-spot',
    label: 'Tonal Spot (Default)',
    chromaSpec: 'a1:C36 · a2:C16 · a3:+60°',
    description: 'Material You default: calm, balanced tonal containers with cohesive chroma'
  },
  {
    id: 'vibrant',
    label: 'Vibrant',
    chromaSpec: 'a1:Max · a2:C24 · a3:C32',
    description: 'Boosted primary chroma with warm analogous secondary and tertiary accents'
  },
  {
    id: 'expressive',
    label: 'Expressive',
    chromaSpec: 'a1:+240° · a2:C24 · a3:C32',
    description: 'Playful detached hue rotations paired with soft neutral surfaces'
  },
  {
    id: 'fidelity',
    label: 'Fidelity (Exact Brand)',
    chromaSpec: 'a1:Seed C · Dislike-Fixed',
    description: 'Preserves your exact source brand seed chroma in primary containers'
  },
  {
    id: 'neutral',
    label: 'Neutral Studio',
    chromaSpec: 'a1:C12 · a2:C8 · n1:C2',
    description: 'Near-grayscale architectural palette with subtle atmospheric hue tint'
  },
  {
    id: 'monochrome',
    label: 'Monochrome Pure',
    chromaSpec: 'Chroma 0 Across All Planes',
    description: 'Pure achromatic tonal steps driven entirely by CAM16 lightness'
  }
];

export const MATERIAL_CONTRAST_LEVELS: {
  id: MaterialContrastLevel;
  numericValue: number;
  label: string;
  description: string;
}[] = [
  {
    id: 'standard',
    numericValue: 0.0,
    label: 'Standard (0.0)',
    description: 'Balanced Material 3 tonal steps (T40/T80 primary, T90/T30 containers)'
  },
  {
    id: 'medium',
    numericValue: 0.5,
    label: 'Medium (+0.5)',
    description: 'Expanded tonal separation for enhanced readability in bright rooms'
  },
  {
    id: 'high',
    numericValue: 1.0,
    label: 'High (+1.0)',
    description: 'Maximum WCAG AAA tonal polarity between surfaces and foregrounds'
  }
];

export const CURATED_METRO_SEEDS: { name: string; hex: string }[] = [
  { name: 'Cobalt Blue', hex: '#0078D7' },
  { name: 'Teal Veridian', hex: '#008272' },
  { name: 'Indigo Iris', hex: '#4F46E5' },
  { name: 'Zune Terracotta', hex: '#C2410C' },
  { name: 'Sage Forest', hex: '#2E6F40' },
  { name: 'Plum Berry', hex: '#7E22CE' },
  { name: 'Slate Ocean', hex: '#0369A1' },
  { name: 'Warm Ochre', hex: '#B45309' }
];

export const ELEMENT_CATEGORIES: CategoryTokenRule[] = [
  {
    category: 'CanvasShell',
    label: 'Canvas Shell',
    materialRole: 'Surface Container Lowest / On-Surface',
    description: 'Root viewport planes and background workspace containers',
    bgToken: 'canvas',
    fgToken: 'text',
    borderToken: 'border',
    defaultLayerId: 'layer-bg'
  },
  {
    category: 'SurfaceContainer',
    label: 'Surface Container',
    materialRole: 'Surface / On-Surface / Outline Variant',
    description: 'Structural panels, inspectors, and form modules',
    bgToken: 'surface',
    fgToken: 'text',
    borderToken: 'border',
    defaultLayerId: 'layer-surface'
  },
  {
    category: 'NavigationBar',
    label: 'Navigation Bar',
    materialRole: 'Secondary Container / On-Secondary Container',
    description: 'Command bars, header zones, and view switchers',
    bgToken: 'surface',
    fgToken: 'text',
    borderToken: 'accent',
    defaultLayerId: 'layer-hud'
  },
  {
    category: 'ActionTile',
    label: 'Action Tile',
    materialRole: 'Primary / On-Primary',
    description: 'Interactive Windows 8 live tiles, triggers, and primary buttons',
    bgToken: 'accent',
    fgToken: 'accentFg',
    borderToken: 'accent',
    defaultLayerId: 'layer-tiles'
  },
  {
    category: 'DataGridCell',
    label: 'Data Grid Cell',
    materialRole: 'Surface Container High / On-Surface',
    description: 'Local database rows, tabular schemas, and key-value telemetry',
    bgToken: 'tile',
    fgToken: 'text',
    borderToken: 'border',
    defaultLayerId: 'layer-surface'
  },
  {
    category: 'SemanticNotice',
    label: 'Semantic Notice',
    materialRole: 'Tertiary Container / On-Tertiary Container',
    description: 'System alerts, build verification banners, and workers',
    bgToken: 'secondary',
    fgToken: 'accentFg',
    borderToken: 'secondary',
    defaultLayerId: 'layer-hud'
  }
];

export const METRO_THEMES: MetroTheme[] = [
  {
    id: 'metro-cobalt',
    name: 'Cobalt Metro',
    mode: 'light',
    tokens: {
      canvas: '#f2f4f8',
      surface: '#ffffff',
      tile: '#e4e8f0',
      text: '#111111',
      muted: '#525866',
      accent: '#0078d7',
      accentFg: '#ffffff',
      secondary: '#d7e3f8',
      border: '#c5cbd6',
      success: '#107c10',
      warning: '#d83b01',
      danger: '#a80000'
    },
    categoryMap: {
      CanvasShell: { bg: '#f2f4f8', fg: '#111111', border: '#c5cbd6' },
      SurfaceContainer: { bg: '#ffffff', fg: '#111111', border: '#c5cbd6' },
      NavigationBar: { bg: '#d7e3f8', fg: '#0d1d31', border: '#0078d7' },
      ActionTile: { bg: '#0078d7', fg: '#ffffff', border: '#005a9e' },
      DataGridCell: { bg: '#e4e8f0', fg: '#111111', border: '#c5cbd6' },
      SemanticNotice: { bg: '#d0f5ec', fg: '#00211b', border: '#008272' }
    }
  },
  {
    id: 'metro-zune-dark',
    name: 'Zune Dark',
    mode: 'dark',
    tokens: {
      canvas: '#121212',
      surface: '#1d1d1d',
      tile: '#282828',
      text: '#f5f5f5',
      muted: '#a0a0a0',
      accent: '#ffb59b',
      accentFg: '#581300',
      secondary: '#432b22',
      border: '#383838',
      success: '#107c10',
      warning: '#ffb900',
      danger: '#e81123'
    },
    categoryMap: {
      CanvasShell: { bg: '#121212', fg: '#f5f5f5', border: '#383838' },
      SurfaceContainer: { bg: '#1d1d1d', fg: '#f5f5f5', border: '#383838' },
      NavigationBar: { bg: '#2b211d', fg: '#f5ded7', border: '#ffb59b' },
      ActionTile: { bg: '#ffb59b', fg: '#581300', border: '#822200' },
      DataGridCell: { bg: '#282828', fg: '#f5f5f5', border: '#383838' },
      SemanticNotice: { bg: '#4e3d00', fg: '#ffe088', border: '#755b00' }
    }
  },
  {
    id: 'metro-teal',
    name: 'Teal Start',
    mode: 'dark',
    tokens: {
      canvas: '#0e1514',
      surface: '#161d1c',
      tile: '#252b2a',
      text: '#dde4e2',
      muted: '#bec9c7',
      accent: '#80d5d0',
      accentFg: '#003735',
      secondary: '#324b4a',
      border: '#3f4947',
      success: '#859900',
      warning: '#cb4b16',
      danger: '#dc322f'
    },
    categoryMap: {
      CanvasShell: { bg: '#0e1514', fg: '#dde4e2', border: '#3f4947' },
      SurfaceContainer: { bg: '#161d1c', fg: '#dde4e2', border: '#3f4947' },
      NavigationBar: { bg: '#1e2c2b', fg: '#cce8e6', border: '#80d5d0' },
      ActionTile: { bg: '#80d5d0', fg: '#003735', border: '#00504d' },
      DataGridCell: { bg: '#252b2a', fg: '#dde4e2', border: '#3f4947' },
      SemanticNotice: { bg: '#30455c', fg: '#cfe5ff', border: '#4c6178' }
    }
  },
  {
    id: 'metro-amber-paper',
    name: 'Amber Studio',
    mode: 'light',
    tokens: {
      canvas: '#faf8f5',
      surface: '#ffffff',
      tile: '#eee8df',
      text: '#1f1b16',
      muted: '#4f4539',
      accent: '#855300',
      accentFg: '#ffffff',
      secondary: '#f8dfbb',
      border: '#d3c4b4',
      success: '#15803d',
      warning: '#c2410c',
      danger: '#b91c1c'
    },
    categoryMap: {
      CanvasShell: { bg: '#faf8f5', fg: '#1f1b16', border: '#d3c4b4' },
      SurfaceContainer: { bg: '#ffffff', fg: '#1f1b16', border: '#d3c4b4' },
      NavigationBar: { bg: '#f8dfbb', fg: '#291804', border: '#855300' },
      ActionTile: { bg: '#855300', fg: '#ffffff', border: '#653e00' },
      DataGridCell: { bg: '#eee8df', fg: '#1f1b16', border: '#d3c4b4' },
      SemanticNotice: { bg: '#d7e7cd', fg: '#111f0c', border: '#52634c' }
    }
  },
  {
    id: 'metro-obsidian-hc',
    name: 'Obsidian High-Contrast',
    mode: 'dark',
    tokens: {
      canvas: '#000000',
      surface: '#0d0d0d',
      tile: '#1a1a1a',
      text: '#ffffff',
      muted: '#d4d4d4',
      accent: '#7ceeff',
      accentFg: '#000000',
      secondary: '#262626',
      border: '#8c9198',
      success: '#4ade80',
      warning: '#facc15',
      danger: '#f87171'
    },
    categoryMap: {
      CanvasShell: { bg: '#000000', fg: '#ffffff', border: '#8c9198' },
      SurfaceContainer: { bg: '#0d0d0d', fg: '#ffffff', border: '#8c9198' },
      NavigationBar: { bg: '#16272b', fg: '#ffffff', border: '#7ceeff' },
      ActionTile: { bg: '#7ceeff', fg: '#000000', border: '#ffffff' },
      DataGridCell: { bg: '#1a1a1a', fg: '#ffffff', border: '#8c9198' },
      SemanticNotice: { bg: '#1e2b18', fg: '#d6ffcc', border: '#7ceeff' }
    }
  }
];

// ============================================================================
// Material You (CAM16 + CIE-Lab HCT) & WCAG 2.1 Relative Luminance Utilities
// ============================================================================

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 120, b: 215 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const transform = (v: number) => {
    const sRGB = v / 255;
    return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  };
  const R = transform(r);
  const G = transform(g);
  const B = transform(b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const brightest = Math.max(lumA, lumB);
  const darkest = Math.min(lumA, lumB);
  return Number(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
}

function buildDynamicScheme(
  sourceHct: Hct,
  variant: MaterialSchemeVariant,
  isDark: boolean,
  contrastNum: number
) {
  switch (variant) {
    case 'vibrant':
      return new SchemeVibrant(sourceHct, isDark, contrastNum);
    case 'expressive':
      return new SchemeExpressive(sourceHct, isDark, contrastNum);
    case 'fidelity':
      return new SchemeFidelity(sourceHct, isDark, contrastNum);
    case 'neutral':
      return new SchemeNeutral(sourceHct, isDark, contrastNum);
    case 'monochrome':
      return new SchemeMonochrome(sourceHct, isDark, contrastNum);
    case 'tonal-spot':
    default:
      return new SchemeTonalSpot(sourceHct, isDark, contrastNum);
  }
}

function toneHex(palette: TonalPalette, tone: number): string {
  return hexFromArgb(palette.tone(Math.max(0, Math.min(100, Math.round(tone))))).toUpperCase();
}

const DISPLAY_TONE_STEPS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99];

/**
 * Generates paired Light & Dark themes using Google's official Material You
 * HCT (Hue, Chroma, Tone) Dynamic Color engine and Tonal Palettes.
 */
export function generateMaterialYouThemes(options: {
  baseName: string;
  seedHex: string;
  schemeVariant: MaterialSchemeVariant;
  contrastLevel: MaterialContrastLevel;
}): GeneratedMaterialThemePair {
  const validHex = /^#[0-9A-Fa-f]{6}$/.test(options.seedHex)
    ? options.seedHex.toUpperCase()
    : '#0078D7';
  const argb = argbFromHex(validHex);
  const sourceHct = Hct.fromInt(argb);

  const contrastEntry =
    MATERIAL_CONTRAST_LEVELS.find((c) => c.id === options.contrastLevel) ||
    MATERIAL_CONTRAST_LEVELS[0];
  const contrastNum = contrastEntry.numericValue;

  const lightScheme = buildDynamicScheme(
    sourceHct,
    options.schemeVariant,
    false,
    contrastNum
  );
  const darkScheme = buildDynamicScheme(
    sourceHct,
    options.schemeVariant,
    true,
    contrastNum
  );

  const p1 = lightScheme.primaryPalette;
  const p2 = lightScheme.secondaryPalette;
  const p3 = lightScheme.tertiaryPalette;
  const n1 = lightScheme.neutralPalette;
  const n2 = lightScheme.neutralVariantPalette;

  const tonalRamps: TonalPaletteRamp[] = [
    {
      id: 'primary',
      label: 'Primary Tonal Palette',
      roleCode: 'a1',
      tones: DISPLAY_TONE_STEPS.map((t) => ({ tone: t, hex: toneHex(p1, t) }))
    },
    {
      id: 'secondary',
      label: 'Secondary Tonal Palette',
      roleCode: 'a2',
      tones: DISPLAY_TONE_STEPS.map((t) => ({ tone: t, hex: toneHex(p2, t) }))
    },
    {
      id: 'tertiary',
      label: 'Tertiary Tonal Palette',
      roleCode: 'a3',
      tones: DISPLAY_TONE_STEPS.map((t) => ({ tone: t, hex: toneHex(p3, t) }))
    },
    {
      id: 'neutral',
      label: 'Neutral Surface Palette',
      roleCode: 'n1',
      tones: DISPLAY_TONE_STEPS.map((t) => ({ tone: t, hex: toneHex(n1, t) }))
    },
    {
      id: 'neutral-variant',
      label: 'Neutral Variant & Outline Palette',
      roleCode: 'n2',
      tones: DISPLAY_TONE_STEPS.map((t) => ({ tone: t, hex: toneHex(n2, t) }))
    }
  ];

  // Adjust tonal steps based on Material 3 contrast level (0.0, 0.5, 1.0)
  const lightPrimaryTone =
    options.contrastLevel === 'high' ? 22 : options.contrastLevel === 'medium' ? 32 : 40;
  const lightOnPrimaryTone = 100;
  const lightSecContainerTone =
    options.contrastLevel === 'high' ? 86 : options.contrastLevel === 'medium' ? 88 : 90;
  const lightOnSecContainerTone =
    options.contrastLevel === 'high' ? 4 : options.contrastLevel === 'medium' ? 8 : 10;
  const lightTertContainerTone =
    options.contrastLevel === 'high' ? 86 : options.contrastLevel === 'medium' ? 88 : 90;
  const lightOnTertContainerTone =
    options.contrastLevel === 'high' ? 4 : options.contrastLevel === 'medium' ? 8 : 10;

  const lightCanvas = toneHex(n1, 96);
  const lightSurface = toneHex(n1, 99);
  const lightTile = toneHex(n2, 91);
  const lightText = toneHex(n1, 10);
  const lightMuted = toneHex(
    n2,
    options.contrastLevel === 'high' ? 20 : options.contrastLevel === 'medium' ? 26 : 30
  );
  const lightBorder = toneHex(
    n2,
    options.contrastLevel === 'high' ? 50 : options.contrastLevel === 'medium' ? 68 : 78
  );
  const lightPrimary = toneHex(p1, lightPrimaryTone);
  const lightOnPrimary = toneHex(p1, lightOnPrimaryTone);
  const lightPrimaryBorder = toneHex(p1, Math.max(10, lightPrimaryTone - 12));
  const lightSecContainer = toneHex(p2, lightSecContainerTone);
  const lightOnSecContainer = toneHex(p2, lightOnSecContainerTone);
  const lightTertContainer = toneHex(p3, lightTertContainerTone);
  const lightOnTertContainer = toneHex(p3, lightOnTertContainerTone);
  const lightTertBorder = toneHex(p3, 60);

  const slug = options.baseName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  const lightTheme: MetroTheme = {
    id: `m3-${slug}-light`,
    name: `${options.baseName.trim()} Light`,
    mode: 'light',
    isCustom: true,
    schemeVariant: options.schemeVariant,
    contrastLevel: options.contrastLevel,
    seedHex: validHex,
    tokens: {
      canvas: lightCanvas,
      surface: lightSurface,
      tile: lightTile,
      text: lightText,
      muted: lightMuted,
      accent: lightPrimary,
      accentFg: lightOnPrimary,
      secondary: lightSecContainer,
      border: lightBorder,
      success: '#146C2E',
      warning: '#B25000',
      danger: '#B3261E'
    },
    categoryMap: {
      CanvasShell: {
        bg: lightCanvas,
        fg: lightText,
        border: lightBorder
      },
      SurfaceContainer: {
        bg: lightSurface,
        fg: lightText,
        border: lightBorder
      },
      NavigationBar: {
        bg: lightSecContainer,
        fg: lightOnSecContainer,
        border: lightPrimary
      },
      ActionTile: {
        bg: lightPrimary,
        fg: lightOnPrimary,
        border: lightPrimaryBorder
      },
      DataGridCell: {
        bg: lightTile,
        fg: lightText,
        border: lightBorder
      },
      SemanticNotice: {
        bg: lightTertContainer,
        fg: lightOnTertContainer,
        border: lightTertBorder
      }
    }
  };

  // Dark Mode Material You Tonal Steps
  const dp1 = darkScheme.primaryPalette;
  const dp2 = darkScheme.secondaryPalette;
  const dp3 = darkScheme.tertiaryPalette;
  const dn1 = darkScheme.neutralPalette;
  const dn2 = darkScheme.neutralVariantPalette;

  const darkPrimaryTone =
    options.contrastLevel === 'high' ? 90 : options.contrastLevel === 'medium' ? 84 : 80;
  const darkOnPrimaryTone =
    options.contrastLevel === 'high' ? 6 : options.contrastLevel === 'medium' ? 14 : 20;
  const darkSecContainerTone =
    options.contrastLevel === 'high' ? 22 : options.contrastLevel === 'medium' ? 26 : 30;
  const darkOnSecContainerTone =
    options.contrastLevel === 'high' ? 96 : options.contrastLevel === 'medium' ? 92 : 90;
  const darkTertContainerTone =
    options.contrastLevel === 'high' ? 22 : options.contrastLevel === 'medium' ? 26 : 30;
  const darkOnTertContainerTone =
    options.contrastLevel === 'high' ? 96 : options.contrastLevel === 'medium' ? 92 : 90;

  const darkCanvas = toneHex(dn1, 6);
  const darkSurface = toneHex(dn1, 11);
  const darkTile = toneHex(dn2, 17);
  const darkText = toneHex(dn1, 92);
  const darkMuted = toneHex(
    dn2,
    options.contrastLevel === 'high' ? 86 : options.contrastLevel === 'medium' ? 82 : 76
  );
  const darkBorder = toneHex(
    dn2,
    options.contrastLevel === 'high' ? 54 : options.contrastLevel === 'medium' ? 40 : 30
  );
  const darkPrimary = toneHex(dp1, darkPrimaryTone);
  const darkOnPrimary = toneHex(dp1, darkOnPrimaryTone);
  const darkPrimaryBorder = toneHex(dp1, 60);
  const darkSecContainer = toneHex(dp2, darkSecContainerTone);
  const darkOnSecContainer = toneHex(dp2, darkOnSecContainerTone);
  const darkTertContainer = toneHex(dp3, darkTertContainerTone);
  const darkOnTertContainer = toneHex(dp3, darkOnTertContainerTone);
  const darkTertBorder = toneHex(dp3, 50);

  const darkTheme: MetroTheme = {
    id: `m3-${slug}-dark`,
    name: `${options.baseName.trim()} Dark`,
    mode: 'dark',
    isCustom: true,
    schemeVariant: options.schemeVariant,
    contrastLevel: options.contrastLevel,
    seedHex: validHex,
    tokens: {
      canvas: darkCanvas,
      surface: darkSurface,
      tile: darkTile,
      text: darkText,
      muted: darkMuted,
      accent: darkPrimary,
      accentFg: darkOnPrimary,
      secondary: darkSecContainer,
      border: darkBorder,
      success: '#6DD58C',
      warning: '#FFB77C',
      danger: '#F2B8B5'
    },
    categoryMap: {
      CanvasShell: {
        bg: darkCanvas,
        fg: darkText,
        border: darkBorder
      },
      SurfaceContainer: {
        bg: darkSurface,
        fg: darkText,
        border: darkBorder
      },
      NavigationBar: {
        bg: darkSecContainer,
        fg: darkOnSecContainer,
        border: darkPrimary
      },
      ActionTile: {
        bg: darkPrimary,
        fg: darkOnPrimary,
        border: darkPrimaryBorder
      },
      DataGridCell: {
        bg: darkTile,
        fg: darkText,
        border: darkBorder
      },
      SemanticNotice: {
        bg: darkTertContainer,
        fg: darkOnTertContainer,
        border: darkTertBorder
      }
    }
  };

  const categories: ElementCategory[] = [
    'CanvasShell',
    'SurfaceContainer',
    'NavigationBar',
    'ActionTile',
    'DataGridCell',
    'SemanticNotice'
  ];

  const contrastReport = {} as GeneratedMaterialThemePair['contrastReport'];
  for (const cat of categories) {
    const lPair = lightTheme.categoryMap[cat];
    const dPair = darkTheme.categoryMap[cat];
    contrastReport[cat] = {
      lightRatio: getContrastRatio(lPair.bg, lPair.fg),
      darkRatio: getContrastRatio(dPair.bg, dPair.fg)
    };
  }

  return {
    seedHex: validHex,
    sourceHct: {
      h: Math.round(sourceHct.hue),
      c: Math.round(sourceHct.chroma),
      t: Math.round(sourceHct.tone)
    },
    schemeVariant: options.schemeVariant,
    contrastLevel: options.contrastLevel,
    tonalRamps,
    light: lightTheme,
    dark: darkTheme,
    contrastReport
  };
}

/**
 * Formats a paired Material You Light & Dark theme into standard W3C CSS Custom Properties
 * for `:root` and `.dark`.
 */
export function formatPairedCssVariables(pair: {
  light: MetroTheme;
  dark: MetroTheme;
}): string {
  const { light, dark } = pair;
  return `/* Material You HCT Tonal Tokens — Generated by MetroForge Theme Engine */
/* Scheme Variant: ${light.schemeVariant || 'tonal-spot'} | Contrast Level: ${light.contrastLevel || 'standard'} */
:root {
  --metro-canvas: ${light.tokens.canvas};
  --metro-surface: ${light.tokens.surface};
  --metro-tile: ${light.tokens.tile};
  --metro-text: ${light.tokens.text};
  --metro-muted: ${light.tokens.muted};
  --metro-accent: ${light.tokens.accent};
  --metro-accent-fg: ${light.tokens.accentFg};
  --metro-secondary: ${light.tokens.secondary};
  --metro-border: ${light.tokens.border};
}

.dark {
  --metro-canvas: ${dark.tokens.canvas};
  --metro-surface: ${dark.tokens.surface};
  --metro-tile: ${dark.tokens.tile};
  --metro-text: ${dark.tokens.text};
  --metro-muted: ${dark.tokens.muted};
  --metro-accent: ${dark.tokens.accent};
  --metro-accent-fg: ${dark.tokens.accentFg};
  --metro-secondary: ${dark.tokens.secondary};
  --metro-border: ${dark.tokens.border};
}`;
}

/**
 * Automatically categorizes any UI element by analyzing its tag name, role, or semantic intent.
 */
export function autoCategorizeElement(input: {
  tag: string;
  role?: string;
  label?: string;
}): ElementCategory {
  const tag = input.tag.toLowerCase();
  const role = (input.role || '').toLowerCase();
  const label = (input.label || '').toLowerCase();

  if (
    tag === 'nav' ||
    tag === 'header' ||
    role === 'navigation' ||
    label.includes('nav') ||
    label.includes('bar')
  ) {
    return 'NavigationBar';
  }
  if (
    tag === 'button' ||
    tag === 'a' ||
    role === 'button' ||
    label.includes('tile') ||
    label.includes('action') ||
    label.includes('cta')
  ) {
    return 'ActionTile';
  }
  if (
    tag === 'table' ||
    tag === 'tr' ||
    tag === 'td' ||
    role === 'gridcell' ||
    label.includes('db') ||
    label.includes('table') ||
    label.includes('grid')
  ) {
    return 'DataGridCell';
  }
  if (
    role === 'alert' ||
    role === 'status' ||
    label.includes('worker') ||
    label.includes('notice') ||
    label.includes('alert') ||
    label.includes('sync')
  ) {
    return 'SemanticNotice';
  }
  if (
    tag === 'main' ||
    tag === 'body' ||
    role === 'region' ||
    label.includes('canvas') ||
    label.includes('shell')
  ) {
    return 'CanvasShell';
  }
  return 'SurfaceContainer';
}

export function applyMetroThemeToRoot(theme: MetroTheme): void {
  const root = document.documentElement;
  root.style.setProperty('--metro-canvas', theme.tokens.canvas);
  root.style.setProperty('--metro-surface', theme.tokens.surface);
  root.style.setProperty('--metro-tile', theme.tokens.tile);
  root.style.setProperty('--metro-text', theme.tokens.text);
  root.style.setProperty('--metro-muted', theme.tokens.muted);
  root.style.setProperty('--metro-accent', theme.tokens.accent);
  root.style.setProperty('--metro-accent-fg', theme.tokens.accentFg);
  root.style.setProperty('--metro-secondary', theme.tokens.secondary);
  root.style.setProperty('--metro-border', theme.tokens.border);
  root.style.setProperty('--metro-success', theme.tokens.success);
  root.style.setProperty('--metro-warning', theme.tokens.warning);
  root.style.setProperty('--metro-danger', theme.tokens.danger);

  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}
