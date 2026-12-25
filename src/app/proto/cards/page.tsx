import { notFound } from 'next/navigation'
import { CardsProto } from './CardsProto'

export default function CardsProtoPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <CardsProto />
}
