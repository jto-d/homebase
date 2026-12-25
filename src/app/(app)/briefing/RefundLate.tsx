import Button from '@mui/material/Button'
import { Row } from '@/components/ui'
import { fmtDay, fmtMoney } from '@/lib/format'
import type { ExpectedRefund } from '@/server/refunds'
import { UpdateShell } from './updates/UpdateShell'

export function RefundLate({
  charge,
  onKeep,
  onFinish,
}: {
  charge: ExpectedRefund
  onKeep: () => void
  onFinish: (arrived: boolean) => void
}) {
  return (
    <UpdateShell
      why={`No refund has matched your ${fmtDay(charge.date)} charge, and it doesn’t count while you wait. If it isn’t coming, the money counts again.`}
      evidence={
        <Row gap={1} wrap>
          <Button variant="outlined" size="small" onClick={(e) => e.detail < 2 && onKeep()}>
            Still waiting
          </Button>
          <Button variant="outlined" size="small" onClick={(e) => e.detail < 2 && onFinish(true)}>
            It arrived
          </Button>
          <Button variant="outlined" size="small" onClick={(e) => e.detail < 2 && onFinish(false)}>
            It isn’t coming
          </Button>
        </Row>
      }
    >
      <strong>Did {charge.merchant} refund the {fmtMoney(charge.expected)}?</strong>
    </UpdateShell>
  )
}
