'use client'

import { useState, useRef, useCallback } from 'react'

interface StreamBody {
  action: string
  model: string
  prompt?: string
  content?: string
  context?: string
  options?: Record<string, unknown>
}

export function useAIStream() {
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamedContent, setStreamedContent] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  const startStream = useCallback(async (body: StreamBody) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setIsStreaming(true)
    setStreamedContent('')

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'AI request failed')
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response stream')

      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value, { stream: true })
        accumulated += text
        setStreamedContent(accumulated)
      }

      setIsStreaming(false)
      return accumulated
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setIsStreaming(false)
        return streamedContent
      }
      setIsStreaming(false)
      throw err
    }
  }, [])

  const cancel = useCallback(() => {
    abortRef.current?.abort()
    setIsStreaming(false)
  }, [])

  const reset = useCallback(() => {
    setStreamedContent('')
  }, [])

  return { isStreaming, streamedContent, startStream, cancel, reset }
}
