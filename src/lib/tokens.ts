export const palette = {
  "text": {
    "primary": "#141414",
    "secondary": "#424242",
    "tertiary": "#4D4D4D",
    "disabled": "#A4A4A4"
  },
  "background": {
    "default": "#FFFFFF",
    "paper": "#FFFFFF",
    "sheet": "rgba(255,255,255,0.7)",
    "bar": "rgba(255,255,255,0.92)",
    "glass": "rgba(255,255,255,0.55)",
    "sunken": "rgba(255,255,255,0.45)",
    "control": "rgba(0,0,0,0.05)"
  },
  "hover": {
    "row": "rgba(0,0,0,0.025)",
    "control": "rgba(0,0,0,0.06)",
    "pressed": "rgba(0,0,0,0.1)"
  },
  "divider": "rgba(0,0,0,0.1)",
  "outline": "rgba(0,0,0,0.24)",
  "primary": {
    "main": "#1F1F1F",
    "dark": "#3D3D3D",
    "light": "#E6E6E6",
    "contrastText": "#FFFFFF"
  },
  "error": {
    "main": "#9B0F18",
    "dark": "#6E0F16",
    "light": "#FDECEC"
  },
  "warning": {
    "main": "#484848",
    "light": "#F0F0F0"
  },
  "success": {
    "main": "#484848",
    "light": "#F0F0F0"
  },
  "chart": {
    "spent": "#262626",
    "warning": "#484848",
    "over": "#EF4444"
  },
  "member": {
    "teal": "#2E2E2E",
    "amber": "#D4D4D4"
  },
  "memberText": {
    "teal": "#FFFFFF",
    "amber": "#141414"
  },
  "sidebar": {
    "text": "#3D3D3D",
    "active": "rgba(255,255,255,0.62)",
    "hover": "rgba(255,255,255,0.34)",
    "floating": "rgba(255,255,255,0.86)",
    "floatingActive": "rgba(0,0,0,0.07)"
  },
  "scrim": "rgba(16,24,32,0.42)",
  "grey": {
    "50": "#F9F9F9",
    "75": "#F8F8F8",
    "100": "#F2F2F2",
    "150": "#F0F0F0",
    "200": "#E6E6E6",
    "300": "#D4D4D4",
    "400": "#A4A4A4",
    "500": "#4D4D4D",
    "600": "#424242",
    "700": "#484848",
    "800": "#3D3D3D",
    "850": "#2E2E2E",
    "900": "#262626",
    "925": "#1F1F1F",
    "950": "#141414"
  }
} as const

export const typography = {
  "wordmark": {
    "fontSize": "34px",
    "fontWeight": 700,
    "lineHeight": 1.235,
    "letterSpacing": "-0.02em"
  },
  "headline": {
    "fontSize": "22px",
    "fontWeight": 600,
    "lineHeight": 1.36,
    "letterSpacing": "-0.015em"
  },
  "pageTitle": {
    "fontSize": "14px",
    "fontWeight": 600,
    "lineHeight": 1.4,
    "letterSpacing": "-0.005em"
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
    "fontSize": "12px",
    "fontWeight": 500,
    "lineHeight": 1.4,
    "letterSpacing": "0em",
    "textTransform": "none"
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

export const typographyAliases = {
  "h4": {
    "fontSize": "34px",
    "fontWeight": 700,
    "lineHeight": 1.235,
    "letterSpacing": "-0.02em"
  },
  "h5": {
    "fontSize": "22px",
    "fontWeight": 600,
    "lineHeight": 1.36,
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

export const radius = {
  "inner": "7px",
  "control": "8px",
  "field": "11px",
  "card": "10px",
  "sheet": "14px",
  "dialog": "20px",
  "pill": "999px"
} as const

export const space = {
  "dialogInset": "22px",
  "trackInset": "3px"
} as const

export const shadow = {
  "sheet": "inset 0 1px 0 rgba(255,255,255,.9), 0 0 0 1px rgba(255,255,255,.55), 0 1px 3px rgba(0,0,0,.08), 0 12px 32px -16px rgba(0,0,0,.2)",
  "raised": "0 0 0 1px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.06)",
  "floating": "0 0 0 1px rgba(0,0,0,.08), 0 18px 40px -12px rgba(0,0,0,.25)",
  "overlay": "0 18px 40px -12px rgba(16,24,32,.16)",
  "focusRing": "0 0 0 2px #E6E6E6"
} as const

export const gradient = {
  "dusk": "linear-gradient(180deg, #FCFBFE00 10%, #FCFBFE4D 42%, #FCFBFEA6 60%, #FCFBFEE6 80%, #FCFBFE 100%), radial-gradient(60% 45% at 35% 55%, #FDDCE4B3 0%, #FDDCE400 100%), linear-gradient(90deg, #D7C8FA 0%, #D8CAF9 15%, #E2D0F2 30%, #F5D0E5 45%, #F3CFE6 60%, #D7CFF5 80%, #C7D1FD 100%)",
  "lagoon": "linear-gradient(180deg, #F9FDFE00 10%, #F9FDFE4D 42%, #F9FDFEA6 60%, #F9FDFEE6 80%, #F9FDFE 100%), radial-gradient(60% 45% at 40% 50%, #CFF6F5B3 0%, #CFF6F500 100%), linear-gradient(90deg, #A6E2F3 0%, #A2E0F2 15%, #ADE5F4 30%, #BBEDF4 45%, #BAEEF3 60%, #B6E3F9 80%, #B5DDFE 100%)"
} as const

export const motion = {
  "fast": "150ms ease",
  "menu": "150ms cubic-bezier(0.23, 1, 0.32, 1)",
  "enter": "200ms cubic-bezier(0.23, 1, 0.32, 1)",
  "exit": "120ms cubic-bezier(0.23, 1, 0.32, 1)",
  "sheet": "300ms cubic-bezier(0.32, 0.72, 0, 1)"
} as const

export const icon = {
  "sm": 14,
  "md": 16,
  "lg": 18,
  "xl": 20
} as const

export const brand = {
  "white": "#FFFFFF",
  "grey": {
    "50": "#F9F9F9",
    "75": "#F8F8F8",
    "100": "#F2F2F2",
    "150": "#F0F0F0",
    "200": "#E6E6E6",
    "300": "#D4D4D4",
    "400": "#A4A4A4",
    "500": "#4D4D4D",
    "600": "#424242",
    "700": "#484848",
    "800": "#3D3D3D",
    "850": "#2E2E2E",
    "900": "#262626",
    "925": "#1F1F1F",
    "950": "#141414"
  },
  "red": {
    "50": "#FDECEC",
    "500": "#EF4444",
    "600": "#9B0F18",
    "800": "#6E0F16"
  },
  "ink": "rgba(16,24,32,0.42)",
  "accentSoft": "#E6E6E6",
  "shadow": {
    "sm": "0 0 0 1px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.06)",
    "lg": "0 18px 40px -12px rgba(16,24,32,.16)"
  }
} as const
