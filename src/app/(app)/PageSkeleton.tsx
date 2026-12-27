'use client'

import { usePathname } from 'next/navigation'
import Box from '@mui/material/Box'
import { Bone, ListRow, Row, Stack, SurfaceCard } from '@/components/ui'
import { COARSE, TOUCH_SIZE } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import { Beside } from './briefing/Beside'
import { PageColumn } from './PageColumn'
import { PanelLayout } from './PanelLayout'

const NAMES = [128, 92, 156, 108, 140, 84, 120, 100]
const nameAt = (i: number) => NAMES[i % NAMES.length]!
const times = <T,>(count: number, render: (i: number) => T) => Array.from({ length: count }, (_, i) => render(i))

const line = { borderBottom: '1px solid', borderColor: 'divider' }
const row = { minHeight: 36, [COARSE]: { minHeight: TOUCH_SIZE }, px: 1.5, mx: 1 }
const wideOnly = { display: { xs: 'none', md: 'block' } }
const phoneOnly = { display: { md: 'none' } }

function BandBones() {
  return (
    <Row justify="between" sx={{ height: 32, px: 2.5, bgcolor: 'background.sunken', ...line }}>
      <Bone type="label" width={88} />
      <Bone type="label" width={56} />
    </Row>
  )
}

function HeadBones() {
  return (
    <Stack gap={0.75} sx={{ px: 2.5, py: 2.5 }}>
      <Bone width={88} />
      <Bone type="statXl" width={132} />
      <Bone width={168} />
    </Stack>
  )
}

function PanelSectionBones({ children }: { children: React.ReactNode }) {
  return (
    <Stack gap={0.5} sx={{ px: 2.5, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
      <Row sx={{ minHeight: 28 }}>
        <Bone type="label" width={96} />
      </Row>
      {children}
    </Stack>
  )
}

function FactBones({ count }: { count: number }) {
  return times(count, (i) => (
    <Row key={i} justify="between" sx={{ minHeight: 28 }}>
      <Bone width={nameAt(i + 1)} />
      <Bone width={56} />
    </Row>
  ))
}

function BriefingSkeleton() {
  return (
    <PageColumn>
      <Stack gap={0.5}>
        <Bone type="headline" width="min(380px, 90%)" />
        <Bone width={184} />
      </Stack>
      <Box sx={{ pt: 3 }}>
        {times(3, (i) => (
          <Beside key={i} align="center" picture={<Bone block height={72} />}>
            <Stack gap={0.75}>
              <Bone type="paragraph" width="92%" />
              <Bone type="paragraph" width="64%" />
              <Bone width="78%" />
            </Stack>
          </Beside>
        ))}
      </Box>
    </PageColumn>
  )
}

function BudgetSkeleton() {
  return (
    <PanelLayout
      above
      label="Month summary"
      panel={
        <>
          <HeadBones />
          <PanelSectionBones>
            <Bone block height={96} />
          </PanelSectionBones>
          <PanelSectionBones>
            <Bone block height={128} />
          </PanelSectionBones>
          <Box sx={wideOnly}>
            <PanelSectionBones>
              <FactBones count={3} />
            </PanelSectionBones>
          </Box>
        </>
      }
    >
      <Box sx={{ pt: 1 }}>
        {[3, 2, 2, 2, 2, 3].map((lines, group) => (
          <Box key={group} sx={{ pb: 1 }}>
            <Row gap={1.25} sx={{ ...row, borderRadius: radius.inner, bgcolor: 'background.control' }}>
              <Bone round width={16} height={16} />
              <Bone type="bodyStrong" width={nameAt(group + 3)} />
            </Row>
            <Box sx={{ pt: 0.5 }}>
              {times(lines, (i) => (
                <Row key={i} gap={1.25} sx={row}>
                  <Bone round width={16} height={16} />
                  <Bone width={nameAt(i + group)} />
                  <Row gap={3} sx={{ ml: 'auto', mr: 5 }}>
                    <Bone width={64} />
                    <Bone width={36} />
                  </Row>
                </Row>
              ))}
            </Box>
          </Box>
        ))}
      </Box>
    </PanelLayout>
  )
}

function LedgerRows({ count, height }: { count: number; height: number }) {
  return times(count, (i) => (
    <Row key={i} gap={2} sx={{ minHeight: { xs: 52, md: height }, px: 2.5 }}>
      <Stack sx={{ flex: 1, minWidth: 0 }}>
        <Bone type="bodyStrong" width={nameAt(i)} />
        <Box sx={phoneOnly}>
          <Bone type="label" width={nameAt(i + 3)} />
        </Box>
      </Stack>
      <Box sx={{ ...wideOnly, width: 210 }}>
        <Bone width={nameAt(i + 2)} />
      </Box>
      <Box sx={wideOnly}>
        <Bone round width={20} height={20} />
      </Box>
      <Row justify="end" sx={{ width: { md: 208 } }}>
        <Bone type="bodyStrong" width={56} />
      </Row>
    </Row>
  ))
}

function LedgerSkeleton({ height }: { height: number }) {
  return [3, 5, 2, 4].map((count, i) => (
    <Box key={i}>
      <BandBones />
      <LedgerRows count={count} height={height} />
    </Box>
  ))
}

function TransactionsSkeleton() {
  return (
    <>
      <Box
        sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: { xs: 'center', md: 'space-between' }, alignItems: { md: 'center' }, gap: 1.5, minHeight: { xs: 88, md: 41 }, px: 2.5, ...line }}
      >
        <Bone width={148} />
        <Bone width={196} />
      </Box>
      <LedgerSkeleton height={36} />
    </>
  )
}

function AccountsSkeleton() {
  return (
    <>
      <Box sx={{ ...phoneOnly, px: 2.5, py: 1.5, ...line }}>
        <Bone block width={280} height={52} />
      </Box>
      <PanelLayout
        above
        label="Net worth"
        panel={
          <>
            <HeadBones />
            <Box sx={{ px: 2.5, pb: 2.5, mt: -0.5 }}>
              <Bone block height={172} />
            </Box>
            <Box sx={wideOnly}>
              <PanelSectionBones>
                <FactBones count={4} />
              </PanelSectionBones>
            </Box>
          </>
        }
      >
        {[2, 3, 2].map((accounts, group) => (
          <Box key={group} sx={{ py: 1, borderTop: group > 0 ? '1px solid' : 'none', borderColor: 'divider' }}>
            {times(accounts + 1, (i) => (
              <Row key={i} gap={1} sx={row}>
                <Row justify="center" sx={{ width: 26, flex: 'none' }}>
                  <Bone round width={20} height={20} />
                </Row>
                <Bone type={i === 0 ? 'bodyStrong' : 'body'} width={nameAt(i + group)} />
                <Box sx={{ ml: 'auto' }}>
                  <Bone width={64} />
                </Box>
              </Row>
            ))}
          </Box>
        ))}
      </PanelLayout>
    </>
  )
}

function SubscriptionsSkeleton() {
  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '232px minmax(0, 1fr)' },
          columnGap: 3.5,
          rowGap: 2,
          px: 2.5,
          pt: 2.5,
          pb: 1.5,
          ...line,
        }}
      >
        <Stack gap={0.75}>
          <Bone type="statXl" width={132} />
          <Bone width={200} />
        </Stack>
        <Bone block height={124} />
      </Box>
      <Box sx={{ ...wideOnly, height: 37, ...line }} />
      <LedgerSkeleton height={40} />
    </>
  )
}

function SplitSkeleton() {
  return (
    <>
      <Row justify="between" gap={2} sx={{ px: 2.5, py: 2.5, ...line }}>
        <Row gap={1.5}>
          <Bone round width={40} height={40} />
          <Stack>
            <Bone type="title" width={180} />
            <Bone type="label" width={104} />
          </Stack>
        </Row>
        <Bone block width={84} height={32} />
      </Row>
      <BandBones />
      {times(8, (i) => (
        <ListRow key={i} justify="between">
          <Stack>
            <Bone type="bodyStrong" width={nameAt(i)} />
            <Bone type="label" width={nameAt(i + 2) + 32} />
          </Stack>
          <Stack align="end">
            <Bone type="bodyStrong" width={56} />
            <Bone type="label" width={60} />
          </Stack>
        </ListRow>
      ))}
    </>
  )
}

function SettingsSkeleton() {
  return (
    <PageColumn gap={2}>
      {times(3, (i) => (
        <SurfaceCard key={i}>
          <Stack gap={2} sx={{ p: 2.5 }}>
            <Bone type="panelTitle" width={88} />
            <Bone type="paragraph" width="min(340px, 90%)" />
            <Bone block width={200} height={32} />
          </Stack>
        </SurfaceCard>
      ))}
    </PageColumn>
  )
}

const SKELETONS: Record<string, () => React.ReactNode> = {
  '/briefing': BriefingSkeleton,
  '/budget': BudgetSkeleton,
  '/transactions': TransactionsSkeleton,
  '/accounts': AccountsSkeleton,
  '/subscriptions': SubscriptionsSkeleton,
  '/split': SplitSkeleton,
  '/settings': SettingsSkeleton,
}

export function PageSkeleton() {
  const Skeleton = SKELETONS[usePathname()] ?? BriefingSkeleton
  return <Skeleton />
}
