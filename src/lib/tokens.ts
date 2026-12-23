// Generated from DESIGN.md by scripts/ds-theme.ts. Do not edit: change DESIGN.md and run `pnpm ds:theme`.

/** Color roles, as MUI palette paths. `grey` is only here for MUI's own components. */
export const palette = {
  "text": {
    "primary": "#09090B",
    "secondary": "#52525B",
    "tertiary": "#71717A",
    "disabled": "#A1A1AA"
  },
  "background": {
    "default": "#FAFAFA",
    "paper": "#FFFFFF",
    "sunken": "#FAFAFA",
    "control": "#F4F4F5"
  },
  "hover": {
    "row": "#FAFAFA",
    "control": "#F4F4F5"
  },
  "divider": "#E4E4E7",
  "dividerStrong": "#D4D4D8",
  "primary": {
    "main": "#0B6360",
    "dark": "#094F4D",
    "light": "#E9F6F6",
    "contrastText": "#FFFFFF"
  },
  "error": {
    "main": "#D03036",
    "dark": "#912125",
    "light": "#FDECEC"
  },
  "warning": {
    "main": "#A6630A",
    "light": "#FFF8EB"
  },
  "success": {
    "main": "#0D7A78",
    "light": "#E9F6F6"
  },
  "chart": {
    "spent": "#0D7A78",
    "remaining": "#97D8D7",
    "warning": "#F59E0B",
    "over": "#EF4444"
  },
  "member": {
    "teal": "#119290",
    "amber": "#B45309"
  },
  "scrim": "rgba(16,24,32,0.42)",
  "grey": {
    "50": "#FAFAFA",
    "100": "#F4F4F5",
    "200": "#E4E4E7",
    "300": "#D4D4D8",
    "400": "#A1A1AA",
    "500": "#71717A",
    "600": "#52525B",
    "700": "#3F3F46",
    "800": "#27272A",
    "900": "#18181B",
    "950": "#09090B"
  }
} as const

/** Type styles, as Typography variants. */
export const typography = {
  "wordmark": {
    "fontSize": "34px",
    "fontWeight": 700,
    "lineHeight": 1.235,
    "letterSpacing": "-0.02em"
  },
  "pageTitle": {
    "fontSize": "24px",
    "fontWeight": 700,
    "lineHeight": 1.334,
    "letterSpacing": "-0.015em"
  },
  "title": {
    "fontSize": "20px",
    "fontWeight": 600,
    "lineHeight": 1.5,
    "letterSpacing": "-0.015em"
  },
  "panelTitle": {
    "fontSize": "15px",
    "fontWeight": 600,
    "lineHeight": 1.25,
    "letterSpacing": "-0.01em"
  },
  "bodyStrong": {
    "fontSize": "14px",
    "fontWeight": 600,
    "lineHeight": 1.4,
    "letterSpacing": "-0.005em"
  },
  "paragraph": {
    "fontSize": "14px",
    "fontWeight": 400,
    "lineHeight": 1.43,
    "letterSpacing": "0.01071em"
  },
  "body": {
    "fontSize": "13px",
    "fontWeight": 500,
    "lineHeight": 1.45
  },
  "label": {
    "fontSize": "12px",
    "fontWeight": 500,
    "lineHeight": 1.4
  },
  "note": {
    "fontSize": "11px",
    "fontWeight": 500,
    "lineHeight": 1.4
  },
  "overline": {
    "fontSize": "11px",
    "fontWeight": 600,
    "lineHeight": 1.4,
    "letterSpacing": "0.06em",
    "textTransform": "uppercase"
  },
  "statHero": {
    "fontSize": "40px",
    "fontWeight": 700,
    "lineHeight": 1.05,
    "letterSpacing": "-0.02em",
    "fontVariantNumeric": "tabular-nums"
  },
  "statXl": {
    "fontSize": "28px",
    "fontWeight": 600,
    "lineHeight": 1,
    "letterSpacing": "-0.02em",
    "fontVariantNumeric": "tabular-nums"
  },
  "statLg": {
    "fontSize": "22px",
    "fontWeight": 700,
    "lineHeight": 1.05,
    "letterSpacing": "-0.02em",
    "fontVariantNumeric": "tabular-nums"
  }
} as const

/** @deprecated Old variant names, rendering as the style that replaced them. */
export const typographyAliases = {
  "h4": {
    "fontSize": "34px",
    "fontWeight": 700,
    "lineHeight": 1.235,
    "letterSpacing": "-0.02em"
  },
  "h5": {
    "fontSize": "24px",
    "fontWeight": 700,
    "lineHeight": 1.334,
    "letterSpacing": "-0.015em"
  },
  "h6": {
    "fontSize": "20px",
    "fontWeight": 600,
    "lineHeight": 1.5,
    "letterSpacing": "-0.015em"
  },
  "subtitle2": {
    "fontSize": "15px",
    "fontWeight": 600,
    "lineHeight": 1.25,
    "letterSpacing": "-0.01em"
  },
  "body2": {
    "fontSize": "14px",
    "fontWeight": 400,
    "lineHeight": 1.43,
    "letterSpacing": "0.01071em"
  },
  "caption": {
    "fontSize": "12px",
    "fontWeight": 500,
    "lineHeight": 1.4
  }
} as const

/** Strings, because `sx` multiplies a bare borderRadius number. */
export const radius = {
  "inner": "7px",
  "control": "8px",
  "field": "11px",
  "card": "14px",
  "dialog": "20px",
  "pill": "999px"
} as const

/** Spacing with a name. Everything else is a plain MUI spacing number. */
export const space = {
  "dialogInset": "22px",
  "trackInset": "3px"
} as const

export const shadow = {
  "raised": "0 1px 2px rgba(16,24,32,.04), 0 1px 3px rgba(16,24,32,.06)",
  "overlay": "0 18px 40px -12px rgba(16,24,32,.16)",
  "focusRing": "0 0 0 2px #E9F6F6"
} as const

/** Duration and easing, to follow a property name in `transition`. */
export const motion = {
  "fast": "180ms ease",
  "slow": "300ms ease"
} as const

/** Icon `fontSize`, in px. */
export const icon = {
  "sm": 14,
  "md": 16,
  "lg": 18,
  "xl": 20
} as const

/** @deprecated Raw scales, for code that predates the roles. Use a role instead. */
export const brand = {
  "white": "#FFFFFF",
  "zinc": {
    "50": "#FAFAFA",
    "100": "#F4F4F5",
    "200": "#E4E4E7",
    "300": "#D4D4D8",
    "400": "#A1A1AA",
    "500": "#71717A",
    "600": "#52525B",
    "700": "#3F3F46",
    "800": "#27272A",
    "900": "#18181B",
    "950": "#09090B"
  },
  "teal": {
    "50": "#E9F6F6",
    "200": "#97D8D7",
    "500": "#119290",
    "600": "#0D7A78",
    "700": "#0B6360",
    "800": "#094F4D"
  },
  "amber": {
    "700": "#A6630A",
    "800": "#B45309"
  },
  "gold": {
    "50": "#FFF8EB",
    "500": "#F59E0B"
  },
  "red": {
    "50": "#FDECEC",
    "500": "#EF4444",
    "600": "#D03036",
    "800": "#912125"
  },
  "ink": "rgba(16,24,32,0.42)",
  "accentSoft": "#E9F6F6",
  "shadow": {
    "sm": "0 1px 2px rgba(16,24,32,.04), 0 1px 3px rgba(16,24,32,.06)",
    "lg": "0 18px 40px -12px rgba(16,24,32,.16)"
  }
} as const
