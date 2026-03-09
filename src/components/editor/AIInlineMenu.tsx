'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { Editor } from '@tiptap/react'
import { useAIStream } from '@/lib/ai/useAIStream'

interface AIInlineMenuProps {
  editor: Editor
  model: string
}

const ACTIONS = [
  { id: 'rewrite', label: 'Rewrite' },
  { id: 'expand', label: 'Expand' },
  { id: 'summarize', label: 'Summarize' },
  { id: 'fix_grammar', label: 'Fix Grammar' },
  { id: 'formal', label: 'Formal' },
  { id: 'casual', label: 'Casual' },
] as const

export default function AIInlineMenu({ editor, model }: AIInlineMenuProps) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const { isStreaming, streamedContent, startStream, cancel, reset } = useAIStream()
  const menuRef = useRef<HTMLDivElement>(null)
  const selectionFrom = useRef(0)
  const selectionTo = useRef(0)

  const updatePosition = useCallback(() => {
    if (!editor) return

    const { from, to, empty } = editor.state.selection

    if (empty || from === to) {
      if (!showPreview) setPosition(null)
      return
    }

    try {
      const coords = editor.view.coordsAtPos(from)
      const editorRect = editor.view.dom.getBoundingClientRect()
      setPosition({
        top: coords.top - editorRect.top - 45,
        left: coords.left - editorRect.left,
      })
      selectionFrom.current = from
      selectionTo.current = to
    } catch {
      setPosition(null)
    }
  }, [editor, showPreview])

  useEffect(() => {
    if (!editor) return
    editor.on('selectionUpdate', updatePosition)
    return () => {
      editor.off('selectionUpdate', updatePosition)
    }
  }, [editor, updatePosition])

  const handleAction = async (action: string) => {
    const { from, to } = editor.state.selection
    selectionFrom.current = from
    selectionTo.current = to

    // Get selected HTML
    const slice = editor.state.doc.slice(from, to)
    const tempDiv = document.createElement('div')
    const { DOMSerializer } = await import('@tiptap/pm/model')
    const serializer = DOMSerializer.fromSchema(editor.schema)
    const fragment = serializer.serializeFragment(slice.content)
    tempDiv.appendChild(fragment)
    const selectedHtml = tempDiv.innerHTML

    setShowPreview(true)
    try {
      await startStream({
        action,
        model,
        content: selectedHtml,
      })
    } catch {
      // Error handled by hook
    }
  }

  const acceptReplacement = () => {
    editor
      .chain()
      .focus()
      .deleteRange({ from: selectionFrom.current, to: selectionTo.current })
      .insertContentAt(selectionFrom.current, streamedContent)
      .run()
    dismiss()
  }

  const dismiss = () => {
    cancel()
    reset()
    setShowPreview(false)
    setPosition(null)
  }

  if (!position) return null

  return (
    <div
      ref={menuRef}
      className="ai-inline-menu"
      style={{ top: position.top, left: Math.max(0, position.left) }}
    >
      {!showPreview ? (
        <div className="flex items-center gap-1 p-1">
          <span className="px-1.5 text-[10px] text-gold font-semibold">AI</span>
          {ACTIONS.map((a) => (
            <button
              key={a.id}
              onClick={() => handleAction(a.id)}
              className="px-2 py-1 text-[11px] text-muted-light hover:text-foreground hover:bg-[var(--surface-hover)] rounded transition-colors whitespace-nowrap"
            >
              {a.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="p-2 min-w-[280px] max-w-[400px]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-muted-light flex items-center gap-1.5">
              {isStreaming && <span className="ai-streaming-dot" />}
              {isStreaming ? 'Generating...' : 'Done'}
            </span>
          </div>
          <div
            className="text-sm max-h-[200px] overflow-y-auto mb-2 article-body ai-preview-content"
            dangerouslySetInnerHTML={{ __html: streamedContent }}
          />
          {!isStreaming && streamedContent && (
            <div className="flex gap-1.5">
              <button
                onClick={acceptReplacement}
                className="flex-1 px-2.5 py-1.5 bg-gold text-black text-[11px] font-semibold rounded hover:bg-[#ffe066] transition-colors"
              >
                Accept
              </button>
              <button
                onClick={dismiss}
                className="flex-1 px-2.5 py-1.5 border border-[var(--border)] text-muted-light text-[11px] rounded hover:text-foreground hover:bg-[var(--surface-hover)] transition-colors"
              >
                Reject
              </button>
            </div>
          )}
          {isStreaming && (
            <button
              onClick={cancel}
              className="w-full px-2.5 py-1.5 bg-red-500/20 text-red-400 text-[11px] rounded hover:bg-red-500/30 transition-colors"
            >
              Stop
            </button>
          )}
        </div>
      )}
    </div>
  )
}
