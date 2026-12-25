'use client'

import { createContext, useContext, useEffect, useEffectEvent, useState } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useStored } from '@/lib/useStored'

const FITS_BESIDE = '(min-width: 1160px)'
const TYPING = 'input, textarea, select, [contenteditable], [role="dialog"], [role="menu"]'
export const TOGGLE_ID = 'sidebar-toggle'

interface Sidebar {
  open: boolean
  floating: boolean
  toggle: () => void
  dismiss: () => void
}

const SidebarContext = createContext<Sidebar>({ open: false, floating: false, toggle: () => {}, dismiss: () => {} })

export const useSidebar = () => useContext(SidebarContext)

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const floating = !useMediaQuery(FITS_BESIDE, { noSsr: true })
  const [saved, save] = useStored('homebase.sidebar', ['shown', 'hidden'])
  const [floatingOpen, setFloatingOpen] = useState(false)
  const open = floating ? floatingOpen : saved === 'shown'

  function toggle() {
    if (floating) setFloatingOpen(!open)
    else save(open ? 'hidden' : 'shown')
    setTimeout(() => document.getElementById(TOGGLE_ID)?.focus({ preventScroll: true }))
  }

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' && floating && open && !e.defaultPrevented) return toggle()
    if (e.key !== '[' || e.metaKey || e.ctrlKey || e.altKey) return
    if (!(e.target as Element).closest?.(TYPING)) toggle()
  })
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKeyDown(e)
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])

  return <SidebarContext value={{ open, floating, toggle, dismiss: () => setFloatingOpen(false) }}>{children}</SidebarContext>
}
