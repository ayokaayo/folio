# Generated cover recipe

These covers are rendered from editable HTML and seeded glyph fields. Preserve their
composition, typography, glyph ramps, seeds, grid spacing and glow geometry
when changing the colour grade. Render from source rather than tinting an exported
JPEG, so the lettering and fine glyphs stay crisp.

## Copy and crop-safe layout

All three current covers import [layout.css](layout.css) after their local styles.
The title block starts at y=500 and the supporting line at y=760. Essential text
must stay inside **x=96–1504, y=200–800** on the 1600 × 1000 source canvas.
The renderer rejects exports outside this area.

Desktop cards crop the source to about 2.30:1 and zoom 5% on hover. Mobile and
tablet image areas are 16:9. The safe area leaves margin through those crops;
do not place titles near the bottom edge of the uncropped source. Decorative
corner marks may be cropped. Keep cover titles identical to the case-study title
in `lib/caseStudies`; update the title, alt text and export reference together.

Current titles: Nexus — “Measuring and reducing design debt”; DNA workstation —
“From product idea to working code”.

## Shared petrol/teal grade

Every dark cover imports [palette.css](palette.css). Use its CSS variables in both
stylesheets and generated glyph styles; do not introduce private hex palettes.
The ground and primary colours match the site's dark theme in `app/globals.css`.

| Role | Colour | Variable |
| --- | --- | --- |
| Petrol ground, including vignette fades | `#061114` | `--ground`, `--ground-rgb` |
| Faint grid | `#12282B` | `--grid` |
| Main lettering | `#EBF5F1` | `--ink` |
| Teal glyphs and glow | `#7BE2B8` | `--accent`, `--accent-rgb` |
| Bright highlights | `#ADF3D7` | `--accent-bright` |
| Secondary accent | `#6AD0B0` | `--accent-dark` |
| Quiet lettering | `#91AEA8` | `--muted` |
| Frame marks | `#2A4446` | `--frame`, `--frame-rgb` |
| Unlit glyphs | `#294846`, `#193331` | `--dim`, `--dim2` |
| Ordered bands | `#3D655A` | `--band` |

Keep the shadows petrol, including translucent washes and vignettes. Avoid neutral
black, blue-grey charcoal and gold. Keep the existing restrained glyph glow rather
than adding a new effect. The artwork uses this grade in both site themes.

## Sources and exports

| Cover | Source | Current export |
| --- | --- | --- |
| DNA workstation | `dna-dark.html` | `public/img/dna/cover-working-code-petrol.jpg` |
| Design-native agent | `dna-native.html` | `public/img/dna-native/cover-petrol-safe.jpg` |
| Nexus | `nexus-reclaim.html` | `public/img/nexus/cover-design-debt-petrol.jpg` |

`nexus.html` is an alternate composition and shares the same palette. `dna.html` is
the archived warm-paper alternative. Earlier JPEGs remain as references, not the
current cover assets.

From the repository root, with dependencies and Chrome installed:

```sh
node docs/covers/render.mjs
```

The renderer captures a 1600 × 1000 CSS-pixel canvas at 2×: **3200 × 2000 JPEG,
quality 90**. It waits for IBM Plex Mono (400, 500, 600) before exporting; Google
Fonts must be reachable. Do not accept a fallback-font render.

For new covers, reuse a source, import `palette.css` and `layout.css`, keep the typography and glyph
language, add the job to `render.mjs`, then set `imageTreatment: 'original'` in the
case-study data. The default card grayscale treatment is for photographic previews;
applying it to these covers would erase the petrol/teal grade at rest. The card's
existing hover zoom remains available.

After rendering, inspect full-size artwork and the actual card crop in both light
and dark themes, at rest and on hover, on desktop and mobile. Use a new export
filename when the grade changes and update the case-study reference to avoid cached
images. Read this recipe before generating any new artwork in this series.
