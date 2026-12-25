'use client'

import dynamic from 'next/dynamic'
import { notFound } from 'next/navigation'

const Proto = dynamic(() => import('./Proto').then((m) => m.Proto), { ssr: false })

export default function BestCardProtoPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <Proto />
}
