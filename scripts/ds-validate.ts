/**
 * Checks UI code against DESIGN.md and every component's .meta.ts. Run with `pnpm ds:validate`.
 *
 * Known errors live in ds-baseline.json. Anything beyond them fails.
 *   (no flag)  check everything, then shrink the baseline to what is left
 *   --hook     check the one file named in the hook JSON on stdin, exit 2 on errors
 *   --ci       check everything, never write, and fail if the baseline could shrink
 */
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'
import type { ComponentMeta } from '../src/components/meta.ts'
import { generateTokens, readDesign, TOKENS_FILE } from './ds-theme.ts'

const ROOT = join(import.meta.dirname, '..')
const BASELINE = join(ROOT, 'ds-baseline.json')

interface Finding {
  file: string
  line: number
  rule: string
  /** The offending source. With file and rule, it identifies the finding in the baseline. */
  text: string
  message: string
}

// ---- What DESIGN.md and the metadata say ----

const design = readDesign()
const prose = readFileSync(join(ROOT, 'DESIGN.md'), 'utf8')

/** `text.tertiary` → its description and Avoid line, from the bullets in DESIGN.md. */
const docs = new Map<string, string>()
for (const [, names, body] of prose.matchAll(/^- (\*\*[^:\n]+\*\*): ((?:.+\n?)(?:  .+\n?)*)/gm)) {
  for (const [, name] of names.matchAll(/\*\*([\w.]+)\*\*/g)) docs.set(name, body.replace(/\s+/g, ' ').trim())
}
const describe = (name: string) => {
  const doc = docs.get(name)?.split(' - Avoid:')[0]
  return doc ? `${name} (${doc.replace(/\.$/, '')})` : name
}

const { primitive, ...roleTree } = design.colors
const roles = flatten(roleTree)
const primitives = flatten(primitive)

const componentFolders = [...(prose.split('\n## Components\n')[1]?.split('\n## ')[0] ?? '').matchAll(/`(src\/[\w/-]+)`/g)].map((m) => m[1])
if (componentFolders.length === 0) throw new Error('DESIGN.md lists no component folders under ## Components')

/** Every file under a folder, as paths from the repo root. */
const walk = (dir: string) => readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' }).map((f) => `${dir}/${f}`)

const metas = new Map<string, ComponentMeta & { file: string }>()
for (const file of new Set(componentFolders.flatMap((dir) => walk(dir).filter((f) => f.endsWith('.meta.ts'))))) {
  const module = (await import(pathToFileURL(join(ROOT, file)).href)) as Record<string, ComponentMeta>
  for (const meta of Object.values(module)) {
    if (meta?.component) metas.set(meta.component, { ...meta, file: file.replace('.meta.ts', '.tsx') })
  }
}

function flatten(tree: object, prefix = ''): Map<string, string> {
  return new Map(
    Object.entries(tree).flatMap(([key, value]) =>
      typeof value === 'object' ? [...flatten(value, `${prefix}${key}.`)] : [[prefix + key, String(value)] as const]
    )
  )
}

// ---- Which token to use instead ----

function normalizeColor(value: string): string {
  let hex = value.toLowerCase().replace(/\s/g, '')
  if (/^#[0-9a-f]{3}$/.test(hex)) hex = '#' + [...hex.slice(1)].map((c) => c + c).join('')
  return hex
}

function toOklch(hex: string): [number, number, number] | null {
  if (!/^#[0-9a-f]{6}$/.test(hex)) return null
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(A, B),
    ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
  ]
}

/** Same thresholds the palette was merged with: 0.02 lightness and chroma, 10° of hue unless gray. */
function near(a: string, b: string): boolean {
  const [x, y] = [toOklch(a), toOklch(b)]
  if (!x || !y) return false
  const hue = Math.min(Math.abs(x[2] - y[2]), 360 - Math.abs(x[2] - y[2]))
  return Math.abs(x[0] - y[0]) <= 0.02 && Math.abs(x[1] - y[1]) <= 0.02 && (hue <= 10 || (x[1] < 0.02 && y[1] < 0.02))
}

function suggestColor(value: string): string {
  const color = normalizeColor(value)
  const all = [...roles]
  let names = all.filter(([, v]) => normalizeColor(v) === color).map(([name]) => name)
  if (names.length === 0) names = all.filter(([, v]) => near(color, normalizeColor(v))).map(([name]) => name)
  if (names.length === 0) return 'No role has this color. Pick a role from DESIGN.md by its job.'
  if (names.length === 1) return `Use ${describe(names[0])}.`
  return `Choose by job: ${names.map(describe).join('; ')}.`
}

function suggestSize(value: number, scale: Record<string, string>, prefix: string): string {
  const close = Object.entries(scale).filter(([, size]) => Math.abs(parseFloat(size) - value) <= 1)
  const exact = close.filter(([, size]) => parseFloat(size) === value)
  const names = (exact.length ? exact : close).map(([name, size]) => `${describe(prefix + name)} ${size}`)
  if (names.length === 0) return `Allowed: ${Object.entries(scale).map(([n, s]) => `${prefix}${n} ${s}`).join(', ')}.`
  return names.length === 1 ? `Use ${names[0]}.` : `Choose by job: ${names.join('; ')}.`
}

// ---- Checking one file ----

const COLOR_PROPS = /^(color|bgcolor|background|backgroundColor|border\w*Color|outlineColor|fill|stroke|valueColor)$/
const SPACE_PROPS = /^([mp][xytrbl]?|(margin|padding)(Top|Right|Bottom|Left)?|gap|rowGap|columnGap|spacing)$/
const RAW_COLOR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgb|hsl)a?\([^)]*\)|\bokl(?:ch|ab)\([^)]*\)/gi

function checkFile(file: string): Finding[] {
  const source = ts.createSourceFile(file, readFileSync(join(ROOT, file), 'utf8'), ts.ScriptTarget.Latest, true)
  const findings: (Finding & { at: number })[] = []
  const imports = new Map<string, string>()
  const objects = new Map<string, ts.ObjectLiteralExpression>()
  const perView = new Map<string, number>()
  /** Properties already reported as `restyle`. Their values don't need a second error. */
  const restyled = new Map<ts.Node, Finding>()

  function report(node: ts.Node, rule: string, message: string) {
    const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1
    const text = node.getText().replace(/\s+/g, ' ').slice(0, 160)
    findings.push({ file, line, rule, text, message, at: node.getStart() })
  }

  function visit(node: ts.Node): void {
    if (ts.isImportDeclaration(node)) {
      const from = (node.moduleSpecifier as ts.StringLiteral).text
      const clause = node.importClause
      if (clause?.name) imports.set(clause.name.text, from)
      if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
        for (const item of clause.namedBindings.elements) imports.set(item.name.text, from)
      }
      return
    }
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const object = unwrap(node.initializer)
      if (ts.isObjectLiteralExpression(object)) objects.set(node.name.text, object)
    }
    if (restyled.has(node)) return
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      for (const [color] of node.text.matchAll(RAW_COLOR)) {
        if (file.endsWith('.tsx') && propertyOf(node) === 'boxShadow') continue // raw-shadow covers it
        report(node, 'raw-color', `${color} is a raw color. ${suggestColor(color)}`)
      }
    }
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) checkAccess(node)
    if (ts.isPropertyAssignment(node) && file.endsWith('.tsx')) {
      checkStyle(node, node.name.getText().replace(/['"]/g, ''), node.initializer)
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) checkElement(node)
    ts.forEachChild(node, visit)
  }

  /** `brand.teal[700]`, a raw scale that predates the roles, and `theme.palette.grey[500]`. */
  function checkAccess(node: ts.PropertyAccessExpression | ts.ElementAccessExpression) {
    if (node.parent && (ts.isPropertyAccessExpression(node.parent) || ts.isElementAccessExpression(node.parent)) && node.parent.expression === node) return
    const text = node.getText()
    const palettePath = text.match(/\bpalette\.([\w.[\]'"]+)$/)?.[1].replace(/\[['"]?(\w+)['"]?\]/g, '.$1')
    if (palettePath && imports.get('palette') === undefined && !roles.has(palettePath)) {
      report(node, 'unknown-token', `${palettePath} is not a role in DESIGN.md. ${suggestPath(palettePath)}`)
    }
    if (!/^brand\b/.test(text) || !/lib\/(theme|tokens)$/.test(imports.get('brand') ?? '')) return
    const path = text.replace(/^brand\.?/, '').replace(/\[(\w+)\]/g, '.$1')
    const shadow = { 'shadow.sm': 'shadow.raised', 'shadow.lg': 'shadow.overlay' }[path]
    const value = path === 'accentSoft' ? roles.get('primary.light') : primitives.get(path)
    report(node, 'deprecated-token', `${text} is a raw value, not a role. ${shadow ? `Use ${describe(shadow)}.` : value ? suggestColor(value) : 'Pick a role from DESIGN.md.'}`)
  }

  function checkStyle(node: ts.Node, prop: string, initializer: ts.Expression) {
    for (const value of literals(initializer)) {
      const text = ts.isStringLiteralLike(value) ? value.text : value.getText()
      const px = /^-?[\d.]+(px)?$/.test(text) ? Math.abs(parseFloat(text)) : null
      const isNumber = !ts.isStringLiteralLike(value)

      const isPath = /^[a-z]\w*(\.\w+)+$/i.test(text)
      // A bare word is only a color inside `sx`: elsewhere it can be data, or a MUI prop like `color="error"`.
      const isWord = /^[a-z]+$/i.test(text) && !/^(transparent|inherit|currentcolor|none|initial|unset)$/i.test(text) && insideSx(node)
      if (COLOR_PROPS.test(prop) && !roles.has(text) && (isPath || isWord)) {
        report(node, 'unknown-token', `${text} is not a role in DESIGN.md. ${suggestPath(text)}`)
      }
      if (prop === 'fontSize' && px !== null) {
        report(node, 'raw-type', `Font size is set by a Typography variant, or by icon.* on an icon. ${/Icon\b/.test(enclosingTag(node)) ? suggestSize(px, design.icons, 'icon.') : suggestType(px)}`)
      }
      if (prop === 'fontWeight' && px !== null && !styleValues('fontWeight').has(text)) {
        report(node, 'raw-type', `No type style uses weight ${text}. Use one of ${[...styleValues('fontWeight')].join(', ')}.`)
      }
      if (/^(lineHeight|letterSpacing)$/.test(prop) && !styleValues(prop).has(text) && text !== 'normal') {
        report(node, 'raw-type', `${prop} ${text} isn't in any type style. Use a Typography variant from DESIGN.md.`)
      }
      if (prop === 'borderRadius' && px !== 0 && text !== 'inherit') {
        // A bare number is multiplied by MUI's shape radius.
        const size = px === null ? null : isNumber ? px * parseFloat(design.rounded.field) : px
        report(node, 'raw-radius', size === null
          ? `Compose corners from radius.* in DESIGN.md.`
          : suggestSize(size >= 999 ? parseFloat(design.rounded.pill) : size, design.rounded, 'radius.'))
      }
      if (prop === 'boxShadow' && text !== 'none' && !ts.isTemplateExpression(value)) {
        report(node, 'raw-shadow', `Use one of ${Object.keys(design.shadows).map((name) => describe(`shadow.${name}`)).join('; ')}.`)
      }
      if (/^(transition|transitionDuration|animation)$/.test(prop) && /\d(ms|s)\b/.test(text)) {
        report(node, 'raw-motion', `Use one of ${Object.keys(design.motion).map((name) => describe(`motion.${name}`)).join('; ')}.`)
      }
      if (SPACE_PROPS.test(prop) && !onScale(text, isNumber)) {
        report(node, 'raw-spacing', suggestSpace(text, isNumber))
      }
    }
  }

  function checkElement(node: ts.JsxOpeningElement | ts.JsxSelfClosingElement) {
    const tag = node.tagName.getText()
    const from = imports.get(tag) ?? ''
    const isMui = from.startsWith('@mui/material')
    const attrs = new Map<string, ts.JsxAttribute>()
    for (const attr of node.attributes.properties) if (ts.isJsxAttribute(attr)) attrs.set(attr.name.getText(), attr)

    for (const meta of metas.values()) {
      if (meta.file !== file && meta.replaces.includes(tag) && (isMui || /^[a-z]/.test(tag))) {
        report(node.tagName, 'use-component', `Use <${meta.component}> instead of ${isMui ? "MUI's " : ''}<${tag}>. See ${meta.file.replace('.tsx', '.meta.ts')}.`)
      }
    }

    for (const [name, attr] of attrs) {
      const value = attr.initializer && (ts.isJsxExpression(attr.initializer) ? attr.initializer.expression : attr.initializer)
      if (value && name !== 'sx') checkStyle(attr, name, value as ts.Expression)
    }

    if (tag === 'Typography' && isMui) checkTypography(node, attrs)

    const meta = metas.get(tag)
    if (!meta || isMui || meta.file === file) return
    checkCall(node, meta, attrs)
  }

  function checkTypography(node: ts.JsxOpeningElement | ts.JsxSelfClosingElement, attrs: Map<string, ts.JsxAttribute>) {
    const color = attrs.get('color')
    if (color && attrValues(color).some((v) => v.includes('.'))) {
      report(color, 'ignored-color', `MUI 9 ignores palette paths in Typography's color prop, so the text renders black. Use sx={{ color: ${color.initializer?.getText().replace(/[{}]/g, '')} }}.`)
    }
    const variant = attrs.get('variant')
    if (!variant) {
      const spreads = node.attributes.properties.some(ts.isJsxSpreadAttribute)
      if (!spreads) report(node.tagName, 'unnamed-type', "Typography with no variant falls back to MUI's 16px. Name a type style from DESIGN.md.")
      return
    }
    for (const name of attrValues(variant)) {
      if (name in design.typography || name === 'inherit') continue
      const replacement = design.deprecated.typography[name]
      if (replacement) report(variant, 'deprecated-token', `${name} is an old name. Use ${describe(replacement)}.`)
      else report(variant, 'unknown-token', `${name} is not a type style in DESIGN.md. Use one of ${Object.keys(design.typography).join(', ')}.`)
    }
  }

  /** The metadata of the component being called: what it accepts, and its limits. */
  function checkCall(node: ts.JsxOpeningElement | ts.JsxSelfClosingElement, meta: ComponentMeta & { file: string }, attrs: Map<string, ts.JsxAttribute>) {
    const see = `See ${meta.file.replace('.tsx', '.meta.ts')}.`
    const hints = meta.whenNotToUse.map((w) => `${w.when}? ${w.why} Use ${w.instead}.`).join(' ')

    for (const [name, allowed] of [['sx', meta.allowedStyles], ['style', meta.allowedStyles]] as const) {
      const attr = attrs.get(name)
      if (!allowed || !attr?.initializer || !ts.isJsxExpression(attr.initializer) || !attr.initializer.expression) continue
      for (const property of styleKeys(attr.initializer.expression)) {
        const key = property.name!.getText().replace(/['"]/g, '')
        if (allowed.includes(key)) continue
        const text = property.getText()
        const finding = `<${meta.component}> doesn't take \`${key}\` from its caller, only ${allowed.join(', ')}. ${hints} ${see}`
        const line = source.getLineAndCharacterOfPosition(property.getStart()).line + 1
        if (restyled.has(property)) continue
        restyled.set(property, { file, line, rule: 'restyle', text: `<${meta.component}> ${text.replace(/\s+/g, ' ').slice(0, 140)}`, message: finding.replace(/\s+/g, ' ') })
      }
    }
    const className = attrs.get('className')
    if (className && meta.allowedStyles) {
      const extra = attrValues(className).flatMap((v) => v.split(/\s+/)).filter((c) => c && !meta.allowedClasses?.includes(c))
      if (extra.length) report(className, 'restyle', `<${meta.component}> doesn't take the class ${extra.join(' ')}. ${see}`)
    }

    const max = meta.limits?.maxLabelChars
    if (max && ts.isJsxOpeningElement(node)) {
      const children = node.parent.children
      const label = children.map((c) => (ts.isJsxText(c) ? c.text : '')).join('').replace(/\s+/g, ' ').trim()
      if (label.length > max) report(node.parent, 'label-length', `"${label}" is ${label.length} characters. Shorten it to ${max}.`)
    }
    const view = meta.limits?.maxPerView
    if (view) {
      const attr = attrs.get(view.prop)
      const hit = attr && (view.value === true ? !attr.initializer || attr.initializer.getText() === '{true}' : attrValues(attr).includes(view.value))
      const count = (perView.get(meta.component) ?? 0) + (hit ? 1 : 0)
      perView.set(meta.component, count)
      if (hit && count > view.max) report(attr, 'per-view', `Keep ${view.max} <${meta.component} ${view.prop}> in this file; this is number ${count}. ${see}`)
    }
  }

  /** Every property an `sx` value can set, following arrays, conditions, spreads and local consts. */
  function styleKeys(expression: ts.Expression): ts.ObjectLiteralElementLike[] {
    const node = unwrap(expression)
    if (ts.isIdentifier(node)) return objects.has(node.text) ? styleKeys(objects.get(node.text)!) : []
    if (ts.isConditionalExpression(node)) return [...styleKeys(node.whenTrue), ...styleKeys(node.whenFalse)]
    if (ts.isBinaryExpression(node)) return styleKeys(node.right)
    if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap((e) => styleKeys(ts.isSpreadElement(e) ? e.expression : e))
    if (!ts.isObjectLiteralExpression(node)) return []
    return node.properties.flatMap((p) => (ts.isSpreadAssignment(p) ? styleKeys(p.expression) : p.name ? [p] : []))
  }

  visit(source)
  // A shared `const cellSx` is visited before the component that receives it, so drop those here.
  const covered = (at: number) => [...restyled.keys()].some((n) => at >= n.getStart() && at < n.end)
  const rest = findings.filter((f) => !covered(f.at)).map(({ at, ...finding }) => finding)
  return [...rest, ...restyled.values()].sort((a, b) => a.line - b.line)
}

function propertyOf(node: ts.Node): string {
  for (let n: ts.Node | undefined = node; n; n = n.parent) if (ts.isPropertyAssignment(n)) return n.name.getText()
  return ''
}

function insideSx(node: ts.Node): boolean {
  for (let n: ts.Node | undefined = node.parent; n; n = n.parent) if (ts.isJsxAttribute(n)) return /^(sx|style)$/.test(n.name.getText())
  return false
}

function unwrap(node: ts.Expression): ts.Expression {
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) node = node.expression
  return node
}

/** The literal values an expression can produce, including breakpoint objects like `{ xs: 2, sm: 2.5 }`. */
function literals(expression: ts.Expression): ts.Expression[] {
  const node = unwrap(expression)
  if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node) || ts.isTemplateExpression(node)) return [node]
  if (ts.isPrefixUnaryExpression(node) && ts.isNumericLiteral(node.operand)) return [node]
  if (ts.isConditionalExpression(node)) return [...literals(node.whenTrue), ...literals(node.whenFalse)]
  if (ts.isBinaryExpression(node) && ['??', '||', '&&'].includes(node.operatorToken.getText())) return [...literals(node.left), ...literals(node.right)]
  if (ts.isObjectLiteralExpression(node) && node.properties.length > 0 && node.properties.every((p) => ts.isPropertyAssignment(p) && /^(xs|sm|md|lg|xl)$/.test(p.name.getText()))) {
    return node.properties.flatMap((p) => literals((p as ts.PropertyAssignment).initializer))
  }
  return []
}

function attrValues(attr: ts.JsxAttribute): string[] {
  if (!attr.initializer) return []
  if (ts.isStringLiteral(attr.initializer)) return [attr.initializer.text]
  if (!ts.isJsxExpression(attr.initializer) || !attr.initializer.expression) return []
  return literals(attr.initializer.expression).flatMap((v) => (ts.isStringLiteralLike(v) ? [v.text] : []))
}

function enclosingTag(node: ts.Node): string {
  for (let n: ts.Node | undefined = node; n; n = n.parent) {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) return n.tagName.getText()
  }
  return ''
}

function styleValues(prop: string): Set<string> {
  return new Set(Object.values(design.typography).flatMap((style) => (prop in style ? [String(style[prop])] : [])))
}

function suggestType(px: number): string {
  return suggestSize(px, Object.fromEntries(Object.entries(design.typography).map(([name, s]) => [name, String(s.fontSize)])), '')
}

function suggestPath(path: string): string {
  const [root, step] = path.split('.')
  const raw = root === 'grey' ? primitives.get(`zinc.${step}`) : undefined
  if (raw) return suggestColor(raw)
  const names = [...roles.keys()].filter((name) => name.split('.')[0] === root)
  return names.length ? `Use one of ${names.join(', ')}.` : 'Pick a role from DESIGN.md by its job.'
}

const steps = Object.entries(design.spacing).filter(([step]) => !Number.isNaN(Number(step)))

function onScale(text: string, isNumber: boolean): boolean {
  if (isNumber) return Number(text) === 0 || steps.some(([step]) => Number(step) === Math.abs(Number(text)))
  return !/\d(px|rem|em)\b/.test(text) || text === '0px'
}

function suggestSpace(text: string, isNumber: boolean): string {
  const scale = steps.map(([step]) => Number(step)).sort((a, b) => a - b).join(', ')
  const fixed = /^-?[\d.]+px$/.test(text) || isNumber
  if (!fixed) return `${text} is raw spacing. Split it into px, pt and pb with numbers from the scale: ${scale}. space.dialogInset is the side padding of a dialog.`
  const px = Math.abs(parseFloat(text)) * (isNumber ? 8 : 1)
  if (`${px}px` === design.spacing.dialogInset) return `Use ${describe('space.dialogInset')}.`
  const close = steps.filter(([, size]) => Math.abs(parseFloat(size) - px) <= 1)
  return `${px}px is ${close.some(([, s]) => parseFloat(s) === px) ? 'written as a raw value' : 'not on the spacing scale'}. Use ${close.length ? close.map(([step]) => step).join(' or ') : `one of ${scale}`}.`
}

// ---- Whole-repo checks ----

/** Never goes in the baseline: DESIGN.md and tokens.ts have to agree. */
function checkGenerated(): string | null {
  const path = join(ROOT, TOKENS_FILE)
  if (existsSync(path) && readFileSync(path, 'utf8') === generateTokens()) return null
  return `${TOKENS_FILE}:1 stale-tokens It doesn't match DESIGN.md. Edit DESIGN.md, never this file, then run \`pnpm ds:theme\`.`
}

function checkMetaExists(file: string): Finding[] {
  if (!file.endsWith('.tsx') || !componentFolders.some((dir) => file.startsWith(`${dir}/`))) return []
  if (existsSync(join(ROOT, file.replace('.tsx', '.meta.ts')))) return []
  return [{ file, line: 1, rule: 'missing-meta', text: basename(file), message: `Add ${basename(file, '.tsx')}.meta.ts next to it. Its shape is in src/components/meta.ts.` }]
}

const isUiFile = (file: string) => /^src\/.*\.tsx?$/.test(file) && !/^src\/(server|app\/api)\//.test(file) && file !== TOKENS_FILE

function check(file: string): Finding[] {
  return [...checkMetaExists(file), ...checkFile(file)]
}

// ---- Baseline ----

type Baseline = Record<string, Record<string, number>>
const keyOf = (f: Finding) => `${f.rule}: ${f.text}`

function count(findings: Finding[]): Baseline {
  const counts: Baseline = {}
  for (const f of findings) {
    counts[f.file] ??= {}
    counts[f.file][keyOf(f)] = (counts[f.file][keyOf(f)] ?? 0) + 1
  }
  return counts
}

function sorted<T>(record: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1)))
}

function save(baseline: Baseline) {
  const files = Object.entries(baseline).filter(([, entries]) => Object.keys(entries).length > 0)
  const tidy = sorted(Object.fromEntries(files.map(([file, entries]) => [file, sorted(entries)])))
  const next = JSON.stringify(tidy, null, 2) + '\n'
  if (!existsSync(BASELINE) || readFileSync(BASELINE, 'utf8') !== next) writeFileSync(BASELINE, next)
}

// ---- Run ----

const hook = process.argv.includes('--hook')
const ci = process.argv.includes('--ci') || !!process.env.CI

let files: string[]
if (hook) {
  const edited = JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path as string | undefined
  if (!edited || !existsSync(edited)) process.exit(0)
  const file = relative(ROOT, realpathSync(edited))
  if (!/^src\/.*\.tsx?$/.test(file)) process.exit(0)
  files = isUiFile(file) ? [file] : []
} else {
  files = walk('src').filter(isUiFile).sort()
}

const findings = files.flatMap(check)
const counts = count(findings)
const firstRun = !existsSync(BASELINE) && !ci && !hook
const baseline: Baseline = firstRun ? counts : existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}

const fresh = findings.filter((f) => counts[f.file][keyOf(f)] > (baseline[f.file]?.[keyOf(f)] ?? 0))
const errors = fresh.map((f) => {
  const known = baseline[f.file]?.[keyOf(f)] ?? 0
  const note = known ? ` (${known} of ${counts[f.file][keyOf(f)]} like this were already here)` : ''
  return `${f.file}:${f.line} ${f.rule} ${f.message}${note}\n    ${f.text}`
})
const stale = checkGenerated()
if (stale) errors.unshift(stale)

// Lower every checked entry to what is still there. A full run also drops files that are gone.
const shrunk: Baseline = hook ? { ...baseline } : {}
for (const file of files) {
  const left = Object.entries(baseline[file] ?? {})
    .map(([key, known]) => [key, Math.min(known, counts[file]?.[key] ?? 0)] as const)
    .filter(([, known]) => known > 0)
  shrunk[file] = Object.fromEntries(left)
}
const total = (b: Baseline) => Object.values(b).reduce((sum, entries) => sum + Object.values(entries).reduce((a, n) => a + n, 0), 0)

if (ci && total(shrunk) < total(baseline)) {
  errors.push('ds-baseline.json:1 stale-baseline It lists errors that are fixed. Run `pnpm ds:validate` and commit the smaller file.')
}
if (!ci && (hook || firstRun || errors.length === 0)) save(shrunk)

if (errors.length > 0) {
  console.error(`${errors.join('\n')}\n\n${errors.length} new design system ${errors.length === 1 ? 'error' : 'errors'}. Fix ${errors.length === 1 ? 'it' : 'them'}; don't edit ds-baseline.json.`)
  process.exit(hook ? 2 : 1)
}
if (!hook) console.log(`Design system: ${files.length} files, no new errors, ${total(shrunk)} known ones left in ds-baseline.json.`)
