export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface PaletteEntry {
  name: string;
  label: string;
  description: string;
  colors: string[];
  mode: 'light' | 'dark';
  companion: {
    colors: string[];
    mode: 'light' | 'dark';
  };
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        break;
      case gn:
        h = ((bn - rn) / d + 2) / 6;
        break;
      case bn:
        h = ((rn - gn) / d + 4) / 6;
        break;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const sn = s / 100;
  const ln = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) =>
    ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return {
    r: Math.round(Math.max(0, Math.min(255, f(0) * 255))),
    g: Math.round(Math.max(0, Math.min(255, f(8) * 255))),
    b: Math.round(Math.max(0, Math.min(255, f(4) * 255))),
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export function getLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linearize = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function getTextColor(hex: string): '#0a0a0a' | '#ffffff' {
  return getLuminance(hex) > 0.35 ? '#0a0a0a' : '#ffffff';
}

function rotateHue(hex: string, degrees: number): string {
  const hsl = rgbToHsl(hexToRgb(hex));
  hsl.h = (hsl.h + degrees + 360) % 360;
  return rgbToHex(hslToRgb(hsl));
}

function getMonochromatic(hex: string): string[] {
  const { h, s } = rgbToHsl(hexToRgb(hex));
  return [15, 30, 50, 68, 84].map((l) => rgbToHex(hslToRgb({ h, s, l })));
}

function getPaletteMode(colors: string[]): 'light' | 'dark' {
  let totalL = 0, totalS = 0;
  for (const hex of colors) {
    const { l, s } = rgbToHsl(hexToRgb(hex));
    totalL += l;
    totalS += s;
  }
  const avgL = totalL / colors.length;
  const avgS = totalS / colors.length;
  // Muted/desaturated colors need higher lightness to qualify as dark-mode ready;
  // vivid colors qualify at more moderate lightness.
  const threshold = 55 + (1 - avgS / 100) * 15;
  return avgL >= threshold ? 'dark' : 'light';
}

function adaptPaletteForMode(colors: string[], targetMode: 'light' | 'dark'): string[] {
  const hsls = colors.map((hex) => rgbToHsl(hexToRgb(hex)));
  const ls = hsls.map(({ l }) => l);
  const minL = Math.min(...ls);
  const span = Math.max(...ls) - minL;

  return hsls.map(({ h, s, l }) => {
    const t = span > 1 ? (l - minL) / span : 0.5;
    // Dark mode: anchored at the dark end (12–64%) so the companion always looks
    // visually darker than a light-mode palette; saturation boosted for vibrancy.
    // Light mode: mid-to-light range (28–68%), saturation softened.
    const newL = targetMode === 'dark' ? 12 + t * 52 : 28 + t * 40;
    const newS = targetMode === 'dark'
      ? Math.min(s * 1.2 + 10, 100)
      : Math.max(s * 0.8 - 5, 0);
    return rgbToHex(hslToRgb({ h, s: newS, l: newL }));
  });
}

export function getPalettes(hex: string): PaletteEntry[] {
  const raw = [
    {
      name: 'complementary',
      label: 'Complementary',
      description: 'Opposite on the color wheel — high contrast, bold pairing.',
      colors: [hex, rotateHue(hex, 180)],
    },
    {
      name: 'triadic',
      label: 'Triadic',
      description: 'Three evenly spaced hues — vibrant and balanced.',
      colors: [hex, rotateHue(hex, 120), rotateHue(hex, 240)],
    },
    {
      name: 'analogous',
      label: 'Analogous',
      description: 'Neighbors on the wheel — harmonious and serene.',
      colors: [
        rotateHue(hex, -30),
        rotateHue(hex, -15),
        hex,
        rotateHue(hex, 15),
        rotateHue(hex, 30),
      ],
    },
    {
      name: 'split-complementary',
      label: 'Split-Complementary',
      description: 'The complement split into two — softer contrast.',
      colors: [hex, rotateHue(hex, 150), rotateHue(hex, 210)],
    },
    {
      name: 'tetradic',
      label: 'Tetradic',
      description: 'Four hues in a rectangle — rich and complex.',
      colors: [
        hex,
        rotateHue(hex, 90),
        rotateHue(hex, 180),
        rotateHue(hex, 270),
      ],
    },
    {
      name: 'monochromatic',
      label: 'Monochromatic',
      description: 'Same hue, varying lightness — cohesive and elegant.',
      colors: getMonochromatic(hex),
    },
  ];

  return raw.map((entry) => {
    const mode = getPaletteMode(entry.colors);
    const companionMode: 'light' | 'dark' = mode === 'light' ? 'dark' : 'light';
    return {
      ...entry,
      mode,
      companion: {
        colors: adaptPaletteForMode(entry.colors, companionMode),
        mode: companionMode,
      },
    };
  });
}

export function formatHex(hex: string): string {
  return hex.toUpperCase();
}

export function formatHsl({ h, s, l }: HSL): string {
  return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;
}

export function formatRgb({ r, g, b }: RGB): string {
  return `rgb(${r} ${g} ${b})`;
}

export function isValidHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export function randomHex(): string {
  return (
    '#' +
    Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0')
  );
}
