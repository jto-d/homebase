import { useState } from 'react'

export function useSubmit(onDone: () => void) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(run: () => Promise<string | null>) {
    if (saving) return
    setSaving(true)
    const failed = await run()
    setSaving(false)
    setError(failed)
    if (!failed) onDone()
  }

  return { saving, error, setError, submit }
}
