# StoryCraft Studio

An interactive storybook creator for kids and adults to design, save, print, and read virtual storybooks right in the browser.

## Features
- **4 Book Types** with structural presets:
  - **Picture Book** (4:3 art canvas + serif narration)
  - **Children's Read-Along** (large rounded text + TTS Read-Aloud word highlighting)
  - **Visual Novel** (16:9 widescreen scene + speaker nameplate overlay)
  - **Comic Book** (multi-panel grids with per-panel backgrounds & ink gutters)
- **1,133+ OpenMoji Stickers** curated across animals, nature, characters, vehicles, buildings, items, and arrows/shapes — bundled into a single fast JSON sprite with live tag search, category filters, quick `#tag` chips, and recently used stickers.
- **Custom SVG Scenes & Overlays**: 24+ layered backgrounds (plus solid colors & 2-color gradients) and 16+ foreground overlays.
- **PowerPoint-Style Shapes, Arrows & Lines**: 16 vector shapes/arrows/lines with fill color, border color, thickness, dash style, and optional inside labels.
- **Freehand Drawing + Fill**: Marker, Crayon, and Ink brushes with editable stroke/fill colors and auto-close shape loop for filling.
- **Dialogue Bubbles & WordArt**: 5 bubble styles and 7 WordArt presets with inline canvas editing.
- **Up to 20 Pages & 20 Items/Page**: Front Cover + up to 18 story pages + Back Cover, with thumbnail filmstrip, reordering, and Undo/Redo.
- **Single-Page Virtual Book Reader**: Book framing, spine crease, paper edge stack, smooth transitions, keyboard navigation, and browser Read-Aloud (TTS).
- **3 Switchable Themes**: Warm Storybook Studio, Sleek Dark Studio, and Bright Playful Kids Studio.
- **Local Storage, JSON Backup & Print/PDF**: Saves locally in IndexedDB with JSON export/import and print-to-PDF layout.
- **V2 Animation-Ready Schema**: Every canvas item carries a typed `animations` track array for future motion paths and fades.

## Local Development

```bash
npm install
npm run dev
```

To rebuild the curated OpenMoji sticker catalog and bundle:

```bash
npm run build:stickers
```

To build for production:

```bash
npm run build
```

## GitHub Pages Deployment

This repo includes a GitHub Actions workflow at `.github/workflows/deploy.yml` configured to build and deploy `dist/` to GitHub Pages whenever commits land on `main`.

To enable it in GitHub:
1. Open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.

## Assets & Attribution

Stickers are curated from [OpenMoji](https://openmoji.org/) (licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
