---
version: alpha
name: Homebase
description: Shared budgeting for two people. Dense ledgers on one white sheet, black and grey with a color gradient around it, light mode only.
omitted:
  - section: components
    reason: Each component documents itself in a .meta.ts file next to its source.

colors:
  # Raw scales. Components never use these; they use the roles below.
  primitive:
    white: "#FFFFFF"
    grey:
      50: "#F9F9F9"
      75: "#F8F8F8"
      100: "#F2F2F2"
      150: "#F0F0F0"
      200: "#E6E6E6"
      300: "#D4D4D4"
      400: "#A4A4A4"
      500: "#696969"
      600: "#525252"
      700: "#484848"
      800: "#3D3D3D"
      850: "#2E2E2E"
      900: "#262626"
      925: "#1F1F1F"
      950: "#141414"
    red:
      50: "#FDECEC"
      500: "#EF4444"
      600: "#D03036"
      800: "#912125"
    ink: "rgba(16,24,32,0.42)"

  # Roles. These names are MUI palette paths: `color: 'text.tertiary'`.
  text:
    primary: "{colors.primitive.grey.950}"
    secondary: "{colors.primitive.grey.600}"
    tertiary: "{colors.primitive.grey.500}"
    disabled: "{colors.primitive.grey.400}"
  background:
    default: "{colors.primitive.white}"
    paper: "{colors.primitive.white}"
    sunken: "{colors.primitive.grey.75}"
    control: "{colors.primitive.grey.100}"
  hover:
    row: "{colors.primitive.grey.50}"
    control: "{colors.primitive.grey.150}"
    pressed: "{colors.primitive.grey.200}"
  divider: "{colors.primitive.grey.200}"
  outline: "{colors.primitive.grey.300}"
  primary:
    main: "{colors.primitive.grey.925}"
    dark: "{colors.primitive.grey.800}"
    light: "{colors.primitive.grey.200}"
    contrastText: "{colors.primitive.white}"
  error:
    main: "{colors.primitive.red.600}"
    dark: "{colors.primitive.red.800}"
    light: "{colors.primitive.red.50}"
  warning:
    main: "{colors.primitive.grey.700}"
    light: "{colors.primitive.grey.150}"
  success:
    main: "{colors.primitive.grey.700}"
    light: "{colors.primitive.grey.150}"
  chart:
    spent: "{colors.primitive.grey.900}"
    warning: "{colors.primitive.grey.700}"
    over: "{colors.primitive.red.500}"
  member:
    teal: "{colors.primitive.grey.850}"
    amber: "{colors.primitive.grey.300}"
  memberText:
    teal: "{colors.primitive.white}"
    amber: "{colors.primitive.grey.950}"
  sidebar:
    text: "{colors.primitive.grey.800}"
    active: "rgba(255,255,255,0.62)"
    hover: "rgba(255,255,255,0.34)"
    floating: "rgba(255,255,255,0.88)"
    floatingActive: "rgba(0,0,0,0.07)"
  scrim: "{colors.primitive.ink}"

typography:
  wordmark: { fontSize: 34px, fontWeight: 700, lineHeight: 1.235, letterSpacing: -0.02em }
  headline: { fontSize: 22px, fontWeight: 600, lineHeight: 1.36, letterSpacing: -0.015em }
  pageTitle: { fontSize: 14px, fontWeight: 600, lineHeight: 1.4, letterSpacing: -0.005em }
  title: { fontSize: 20px, fontWeight: 600, lineHeight: 1.5, letterSpacing: -0.015em }
  panelTitle: { fontSize: 15px, fontWeight: 600, lineHeight: 1.25, letterSpacing: -0.01em }
  bodyStrong: { fontSize: 14px, fontWeight: 600, lineHeight: 1.4, letterSpacing: -0.005em }
  paragraph: { fontSize: 14px, fontWeight: 400, lineHeight: 1.43, letterSpacing: 0.01071em }
  body: { fontSize: 13px, fontWeight: 500, lineHeight: 1.45 }
  label: { fontSize: 12px, fontWeight: 500, lineHeight: 1.4 }
  note: { fontSize: 11px, fontWeight: 500, lineHeight: 1.4 }
  overline: { fontSize: 12px, fontWeight: 500, lineHeight: 1.4, letterSpacing: 0em, textTransform: none }
  statXl: { fontSize: 28px, fontWeight: 600, lineHeight: 1, letterSpacing: -0.02em, fontVariantNumeric: tabular-nums }
  statLg: { fontSize: 22px, fontWeight: 700, lineHeight: 1.05, letterSpacing: -0.02em, fontVariantNumeric: tabular-nums }

rounded:
  inner: 7px
  control: 8px
  field: 11px
  card: 10px
  sheet: 14px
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
  fast: { duration: 150ms, timingFunction: ease }
  menu: { duration: 150ms, timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }
  enter: { duration: 200ms, timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }
  exit: { duration: 120ms, timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }
  sheet: { duration: 300ms, timingFunction: "cubic-bezier(0.32, 0.72, 0, 1)" }

# Not in the DESIGN.md spec's schema; read by scripts/ds-theme.ts.
shadows:
  sheet: "0 0 0 1px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.05), 0 12px 32px -16px rgba(0,0,0,.16)"
  raised: "0 0 0 1px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.06)"
  floating: "0 0 0 1px rgba(0,0,0,.08), 0 18px 40px -12px rgba(0,0,0,.25)"
  overlay: "0 18px 40px -12px rgba(16,24,32,.16)"
  focusRing: "0 0 0 2px {colors.primary.light}"
gradients:
  dusk: "radial-gradient(55% 70% at 100% 0%, #CFD6FC 0%, #CFD6FC00 100%), linear-gradient(180deg, #DCCFFB 0%, #DFD3FA 20%, #E9DDF5 40%, #F1E5F2 50%, #F8EEF3 60%, #FCF8F9 80%, #FBFBFE 100%)"
  lagoon: "radial-gradient(55% 70% at 100% 0%, #BEE2FD 0%, #BEE2FD00 100%), linear-gradient(180deg, #ACE3F3 0%, #B3E6F5 20%, #C6EDF7 40%, #D5F2F9 50%, #E4F7FC 60%, #F5FCFD 80%, #F9FCFD 100%)"
icons:
  sm: 14px
  md: 16px
  lg: 18px
  xl: 20px

# Old names that still resolve, and the token each one now points at.
deprecated:
  typography:
    h4: wordmark
    h5: headline
    h6: title
    subtitle2: panelTitle
    body2: paragraph
    caption: label
---

# Homebase design system

The front matter above is the source of truth. `src/lib/tokens.ts` is generated from it: edit this
file, then run `pnpm ds:theme`. Never edit `tokens.ts` by hand.

## Overview

Homebase is a budgeting app for two people. Screens are dense, desktop-first ledgers: one white
sheet beside a sidebar, thin dividers, small type, tabular figures. Everything on the sheet is black or grey.
Red is kept for money over budget, errors and delete. The one other color is the gradient around the sheet.
There is no dark mode.

Components use roles, never primitives. Colors go in `sx` as palette paths (`bgcolor:
'background.sunken'`), type as a `Typography` variant, spacing as MUI numbers. Everything else is
imported: `import { radius, shadow, motion, icon, space } from '@/lib/tokens'`.

## Colors

- **text.primary**: Names, amounts, titles, links, and the active nav link or person.
- **text.secondary**: Sub-lines, sentences, and icon buttons at rest.
- **text.tertiary**: Inactive tabs, counts, zero amounts.
  - Avoid: On the gradient. Use `sidebar.text` there.
- **text.disabled**: Disabled controls, faint row icons, unused rings and planned lines on graphs.
  - Avoid: Text people need to read. It's 2.5:1 on white, use `text.tertiary`.
- **background.default**: Behind everything, before the gradient.
- **background.paper**: The sheet, the page bar, cards, the phone tab bar, inline editors.
- **background.sunken**: `Band`, and footers inside a card.
- **background.control**: Group rows on Budget, segmented and month tracks, count pills, neutral icon tile.
- **hover.row**: Hover on white rows and inline editors.
- **hover.control**: Hover on icon buttons, white buttons, subtle buttons and sunken bands. Also a selected row or person.
- **hover.pressed**: A white button while it's pressed.
- **divider**: Card borders and row lines.
- **outline**: The border of a white button and of the selected person.
- **primary.main**: The main button and focus outlines.
- **primary.dark**: Hover on the main button.
- **primary.light**: Accent icon tile, edit ring.
  - Avoid: Numbered shades like `primary.50`. MUI resolves them to nothing, use `primary.light`.
- **primary.contrastText**: Text on a filled button or avatar.
- **error.main**: Amounts when the whole month is over budget, delete, error messages.
- **error.dark**: Hover on a filled delete button.
- **error.light**: Tint behind `error.main`.
- **warning.main**: Warning alerts.
- **warning.light**: Tint behind `warning.main`.
- **success.main**, **success.light**: Success alerts.
- **chart.spent**: Budget rings, the bars under "Over and under", the spending graph.
  - Avoid: Icons and controls. It marks data, not actions, use `primary.main`.
- **chart.warning**: The dot on a notice that needs attention.
- **chart.over**: Rings and bars over budget, when the whole month is over.
- **member.teal**, **member.amber**: Member avatars only, through `MemberAvatar`. The names are what the database
  stores. The first is dark grey and the second light grey.
- **memberText.teal**, **memberText.amber**: The initial on each avatar.
- **sidebar.text**: Sidebar links and icons.
- **sidebar.active**, **sidebar.hover**: Sidebar rows over the gradient.
- **sidebar.floating**, **sidebar.floatingActive**: The sidebar and its rows when it opens over the page.
- **scrim**: Behind dialogs.

### Gradients

`Backdrop` paints one gradient behind the whole window, and nothing else uses one. Text on it is `sidebar.text`
or `text.primary`. Each person picks theirs under Settings, and each device remembers its own.

- **gradient.dusk**: Violet to pink. What everyone starts with.
- **gradient.lagoon**: Light blue to pale aqua.

Both go white toward the bottom. With high contrast on, the gradient is replaced by plain grey.

## Typography

Inter throughout. Amounts use tabular figures.

- **wordmark**: "Homebase" on login and join.
- **headline**: The sentence on top of Briefing, and pages outside the app such as "not found".
- **pageTitle**: The name or month in the page bar. One per page.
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
- **statXl**: A page's headline figure.
- **statLg**: Every other stat.

Avoid `Typography` with no variant. It falls back to MUI's 16px, name a style instead.

Avoid `<Typography color="text.secondary">`. MUI 9 ignores palette paths in that prop and the text
renders black, use `sx={{ color: 'text.secondary' }}`.

## Layout

`AppShell` draws the gradient, the sidebar and the sheet. The sheet is what scrolls, except below 900px, where the
page does. So anything sticky inside a page sits at `top: 'var(--page-bar)'`, which is 0 on phones.

The sidebar holds every page. It can be hidden with its button or `[`, and each device remembers that. Below 1160px
it opens over the page instead of beside it, because names on Budget and Subscriptions would be cut off. Below 900px a
tab bar replaces it. Only Briefing shows a number there, because it is the one page that waits for an answer.

Every page starts with `PageHeader`, a 44px bar that stays on top. It holds the page name and month, `PersonSwitch` when
the page can show one person, and at most one filled button. Everything else goes in its menu.

Below the bar, a page is built from one of two shared parts in `src/app/(app)`:

- **PanelLayout** for lists: rows run edge to edge with no card around them, and a 340px panel on the right shows a summary
  or the details of the open row. On phones the panel is left out, or goes `above` the list.
- **PageColumn** for reading: a centered column for Briefing and Settings. Only here do blocks go in a `SurfaceCard`.

Groups in a long list start with a `Band`. A page with nothing to show uses `EmptyState`.

Spacing is a multiple of 8px, written as the MUI number (`px: 2.5` is 20px). Rows, headers and
footers share the same 20px side inset, so their edges line up.

- **space.dialogInset**: Side padding inside a dialog.
- **space.trackInset**: Between a control track and the thumb inside it.

## Elevation & Depth

- **shadow.sheet**: The sheet.
- **shadow.raised**: The active sidebar row, and the raised thumb in a control track. Cards have a border and no shadow.
- **shadow.floating**: The sidebar when it opens over the page.
- **shadow.overlay**: Dialogs and menus.
- **shadow.focusRing**: Around an inline editor while editing.

## Shapes

- **radius.inner**: Icon buttons, segments, inline editors.
- **radius.control**: Buttons, and the tracks of segmented and month controls.
- **radius.field**: Text fields, alerts, menus. This is MUI's default shape.
- **radius.card**: Cards, and the sheet.
- **radius.sheet**: The top corners of the sheet on phones.
- **radius.dialog**: Dialogs.
- **radius.pill**: Avatars, chips, dots.

## Motion

Motion shows what an action did. This is a tool for every day, so it's short, and most things stay still.

- **motion.fast**: Hover and press, color, fades, segment changes.
- **motion.menu**: Menus and selects opening, from the corner they hang on.
- **motion.enter**: Dialogs opening, expanders, and items leaving or returning to a list.
- **motion.exit**: Menus, dialogs and expanders closing. Closing is always quicker than opening.
- **motion.sheet**: The bottom sheet on phones.

The theme applies these to every menu, dialog, sheet, collapse and button. Don't set a duration on one.

- Buttons shrink to 97% while pressed. Full-width rows change background instead, and nav links change color.
- Expanders use `Collapse` with `Chevron`, which points right when closed and down when open.
- An item that leaves a list goes through `ExitList` on click, not when the server answers. The ledger on
  Transactions is the exception: its rows leave at once.
- What is closing keeps its content until it's gone. Hold it with `useHeld` and clear it in `onExited`.
- Put hover styles under `HOVER`, or they stick after a tap.
- With reduced motion, fades stay and movement goes.

These stay still: changing page, month or person, numbers and charts, arrow keys, search results, row selection,
and opening an inline editor.

Feedback follows the same rules everywhere:

- A button that waits for the server uses `loading`. An edit that shows at once doesn't.
- A dialog shows its own error. Everything else uses `showError`, never an alert that pushes the page down.
- What can be undone happens at once, with `showDone`. What can't asks first.

## Components

Reusable components live in `src/components`, including `src/components/ui`. Each one has a
`<Name>.meta.ts` next to it saying when not to use it, what it replaces, and which `sx` keys a caller
may pass. Read it before using the component, and look here before building a new one. Import from
`@/components/ui`, or directly for `Backdrop`, `MemberAvatar`, `MonthStepper` and `LinkBankDialog`.

`Row` and `Stack` are layout primitives and take any `sx`. The rest take layout only (margin, width,
flex): their padding, color and type are theirs to set.

### Buttons

The theme styles all of these. Don't set a button's color, height, corners or text weight on one.

- **contained**: The black button, for the main action on a page or in a dialog.
- **outlined**: The white button, for every other action that needs to be seen. White with dark text and a
  gray border, so a row of them never competes with the black one.
- **subtle**: Cancel, "Show all" and other actions that can wait.
- Small buttons are 28px high and the rest 32px. The page bar uses small ones. On touch screens all are at least 44px.
- A button keeps its color while `loading`. Gray means it can't be used.

## Iconography

- **icon.sm**: Inside chips and small buttons.
- **icon.md**: Row actions and chevrons.
- **icon.lg**: Panel, toolbar and dialog actions.
- **icon.xl**: MUI's `fontSize="small"`.

## Deprecated names

`h4`, `h5`, `h6`, `subtitle2`, `body2` and `caption` still work and render as the style they map to
in the front matter. `brand.*` and `grey.*` still work and expose the primitives. Don't use any of
them in new code.
