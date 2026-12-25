'use client'

import { useSyncExternalStore } from 'react'

const CHANGED = 'homebase:stored'
const memory = new Map<string, string>()

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return memory.get(key) ?? null
  }
}

function write(key: string, value: string) {
  memory.set(key, value)
  try {
    localStorage.setItem(key, value)
  } catch {}
  window.dispatchEvent(new Event(CHANGED))
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(CHANGED, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(CHANGED, onChange)
  }
}

export function useStored<T extends string>(key: string, options: readonly [T, ...T[]]): [T, (value: T) => void] {
  const saved = useSyncExternalStore(subscribe, () => read(key), () => null)
  return [options.find((o) => o === saved) ?? options[0], (value) => write(key, value)]
}
