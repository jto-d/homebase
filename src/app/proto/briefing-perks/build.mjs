const { build } = await import(process.env.ESBUILD ?? 'esbuild')
import fs from 'node:fs'
import path from 'node:path'
const repo = path.resolve(import.meta.dirname, '../../../..')
const here = import.meta.dirname
const at = (p) => path.join(here, p)
const find = (p) => ['.ts', '.tsx', '/index.ts'].map((e) => p + e).find((f) => fs.existsSync(f))
const real = {
  name: 'homebase',
  setup(b) {
    b.onResolve({ filter: /\/actions$/ }, () => ({ path: at('src/actions.ts') }))
    b.onResolve({ filter: /^\.\.\/BankStatus$/ }, () => ({ path: at('src/BankStatusSlot.tsx') }))
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: at('shims/navigation.ts') }))
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: at('shims/link.tsx') }))
    b.onResolve({ filter: /^(next-auth\/react|react-plaid-link)$/ }, () => ({ path: at('shims/misc.ts') }))
    b.onResolve({ filter: /^@\// }, (a) => ({ path: find(path.join(repo, 'src', a.path.slice(2))) }))
    b.onLoad({ filter: /updates\/UpdateList\.tsx$/ }, (a) => {
      const code = fs.readFileSync(a.path, 'utf8')
      const next = code
        .replace("u.kind === 'renewal')", "u.kind === 'renewal' || u.kind === 'perk')")
        .replace('switch (update.kind) {', "switch (update.kind) {\n case 'perk': return <PerkUpdate key={update.id} update={update} />")
      if (next.split("'perk'").length !== 3) throw new Error('UpdateList changed')
      return { contents: `import { PerkUpdate } from '${at('src/perks.tsx')}'\n${next}`, loader: 'tsx', resolveDir: path.dirname(a.path) }
    })
  },
}
const out = await build({
  entryPoints: [at('src/main.tsx')], bundle: true, write: false, minify: true, format: 'iife', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [path.join(repo, 'node_modules')], plugins: [real],
  tsconfigRaw: { compilerOptions: { jsx: 'react-jsx' } }, target: 'es2022', logLevel: 'info',
})
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script')
const font = fs.readFileSync(at('inter.woff2')).toString('base64')
const css = fs.readFileSync(path.join(repo, 'src/styles/globals.css'), 'utf8')
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Expiring perks on Briefing</title>
<meta name="claude:search" content="Interactive prototype of a budgeting app's Briefing page with three ways to say that a credit card perk is about to expire. Switch versions with the dark pill or number keys, and pick a situation such as three credits or the last day.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font}) format('woff2')}
:root{color-scheme:light;--font-inter:Inter}
${css}
${fs.readFileSync(at('src/picker.css'), 'utf8')}</style></head><body><div id="root"></div>
<script>{const D=Date,shift=new D(2026,11,25,10,0).getTime()-D.now();globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+shift)}static now(){return D.now()+shift}}}</script>
<script>${js}</script></body></html>`
fs.writeFileSync(at('dist/index.html'), html)

