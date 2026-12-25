import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './picker.css'

export function Picker({ names, current, onPick }: { names: string[]; current: number; onPick: (i: number) => void }) {
  const nav = useRef<HTMLElement>(null)
  const [box, setBox] = useState({ width: 0, left: 0 })
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const measure = () => {
      const el = nav.current?.querySelector<HTMLElement>('[data-active]')
      if (el) setBox({ width: el.offsetWidth, left: el.offsetLeft })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [current])

  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)))
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return
      const n = parseInt(e.key, 10)
      if (n >= 1 && n <= names.length) onPick(n - 1)
      else if (e.key === 'ArrowRight') onPick((current + 1) % names.length)
      else if (e.key === 'ArrowLeft') onPick((current - 1 + names.length) % names.length)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [current, names, onPick])

  return (
    <nav ref={nav} className="proto-picker" aria-label="Prototype variants" data-position="top" data-ready={ready || undefined}>
      <span className="proto-picker-highlight" aria-hidden="true" style={{ width: box.width, transform: `translateX(${box.left}px)` }} />
      {names.map((name, i) => (
        <button
          key={name}
          type="button"
          className="proto-picker-item"
          data-active={i === current || undefined}
          aria-current={i === current || undefined}
          onClick={() => onPick(i)}
        >
          {name}
        </button>
      ))}
    </nav>
  )
}
