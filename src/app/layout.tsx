import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import '@/styles/globals.css'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { Toaster } from 'sonner'
import { theme } from '@/lib/theme'
import { palette, radius } from '@/lib/tokens'
import { AuthSessionProvider } from './SessionProvider'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

const toastOffset = { bottom: 'calc(var(--tab-bar-height) + 24px)' }

const toasterStyle = {
  fontFamily: 'inherit',
  '--normal-bg': palette.background.paper,
  '--normal-text': palette.text.primary,
  '--normal-border': palette.divider,
  '--error-bg': palette.background.paper,
  '--error-text': palette.error.main,
  '--error-border': palette.divider,
  '--border-radius': radius.field,
} as React.CSSProperties

export const metadata: Metadata = {
  title: { default: 'Homebase', template: '%s · Homebase' },
  description: 'A shared budget for two',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <AppRouterCacheProvider options={{ key: 'mui' }}>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <AuthSessionProvider>{children}</AuthSessionProvider>
            <Toaster
              position="bottom-center"
              offset={toastOffset}
              mobileOffset={toastOffset}
              richColors
              style={toasterStyle}
              toastOptions={{
                actionButtonStyle: {
                  fontFamily: 'inherit',
                  position: 'relative',
                  height: 32,
                  background: palette.primary.main,
                  color: palette.primary.contrastText,
                },
              }}
            />
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  )
}
