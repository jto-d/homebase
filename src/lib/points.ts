import type { RewardsProgram } from './cardCatalog'
import { POINT_NAMES } from './earning'

export interface PointsProgram {
  id: string
  name: string
  ownerId: string
  savedBalance: number | null
  typedOn: string | null
}

export interface Redemption {
  id: string
  programId: string
  what: string
  points: number
  day: string
}

export interface Points {
  programs: PointsProgram[]
  redemptions: Redemption[]
}

export type PointsEdit = { program: PointsProgram } | { redemption: Redemption } | { deleted: string }

export const MAX_POINTS = 100_000_000

export const PROGRAM_KEYS = Object.keys(POINT_NAMES) as RewardsProgram[]

const OTHER_NAMES: Record<RewardsProgram, string[]> = {
  'chase-ultimate-rewards': ['chase ultimate rewards', 'ultimate rewards', 'chase ur'],
  'united-mileageplus': ['united mileageplus', 'mileageplus'],
  aeroplan: ['aeroplan', 'air canada aeroplan'],
}

export function programKey({ catalogKey, name }: { catalogKey: string | null; name: string }): RewardsProgram | undefined {
  const typed = name.trim().toLowerCase()
  return PROGRAM_KEYS.find((key) =>
    catalogKey ? key === catalogKey : typed === POINT_NAMES[key].toLowerCase() || OTHER_NAMES[key].includes(typed)
  )
}

export const totalPoints = (redemptions: readonly Pick<Redemption, 'points'>[]) =>
  redemptions.reduce((sum, { points }) => sum + points, 0)

export function balanceNow({ id, savedBalance, typedOn }: PointsProgram, redemptions: readonly Redemption[]): number | null {
  if (savedBalance === null) return null
  const since = redemptions.filter((r) => r.programId === id && typedOn !== null && r.day >= typedOn)
  return Math.max(0, savedBalance - totalPoints(since))
}

export function parsePoints(typed: string): number | null {
  const cleaned = typed.replace(/[,\s]/g, '')
  return /^\d+$/.test(cleaned) && Number(cleaned) <= MAX_POINTS ? Number(cleaned) : null
}

export function applyPointsEdit({ programs, redemptions }: Points, edit: PointsEdit): Points {
  if ('program' in edit) {
    return { programs: programs.map((p) => (p.id === edit.program.id ? edit.program : p)), redemptions }
  }
  const id = 'deleted' in edit ? edit.deleted : edit.redemption.id
  const rest = redemptions.filter((r) => r.id !== id)
  if ('deleted' in edit) return { programs, redemptions: rest }
  return { programs, redemptions: [...rest, edit.redemption].toSorted((a, b) => b.day.localeCompare(a.day)) }
}
