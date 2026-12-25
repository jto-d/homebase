import { Stack } from '@/components/ui'

export function PageColumn({ gap, children }: { gap?: number; children: React.ReactNode }) {
  return (
    <Stack gap={gap} sx={{ width: '100%', maxWidth: 760, mx: 'auto', px: 2.5, pt: 3.5, pb: 8 }}>
      {children}
    </Stack>
  )
}
