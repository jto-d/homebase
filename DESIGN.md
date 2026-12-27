---
version: alpha
name: Homebase
description: Shared budgeting for two people. Dense ledgers on one glass sheet over a color gradient, black and grey with graphs and main buttons in the shades of that gradient, light mode only.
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
      500: "#4D4D4D"
      600: "#424242"
      700: "#484848"
      800: "#3D3D3D"
      850: "#2E2E2E"
      900: "#262626"
      925: "#1F1F1F"
      950: "#141414"
    red:
      50: "#FDECEC"
      500: "#EF4444"
      600: "#9B0F18"
      800: "#6E0F16"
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
    sheet: "rgba(255,255,255,0.7)"
    bar: "rgba(255,255,255,0.92)"
    glass: "rgba(255,255,255,0.55)"
    sunken: "rgba(255,255,255,0.45)"
    control: "rgba(0,0,0,0.05)"
    skeleton: "rgba(0,0,0,0.08)"
  hover:
    row: "rgba(0,0,0,0.025)"
    control: "rgba(0,0,0,0.06)"
    pressed: "rgba(0,0,0,0.1)"
  divider: "rgba(0,0,0,0.1)"
  outline: "rgba(0,0,0,0.24)"
  button:
    fill: "var(--shade-strong, {shades.dusk.strong})"
    hover: "color-mix(in oklab, var(--shade-strong, {shades.dusk.strong}), black 18%)"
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
    spent: "var(--shade-strong, {shades.dusk.strong})"
    second: "var(--shade-soft, {shades.dusk.soft})"
    third: "var(--shade-faint, {shades.dusk.faint})"
    warning: "{colors.primitive.grey.700}"
    over: "{colors.primitive.red.500}"
  member:
    teal: "var(--shade-strong, {shades.dusk.strong})"
    amber: "var(--shade-soft, {shades.dusk.soft})"
  memberText:
    teal: "{colors.primitive.white}"
    amber: "{colors.primitive.grey.950}"
  sidebar:
    text: "{colors.primitive.grey.800}"
    active: "rgba(255,255,255,0.62)"
    hover: "rgba(255,255,255,0.34)"
    floating: "rgba(255,255,255,0.86)"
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
  sheet: "inset 0 1px 0 rgba(255,255,255,.9), 0 0 0 1px rgba(255,255,255,.55), 0 1px 3px rgba(0,0,0,.08), 0 12px 32px -16px rgba(0,0,0,.2)"
  raised: "0 0 0 1px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.06)"
  floating: "0 0 0 1px rgba(0,0,0,.08), 0 18px 40px -12px rgba(0,0,0,.25)"
  overlay: "0 18px 40px -12px rgba(16,24,32,.16)"
  focusRing: "0 0 0 2px {colors.primary.light}"
gradients:
  dusk: "linear-gradient(180deg, #FCFBFE00 10%, #FCFBFE4D 42%, #FCFBFEA6 60%, #FCFBFEE6 80%, #FCFBFE 100%), radial-gradient(60% 45% at 35% 55%, #FDDCE4B3 0%, #FDDCE400 100%), linear-gradient(90deg, #D7C8FA 0%, #D8CAF9 15%, #E2D0F2 30%, #F5D0E5 45%, #F3CFE6 60%, #D7CFF5 80%, #C7D1FD 100%)"
  lagoon: "linear-gradient(180deg, #F9FDFE00 10%, #F9FDFE4D 42%, #F9FDFEA6 60%, #F9FDFEE6 80%, #F9FDFE 100%), radial-gradient(60% 45% at 40% 50%, #CFF6F5B3 0%, #CFF6F500 100%), linear-gradient(90deg, #A6E2F3 0%, #A2E0F2 15%, #ADE5F4 30%, #BBEDF4 45%, #BAEEF3 60%, #B6E3F9 80%, #B5DDFE 100%)"
  dawn: "linear-gradient(180deg, #FEFBF900 10%, #FEFBF94D 42%, #FEFBF9A6 60%, #FEFBF9E6 80%, #FEFBF9 100%), radial-gradient(60% 45% at 35% 52%, #FFE9CDB3 0%, #FFE9CD00 100%), linear-gradient(90deg, #FECAAC 0%, #FECBAF 15%, #FFCFBD 30%, #FFCFCE 45%, #FFD2CA 60%, #FDDABC 80%, #FADFB5 100%)"
  meadow: "linear-gradient(180deg, #FAFDFA00 10%, #FAFDFA4D 42%, #FAFDFAA6 60%, #FAFDFAE6 80%, #FAFDFA 100%), radial-gradient(60% 45% at 40% 52%, #EDF5D0B3 0%, #EDF5D000 100%), linear-gradient(90deg, #B6E7C2 0%, #B7E8C0 15%, #C3EBC3 30%, #D8EEBF 45%, #D3EEC5 60%, #BEEAD1 80%, #B5E9D7 100%)"
  silver: "linear-gradient(180deg, #FAFAFB00 10%, #FAFAFB4D 42%, #FAFAFBA6 60%, #FAFAFBE6 80%, #FAFAFB 100%), radial-gradient(60% 45% at 35% 52%, #EAEBECB3 0%, #EAEBEC00 100%), linear-gradient(90deg, #CBCCCF 0%, #CCCED0 15%, #D2D3D6 30%, #DBDCDE 45%, #DADBDD 60%, #D1D2D5 80%, #CCCED1 100%)"
  cobalt: "linear-gradient(180deg, #FAFBFE00 10%, #FAFBFE4D 42%, #FAFBFEA6 60%, #FAFBFEE6 80%, #FAFBFE 100%), radial-gradient(60% 45% at 35% 52%, #D4ECFDB3 0%, #D4ECFD00 100%), linear-gradient(90deg, #ACCAFE 0%, #AECBFF 15%, #B3D2FF 30%, #B9DCFE 45%, #B8D9FF 60%, #B7CDFF 80%, #B7C7FF 100%)"
  rose: "linear-gradient(180deg, #FEFBFB00 10%, #FEFBFB4D 42%, #FEFBFBA6 60%, #FEFBFBE6 80%, #FEFBFB 100%), radial-gradient(60% 45% at 35% 52%, #FFE5DCB3 0%, #FFE5DC00 100%), linear-gradient(90deg, #FEBDCD 0%, #FFBECD 15%, #FFC6CE 30%, #FFD1CB 45%, #FFCDCD 60%, #FCC5D4 80%, #F8C1DA 100%)"
# One set for each gradient. `Backdrop` puts the current one in `--shade-*`, and components read them as chart and member roles.
shades:
  dusk: { strong: "#724DCE", soft: "#AFA2EB", faint: "#D7D2F7" }
  lagoon: { strong: "#007384", soft: "#85B8C2", faint: "#C4DDE2" }
  dawn: { strong: "#8D4302", soft: "#D0A388", faint: "#EAD2C4" }
  meadow: { strong: "#095C34", soft: "#93B99F", faint: "#CADDD0" }
  silver: { strong: "#4A4D54", soft: "#ACAEB2", faint: "#D6D7DA" }
  cobalt: { strong: "#2564E0", soft: "#88AEF4", faint: "#C4D8FC" }
  rose: { strong: "#AD1B6C", soft: "#E292B4", faint: "#F4CADA" }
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

Homebase is a budgeting app for two people. Screens are dense, desktop-first ledgers: one glass
sheet beside a sidebar, thin dividers, small type, tabular figures. Text, icons and white buttons on the sheet are black or grey.
Graphs, avatars and the main button take their color from the gradient behind the sheet, which also shows softly through it. Red is kept for money over budget, errors and delete.
There is no dark mode.

Components use roles, never primitives. Colors go in `sx` as palette paths (`bgcolor:
'background.sunken'`), type as a `Typography` variant, spacing as MUI numbers. Everything else is
imported: `import { radius, shadow, motion, icon, space } from '@/lib/tokens'`.

## Colors

- **text.primary**: Names, amounts, titles, links, and the active nav link or person.
- **text.secondary**: Sub-lines, sentences, and icon buttons at rest.
- **text.tertiary**: Inactive tabs, counts, zero amounts.
  - Avoid: On the bare gradient. Use `sidebar.text` there.
- **text.disabled**: Disabled controls, faint row icons, unused rings, guide lines on graphs such as what was planned, and what is over under "Over and under" while the month isn't.
  - Avoid: Text people need to read. It's 2.5:1 on white, use `text.tertiary`.
- **background.default**: Behind everything, before the gradient.
- **background.paper**: What must be solid: dialogs, menus, toasts, the thumb in a control track, inline editors.
- **background.sheet**: The sheet. The gradient shows through it.
- **background.bar**: The page bar and bands once rows scroll under them, and the phone tab bar. Always with `glassBlur`.
  - Avoid: Making it clearer. Text under it starts to show through.
- **background.glass**: Cards and white buttons.
- **background.sunken**: `Band`, and footers inside a card.
- **background.control**: Group rows on Budget, segmented and month tracks, count pills, neutral icon tile.
- **background.skeleton**: The grey shapes of a page that is loading, through `Bone`.
- **hover.row**: Hover on white rows and inline editors.
- **hover.control**: Hover on icon buttons, white buttons, subtle buttons and sunken bands. Also a selected row or person.
- **hover.pressed**: A white button while it's pressed.
- **divider**: Card borders and row lines. Like the hover colors it is see-through black, so it works on glass and on white.
- **outline**: The border of a white button and of the selected person.
- **button.fill**: The main button, and the button in a toast.
  - Avoid: Renaming it to `main`. MUI would take it for one of its own colors and fail on the CSS variable.
- **button.hover**: The same button under the pointer or pressed.
- **primary.main**: Focus outlines, the edges of an inline editor, and the wordmark on login.
- **primary.dark**: Only there because MUI needs it. Hover on the main button is `button.hover`.
- **primary.light**: Accent icon tile, edit ring.
  - Avoid: Numbered shades like `primary.50`. MUI resolves them to nothing, use `primary.light`.
- **primary.contrastText**: Text on a filled button or avatar.
- **error.main**: Amounts when the whole month is over budget, delete, error messages.
- **error.dark**: Hover on a filled delete button.
- **error.light**: Tint behind `error.main`.
- **warning.main**: Warning alerts.
- **warning.light**: Tint behind `warning.main`.
- **success.main**, **success.light**: Success alerts.
- **chart.spent**: Budget rings, the bars under "Over and under", the spending graph, the pictures on Briefing.
  - Avoid: Icons and controls. It marks data, not actions, use `button.fill` or `text.primary`.
- **chart.second**: What `chart.spent` is compared with: the other person's share, the usual amount, the other days.
  - Avoid: On its own, or without a number beside it. It's about 2.2:1 on white.
- **chart.third**: The third part of a bar.
- **chart.warning**: The dot on a notice that needs attention.
- **chart.over**: Rings and bars over budget, when the whole month is over.
- **member.teal**, **member.amber**: Member avatars only, through `MemberAvatar`. The names are what the database
  stores. The first is the strong shade and the second the soft one, the same as each person's part of a bar.
- **memberText.teal**, **memberText.amber**: The initial on each avatar.
- **sidebar.text**: Sidebar links and icons.
- **sidebar.active**, **sidebar.hover**: Sidebar rows over the gradient.
- **sidebar.floating**, **sidebar.floatingActive**: The sidebar and its rows when it opens over the page.
- **scrim**: Behind dialogs.

### Shades

Each gradient has three shades of one color: strong, soft and faint. Use them through `chart.*`, `member.*` and `button.*`, never directly.

- A strong shade has white text on it, so it stays at 4.5:1 or better on white.
- It must not look like `chart.over`, also to people who can't tell red from green. That's why Dawn, Meadow and Rose are darker than their gradients suggest.
- Silver's shades are grey.

### Gradients

`Backdrop` paints one gradient behind the whole window. Only the swatches that pick it, `ColorSwitch`, show one anywhere else. It stays still, so the sheet and cards
need no blur; only what rows scroll under does. Text on it is `sidebar.text`
or `text.primary`. Each person picks theirs under Settings, and each device remembers its own.

- **gradient.dusk**: Violet to pink. What everyone starts with.
- **gradient.lagoon**: Light blue to pale aqua.
- **gradient.dawn**: Peach to soft gold.
- **gradient.meadow**: Green to pale mint.
- **gradient.silver**: Grey, for no color at all.
- **gradient.cobalt**: Clear blue.
- **gradient.rose**: Pink to soft coral.

All of them go white toward the bottom. A new one needs its own shades, and keeps `sidebar.text` at 4.5:1 or better where it is darkest. With high contrast or reduced transparency on, the gradient is replaced by plain grey
and the sheet is solid white.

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
it opens over the page instead of beside it, because names on Budget and Subscriptions would be cut off. A click outside then only closes it. Below 900px a
tab bar replaces it. Only Briefing shows a number there, because it is the one page that waits for an answer.

Every page starts with `PageHeader`, a 44px bar that stays on top. It holds the page name and month, `PersonSwitch` when
the page can show one person, and at most one filled button. Everything else goes in its menu.

Below the bar, a page is built from one of two shared parts in `src/app/(app)`:

- **PanelLayout** for lists: rows run edge to edge with no card around them, and a 340px panel on the right shows a summary
  or the details of the open row. On phones the panel is left out, or goes `above` the list. Budget then keeps only its summary above, and puts
  Income and Plan below the list.
- **PageColumn** for reading: a centered column for Briefing and Settings. Only here do blocks go in a `SurfaceCard`.

On Briefing, each update and group has a picture beside its text, 236px wide, or below it on phones. Only the month gets a
full-width chart. A picture shows one comparison: `chart.spent` for what matters, `chart.second` and `chart.third` for the rest. It doesn't move
or need a legend, and numbers sit next to what they measure. Leave it out when there is nothing to compare.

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
- **radius.control**: Buttons.
- **radius.field**: Text fields, alerts, menus, and the tracks of segmented and month controls, whose thumb is `radius.inner`. This is MUI's default shape.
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

- A page that is loading shows its real page bar over a `PageSkeleton`: grey shapes where its rows, panel and charts
  will be, at the same heights. Another month or person dims what is there with `LoadingArea` instead.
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

- **contained**: The filled button in the strong shade of the gradient, for the main action on a page or in a dialog.
- **outlined**: The white button, for every other action that needs to be seen. White with dark text and a
  gray border, so a row of them never competes with the filled one.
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
