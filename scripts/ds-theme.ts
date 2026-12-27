import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

const ROOT = join(import.meta.dirname, '..')
export const TOKENS_FILE = 'src/lib/tokens.ts'

interface Tree {
  [key: string]: string | number | Tree
}

export function readDesign() {
  const source = readFileSync(join(ROOT, 'DESIGN.md'), 'utf8')
  const frontMatter = source.match(/^---\n([\s\S]*?)\n---\n/)?.[1]
  if (!frontMatter) throw new Error('DESIGN.md has no front matter')
  const raw = parse(frontMatter) as Tree

  function lookup(path: string, seen: string[] = []): string {
    if (seen.includes(path)) throw new Error(`DESIGN.md: circular reference ${[...seen, path].join(' > ')}`)
    const value = path.split('.').reduce<unknown>((node, key) => (node as Tree | undefined)?.[key], raw)
    if (typeof value !== 'string') throw new Error(`DESIGN.md: {${path}} is not a token`)
    return expand(value, [...seen, path])
  }
  function expand(value: string, seen: string[] = []): string {
    return value.replace(/\{([\w.]+)\}/g, (_, path: string) => lookup(path, seen))
  }
  function resolve<T>(node: T): T {
    if (typeof node === 'string') return expand(node) as T
    if (node === null || typeof node !== 'object' || Array.isArray(node)) return node
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, resolve(v)])) as T
  }

  return resolve(raw) as unknown as {
    colors: { primitive: Record<string, string | Record<string, string>> } & Tree
    typography: Record<string, Record<string, string | number>>
    rounded: Record<string, string>
    spacing: Record<string, string>
    motion: Record<string, { duration: string; timingFunction: string }>
    shadows: Record<string, string>
    gradients: Record<string, string>
    shades: Record<string, Record<string, string>>
    icons: Record<string, string>
    deprecated: { typography: Record<string, string> }
  }
}

export function generateTokens(): string {
  const design = readDesign()
  const { primitive, ...roles } = design.colors

  for (const [step, size] of Object.entries(design.spacing)) {
    if (!Number.isNaN(Number(step)) && Number(step) * 8 !== parseFloat(size)) {
      throw new Error(`DESIGN.md: spacing ${step} is ${Number(step) * 8}px in MUI, not ${size}`)
    }
  }

  const aliases = Object.entries(design.deprecated.typography).map(([old, name]) => {
    if (!design.typography[name]) throw new Error(`DESIGN.md: ${old} points at unknown type style ${name}`)
    return [old, design.typography[name]]
  })

  const out: [name: string, value: unknown][] = [
    ['palette', { ...roles, grey: primitive.grey }],
    ['typography', design.typography],
    ['typographyAliases', Object.fromEntries(aliases)],
    ['radius', design.rounded],
    ['space', named(design.spacing)],
    ['shadow', design.shadows],
    ['gradient', design.gradients],
    ['shades', design.shades],
    ['motion', mapValues(design.motion, (m) => `${m.duration} ${m.timingFunction}`)],
    ['icon', mapValues(design.icons, parseFloat)],
    [
      'brand',
      {
        ...primitive,
        accentSoft: (roles.primary as Tree).light,
        shadow: { sm: design.shadows.raised, lg: design.shadows.overlay },
      },
    ],
  ]

  return out.map(([name, value]) => `export const ${name} = ${JSON.stringify(value, null, 2)} as const\n`).join('\n')
}

function named(spacing: Record<string, string>) {
  return Object.fromEntries(Object.entries(spacing).filter(([step]) => Number.isNaN(Number(step))))
}

function mapValues<A, B>(record: Record<string, A>, fn: (value: A) => B): Record<string, B> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, fn(value)]))
}

if (process.argv[1] === import.meta.filename) {
  writeFileSync(join(ROOT, TOKENS_FILE), generateTokens())
  console.log(`Wrote ${TOKENS_FILE}`)
}
