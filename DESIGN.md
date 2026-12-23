---
version: alpha
name: Homebase
description: Shared budgeting for two people. Dense ledgers on white cards, one teal accent, light mode only.
omitted:
  - section: components
    reason: Each component documents itself in a .meta.ts file next to its source.

colors:
  # Raw scales. Components never use these; they use the roles below.
  primitive:
    white: "#FFFFFF"
    zinc:
      50: "#FAFAFA"
      100: "#F4F4F5"
      200: "#E4E4E7"
      300: "#D4D4D8"
      400: "#A1A1AA"
      500: "#71717A"
      600: "#52525B"
      700: "#3F3F46"
      800: "#27272A"
      900: "#18181B"
      950: "#09090B"
    teal:
      50: "#E9F6F6"
      200: "#97D8D7"
      500: "#119290"
      600: "#0D7A78"
      700: "#0B6360"
      800: "#094F4D"
    amber:
      700: "#A6630A"
      800: "#B45309"
    gold:
      50: "#FFF8EB"
      500: "#F59E0B"
    red:
      50: "#FDECEC"
      500: "#EF4444"
      600: "#D03036"
      800: "#912125"
    ink: "rgba(16,24,32,0.42)"

  # Roles. These names are MUI palette paths: `color: 'text.tertiary'`.
  text:
    primary: "{colors.primitive.zinc.950}"
    secondary: "{colors.primitive.zinc.600}"
    tertiary: "{colors.primitive.zinc.500}"
    disabled: "{colors.primitive.zinc.400}"
  background:
    default: "{colors.primitive.zinc.50}"
    paper: "{colors.primitive.white}"
    sunken: "{colors.primitive.zinc.50}"
    control: "{colors.primitive.zinc.100}"
  hover:
    row: "{colors.primitive.zinc.50}"
    control: "{colors.primitive.zinc.100}"
  divider: "{colors.primitive.zinc.200}"
  dividerStrong: "{colors.primitive.zinc.300}"
  primary:
    main: "{colors.primitive.teal.700}"
    dark: "{colors.primitive.teal.800}"
    light: "{colors.primitive.teal.50}"
    contrastText: "{colors.primitive.white}"
  error:
    main: "{colors.primitive.red.600}"
    dark: "{colors.primitive.red.800}"
    light: "{colors.primitive.red.50}"
  warning:
    main: "{colors.primitive.amber.700}"
    light: "{colors.primitive.gold.50}"
  success:
    main: "{colors.primitive.teal.600}"
    light: "{colors.primitive.teal.50}"
  chart:
    spent: "{colors.primitive.teal.600}"
    remaining: "{colors.primitive.teal.200}"
    warning: "{colors.primitive.gold.500}"
    over: "{colors.primitive.red.500}"
  member:
    teal: "{colors.primitive.teal.500}"
    amber: "{colors.primitive.amber.800}"
  scrim: "{colors.primitive.ink}"

typography:
  wordmark: { fontSize: 34px, fontWeight: 700, lineHeight: 1.235, letterSpacing: -0.02em }
  pageTitle: { fontSize: 24px, fontWeight: 700, lineHeight: 1.334, letterSpacing: -0.015em }
  title: { fontSize: 20px, fontWeight: 600, lineHeight: 1.5, letterSpacing: -0.015em }
  panelTitle: { fontSize: 15px, fontWeight: 600, lineHeight: 1.25, letterSpacing: -0.01em }
  bodyStrong: { fontSize: 14px, fontWeight: 600, lineHeight: 1.4, letterSpacing: -0.005em }
  paragraph: { fontSize: 14px, fontWeight: 400, lineHeight: 1.43, letterSpacing: 0.01071em }
  body: { fontSize: 13px, fontWeight: 500, lineHeight: 1.45 }
  label: { fontSize: 12px, fontWeight: 500, lineHeight: 1.4 }
  note: { fontSize: 11px, fontWeight: 500, lineHeight: 1.4 }
  overline: { fontSize: 11px, fontWeight: 600, lineHeight: 1.4, letterSpacing: 0.06em, textTransform: uppercase }
  statHero: { fontSize: 40px, fontWeight: 700, lineHeight: 1.05, letterSpacing: -0.02em, fontVariantNumeric: tabular-nums }
  statXl: { fontSize: 28px, fontWeight: 600, lineHeight: 1, letterSpacing: -0.02em, fontVariantNumeric: tabular-nums }
  statLg: { fontSize: 22px, fontWeight: 700, lineHeight: 1.05, letterSpacing: -0.02em, fontVariantNumeric: tabular-nums }

rounded:
  inner: 7px
  control: 8px
  field: 11px
  card: 14px
  dialog: 20px
  pill: 999px

# The key is the number you write in `sx`; MUI multiplies it by 8px.
spacing:
  0.25: 2px
  0.5: 4px
  0.75: 6px
  1: 8px
  1.25: 10px
  1.5: 12px
  1.75: 14px
  2: 16px
  2.5: 20px
  3: 24px
  3.5: 28px
  5: 40px
  6: 48px
  8: 64px
  dialogInset: 22px
  trackInset: 3px

motion:
  fast: { duration: 180ms, timingFunction: ease }
  slow: { duration: 300ms, timingFunction: ease }

# Not in the DESIGN.md spec's schema; read by scripts/ds-theme.ts.
shadows:
  raised: "0 1px 2px rgba(16,24,32,.04), 0 1px 3px rgba(16,24,32,.06)"
  overlay: "0 18px 40px -12px rgba(16,24,32,.16)"
  focusRing: "0 0 0 2px {colors.primary.light}"
icons:
  sm: 14px
  md: 16px
  lg: 18px
  xl: 20px

# Old names that still resolve, and the token each one now points at.
deprecated:
  typography:
    h4: wordmark
    h5: pageTitle
    h6: title
    subtitle2: panelTitle
    body2: paragraph
    caption: label
---

# Homebase design system

The front matter above is the source of truth. `src/lib/tokens.ts` is generated from it: edit this
file, then run `pnpm ds:theme`. Never edit `tokens.ts` by hand.

## Overview

Homebase is a budgeting app for two people. Screens are dense, desktop-first ledgers: white cards on
a near-white page, thin dividers, small type, tabular figures. Teal marks what you can act on. Red
and amber are kept for money that needs attention. There is no dark mode.

Components use roles, never primitives. Colors go in `sx` as palette paths (`bgcolor:
'background.sunken'`), type as a `Typography` variant, spacing as MUI numbers. Everything else is
imported: `import { radius, shadow, motion, icon, space } from '@/lib/tokens'`.

## Colors

- **text.primary**: Names, amounts, titles, and the active nav link or person.
- **text.secondary**: Sub-lines, sentences, and icon buttons at rest.
- **text.tertiary**: Inactive nav links and people, eyebrows, counts, "carried" and YTD notes, Spent figures.
  - Avoid: On `background.control` or any `.light` tint. It drops below 4.5:1 there, use `text.secondary`.
- **text.disabled**: Disabled controls, faint row icons, zero dashes.
  - Avoid: Text people need to read. It's 2.56:1 on white, use `text.tertiary`.
- **background.default**: The page and the top nav.
- **background.paper**: Cards, the phone tab bar, chips, inline editors.
- **background.sunken**: Group bands and footers inside a card.
- **background.control**: Segmented and month tracks, progress track, count pills, neutral icon tile.
- **hover.row**: Hover on white rows and inline editors.
- **hover.control**: Hover on icon buttons, subtle buttons and sunken bands.
- **divider**: Card borders and row lines.
- **dividerStrong**: The line above the ledger total, and separator dots.
- **primary.main**: The main button, links, active toggles.
- **primary.dark**: Hover on the main button.
- **primary.light**: Filed chip, accent icon tile, edit ring.
  - Avoid: Numbered shades like `primary.50`. MUI resolves them to nothing, use `primary.light`.
- **primary.contrastText**: Text on a filled button or avatar.
- **error.main**: Over-budget amounts, delete, error messages.
- **error.dark**: Hover on a filled delete button.
- **error.light**: Tint behind `error.main`.
- **warning.main**: Nearly out of budget, above pace, needs assignment.
- **warning.light**: Tint behind `warning.main`.
- **success.main**, **success.light**: Success alerts.
- **chart.spent**: Progress and spent bars.
  - Avoid: Icons and controls. It marks data, not actions, use `primary.main`.
- **chart.remaining**: The left-to-spend bar.
- **chart.warning**: A bar at 85% of its limit.
- **chart.over**: A bar over its limit.
- **member.teal**, **member.amber**: Member avatars only, through `MemberAvatar`.
- **scrim**: Behind dialogs.

## Typography

Inter throughout. Amounts use tabular figures.

- **wordmark**: "Homebase" on login and join.
- **pageTitle**: One per page.
  - Avoid: Resizing it on one page. Page titles should match, use `title` if it needs to be smaller.
- **title**: Dialog titles, the balance line, panel totals.
- **panelTitle**: Card and settings section headers.
- **bodyStrong**: Row names and amounts.
- **paragraph**: Sentences: help text, empty states, dialog copy.
  - Avoid: Adding weight for row names and amounts. That style already exists, use `bodyStrong`.
- **body**: Short text in panels, chips, field errors.
- **label**: The sub-line under a row name.
- **note**: The smallest metadata.
- **overline**: Section and column labels.
- **statHero**: The main figure on Budget.
- **statXl**: A page's headline figure.
- **statLg**: Every other stat.

Avoid `Typography` with no variant. It falls back to MUI's 16px, name a style instead.

Avoid `<Typography color="text.secondary">`. MUI 9 ignores palette paths in that prop and the text
renders black, use `sx={{ color: 'text.secondary' }}`.

## Layout

`AppShell` caps every page at 1080px, so pages don't set their own width. Briefing keeps a narrower
column, aligned to the left edge.

Navigation is the top nav, and a tab bar below 900px. Only Briefing shows a number there, because it
is the one page that waits for an answer.

Every page starts with `PageHeader`, except Briefing, whose headline is a sentence. It holds the month
or title, `PersonSwitch` when the page can show one person, and at most one filled button. Everything
else goes in its menu.

Page headings drop from `pageTitle` to `title` on phones, so the month fits beside the buttons.

Spacing is a multiple of 8px, written as the MUI number (`px: 2.5` is 20px). Rows, headers and
footers in a card share the same 20px side inset, so their edges line up.

- **space.dialogInset**: Side padding inside a dialog.
- **space.trackInset**: Between a control track and the thumb inside it.

## Elevation & Depth

- **shadow.raised**: Cards, and the raised thumb in a control track.
- **shadow.overlay**: Dialogs.
- **shadow.focusRing**: Around an inline editor while editing.

## Shapes

- **radius.inner**: Icon buttons, segments, inline editors.
- **radius.control**: Buttons, and the tracks of segmented and month controls.
- **radius.field**: Text fields, alerts, menus. This is MUI's default shape.
- **radius.card**: Cards.
- **radius.dialog**: Dialogs.
- **radius.pill**: Avatars, chips, dots, progress bars.

## Motion

- **motion.fast**: Hover, fades, chevrons, segment changes.
- **motion.slow**: Progress bar width.

## Components

Reusable components live in `src/components`, including `src/components/ui`. Each one has a
`<Name>.meta.ts` next to it saying when not to use it, what it replaces, and which `sx` keys a caller
may pass. Read it before using the component, and look here before building a new one. Import from
`@/components/ui`, or directly for `MemberAvatar`, `MonthStepper` and `LinkBankDialog`.

`Row` and `Stack` are layout primitives and take any `sx`. The rest take layout only (margin, width,
flex): their padding, color and type are theirs to set.

## Iconography

- **icon.sm**: Inside chips and small buttons.
- **icon.md**: Row actions and chevrons.
- **icon.lg**: Panel, toolbar and dialog actions.
- **icon.xl**: MUI's `fontSize="small"`.

## Deprecated names

`h4`, `h5`, `h6`, `subtitle2`, `body2` and `caption` still work and render as the style they map to
in the front matter. `brand.*` and `grey.*` still work and expose the primitives. Don't use any of
them in new code.
