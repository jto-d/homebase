export class UserFacingError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UserFacingError'
  }
}

export function publicMessage(error: unknown): string {
  if (error instanceof UserFacingError) return error.message
  console.error(error)
  return 'Something went wrong'
}
