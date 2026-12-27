'use client'

import Box from '@mui/material/Box'
import { Bone, Row, Stack } from '@/components/ui'
import { FITS_BESIDE } from '@/lib/sx'
import { radius, shadow } from '@/lib/tokens'
import { SIDEBAR_ITEMS } from './navItems'
import { PageSkeleton } from './PageSkeleton'

export function ShellSkeleton() {
  return (
    <Box
      component="output"
      aria-label="Loading"
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        height: '100dvh',
        overflow: 'hidden',
        bgcolor: 'background.control',
        pb: { xs: 'var(--tab-bar-height)', md: 1 },
        pt: { md: 1 },
        pr: { md: 1 },
      }}
    >
      <Stack sx={{ display: 'none', flex: 'none', width: 220, px: 2, pt: 1.25, [`@media ${FITS_BESIDE}`]: { display: 'flex' } }}>
        <Row sx={{ minHeight: 30, mb: 1.25 }}>
          <Bone type="bodyStrong" width={112} />
        </Row>
        {SIDEBAR_ITEMS.map(({ href, label }) => (
          <Row key={href} gap={1.25} sx={{ minHeight: 32 }}>
            <Bone round width={16} height={16} />
            <Bone width={label.length * 7} />
          </Row>
        ))}
      </Stack>
      <Row sx={{ display: { md: 'none' }, flex: 'none', height: 56, px: 2.5 }}>
        <Bone type="panelTitle" width={88} />
      </Row>
      <Stack
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          ml: { md: 1 },
          overflow: 'hidden',
          bgcolor: 'background.sheet',
          borderTopLeftRadius: { xs: radius.sheet, md: radius.card },
          borderTopRightRadius: { xs: radius.sheet, md: radius.card },
          borderBottomLeftRadius: { md: radius.card },
          borderBottomRightRadius: { md: radius.card },
          boxShadow: shadow.sheet,
        }}
      >
        <Row sx={{ flex: 'none', minHeight: { xs: 52, md: 'var(--page-bar)' }, px: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Bone type="pageTitle" width={96} />
        </Row>
        <PageSkeleton />
      </Stack>
    </Box>
  )
}
