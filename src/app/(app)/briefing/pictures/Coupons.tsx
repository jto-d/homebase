import { CatGlyph, Row, Stack } from '@/components/ui'
import type { PurchaseKind } from '@/lib/cardCatalog'
import { capitalize, fmtShortMoney } from '@/lib/format'
import { radius } from '@/lib/tokens'
import type { ExpiringCredit } from '@/lib/updates'
import { Amount, Caption, Picture } from './Picture'

const SHOWN = 3
const ICONS: Record<PurchaseKind, string> = {
  groceries: 'local_grocery_store',
  household: 'home',
  shopping: 'shopping_bag',
  restaurant: 'restaurant',
  flight: 'flight',
  hotel: 'hotel',
  carRental: 'car',
  rideshare: 'car',
  transit: 'directions_transit',
  airportLounge: 'flight',
  airportSecurity: 'shield',
  streaming: 'streaming',
  museum: 'landmark',
}

export function Coupons({ credits }: { credits: readonly ExpiringCredit[] }) {
  return (
    <Picture label={`${credits.map((c) => `${fmtShortMoney(c.left)} ${c.terms.brief.credit}`).join(', ')}.`}>
      <Row gap={0.75} align="stretch">
        {credits.slice(0, SHOWN).map(({ id, left, terms }) => (
          <Stack
            key={id}
            align="center"
            gap={0.5}
            sx={{
              flex: '1 1 0',
              minWidth: 0,
              maxWidth: 112,
              px: 0.5,
              py: 1.25,
              border: '1px dashed',
              borderColor: 'outline',
              borderRadius: radius.control,
              textAlign: 'center',
              overflowWrap: 'anywhere',
            }}
          >
            <CatGlyph icon={ICONS[terms.kinds[0]!]} size={28} />
            <Amount>{fmtShortMoney(left)}</Amount>
            <Caption>{capitalize(terms.brief.credit)}</Caption>
          </Stack>
        ))}
      </Row>
    </Picture>
  )
}
