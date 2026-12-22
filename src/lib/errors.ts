/**
 * An error safe to send to the client verbatim.
 *
 * Every other error is masked — right for anything unplanned (a Prisma failure
 * would leak table names), but it would also swallow pairing-flow messages like
 * "This invite has already been used". Throw this for anything a user is meant to
 * read, a plain Error for everything else.
 *
 * Unmasked in two places: the maskError hook in src/app/api/graphql/route.ts, and
 * `publicMessage` below, which server actions and the MCP tools use.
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
