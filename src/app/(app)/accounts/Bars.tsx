import Box from '@mui/material/Box'
import { fmtNet } from '@/lib/format'
import { tabularNums, truncate } from '@/lib/sx'
import { radius } from '@/lib/tokens'

export function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const owed = Math.max(...rows.map((r) => -r.value), 0)
  const owned = Math.max(...rows.map((r) => r.value), 0)
  const scale = 100 / (owed + owned || 1)
  const zero = owed * scale

  return rows.map(({ label, value }) => (
    <Box
      key={label}
      sx={{ display: 'grid', gridTemplateColumns: '76px minmax(0, 1fr) 84px', columnGap: 1.5, alignItems: 'center', minHeight: 28, typography: 'label', ...tabularNums }}
    >
      <Box component="span" title={label} sx={{ color: 'text.secondary', ...truncate }}>
        {label}
      </Box>
      <Box sx={{ position: 'relative', height: 28 }}>
        {value < 0 ? (
          <Box sx={{ position: 'absolute', top: 8, height: 12, right: `${100 - zero}%`, width: `${-value * scale}%`, minWidth: 2, borderTopLeftRadius: radius.inner, borderBottomLeftRadius: radius.inner, bgcolor: 'text.tertiary' }} />
        ) : (
          <Box sx={{ position: 'absolute', top: 8, height: 12, left: `${zero}%`, width: `${value * scale}%`, borderTopRightRadius: radius.inner, borderBottomRightRadius: radius.inner, bgcolor: 'chart.spent' }} />
        )}
        <Box sx={{ position: 'absolute', top: 0, bottom: 0, left: `${zero}%`, width: '1px', bgcolor: 'divider' }} />
      </Box>
      <Box component="span" sx={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
        {fmtNet(value)}
      </Box>
    </Box>
  ))
}
