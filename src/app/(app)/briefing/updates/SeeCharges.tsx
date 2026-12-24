import Link from 'next/link'
import Button from '@mui/material/Button'

export function SeeCharges({ query, ownerId }: { query: string; ownerId: string }) {
  const params = new URLSearchParams({ q: query, ownerId })
  return (
    <Button component={Link} href={`/transactions?${params}`} variant="outlined" size="small" aria-label={`See ${query} charges`} sx={{ flex: 'none' }}>
      See charges
    </Button>
  )
}
