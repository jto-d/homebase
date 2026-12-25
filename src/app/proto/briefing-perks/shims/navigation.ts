import { useSyncExternalStore } from 'react'

let search = ''
const listeners = new Set<() => void>()
window.history.pushState = (_state: unknown, _title: string, url?: string | URL | null) => {
  search = String(url).split('?')[1] ?? ''
  listeners.forEach((l) => l())
}
export const useSearch = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => search)
export const useSearchParams = () => new URLSearchParams(useSearch())
const router = { refresh() {}, push() {} }
export const useRouter = () => router
export const usePathname = () => '/briefing'
