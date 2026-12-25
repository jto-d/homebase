import { createRoot } from 'react-dom/client'
import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { toast, Toaster } from 'sonner'
import { BriefingView } from '@/app/(app)/briefing/BriefingView'
import { HouseholdProvider } from '@/app/(app)/HouseholdContext'
import { TabBar } from '@/app/(app)/TabBar'
import { TopNav } from '@/app/(app)/TopNav'
import { alex, healthyBanks, sam } from '@/app/kitchen-sink/sample'
import { theme } from '@/lib/theme'
import { palette, radius } from '@/lib/tokens'
import { SignOff } from './perks'
import { Picker } from './Picker'
import { digestOf, SCENES, show, useStore, VARIANTS, type Scene } from './store'

const offset = { bottom: 'calc(var(--tab-bar-height) + 24px)' }

function App() {
  const s = useStore()
  const digest = digestOf(s)
  const go = (variant: number, scene: Scene) => {
    toast.dismiss()
    show(variant, scene)
  }
  return (
    <>
      <div className="proto-bar">
        <label>
          Situation{' '}
          <select id="situation" value={s.scene} onChange={(e) => go(s.variant, e.target.value as Scene)}>
            {Object.entries(SCENES).map(([key, { label }]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => go(s.variant, s.scene)}>Reset</button>
        <span>Sample data, nothing is saved</span>
      </div>
      <Picker names={VARIANTS} current={s.variant} onPick={(i) => go(i, s.scene)} />
      <HouseholdProvider
        value={{
          me: alex,
          partner: sam,
          members: [alex, sam],
          budgetStart: null,
          waitingCount: s.charges.filter((c) => c.ownerId !== sam.id).length,
          banks: healthyBanks,
          syncing: false,
        }}
      >
        <Box sx={{ minHeight: '100dvh', pb: 'var(--tab-bar-height)', bgcolor: 'background.default' }}>
          <TopNav width={1080} />
          <Box component="main" sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 1, sm: 2.5 }, pb: 6, '& h1': { typography: { xs: 'title', sm: 'pageTitle' } } }}>
            <Box key={s.run} sx={{ maxWidth: 1080, mx: 'auto' }}>
              <BriefingView data={digest} />
              <SignOff />
            </Box>
          </Box>
          <TabBar />
        </Box>
      </HouseholdProvider>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <App />
    <Toaster
      position="bottom-center"
      offset={offset}
      mobileOffset={offset}
      richColors
      style={{
        fontFamily: 'inherit',
        '--normal-bg': palette.background.paper,
        '--normal-text': palette.text.primary,
        '--normal-border': palette.divider,
        '--border-radius': radius.field,
      } as React.CSSProperties}
      toastOptions={{
        actionButtonStyle: { fontFamily: 'inherit', position: 'relative', height: 32, background: palette.primary.main, color: palette.primary.contrastText },
      }}
    />
  </ThemeProvider>
)
