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
    "control": "rgba(0,0,0,0.05)",
    "skeleton": "rgba(0,0,0,0.08)"
  },
  "hover": {
    "row": "rgba(0,0,0,0.025)",
    "control": "rgba(0,0,0,0.06)",
    "pressed": "rgba(0,0,0,0.1)"
  },
  "divider": "rgba(0,0,0,0.1)",
  "outline": "rgba(0,0,0,0.24)",
  "button": {
    "fill": "var(--shade-strong, #724DCE)",
    "hover": "color-mix(in oklab, var(--shade-strong, #724DCE), black 18%)"
  },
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
    "spent": "var(--shade-strong, #724DCE)",
    "second": "var(--shade-soft, #AFA2EB)",
    "third": "var(--shade-faint, #D7D2F7)",
    "warning": "#484848",
    "over": "#EF4444"
  },
  "member": {
    "teal": "var(--shade-strong, #724DCE)",
    "amber": "var(--shade-soft, #AFA2EB)"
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
  "lagoon": "linear-gradient(180deg, #F9FDFE00 10%, #F9FDFE4D 42%, #F9FDFEA6 60%, #F9FDFEE6 80%, #F9FDFE 100%), radial-gradient(60% 45% at 40% 50%, #CFF6F5B3 0%, #CFF6F500 100%), linear-gradient(90deg, #A6E2F3 0%, #A2E0F2 15%, #ADE5F4 30%, #BBEDF4 45%, #BAEEF3 60%, #B6E3F9 80%, #B5DDFE 100%)",
  "dawn": "linear-gradient(180deg, #FEFBF900 10%, #FEFBF94D 42%, #FEFBF9A6 60%, #FEFBF9E6 80%, #FEFBF9 100%), radial-gradient(60% 45% at 35% 52%, #FFE9CDB3 0%, #FFE9CD00 100%), linear-gradient(90deg, #FECAAC 0%, #FECBAF 15%, #FFCFBD 30%, #FFCFCE 45%, #FFD2CA 60%, #FDDABC 80%, #FADFB5 100%)",
  "meadow": "linear-gradient(180deg, #FAFDFA00 10%, #FAFDFA4D 42%, #FAFDFAA6 60%, #FAFDFAE6 80%, #FAFDFA 100%), radial-gradient(60% 45% at 40% 52%, #EDF5D0B3 0%, #EDF5D000 100%), linear-gradient(90deg, #B6E7C2 0%, #B7E8C0 15%, #C3EBC3 30%, #D8EEBF 45%, #D3EEC5 60%, #BEEAD1 80%, #B5E9D7 100%)",
  "silver": "linear-gradient(180deg, #FAFAFB00 10%, #FAFAFB4D 42%, #FAFAFBA6 60%, #FAFAFBE6 80%, #FAFAFB 100%), radial-gradient(60% 45% at 35% 52%, #EAEBECB3 0%, #EAEBEC00 100%), linear-gradient(90deg, #CBCCCF 0%, #CCCED0 15%, #D2D3D6 30%, #DBDCDE 45%, #DADBDD 60%, #D1D2D5 80%, #CCCED1 100%)",
  "cobalt": "linear-gradient(180deg, #FAFBFE00 10%, #FAFBFE4D 42%, #FAFBFEA6 60%, #FAFBFEE6 80%, #FAFBFE 100%), radial-gradient(60% 45% at 35% 52%, #D4ECFDB3 0%, #D4ECFD00 100%), linear-gradient(90deg, #ACCAFE 0%, #AECBFF 15%, #B3D2FF 30%, #B9DCFE 45%, #B8D9FF 60%, #B7CDFF 80%, #B7C7FF 100%)",
  "rose": "linear-gradient(180deg, #FEFBFB00 10%, #FEFBFB4D 42%, #FEFBFBA6 60%, #FEFBFBE6 80%, #FEFBFB 100%), radial-gradient(60% 45% at 35% 52%, #FFE5DCB3 0%, #FFE5DC00 100%), linear-gradient(90deg, #FEBDCD 0%, #FFBECD 15%, #FFC6CE 30%, #FFD1CB 45%, #FFCDCD 60%, #FCC5D4 80%, #F8C1DA 100%)"
} as const

export const shades = {
  "dusk": {
    "strong": "#724DCE",
    "soft": "#AFA2EB",
    "faint": "#D7D2F7"
  },
  "lagoon": {
    "strong": "#007384",
    "soft": "#85B8C2",
    "faint": "#C4DDE2"
  },
  "dawn": {
    "strong": "#8D4302",
    "soft": "#D0A388",
    "faint": "#EAD2C4"
  },
  "meadow": {
    "strong": "#095C34",
    "soft": "#93B99F",
    "faint": "#CADDD0"
  },
  "silver": {
    "strong": "#4A4D54",
    "soft": "#ACAEB2",
    "faint": "#D6D7DA"
  },
  "cobalt": {
    "strong": "#2564E0",
    "soft": "#88AEF4",
    "faint": "#C4D8FC"
  },
  "rose": {
    "strong": "#AD1B6C",
    "soft": "#E292B4",
    "faint": "#F4CADA"
  }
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
