'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import './picker.css'
import { HouseholdProvider } from '@/app/(app)/HouseholdContext'
import { PageHeader } from '@/app/(app)/PageHeader'
import { PersonSwitch } from '@/app/(app)/PersonSwitch'
import { TopNav } from '@/app/(app)/TopNav'
import { Segmented, Stack } from '@/components/ui'
import { ByCard } from './ByCard'
import { ByCategory } from './ByCategory'
import { DEFAULT_VALUES, oneDecimal, type Values } from './data'
import { WhatToChange } from './WhatToChange'

const VARIANTS = [
  { name: 'By category', id: 'by-category', View: ByCategory },
  { name: 'By card', id: 'by-card', View: ByCard },
  { name: 'What to change', id: 'what-to-change', View: WhatToChange },
]
const jack = { id: 'jack', name: 'Jack', email: 'jack@example.com', color: 'teal' }
const christina = { id: 'christina', name: 'Christina', email: 'christina@example.com', color: 'amber' }
const fromHash = () => Math.max(0, VARIANTS.findIndex((v) => `#${v.id}` === location.hash))

function Picker({ current, onPick }: { current: number; onPick: (i: number) => void }) {
  const nav = useRef<HTMLElement>(null)
  const highlight = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const move = () => {
      const el = nav.current!.querySelectorAll<HTMLElement>('.proto-picker-item')[current]!
      highlight.current!.style.width = `${el.offsetWidth}px`
      highlight.current!.style.transform = `translateX(${el.offsetLeft}px)`
    }
    move()
    addEventListener('resize', move)
    return () => removeEventListener('resize', move)
  }, [current])
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute('data-ready', '')))
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return
      const n = parseInt(e.key, 10)
      if (n >= 1 && n <= VARIANTS.length) onPick(n - 1)
      else if (e.key === 'ArrowRight') onPick((current + 1) % VARIANTS.length)
      else if (e.key === 'ArrowLeft') onPick((current - 1 + VARIANTS.length) % VARIANTS.length)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [current, onPick])
  return (
    <nav ref={nav} className="proto-picker" aria-label="Prototype variants">
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {VARIANTS.map((v, i) => (
        <button key={v.id} type="button" className="proto-picker-item" data-active={i === current ? '' : undefined} aria-current={i === current ? 'true' : undefined} onClick={() => onPick(i)}>
          {v.name}
        </button>
      ))}
    </nav>
  )
}

function Panel({ values, setValues, in2027, setIn2027 }: { values: Values; setValues: (v: Values) => void; in2027: boolean; setIn2027: (v: boolean) => void }) {
  const [copied, setCopied] = useState(false)
  const names = { chase: 'Chase points', united: 'United miles', aeroplan: 'Aeroplan points' }
  const copy = () =>
    navigator.clipboard.writeText(Object.entries(values).map(([k, v]) => `${k}: ${v}¢`).join(' · ')).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }, () => {})
  return (
    <details className="proto-panel">
      <summary>Point values</summary>
      <div>
        {(Object.keys(names) as (keyof Values)[]).map((k) => (
          <label key={k}>
            {names[k]}
            <output>{oneDecimal(values[k])}¢</output>
            <input id={`value-${k}`} type="range" min={0.5} max={2.5} step={0.1} value={values[k]} onChange={(e) => setValues({ ...values, [k]: Number(e.target.value) })} />
          </label>
        ))}
        <label className="check">
          <input id="in-2027" type="checkbox" checked={in2027} onChange={(e) => setIn2027(e.target.checked)} />
          Show rates from January 1
        </label>
        <p>What you spend and which cards you use are made up here. Earning rates come from the banks’ pages, but online shopping is a guess for your Bank of America 3% category.</p>
        <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy values'}</button>
      </div>
    </details>
  )
}

export function Proto() {
  const [current, setCurrent] = useState(fromHash)
  const [person, setPerson] = useState('jack')
  const [values, setValues] = useState(DEFAULT_VALUES)
  const [in2027, setIn2027] = useState(false)
  const [view, setView] = useState('cards')
  const isPhone = useMediaQuery((t: Theme) => t.breakpoints.down('md'), { noSsr: true })
  const { View } = VARIANTS[current]!
  function pick(i: number) {
    setCurrent(i)
    location.hash = VARIANTS[i]!.id
  }
  return (
    <HouseholdProvider value={{ me: jack, partner: christina, members: [jack, christina], budgetStart: null, waitingCount: 2, banks: [], syncing: false }}>
      <TopNav width={1080} />
      <Box component="main" sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 1, md: 3 }, pb: 8 }}>
        <Stack gap={3} sx={{ maxWidth: 1080, mx: 'auto' }}>
          <PageHeader
            heading={<Typography variant="pageTitle">Accounts</Typography>}
            people={<PersonSwitch value={person} onChange={setPerson} />}
            add={{ label: 'Add account', onClick: () => {} }}
          />
          <Box><Segmented value={view} onChange={setView} options={[{ value: 'accounts', label: 'Accounts' }, { value: 'cards', label: 'Cards' }]} /></Box>
          {view === 'cards' ? (
            <View key={`${current} ${person}`} person={person} values={values} in2027={in2027} isPhone={isPhone} />
          ) : (
            <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>Your accounts stay as they are today.</Typography>
          )}
        </Stack>
      </Box>
      <Panel {...{ values, setValues, in2027, setIn2027 }} />
      <Picker current={current} onPick={pick} />
    </HouseholdProvider>
  )
}
