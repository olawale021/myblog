'use client'

import { useEffect, useState } from 'react'

const MODELS = [
  { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet' },
  { id: 'gpt-4o', label: 'GPT-4o' },
  { id: 'gemini-2.5-flash', label: 'Gemini Flash' },
] as const

type ModelId = (typeof MODELS)[number]['id']

const STORAGE_KEY = 'ai-model'

export function useModelSelection() {
  const [model, setModel] = useState<ModelId>('claude-sonnet-4-20250514')

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as ModelId | null
    if (saved && MODELS.some((m) => m.id === saved)) {
      setModel(saved)
    }
  }, [])

  const selectModel = (id: string) => {
    setModel(id as ModelId)
    localStorage.setItem(STORAGE_KEY, id)
  }

  return { model, selectModel }
}

export default function ModelSelector({
  model,
  onChange,
}: {
  model: string
  onChange: (model: string) => void
}) {
  return (
    <select
      value={model}
      onChange={(e) => onChange(e.target.value)}
      className="bg-[var(--surface)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-muted-light focus:outline-none focus:border-gold/50 appearance-none cursor-pointer"
    >
      {MODELS.map((m) => (
        <option key={m.id} value={m.id}>
          {m.label}
        </option>
      ))}
    </select>
  )
}
