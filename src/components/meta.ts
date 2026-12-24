export interface ComponentMeta {
  component: string
  whenNotToUse: { when: string; why: string; instead: string }[]
  aliases: string[]
  replaces: string[]
  allowedStyles?: readonly string[]
  example: string
}
