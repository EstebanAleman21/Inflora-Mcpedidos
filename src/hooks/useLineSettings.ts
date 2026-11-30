import { useState } from 'react'
import { DEFAULT_LINE_SETTINGS, type LineSettings } from '../lib/line'

const KEY = 'inflora.line.settings'

export function useLineSettings() {
  const [settings, setSettings] = useState<LineSettings>(() => {
    try { return { ...DEFAULT_LINE_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return DEFAULT_LINE_SETTINGS }
  })
  const update = (patch: Partial<LineSettings>) =>
    setSettings((cur) => { const next = { ...cur, ...patch }; localStorage.setItem(KEY, JSON.stringify(next)); return next })
  return [settings, update] as const
}
