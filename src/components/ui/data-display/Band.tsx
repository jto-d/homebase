import Box from '@mui/material/Box'
import { glassBlur, listInset, tabularNums } from '@/lib/sx'
import { Row } from '../layout/Flex'

export function Band({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Row
      justify="between"
      gap={2}
      sx={{
        position: 'sticky',
        top: 'var(--page-bar)',
        zIndex: 1,
        height: 32,
        ...listInset,
        bgcolor: 'background.sunken',
        '[data-scrolled] &': glassBlur,
        borderBottom: '1px solid',
        'section + section > &': { borderTop: '1px solid', borderTopColor: 'divider' },
        borderColor: 'divider',
        typography: 'label',
        color: 'text.secondary',
        ...tabularNums,
      }}
    >
      <Box component="h2" sx={{ m: 0, typography: 'label' }}>
        {title}
      </Box>
      {children}
    </Row>
  )
}
