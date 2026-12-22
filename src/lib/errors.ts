/**
 * An error safe to send to the client verbatim.
 *
 * Every other error is masked by `publicMessage` below — right for anything
 * unplanned (a Prisma failure would leak table names). Throw this for anything a
 * user is meant to read, a plain Error for everything else.
 */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UserFacingError'
  }
}

/** What a caller may see of a caught error. Anything unplanned is logged and masked. */
export function publicMessage(error: unknown): string {
  if (error instanceof UserFacingError) return error.message
  console.error(error)
  return 'Something went wrong'
}
