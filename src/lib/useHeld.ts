import { useState } from 'react'

export function useHeld<T>(value: T | null): [held: T | null, forget: () => void] {
  const [held, setHeld] = useState(value)
  if (value != null && value !== held) setHeld(value)
  return [value ?? held, () => setHeld(null)]
}
