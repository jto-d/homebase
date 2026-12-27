'use client'

import { Children, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import { motion } from '@/lib/tokens'

interface Item {
  el: ReactElement
  leaving: boolean
  fresh: boolean
}

function merge(shown: Item[], children: ReactNode, grow: boolean): Item[] {
  const items = (Children.toArray(children) as ReactElement[]).map((el) => {
    const before = shown.find((s) => s.el.key === el.key)
    return { el, leaving: false, fresh: before ? before.fresh : grow }
  })
  shown.forEach((item, i) => {
    if (items.some((n) => n.el.key === item.el.key)) return
    const previous = shown[i - 1]?.el.key
    items.splice(items.findIndex((n) => n.el.key === previous) + 1, 0, { ...item, leaving: true })
  })
  return items
}

function ExitItem({ leaving, children }: { leaving: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!leaving || !box.current?.contains(document.activeElement)) return
    box.current.closest<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true })
  }, [leaving])

  return (
    <Box ref={box} inert={leaving}>
      {children}
    </Box>
  )
}

export function ExitList({ grow = false, children }: { grow?: boolean; children: ReactNode }) {
  const [last, setLast] = useState(children)
  const [items, setItems] = useState(() => merge([], children, false))
  if (children !== last) {
    setLast(children)
    setItems(merge(items, children, grow))
  }

  return items.map(({ el, leaving, fresh }) => (
    <Collapse
      key={el.key}
      in={!leaving}
      appear={fresh}
      timeout={parseInt(motion.enter)}
      onExited={() => setItems((now) => now.filter((n) => !n.leaving || n.el.key !== el.key))}
    >
      <ExitItem leaving={leaving}>{el}</ExitItem>
    </Collapse>
  ))
}
