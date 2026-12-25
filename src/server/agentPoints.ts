import { monthOf } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { memberLabel } from '@/lib/members'
import { balanceNow, totalPoints } from '@/lib/points'
import { membersOf } from './household'
import { personOrMe } from './inbox'
import { deleteRedemption, readPoints, saveRedemption, setPointsBalance } from './points'
import type { Viewer } from './session'

async function programsWithPeople(householdId: string) {
  const [{ programs, redemptions }, members] = await Promise.all([readPoints(householdId), membersOf(householdId)])
  return {
    programs: programs.map((p) => ({ ...p, person: memberLabel(members.find((m) => m.id === p.ownerId)!) })),
    redemptions,
  }
}

async function findProgram(householdId: string, programId: string) {
  const { programs, redemptions } = await programsWithPeople(householdId)
  const program = programs.find((p) => p.id === programId)
  if (!program) throw new UserFacingError(`No points program has the id "${programId}". Use a programId from get_points`)
  return { program, redemptions }
}

export async function pointsSummary(viewer: Viewer, { person, limit }: { person?: string; limit: number }) {
  const owner = person ? await personOrMe(viewer, person) : undefined
  const points = await programsWithPeople(viewer.householdId)
  const programs = points.programs.filter((p) => !owner || p.ownerId === owner.id)
  const used = points.redemptions.flatMap((r) => {
    const program = programs.find((p) => p.id === r.programId)
    return program ? { ...r, program } : []
  })
  const years = [...new Set(used.map((r) => monthOf(r.day).year))]
  return {
    programs: programs.map((p) => ({
      programId: p.id,
      program: p.name,
      person: p.person,
      balance: balanceNow(p, points.redemptions),
      balanceSavedOn: p.typedOn,
    })),
    totalUsed: totalPoints(used),
    usedByYear: years.map((year) => ({ year, points: totalPoints(used.filter((r) => monthOf(r.day).year === year)) })),
    redemptions: used.slice(0, limit).map(({ id, program, what, points: spent, day }) => ({
      redemptionId: id,
      program: program.name,
      person: program.person,
      description: what,
      points: spent,
      date: day,
    })),
  }
}

export async function savePointsBalance(
  { householdId }: Viewer,
  { programId, balance, today }: { programId: string; balance: number; today: string }
) {
  const { program, redemptions } = await findProgram(householdId, programId)
  await setPointsBalance(householdId, { programId, balance, day: today })
  return { program: program.name, person: program.person, from: balanceNow(program, redemptions), to: balance }
}

export async function logRedemption(
  { householdId }: Viewer,
  { programId, points, date: day, description: what, another }: {
    programId: string
    points: number
    date: string
    description: string
    another: boolean
  }
) {
  const { program, redemptions } = await findProgram(householdId, programId)
  const { id } = await saveRedemption(householdId, { programId, what, points, day, refuseRepeat: !another })
  return {
    redemptionId: id,
    program: program.name,
    person: program.person,
    balance: balanceNow(program, [...redemptions, { id, programId, what, points, day }]),
  }
}

export async function removeRedemption({ householdId }: Viewer, { redemptionId }: { redemptionId: string }) {
  const { id, what, points, day } = await deleteRedemption(householdId, { id: redemptionId })
  return { deleted: id, description: what, points, date: day }
}
