# Chromagen

## Overview

Have trouble coming up with colors for web design? Chromagen is a color palette generator that takes any hex color and instantly produces six harmonious palette variations — complementary, triadic, analogous, split-complementary, tetradic, and monochromatic. Every color value can be copied as HEX, HSL, RGB, or a CSS custom property with a single click.

[Try it out here!](https://chromagen-vo7a.onrender.com)

## Features

- **Six harmony types** — Complementary, Triadic, Analogous, Split-Complementary, Tetradic, Monochromatic
- **Four copy formats per swatch** — HEX, HSL, RGB, and a `--css-var` declaration
- **Copy all as CSS** — exports a full `:root { ... }` block for any palette in one click
- **Native color picker** — syncs bidirectionally with the hex text input
- **Random color button** — generates a new seed color instantly
- **Live hero preview** — shows the current color at a glance with HEX, HSL, and RGB values
- **Base color marker** — highlights your input color within each palette so it's always easy to find
- **Zero runtime dependencies** — all color math (hex ↔ RGB ↔ HSL conversions, hue rotation, WCAG luminance) is implemented from scratch in TypeScript

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ or [Bun](https://bun.sh/)

### Installation

```bash
git clone https://github.com/rishlol/chromagen.git
cd chromagen
bun install   # or: npm install
```

### Development

```bash
bun run dev   # or: npm run dev
```

Opens a local dev server at `http://localhost:5173` with hot module replacement.

### Build

```bash
bun run build   # or: npm run build
```

Output is written to `dist/`. Preview the production build with:

```bash
bun run preview   # or: npm run preview
```

## Usage

1. Type a hex value (e.g. `#e63946`) into the input field, or use the color picker to choose one visually.
2. Hit the shuffle button to generate a random seed color.
3. Browse the six palette sections below the hero strip.
4. Hover any swatch to reveal its copy buttons — click **HEX**, **HSL**, **RGB**, or **VAR** to copy that format.
5. Click **Copy CSS vars** on any palette section to copy the full `:root` block to your clipboard.

## Tech Stack

| Layer | Choice |
|---|---|
| Bundler | [Vite](https://vitejs.dev/) |
| Language | TypeScript (strict mode) |
| Styling | Vanilla CSS with custom properties |
| Color math | Hand-rolled (no libraries) |
| Clipboard | `navigator.clipboard.writeText()` |

## Built with

Developed using [Cursor](https://cursor.com) (AI-assisted IDE) and [Claude Code](https://claude.ai).

## License

[MIT](./LICENSE)
