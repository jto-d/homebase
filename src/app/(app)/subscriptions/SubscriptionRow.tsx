import Box from '@mui/material/Box'
import { Row } from '@/components/ui'
import { currentMonth, monthOrdinal, type MonthSel } from '@/lib/date'
import { fmtDay, fmtDollars, fmtMoney } from '@/lib/format'
import { dayInMonth, shareOf, yearlyShare, type TrackedSubscription } from '@/lib/subscriptions'
import { COARSE, HOVER, listInset, tabularNums, TOUCH_SIZE, truncate } from '@/lib/sx'
import { focusRing } from '../navItems'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { NextCharge } from './NextCharge'
import { useSplitWords } from './useSplitWords'

export const rowId = (id: string) => `subscription-${id}`

export const columns = (paired: boolean) =>
  paired ? 'minmax(0, 1fr) 176px 24px 112px 128px 88px' : 'minmax(0, 1fr) 176px 128px 88px'

const onComputer = { display: { xs: 'none', md: 'block' } }
const onPhone = { display: { md: 'none' } }

export function SubscriptionRow({
  sub,
  view,
  month,
  paired,
  onOpen,
}: {
  sub: TrackedSubscription
  view: string
  month: MonthSel | null
  paired: boolean
  onOpen: () => void
}) {
  const { splitWords } = useSplitWords()
  const split = splitWords(sub, view)
  const waiting = sub.late && (month == null || monthOrdinal(month) === monthOrdinal(currentMonth()))
  const when = month && !waiting ? fmtDay(dayInMonth(sub, month)) : <NextCharge sub={sub} />
  const quiet = { color: 'text.secondary' }
  const price =
    sub.price == null ? (
      <Box component="span" sx={quiet}>
        Unknown
      </Box>
    ) : (
      <>
        {fmtMoney(shareOf(sub, view))}
        <Box component="span" sx={quiet}>
          /{sub.yearly ? 'yr' : 'mo'}
        </Box>
      </>
    )

  return (
    <Box
      id={rowId(sub.id)}
      component="button"
      type="button"
      aria-haspopup="dialog"
      onClick={onOpen}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', md: columns(paired) },
        alignItems: 'center',
        columnGap: 2,
        width: '100%',
        minHeight: 40,
        [COARSE]: { minHeight: TOUCH_SIZE },
        ...listInset,
        py: { xs: 1, md: 0 },
        border: 0,
        bgcolor: 'transparent',
        textAlign: 'start',
        fontFamily: 'inherit',
        typography: 'body',
        color: 'text.primary',
        cursor: 'pointer',
        touchAction: 'manipulation',
        [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
        '&:active': { bgcolor: 'hover.control' },
        ...tabularNums,
        ...focusRing,
      }}
    >
      <Box title={sub.name} sx={{ ...truncate, typography: 'bodyStrong' }}>
        {sub.name}
      </Box>
      <Box sx={{ ...truncate, ...onComputer, ...quiet }}>{when}</Box>
      {paired && (
        <>
          <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>
            <PayerAvatar ownerId={sub.ownerId} />
          </Box>
          <Box sx={{ ...onComputer, ...truncate, ...quiet }}>{split}</Box>
        </>
      )}
      <Box sx={{ ...onComputer, textAlign: 'end' }}>{price}</Box>
      <Box sx={{ typography: 'bodyStrong', textAlign: 'end' }}>
        {sub.price == null ? '–' : fmtDollars(yearlyShare(sub, view))}
        {sub.price != null && (
          <Box component="span" sx={{ ...onPhone, ...quiet, fontWeight: 500 }}>
            {' '}
            a year
          </Box>
        )}
      </Box>
      <Row gap={0.75} sx={{ ...onPhone, minWidth: 0, typography: 'label', ...quiet }}>
        {paired && <PayerAvatar ownerId={sub.ownerId} size={16} />}
        <Box component="span" sx={truncate}>
          {when}
          {split && `, ${split.replace('Not', 'not').replace('You', 'you')}`}
        </Box>
      </Row>
      <Box sx={{ ...onPhone, textAlign: 'end', typography: 'label', ...quiet }}>{price}</Box>
    </Box>
  )
}
