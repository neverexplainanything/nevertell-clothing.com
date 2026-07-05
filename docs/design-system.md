# Design system

The brand palette, semantic colour tokens, typography, and radius scale. Everything is
defined as CSS custom properties in [`src/app/globals.css`](../src/app/globals.css) and
surfaced to Tailwind v4 via the `@theme inline` block — so you style with semantic
utility classes (`bg-background`, `text-muted-foreground`, `rounded-lg`), never raw hex.

## Brand palette

The six brand colours (plus one destructive red), declared under `:root`:

| Token              | Hex       | Swatch / role                                     |
| ------------------ | --------- | ------------------------------------------------- |
| `--nevertell-blue` | `#1348dc` | Accent — links, focus rings, primary data series. |
| `--carbon-black`   | `#111111` | Foreground text, primary buttons.                 |
| `--off-white`      | `#fafaf8` | Page background, cards, primary-button text.      |
| `--ink-navy`       | `#1c2b4a` | Deep navy — secondary data series.                |
| `--slate-grey`     | `#7a7672` | Muted / secondary text.                           |
| `--stone`          | `#e8e4da` | Borders, inputs, muted surfaces.                  |
| `--destructive`    | `#c0392b` | Errors, destructive actions.                      |

These are the only literal colours in the system. Don't add new hex values in components;
add a token here if you genuinely need a new one.

## Semantic tokens

Components reference **semantic** tokens, which map onto the brand palette. This is the
indirection that lets the palette (or a future dark theme) change in one place. Current
mapping:

| Semantic token (Tailwind class)      | Resolves to                         | Hex                   |
| ------------------------------------ | ----------------------------------- | --------------------- |
| `background`                         | off-white                           | `#fafaf8`             |
| `foreground`                         | carbon-black                        | `#111111`             |
| `card` / `card-foreground`           | off-white / black                   | `#fafaf8` / `#111111` |
| `popover` / `popover-foreground`     | off-white / black                   | `#fafaf8` / `#111111` |
| `primary` / `primary-foreground`     | black / off-white                   | `#111111` / `#fafaf8` |
| `secondary` / `secondary-foreground` | stone / black                       | `#e8e4da` / `#111111` |
| `muted` / `muted-foreground`         | stone / slate                       | `#e8e4da` / `#7a7672` |
| `accent` / `accent-foreground`       | blue / off-white                    | `#1348dc` / `#fafaf8` |
| `destructive`                        | red                                 | `#c0392b`             |
| `border`, `input`                    | stone                               | `#e8e4da`             |
| `ring`                               | nevertell-blue                      | `#1348dc`             |
| `chart-1 … chart-5`                  | blue · navy · slate · stone · black | see palette           |

`sidebar-*` tokens mirror the same values for the admin sidebar surfaces.

**Rule of thumb:** reach for the semantic token, not the brand token, in components — use
`bg-background` / `text-foreground` / `border-border`, not `bg-[--off-white]`. Avoid
hard-coded `bg-white` / `text-black` unless a surface is intentionally fixed regardless of
theme (e.g. text over a dark hero image). This is also called out in
[`AGENTS.md`](../AGENTS.md) and [frontend.md](frontend.md).

## Logo / mascot

The brand mark is **"The Nevertell"** — a line-art creature. It ships as one flat PNG per
palette colour in [`public/brand/`](../public/brand/) (transparent background, source
resolution 3004×2680):

| File (`public/brand/`)             | Colour         | Hex       |
| ---------------------------------- | -------------- | --------- |
| `the_nevertell_carbon_black.png`   | Carbon Black   | `#111111` |
| `the_nevertell_off_white.png`      | Off-White      | `#fafaf8` |
| `the_nevertell_nevertell_blue.png` | Nevertell Blue | `#1348dc` |
| `the_nevertell_ink_navy.png`       | Ink Navy       | `#1c2b4a` |
| `the_nevertell_slate_grey.png`     | Slate Grey     | `#7a7672` |
| `the_nevertell_stone.png`          | Stone          | `#e8e4da` |

Each is a **single solid colour** — pick the variant that contrasts with its surface
(carbon-black on a light background, off-white on a dark one, nevertell-blue for an accent
moment). Because they're flat colour, they can't recolour themselves to a theme token; if
you need a new colour, export a new variant rather than CSS-filtering an existing one.

`public/icon-mark.png` is the same mark in carbon-black, downscaled to 512×512 — it's the
app icon and the image used on the `/the-nevertell` page. Reach for it (not the large
`public/brand/` files) wherever a small, fixed-colour mark is enough; use `next/image` and
keep the aspect ratio.

## Typography

The entire site is set in **Zed Mono**, a monospace typeface — it's the brand's voice, not
just a code font. Loaded locally with `next/font/local` as the `--font-zed-mono` variable
and applied to `<html>` via `@apply font-sans` in `globals.css`.

| Weight | Class           | File (`public/fonts/`)  |
| ------ | --------------- | ----------------------- |
| 400    | `font-normal`   | `zed-mono-regular.ttf`  |
| 500    | `font-medium`   | `zed-mono-medium.ttf`   |
| 600    | `font-semibold` | `zed-mono-semibold.ttf` |
| 700    | `font-bold`     | `zed-mono-bold.ttf`     |

All three font roles collapse onto Zed Mono — `--font-sans`, `--font-mono`, and
`--font-heading` all point at `--font-zed-mono`. So `font-sans`, `font-mono`, and heading
text render identically; there is no separate display face.

To change or add a weight: drop the `.ttf` in `public/fonts/`, register it in the
`localFont({ src: [...] })` call in `src/app/layout.tsx`, and reference it with the
matching Tailwind weight class.

## Radius scale

One base radius drives a proportional scale (`globals.css`):

```
--radius: 0.5rem;   /* base */
```

| Class         | Multiplier | Value   |
| ------------- | ---------- | ------- |
| `rounded-sm`  | 0.6×       | 0.30rem |
| `rounded-md`  | 0.8×       | 0.40rem |
| `rounded-lg`  | 1.0×       | 0.50rem |
| `rounded-xl`  | 1.4×       | 0.70rem |
| `rounded-2xl` | 1.8×       | 0.90rem |
| `rounded-3xl` | 2.2×       | 1.10rem |
| `rounded-4xl` | 2.6×       | 1.30rem |

Changing `--radius` rescales the whole UI's roundness at once.

## Dark mode — not yet wired

`globals.css` currently defines only the light palette under `:root`; there is **no
`.dark` block, no theme provider, and no theme toggle** in the app. The system is
_structured_ for dark mode — components already use semantic tokens and the `@theme inline`
plumbing is in place — so adding it later is mostly: define a `.dark { … }` override block
with dark values for the same tokens, add a theme provider + a FOUC-avoidance inline
script in `layout.tsx`, and toggle the `dark` class on `<html>`. Until that exists, don't
document or assume automatic light/dark switching.
