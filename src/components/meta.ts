/**
 * What scripts/ds-validate.ts knows about a component. Each reusable component has
 * a `<Name>.meta.ts` next to it. The app itself never imports these.
 */
export interface ComponentMeta {
  component: string
  /** Mistakes to stop repeating. Each says why, and what to use instead. */
  whenNotToUse: { when: string; why: string; instead: string }[]
  /** Numbers only, so they can be checked. */
  limits?: {
    maxLabelChars?: number
    /** Counted per file. */
    maxPerView?: { prop: string; value: string | true; max: number }
  }
  /** Other names people search for. */
  aliases: string[]
  /** Lowercase is an HTML element, uppercase is a MUI component. */
  replaces: string[]
  /** The `sx` keys a caller may pass. Leave out for a layout primitive, which takes any. */
  allowedStyles?: readonly string[]
  allowedClasses?: readonly string[]
  /** Copied from a call site that follows the rules. */
  example: string
}
