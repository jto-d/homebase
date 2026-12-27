import Box from '@mui/material/Box'
import { Row } from '@/components/ui'
import { perkCard, perkName, perkNote, perkValue, type ListedPerk } from '@/lib/perkList'
import { HOVER, insetEnd, insetStart, tabularNums, truncate } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import { useHousehold } from '../HouseholdContext'
import { focusRing } from '../navItems'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { UseButton, type PerkActions } from '../UseButton'

export const perkRowId = (id: string) => `perk-${id}`

export const ACTION_WIDTH = { xs: 72, sm: 84 }

export function PerkRow({
  perk,
  selected,
  onSelect,
  ...actions
}: PerkActions & { perk: ListedPerk; selected: boolean; onSelect: () => void }) {
  const { partner } = useHousehold()
  const name = perkName(perk)
  const where = [perkCard(perk), perkNote(perk)].filter(Boolean).join(', ')
  const avatar = partner ? '26px ' : ''
  return (
    <Row
      sx={{
        position: 'relative',
        mx: 1,
        pl: insetStart(8),
        pr: insetEnd(20),
        borderRadius: radius.inner,
        bgcolor: selected ? 'hover.control' : 'transparent',
        [HOVER]: { '&:hover': { bgcolor: selected ? 'hover.control' : 'hover.row' } },
      }}
    >
      <Box
        id={perkRowId(perk.id)}
        component="button"
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'grid',
          gridTemplateColumns: { xs: `${avatar}minmax(0, 1fr) 56px`, sm: `${avatar}minmax(0, 1.1fr) minmax(0, 1fr) 56px` },
          alignItems: 'center',
          columnGap: 1,
          minHeight: { xs: 52, sm: 40 },
          px: 0,
          py: { xs: 0.5, sm: 0 },
          '&::before': { content: '""', position: 'absolute', inset: 0 },
          border: 0,
          borderRadius: radius.inner,
          bgcolor: 'transparent',
          fontFamily: 'inherit',
          typography: 'body',
          color: 'text.primary',
          textAlign: 'start',
          cursor: 'pointer',
          touchAction: 'manipulation',
          ...focusRing,
        }}
      >
        {partner && <PayerAvatar ownerId={perk.card.ownerId} />}
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ textWrap: 'pretty' }}>{name}</Box>
          <Box sx={{ display: { sm: 'none' }, typography: 'label', color: 'text.secondary' }}>{where}</Box>
        </Box>
        <Box title={where} sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.secondary', ...truncate }}>
          {where}
        </Box>
        <Box sx={{ textAlign: 'end', ...tabularNums }}>{perkValue(perk)}</Box>
      </Box>
      <Row justify="end" sx={{ position: 'relative', width: ACTION_WIDTH, pr: 1.5, flex: 'none' }}>
        <UseButton perk={perk} {...actions} />
      </Row>
    </Row>
  )
}
