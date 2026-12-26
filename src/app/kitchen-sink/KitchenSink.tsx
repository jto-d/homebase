'use client'

import { Suspense, useSyncExternalStore } from 'react'
import Box from '@mui/material/Box'
import MuiLink from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { BriefingView } from '@/app/(app)/briefing/BriefingView'
import { HouseholdProvider } from '@/app/(app)/HouseholdContext'
import { Row } from '@/components/ui'
import type { Digest } from '@/server/briefing'
import { Section } from './Cell'
import { DialogSection } from './DialogSection'
import { IdeasSection } from './IdeasSection'
import { PartsSection } from './PartsSection'
import { PictureSection } from './PictureSection'
import { QuestionSection } from './QuestionSection'
import { ReadySection } from './ReadySection'
import { UpdateSection } from './UpdateSection'
import { alex, healthyBanks, sam, sampleDigest } from './sample'

const noChanges = () => () => {}

const LINKS = [
  ['updates', 'Updates'],
  ['ready', 'Ready to approve'],
  ['answers', 'Needs an answer'],
  ['pictures', 'Pictures'],
  ['parts', 'Small parts'],
  ['dialogs', 'Dialogs'],
  ['page', 'Whole page'],
  ['ideas', 'Ideas'],
] as const

export function KitchenSink({ digest = sampleDigest }: { digest?: Digest }) {
  const inBrowser = useSyncExternalStore(noChanges, () => true, () => false)
  if (!inBrowser) return null

  return (
    <HouseholdProvider
      value={{
        me: alex,
        partner: sam,
        members: [alex, sam],
        budgetStart: null,
        waitingCount: digest.charges.filter((c) => c.ownerId !== sam.id).length,
        banks: healthyBanks,
        syncing: false,
      }}
    >
      <Box component="main" sx={{ minHeight: '100dvh', bgcolor: 'background.default', px: { xs: 2, sm: 3 }, py: 5 }}>
        <Box sx={{ maxWidth: 1080, mx: 'auto' }}>
          <Typography variant="headline">Briefing components</Typography>
          <Typography variant="paragraph" sx={{ color: 'text.secondary', maxWidth: 640 }}>
            Everything Briefing is built from today, then ideas for later. Nothing here is saved, and the people
            and numbers are made up.
          </Typography>
          <Row component="nav" aria-label="Sections" gap={2} wrap sx={{ pt: 2, typography: 'body' }}>
            {LINKS.map(([id, label]) => (
              <MuiLink key={id} href={`#${id}`}>
                {label}
              </MuiLink>
            ))}
          </Row>
          <UpdateSection />
          <ReadySection />
          <QuestionSection />
          <PictureSection />
          <PartsSection />
          <DialogSection />
          <Section id="page" title="The whole page today" intro="The real Briefing page. Its headline, “Approve all” bar, section headings and waiting notes are written into the page, so they can’t be reused yet.">
            <Box data-scrolled>
              <Suspense>
                <BriefingView data={digest} />
              </Suspense>
            </Box>
          </Section>
          <IdeasSection />
        </Box>
      </Box>
    </HouseholdProvider>
  )
}
