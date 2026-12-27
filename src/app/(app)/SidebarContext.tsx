'use client'

import { createContext, useContext, useEffect, useEffectEvent, useState } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { FITS_BESIDE } from '@/lib/sx'
import { useStored } from '@/lib/useStored'

const TYPING = 'input, textarea, select, [contenteditable]'
const ON_TOP = '[role="dialog"], [role="menu"], [role="listbox"]'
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
    const focused = document.activeElement
    const follow = !focused || focused === document.body || focused.id === TOGGLE_ID || focused.closest('nav')
    if (floating) setFloatingOpen(!open)
    else save(open ? 'hidden' : 'shown')
    if (follow) setTimeout(() => document.getElementById(TOGGLE_ID)?.focus({ preventScroll: true }))
  }

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' && floating && open && !e.defaultPrevented) return toggle()
    if (e.key !== '[' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    if (!(e.target as Element).closest?.(TYPING) && !document.querySelector(ON_TOP)) toggle()
  })
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKeyDown(e)
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])

  return <SidebarContext value={{ open, floating, toggle, dismiss: () => setFloatingOpen(false) }}>{children}</SidebarContext>
}
