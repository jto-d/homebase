export interface ComponentMeta {
  component: string
  whenNotToUse: { when: string; why: string; instead: string }[]
  limits?: {
    maxLabelChars?: number
    maxPerView?: { prop: string; value: string | true; max: number }
  }
  aliases: string[]
  replaces: string[]
  allowedStyles?: readonly string[]
  allowedClasses?: readonly string[]
  example: string
}
