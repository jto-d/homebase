import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'

export function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <Box component="section" id={id} aria-labelledby={`${id}-title`} sx={{ pt: 6 }}>
      <Typography id={`${id}-title`} variant="title" component="h2">
        {title}
      </Typography>
      <Typography variant="paragraph" sx={{ color: 'text.secondary', maxWidth: 640, mb: 3 }}>
        {intro}
      </Typography>
      {children}
    </Box>
  )
}

export function Cell({ name, use, status, children }: { name: string; use: string; status?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '240px minmax(0, 720px)' },
        gap: { xs: 1.5, md: 5 },
        py: 3,
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Stack gap={0.5}>
        <Typography variant="bodyStrong" component="h3">
          {name}
        </Typography>
        <Typography variant="body" sx={{ color: 'text.secondary' }}>
          {use}
        </Typography>
        {status && <Row sx={{ pt: 0.5 }}>{status}</Row>}
      </Stack>
      <Box sx={{ minWidth: 0, '& > article:first-of-type': { borderTop: 0, pt: 0 } }}>{children}</Box>
    </Box>
  )
}
