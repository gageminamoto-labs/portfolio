---
version: alpha
name: Gage Minamoto portfolio
description: A neutral base for the portfolio and the layout engine it is built in. Deliberately unopinionated for now; color comes from the work.
colors:
  neutral-0: "#ffffff"
  neutral-100: "#f5f5f5"
  neutral-200: "#e5e5e5"
  neutral-600: "#525252"
  neutral-900: "#171717"
  primary: "{colors.neutral-900}"
  tool-grid: "#1f9d55"
  tool-spacing: "#e8590c"
  tool-type: "#5746d9"
  tool-resize: "#2f7cf6"
  tool-feedback: "#2f7cf6"
  light:
    surface-page: "{colors.neutral-100}"
    surface-raised: "{colors.neutral-0}"
    surface-inverse: "{colors.neutral-900}"
    content-primary: "{colors.neutral-900}"
    content-secondary: "{colors.neutral-600}"
    content-inverse: "{colors.neutral-0}"
    content-inverse-secondary: "rgb(255 255 255 / 0.72)"
    content-inverse-tertiary: "rgb(255 255 255 / 0.45)"
    placeholder: "{colors.neutral-200}"
    border-default: "rgb(23 23 23 / 0.06)"
    border-inverse: "rgb(255 255 255 / 0.16)"
    inverse-hover: "rgb(255 255 255 / 0.1)"
    inverse-selected: "rgb(255 255 255 / 0.14)"
typography:
  label:
    fontFamily: Allo
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0em
  ui:
    fontFamily: Allo
    fontSize: 15px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: -0.01em
  reading:
    fontFamily: Allo
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0em
  lead:
    fontFamily: Allo
    fontSize: 20px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: -0.01em
  title:
    fontFamily: Allo
    fontSize: 28px
    fontWeight: 650
    lineHeight: 32px
    letterSpacing: -0.02em
  display:
    fontFamily: Allo
    fontSize: 40px
    fontWeight: 650
    lineHeight: 44px
    letterSpacing: -0.025em
fontWeights:
  regular: 400
  medium: 500
  semibold: 600
  bold: 650
rounded:
  md: 10px
  lg: 16px
  full: 9999px
spacing:
  text: 4px
  heading: 8px
  item: 16px
  section: 32px
shadows:
  raised: "0 0 0 1px rgb(23 23 23 / 0.06), 0 2px 4px rgb(23 23 23 / 0.04), 0 24px 48px -12px rgb(23 23 23 / 0.14)"
  floating: "0 0 0 1px rgb(23 23 23 / 0.06), 0 12px 32px -8px rgb(23 23 23 / 0.3)"
motion:
  quick:
    duration: 120ms
    delay: 0ms
    timingFunction: ease
  move:
    duration: 400ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0.7, 0.1, 1)
deprecated:
  --bench: "{colors.light.surface-page}"
  --card: "{colors.light.surface-raised}"
  --ink: "{colors.light.content-primary}"
  --ink-2: "{colors.light.content-secondary}"
  --block: "{colors.light.placeholder}"
  --c-grid: "{colors.tool-grid}"
  --c-space: "{colors.tool-spacing}"
  --c-type: "{colors.tool-type}"
  --c-resize: "{colors.tool-resize}"
  --c-feedback: "{colors.tool-feedback}"
  --media-radius: "{rounded.md}"
  --thumb-radius: "{rounded.md}"
  --space-text: "{spacing.text}"
  --space-head: "{spacing.heading}"
  --space-item: "{spacing.item}"
  --space-section: "{spacing.section}"
---

## Overview

A personal portfolio, built inside its own layout engine: one card that reflows from two to four columns, with tools for checking grid, spacing and type. The look is a plain neutral set for now. It stays out of the way until the work fills it, and nothing here should read as a brand yet.

`scripts/ds-theme.ts` turns the front matter into `app/theme.generated.css`. Change a value here, then run `npm run ds:theme`; never edit the generated file.

## Colors

Tailwind's neutral greys, no accent and no danger color until a screen needs one. Components use roles, never primitives.

- **surface-page**: The workspace behind the card.
  - Use: Page background.
- **surface-raised**: Anything that sits above the page.
  - Use: The card, the type panel.
- **surface-inverse**: Dark tool chrome.
  - Use: The dock, tooltips, the spacing picker.
- **content-primary**: Text people read. 17.9:1 on raised, 16.4:1 on page.
  - Use: Titles, body copy, the byline.
- **content-secondary**: Supporting text. 7.8:1 on raised, 7.2:1 on page.
  - Use: Section labels, summaries, standfirsts, panel notes.
- **content-inverse**, **content-inverse-secondary** (9.6:1), **content-inverse-tertiary** (4.5:1): Text on `surface-inverse`, from most to least important.
  - Use: Active dock button; resting dock buttons; keyboard keys and slider scale marks.
- **placeholder**: Stand-in for content that isn't there yet.
  - Use: Image blocks, wireframe text bars.
- **border-default**: The hairline ring around raised surfaces.
- **border-inverse**: Dividers on `surface-inverse`.
  - Use: Between dock groups.
- **inverse-hover**, **inverse-selected**: Backgrounds for controls on `surface-inverse`.
  - Use: Hovered and pressed dock buttons, picker steps.
- **tool-grid**, **tool-spacing**, **tool-type**, **tool-resize**, **tool-feedback**: One color per engine tool, used by its dock button and by everything that tool draws. They belong to the engine, never to portfolio content.

## Typography

One family, Allo (variable). Five sizes; each style brings its own line height and tracking.

- **label** 12/16, medium: Section labels, readouts, tooltips, spacing numbers.
- **ui** 15/20: Item titles (semibold) and summaries.
- **reading** 15/24: Paragraphs of running text, such as the reader body. Same size as `ui`, with room between lines.
- **lead** 20/28: Standfirsts, and the lead title on narrow cards.
- **title** 28/32, bold: The lead title, and the reader title on narrow cards.
- **display** 40/44, bold: The reader title on wide cards.

Weights: regular 400, medium 500, semibold 600, bold 650. Bold is for `title` and `display` only.

## Layout

Tailwind's default spacing scale, plus four named spacings the engine's Spacing tool edits:

- **text** 4px: Between lines of one item's copy.
- **heading** 8px: Inside a reader heading block.
- **item** 16px: Between an image and its copy, and between items in a list. The gutter follows it.
- **section** 32px: Between the card's major blocks.

The card's margin (20, 24 or 32px) and gutter are set per width inside the engine.

## Elevation & Depth

Two levels. **raised** puts the card on the page: a 1px ring and a soft drop. **floating** is for tool chrome above the card: the dock, panels, tooltips and pickers.

## Shapes

- **md** 10px: Images, thumbnails, small controls, tooltips.
- **lg** 16px: The dock, panels and popovers.
- **full**: Circles: the back button, the slider thumb.
- The card's own corner is concentric: `md` plus the card's margin.

## Motion

- **quick** 120ms ease: Hovers, toggles, tooltips.
- **move** 400ms, a fast-out curve: A picture travelling into the reader, and the crossfade under it, so both finish together.

Respect reduced motion: anything that travels jumps instead.

## Components

Built on shadcn/ui, restyled to the roles above, in `components/ui`. There are none yet: components are added as the site's screens are designed, each with a `.meta.ts` file beside it. `components/engine` is the layout engine itself, product code rather than shared components.

## Deprecated

The engine's first CSS variables still work as aliases while code moves to the roles: `--bench`, `--card`, `--ink`, `--ink-2`, `--block`, `--c-grid`, `--c-space`, `--c-type`, `--c-resize`, `--c-feedback`, `--media-radius`, `--thumb-radius`, `--space-text`, `--space-head`, `--space-item`, `--space-section`. Don't use them in new code.
