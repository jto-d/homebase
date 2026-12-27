'use client'

import { usePathname } from 'next/navigation'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { EmptyState } from '@/components/ui'
import { SETTINGS_ITEM, SIDEBAR_ITEMS } from './navItems'
import { PageHeader } from './PageHeader'

export default function PageError({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  const pathname = usePathname()
  const page = [...SIDEBAR_ITEMS, SETTINGS_ITEM].find(({ href }) => href === pathname)

  return (
    <>
      <PageHeader heading={<Typography variant="pageTitle">{page?.label ?? 'Homebase'}</Typography>} />
      <EmptyState
        title="This page didn’t load"
        action={
          <Button variant="outlined" onClick={() => unstable_retry()}>
            Try again
          </Button>
        }
      />
    </>
  )
}
