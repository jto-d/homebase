import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export function Picker({ names, current, onPick }: { names: readonly string[]; current: number; onPick: (i: number) => void }) {
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const [spot, setSpot] = useState({ width: 0, left: 0 })
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const move = () => {
      const el = items.current[current]
      if (el) setSpot({ width: el.offsetWidth, left: el.offsetLeft })
    }
    move()
    addEventListener('resize', move)
    return () => removeEventListener('resize', move)
  }, [current])

  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)))
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const n = parseInt(e.key, 10)
      if (n >= 1 && n <= names.length) onPick(n - 1)
      else if (e.key === 'ArrowRight') onPick((current + 1) % names.length)
      else if (e.key === 'ArrowLeft') onPick((current - 1 + names.length) % names.length)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [current, names, onPick])

  return (
    <nav className="proto-picker" aria-label="Prototype variants" data-position="top" data-ready={ready ? '' : undefined}>
      <span className="proto-picker-highlight" aria-hidden="true" style={{ width: spot.width, transform: `translateX(${spot.left}px)` }} />
      {names.map((name, i) => (
        <button
          key={name}
          ref={(el) => { items.current[i] = el }}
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
