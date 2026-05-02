import {
  formatHex,
  formatHsl,
  formatRgb,
  getPalettes,
  getTextColor,
  hexToRgb,
  isValidHex,
  randomHex,
  rgbToHsl,
  type PaletteEntry,
} from './color';
import './style.css';

// ─── State ────────────────────────────────────────────────────────────────────

let currentHex = '#6366f1';

// ─── DOM helpers ──────────────────────────────────────────────────────────────

function $(id: string): HTMLElement {
  return document.getElementById(id)!;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (HTMLElement | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else node.setAttribute(k, v);
  }
  for (const child of children) {
    if (typeof child === 'string') node.appendChild(document.createTextNode(child));
    else node.appendChild(child);
  }
  return node;
}

// ─── Copy logic ───────────────────────────────────────────────────────────────

function buildCssVarName(paletteName: string, index: number): string {
  return `--color-${paletteName}-${index + 1}`;
}

async function copyText(text: string, btn: HTMLButtonElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    const original = btn.textContent ?? '';
    btn.textContent = 'Copied!';
    btn.classList.add('copied');
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove('copied');
    }, 1500);
  } catch {
    // fallback for browsers without clipboard API
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

// ─── Swatch ───────────────────────────────────────────────────────────────────

function buildSwatch(
  hex: string,
  paletteName: string,
  index: number,
  isBase: boolean,
): HTMLElement {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);
  const textColor = getTextColor(hex);
  const isBright = textColor === '#0a0a0a';

  const swatch = el('div', { className: `swatch${isBase ? ' swatch--base' : ''}` });
  swatch.style.backgroundColor = hex;

  const inner = el('div', { className: 'swatch-inner' });

  const badge = isBase ? el('span', { className: 'swatch-badge' }, 'Base') : null;
  if (badge) {
    badge.style.color = textColor;
    badge.style.borderColor = isBright ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.25)';
    inner.appendChild(badge);
  }

  const values = el('div', { className: 'swatch-values' });

  const hexSpan = el('span', { className: 'swatch-hex' }, formatHex(hex));
  hexSpan.style.color = textColor;
  values.appendChild(hexSpan);

  const hslSpan = el('span', { className: 'swatch-hsl' }, formatHsl(hsl));
  hslSpan.style.color = isBright ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.55)';
  values.appendChild(hslSpan);

  inner.appendChild(values);

  const actions = el('div', { className: 'swatch-actions' });

  const copyFormats: { label: string; value: string }[] = [
    { label: 'HEX', value: formatHex(hex) },
    { label: 'HSL', value: formatHsl(hsl) },
    { label: 'RGB', value: formatRgb(rgb) },
    { label: 'VAR', value: `${buildCssVarName(paletteName, index)}: ${hex};` },
  ];

  for (const { label, value } of copyFormats) {
    const btn = el('button', { className: 'btn-copy-fmt' }, label) as HTMLButtonElement;
    btn.style.color = isBright ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.65)';
    btn.style.borderColor = isBright ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.15)';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyText(value, btn);
    });
    actions.appendChild(btn);
  }

  inner.appendChild(actions);
  swatch.appendChild(inner);
  return swatch;
}

// ─── Palette section ──────────────────────────────────────────────────────────

function buildSwatchRow(
  colors: string[],
  paletteName: string,
  baseHex: string | null,
): HTMLElement {
  const row = el('div', { className: 'swatch-row' });
  for (const [i, color] of colors.entries()) {
    const isBase = baseHex !== null && color.toLowerCase() === baseHex.toLowerCase();
    row.appendChild(buildSwatch(color, paletteName, i, isBase));
  }
  return row;
}

function buildPaletteSection(entry: PaletteEntry, baseHex: string): HTMLElement {
  const section = el('section', { className: 'palette-section' });
  section.dataset['name'] = entry.name;

  // ── Main palette header ──
  const header = el('div', { className: 'palette-header' });

  const meta = el('div', { className: 'palette-meta' });
  const titleRow = el('div', { className: 'palette-title-row' });
  titleRow.appendChild(el('h2', { className: 'palette-label' }, entry.label));
  titleRow.appendChild(
    el('span', { className: `mode-tag mode-tag--${entry.mode}` },
      entry.mode === 'dark' ? 'Dark Mode' : 'Light Mode'),
  );
  meta.appendChild(titleRow);
  meta.appendChild(el('p', { className: 'palette-desc' }, entry.description));
  header.appendChild(meta);

  const copyAllBtn = el('button', { className: 'btn-copy-all' }, 'Copy CSS vars') as HTMLButtonElement;
  copyAllBtn.addEventListener('click', () => {
    const vars = entry.colors
      .map((c, i) => `  ${buildCssVarName(entry.name, i)}: ${c};`)
      .join('\n');
    copyText(`:root {\n${vars}\n}`, copyAllBtn);
  });
  header.appendChild(copyAllBtn);

  section.appendChild(header);
  section.appendChild(buildSwatchRow(entry.colors, entry.name, baseHex));

  // ── Companion palette ──
  const companion = el('div', { className: 'palette-companion' });

  const companionHeader = el('div', { className: 'companion-header' });
  companionHeader.appendChild(
    el('span', { className: `mode-tag mode-tag--${entry.companion.mode}` },
      entry.companion.mode === 'dark' ? 'Dark Mode Variant' : 'Light Mode Variant'),
  );
  const companionCopyBtn = el('button', { className: 'btn-copy-all' }, 'Copy CSS vars') as HTMLButtonElement;
  const companionName = `${entry.name}-${entry.companion.mode}`;
  companionCopyBtn.addEventListener('click', () => {
    const vars = entry.companion.colors
      .map((c, i) => `  ${buildCssVarName(companionName, i)}: ${c};`)
      .join('\n');
    copyText(`:root {\n${vars}\n}`, companionCopyBtn);
  });
  companionHeader.appendChild(companionCopyBtn);
  companion.appendChild(companionHeader);

  const wrap = el('div', { className: `swatch-row-wrap swatch-row-wrap--${entry.companion.mode}` });
  wrap.appendChild(buildSwatchRow(entry.companion.colors, companionName, null));
  companion.appendChild(wrap);

  section.appendChild(companion);

  return section;
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function updateHero(hex: string): void {
  const preview = $('hero-preview') as HTMLDivElement;
  const heroHex = $('hero-hex');
  const heroHsl = $('hero-hsl');
  const heroRgb = $('hero-rgb');

  preview.style.backgroundColor = hex;
  const textColor = getTextColor(hex);
  preview.style.color = textColor;

  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);

  heroHex.textContent = formatHex(hex);
  heroHsl.textContent = formatHsl(hsl);
  heroRgb.textContent = formatRgb(rgb);

  // Tint copy buttons by the current color
  document.documentElement.style.setProperty('--accent', hex);
}

// ─── Palettes container ───────────────────────────────────────────────────────

function updatePalettes(hex: string): void {
  const container = $('palettes');
  container.innerHTML = '';
  const palettes = getPalettes(hex);
  for (const entry of palettes) {
    container.appendChild(buildPaletteSection(entry, hex));
  }
}

// ─── Input handling ───────────────────────────────────────────────────────────

function applyColor(hex: string): void {
  if (!isValidHex(hex)) return;
  currentHex = hex.toLowerCase();

  const hexInput = $('hex-input') as HTMLInputElement;
  const colorPicker = $('color-picker') as HTMLInputElement;
  const pickerSwatch = $('picker-swatch') as HTMLSpanElement;

  hexInput.value = formatHex(hex);
  colorPicker.value = currentHex;
  pickerSwatch.style.backgroundColor = currentHex;

  const url = new URL(location.href);
  url.searchParams.set('color', currentHex.replace('#', ''));
  history.replaceState(null, '', url);

  updateHero(currentHex);
  updatePalettes(currentHex);
}

function initInputs(): void {
  const hexInput = $('hex-input') as HTMLInputElement;
  const colorPicker = $('color-picker') as HTMLInputElement;
  const randomBtn = $('btn-random') as HTMLButtonElement;

  let debounce: ReturnType<typeof setTimeout>;

  hexInput.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      const raw = hexInput.value.trim();
      const hex = raw.startsWith('#') ? raw : '#' + raw;
      applyColor(hex);
    }, 150);
  });

  hexInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(debounce);
      const raw = hexInput.value.trim();
      const hex = raw.startsWith('#') ? raw : '#' + raw;
      applyColor(hex);
    }
  });

  colorPicker.addEventListener('input', () => {
    applyColor(colorPicker.value);
  });

  randomBtn.addEventListener('click', () => {
    applyColor(randomHex());
  });
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

function init(): void {
  initInputs();
  const param = new URL(location.href).searchParams.get('color');
  const fromUrl = param ? (param.startsWith('#') ? param : '#' + param) : null;
  applyColor(fromUrl && isValidHex(fromUrl) ? fromUrl : currentHex);
}

document.addEventListener('DOMContentLoaded', init);
