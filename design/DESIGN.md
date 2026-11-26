# La Jut'u — Design system

Direction: **"Label on kraft"**. The app should feel like the jar labels stuck on kraft paper: label colours, handmade details (dashed stitching, handwritten prices, fabric-covered lids) and a single brand across the 5 categories.

Primary user: the owner, who is not comfortable with technology. Everything in Bolivian Spanish, big buttons, zero jargon. When in doubt, bigger and simpler.

> UI copy quoted in this document (button labels, messages, category and fruit names) stays in Spanish, exactly as the user sees it.

## 1. Origin (original artwork in `design/private/`, kept out of git)

**Jam family (Nov 16):** white, rounded "La Jut'u" wordmark with a navy outline; the mascot (a curly-haired girl) among pink flowers and teal leaves; oval labels coloured per fruit (Locoto deep red, Durazno peach, Frutilla raspberry, Ciruela wine, Papaya mustard, Piña light green, Higo violet, Tuna orange), a pink bottom band reading "Producto 100% natural y sin conservantes · Pedidos: [WhatsApp]", and a bold uppercase teal headline ("DELICIOSAS MERMELADAS DE FRUTA NATURAL").

**Natural foods family (Nov 18):** same mascot with violet flowers and green leaves, the tagline "Alimentos Naturales", fruit backgrounds (kiwi, strawberry, pear, peach, banana) and the list "Mermeladas, fruta deshidratada, cueros de fruta, pulpa de fruta".

Brand data that may appear in the app and the PDF:

- Tagline: **Alimentos Naturales** (the jam labels say "Sabor Natural").
- Contact details (owner's name, WhatsApp, Facebook, delivery points): **only** from the `settings` table, never written in code or in this document. In examples use `+591 70000000` and "Punto de entrega 1".

## 2. Colour

### Brand base

| Token | Hex | Use |
| --- | --- | --- |
| `--color-teal` | `#0E6F7A` | Headings, primary button, focus |
| `--color-navy` | `#23305E` | Body text, outlines (like the logo's) |
| `--color-pink` | `#E8457E` | Jams category, label-style bands |
| `--color-pink-pastel` | `#F7B8CF` | Label backgrounds, soft notices |
| `--color-kraft` | `#EBDCC3` | App background |
| `--color-cream` | `#FBF6EC` | Cards, form fields, "paper" |
| `--color-ochre` | `#C9A15A` | Stitched borders, Honey category |
| `--color-violet` | `#7457D8` | Dried fruit category |
| `--color-leaf` | `#4E9A2E` | Fruit leather category, "in stock" state |

Shadow and error (derived, not from the artwork):

| Token | Hex | Use |
| --- | --- | --- |
| `--color-shadow` | `#23305E` at 18 % | Flat shadows |
| `--color-error` | `#B3261E` | Error messages, "out of stock" |

### Categories

Each category has a **label colour** (fills, bands, large icons) and an **ink colour** (darker, the only one allowed for normal-size text). Always on the same kraft/cream base.

| Category | Label | Ink (text) | Pastel (soft background) |
| --- | --- | --- | --- |
| Mermeladas | `#E8457E` pink | `#B8235A` | `#F7B8CF` |
| Fruta deshidratada | `#7457D8` violet | `#5B3FC0` | `#DCD3F7` |
| Cueros de fruta | `#4E9A2E` leaf green | `#2F6B1A` | `#D3E8C6` |
| Pulpa de fruta | `#E07B39` peach | `#9A4A12` | `#F8D5BC` |
| Miel (special) | `#C9A15A` honey ochre | `#7A5A1E` | `#F1E2C2` |

Tokens: `--color-cat-jam`, `--color-cat-jam-ink`, `--color-cat-jam-pastel`, and likewise for `dried-fruit`, `fruit-leather`, `fruit-pulp`, `honey`.

### Fruit colours (picker)

The label colour of each product. Shown as a label oval with the name underneath (never colour alone). Taken from the artwork where it exists.

| Name | Hex | Text on top |
| --- | --- | --- |
| Frutilla | `#C8234A` | white |
| Durazno | `#F4B26B` | navy |
| Durazno macerado | `#DE8F45` | navy |
| Ciruela | `#5A2340` | white |
| Piña | `#F4D03F` | navy |
| Papaya | `#E9A72C` | navy |
| Locoto | `#7A1F1A` | white |
| Mora | `#3B1F4A` | white |
| Higo | `#3A1420` | white |
| Tuna | `#E86A2C` | navy |
| Maracuyá | `#F2C230` | navy |
| Mango | `#F8B81E` | navy |
| Kiwi | `#8DB33A` | navy |
| Pera | `#D6D25A` | navy |
| Plátano | `#F5DC6A` | navy |
| Manzana | `#E0B356` | navy |
| Miel | `#C9A15A` | navy |

## 3. Typography

Google Fonts: `Fredoka` (500, 600, 700), `Caveat` (600, 700), `Montserrat` (800). The PDF embeds the same faces as TTF files from `public/fonts/`.

| Role | Font | Use |
| --- | --- | --- |
| Wordmark and headings | Fredoka 700 | "La Jut'u", screen and card titles |
| Text and buttons | Fredoka 500/600 | Everything else (round and easy to read) |
| Prices and notes | Caveat 700 | "Bs 25", handwritten notes, "¡quedan 3!" |
| Uppercase phrases | Montserrat 800 | Short section headers, like the artwork headline |

Scale (**18px** base; nothing below 16px, and 16px only for secondary data):

| Token | Size / line height | Use |
| --- | --- | --- |
| `--text-sm` | 16px / 1.4 | Secondary data (date, unit) |
| `--text-base` | 18px / 1.5 | Body text, fields |
| `--text-lg` | 20px / 1.5 | Buttons, field labels |
| `--text-xl` | 24px / 1.3 | Product name |
| `--text-2xl` | 30px / 1.2 | Screen title |
| `--text-3xl` | 38px / 1.1 | Wordmark in the header |
| `--text-price` | 32px / 1 (Caveat) | Prices; Caveat looks small, so it runs large |

Rules: Montserrat 800 only in uppercase, phrases of ≤ 5 words, with `letter-spacing: 0.02em`. Never use Caveat for instructions or stock numbers (1 and 7 get confused): only prices and decorative notes. Stock numbers use Fredoka 600 with `font-variant-numeric: tabular-nums`.

## 4. Spacing, radii and shadows

Spacing in multiples of 4px: `--space-1` 4, `--space-2` 8, `--space-3` 12, `--space-4` 16, `--space-6` 24, `--space-8` 32, `--space-12` 48. Screen side margin 16px on mobile, 24px on tablet. Minimum gap between buttons: 12px.

Radii: `--radius-sm` 8px (chips), `--radius-md` 14px (fields, buttons), `--radius-lg` 22px (cards), `--radius-oval` 50% (label oval, mascot avatar), `--radius-pill` 999px.

Flat, paper-like shadows (no blur, like a stuck-on label):

- `--shadow-paper`: `3px 3px 0 var(--color-shadow)` — cards.
- `--shadow-button`: `0 4px 0 var(--color-navy)` — primary button; when pressed it drops to `0 1px 0` with `translateY(3px)`.
- `--shadow-raised`: `5px 6px 0 var(--color-shadow)` — card on hover/drag.

## 5. Handmade details

- **Stitching (`.stitch`):** dashed inner border on cards: `outline: 2px dashed var(--color-ochre); outline-offset: -8px;` (on category cards, the category's ink colour).
- **Handwritten price:** Caveat 700 in the category ink colour, slightly rotated (`rotate(-3deg)`).
- **Fabric lid (`.gingham`):** product card header with a gingham pattern in the fruit colour:

  ```css
  background:
    repeating-linear-gradient(0deg, rgb(255 255 255 / .35) 0 6px, transparent 6px 12px),
    repeating-linear-gradient(90deg, rgb(255 255 255 / .35) 0 6px, transparent 6px 12px),
    var(--fruta);
  ```

  with an optional scalloped bottom edge (`.scallop`, a `radial-gradient` in `mask`).
- **Oval label:** fruit-coloured oval with a 4px white outline and a pink bottom band, as on the jars.
- **Wordmark:** Fredoka 700 white with a navy outline (`-webkit-text-stroke` + `paint-order: stroke fill`), slightly arched only on the start screen.
- Mascot: use the artwork image cropped to a circle; never draw another one.

## 6. Kraft texture

Inline SVG noise, no external images, over `--color-kraft`:

```css
body {
  background-color: var(--color-kraft);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .32 0 0 0 0 .15 0 0 0 .10 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
```

Cards (`--color-cream`) carry no texture: text is always read on a flat background.

## 7. States

| State | Rule |
| --- | --- |
| Hover | Card: `--shadow-raised` and `translate(-1px,-1px)`. Button: lighten 6 %. Only under `@media (hover: hover)`. |
| Pressed | Button drops 3px and its shadow shrinks (a stamp effect). |
| Focus (keyboard) | `outline: 3px solid var(--color-teal); outline-offset: 3px;` on any background; never remove it. Use `:focus-visible`. |
| Disabled | Background `#D9CDB6`, text `#6B6252`, no shadow, `cursor: not-allowed`. Always with text that says why ("Falta el precio"). |
| Loading | The button keeps its size and reads "Guardando…"; no stray spinners. |
| Error | `--color-error` border and text, icon + a plain sentence ("No se pudo guardar. Revisa tu internet."). |
| Success | Pastel leaf-green notice with ink text, dismisses itself after 4 s. |
| Low / no stock | Ochre chip "Quedan pocos" / red stamp "Agotado", always with a word, never colour alone. |

## 8. Accessibility (mandatory)

- **AA contrast:** normal text ≥ 4.5:1, large text (≥ 24px, or ≥ 19px bold) ≥ 3:1.
  - Safe for text on kraft and cream: navy (9.4:1), teal (4.4:1 on kraft → **large only**; 5.4:1 on cream), and every category **ink** colour.
  - Pink, violet, leaf green, peach and ochre are **never** normal-size text: fills, borders or large text only.
  - On pink and leaf green, white text only at large sizes; buttons use teal or navy.
- **Touch targets:** at least **48×48px**; primary buttons 56px tall and full width on mobile.
- Every control has visible text; icon-only controls need an `aria-label` and, where possible, a word next to them.
- Never convey anything by colour alone (stock, category, errors).
- Forms: a visible label above the field (never the placeholder as the label), numeric keyboard for price and stock (`inputmode="decimal"` / `"numeric"`).
- Respect `prefers-reduced-motion`: no rotations or motion transitions.
- Zoom up to 200 % without horizontal scrolling.
- Confirm before deleting, with "Sí, borrar" / "No, volver" buttons (never "OK/Cancel").

## 9. Language

Bolivian Spanish, a warm and short "tú". Prices as **Bs 25** (or "Bs 25,50"). Units: g, ml, unidades. Default jam size: 400 g.

Words to use: "Guardar", "Agregar producto", "¿Cuántos quedan?", "Precio", "Borrar". Avoid: "SKU", "item", "submit", "dashboard", "sincronizar", "error 500".
