import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './picker.css'

export function Picker({ names, current, onPick, top }: { names: string[]; current: number; onPick: (i: number) => void; top: boolean }) {
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const [spot, setSpot] = useState({ left: 0, width: 0 })
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const measure = () => {
      const el = items.current[current]
      if (el) setSpot({ left: el.offsetLeft, width: el.offsetWidth })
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
      const at = e.target instanceof HTMLElement ? e.target : null
      if (at && (/^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName) || at.isContentEditable)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const n = parseInt(e.key, 10)
      if (n >= 1 && n <= names.length) onPick(n - 1)
      else if (e.key === 'ArrowRight') onPick((current + 1) % names.length)
      else if (e.key === 'ArrowLeft') onPick((current - 1 + names.length) % names.length)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [current, names.length, onPick])

  return (
    <nav className="proto-picker" aria-label="Prototype variants" data-ready={ready ? '' : undefined} data-position={top ? 'top' : undefined}>
      <span className="proto-picker-highlight" aria-hidden="true" style={{ width: spot.width, transform: `translateX(${spot.left}px)` }} />
      {names.map((name, i) => (
        <button
          key={name}
          ref={(el) => {
            items.current[i] = el
          }}
          type="button"
          className="proto-picker-item"
          data-active={i === current ? '' : undefined}
          aria-current={i === current ? 'true' : undefined}
          onClick={() => onPick(i)}
        >
          {name}
        </button>
      ))}
    </nav>
  )
}
