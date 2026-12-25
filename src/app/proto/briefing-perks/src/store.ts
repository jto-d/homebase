import { useSyncExternalStore } from 'react'
import { addDays, today } from '@/lib/date'
import type { Update } from '@/lib/updates'
import type { Digest } from '@/server/briefing'
import { alex, oldBalance, pace, priceRise, renewal, runningHigh, sam, sampleDigest } from '@/app/kitchen-sink/sample'

export interface Perk {
  id: string
  amount: number
  name: string
  how: string
  day: string
  days: number
  ownerId: string
}
export type PerkUpdate = { kind: 'perk'; id: string; perks: Perk[] }

const perk = (id: string, amount: number, name: string, how: string, days = 6, ownerId = alex.id): Perk => ({
  id, amount, name, how, days, day: addDays(today(), days), ownerId,
})
const doordash = (days = 6) =>
  perk('doordash', 10, 'DoorDash', 'One grocery or convenience order, paid with the Sapphire Preferred.', days)
const rides = perk('rides', 12, 'rideshare', 'Any ride paid with the United Quest.')
const instacart = perk('instacart', 10, 'Instacart', 'One order of $10 or more, paid with the Aeroplan card.')
const hotels = perk('hotels', 150, 'Renowned Hotels and Resorts', 'Book through Renowned Hotels and Resorts for United Cardmembers, choose Pay Now and pay with the United Quest.', 3)
const sams = perk('sam', 5, 'rideshare', 'Any ride paid with the United Explorer.', 6, sam.id)

export const VARIANTS = ['Update', 'Headline', 'Last'] as const
export const SCENES = {
  one: { label: 'One credit', perks: [doordash()] },
  three: { label: 'Three credits', perks: [doordash(), rides, instacart] },
  last: { label: 'Last day', perks: [doordash(0)] },
  clear: { label: 'Nothing to file', perks: [doordash()] },
  long: { label: 'Long name, busy day', perks: [hotels] },
} as const
export type Scene = keyof typeof SCENES

interface State {
  variant: number
  scene: Scene
  perks: Perk[]
  charges: Digest['charges']
  notes: Digest['notes']
  updates: Update[]
  run: number
}

function start(variant: number, scene: Scene, run: number): State {
  const clear = scene === 'clear'
  return {
    variant,
    scene,
    run,
    perks: [...SCENES[scene].perks, sams],
    charges: clear ? [] : sampleDigest.charges,
    notes: clear ? [] : sampleDigest.notes,
    updates: [...(scene === 'long' ? [renewal] : []), pace, priceRise, runningHigh, oldBalance],
  }
}

function savedVariant() {
  try {
    const v = Number(new URLSearchParams(location.search).get('v'))
    return VARIANTS[v - 1] ? v - 1 : 0
  } catch {
    return 0
  }
}

let state = start(savedVariant(), 'one', 0)
const listeners = new Set<() => void>()
export const get = () => state
export function set(change: Partial<State>) {
  state = { ...state, ...change }
  listeners.forEach((l) => l())
}
export const useStore = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), get)

export function show(variant: number, scene: Scene) {
  try {
    const url = new URL(location.href)
    url.searchParams.set('v', String(variant + 1))
    history.replaceState(null, '', url)
  } catch {}
  set(start(variant, scene, state.run + 1))
}

export function digestOf(s: State): Digest {
  const updatesFor = (id: string) => {
    const base = id === alex.id ? s.updates : [{ ...pace, ending: null, basedOn: 0, over: [] } as Update]
    const perks = s.perks.filter((p) => p.ownerId === id)
    if (s.variant !== 0 || perks.length === 0) return base
    const first = base.filter((u) => u.kind === 'renewal')
    return [...first, { kind: 'perk', id: 'perk', perks } as unknown as Update, ...base.slice(first.length)]
  }
  return {
    ...sampleDigest,
    updates: { [today()]: { [alex.id]: updatesFor(alex.id), [sam.id]: updatesFor(sam.id) } },
    charges: s.charges,
    notes: s.notes,
  }
}
