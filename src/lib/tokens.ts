export const palette = {
  "text": {
    "primary": "#141414",
    "secondary": "#525252",
    "tertiary": "#696969",
    "disabled": "#A4A4A4"
  },
  "background": {
    "default": "#FFFFFF",
    "paper": "#FFFFFF",
    "sunken": "#F8F8F8",
    "control": "#F2F2F2"
  },
  "hover": {
    "row": "#F9F9F9",
    "control": "#F0F0F0",
    "pressed": "#E6E6E6"
  },
  "divider": "#E6E6E6",
  "outline": "#D4D4D4",
  "primary": {
    "main": "#1F1F1F",
    "dark": "#3D3D3D",
    "light": "#E6E6E6",
    "contrastText": "#FFFFFF"
  },
  "error": {
    "main": "#D03036",
    "dark": "#912125",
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
    "floating": "rgba(255,255,255,0.88)",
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
    "500": "#696969",
    "600": "#525252",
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
  "sheet": "0 0 0 1px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.05), 0 12px 32px -16px rgba(0,0,0,.16)",
  "raised": "0 0 0 1px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.06)",
  "floating": "0 0 0 1px rgba(0,0,0,.08), 0 18px 40px -12px rgba(0,0,0,.25)",
  "overlay": "0 18px 40px -12px rgba(16,24,32,.16)",
  "focusRing": "0 0 0 2px #E6E6E6"
} as const

export const gradient = {
  "dusk": "radial-gradient(55% 70% at 100% 0%, #CFD6FC 0%, #CFD6FC00 100%), linear-gradient(180deg, #DCCFFB 0%, #DFD3FA 20%, #E9DDF5 40%, #F1E5F2 50%, #F8EEF3 60%, #FCF8F9 80%, #FBFBFE 100%)",
  "lagoon": "radial-gradient(55% 70% at 100% 0%, #BEE2FD 0%, #BEE2FD00 100%), linear-gradient(180deg, #ACE3F3 0%, #B3E6F5 20%, #C6EDF7 40%, #D5F2F9 50%, #E4F7FC 60%, #F5FCFD 80%, #F9FCFD 100%)"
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
    "500": "#696969",
    "600": "#525252",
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
    "600": "#D03036",
    "800": "#912125"
  },
  "ink": "rgba(16,24,32,0.42)",
  "accentSoft": "#E6E6E6",
  "shadow": {
    "sm": "0 0 0 1px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.06)",
    "lg": "0 18px 40px -12px rgba(16,24,32,.16)"
  }
} as const
