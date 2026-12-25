import { notFound } from 'next/navigation'
import { Harness } from './Harness'

export default function CardDetailsProto() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <Harness />
}
