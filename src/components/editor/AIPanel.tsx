'use client'

import { useState, useRef } from 'react'
import type { Editor } from '@tiptap/react'
import ModelSelector from './ModelSelector'
import { useAIStream } from '@/lib/ai/useAIStream'

interface AIPanelProps {
  editor: Editor
  model: string
  onModelChange: (model: string) => void
  onClose: () => void
  onTitleGenerated?: (title: string) => void
}

export default function AIPanel({ editor, model, onModelChange, onClose, onTitleGenerated }: AIPanelProps) {
  const [tab, setTab] = useState<'generate' | 'tutorial'>('generate')
  const { isStreaming, streamedContent, startStream, cancel, reset } = useAIStream()

  return (
    <div className="ai-panel">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
          </svg>
          <span className="text-sm font-semibold text-foreground">AI Assistant</span>
        </div>
        <div className="flex items-center gap-2">
          <ModelSelector model={model} onChange={onModelChange} />
          <button onClick={onClose} className="p-1 text-muted-light hover:text-foreground transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--border)]">
        <button
          onClick={() => setTab('generate')}
          className={`flex-1 px-4 py-2.5 text-xs font-medium transition-colors ${
            tab === 'generate' ? 'text-gold border-b-2 border-gold' : 'text-muted-light hover:text-foreground'
          }`}
        >
          Generate Draft
        </button>
        <button
          onClick={() => setTab('tutorial')}
          className={`flex-1 px-4 py-2.5 text-xs font-medium transition-colors ${
            tab === 'tutorial' ? 'text-gold border-b-2 border-gold' : 'text-muted-light hover:text-foreground'
          }`}
        >
          Tutorial
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {tab === 'generate' ? (
          <GenerateTab editor={editor} model={model} isStreaming={isStreaming} streamedContent={streamedContent} startStream={startStream} cancel={cancel} reset={reset} onTitleGenerated={onTitleGenerated} />
        ) : (
          <TutorialTab editor={editor} model={model} isStreaming={isStreaming} streamedContent={streamedContent} startStream={startStream} cancel={cancel} reset={reset} onTitleGenerated={onTitleGenerated} />
        )}
      </div>
    </div>
  )
}

interface TabProps {
  editor: Editor
  model: string
  isStreaming: boolean
  streamedContent: string
  startStream: (body: { action: string; model: string; prompt?: string; content?: string; context?: string; options?: Record<string, unknown> }) => Promise<string | undefined>
  cancel: () => void
  reset: () => void
  onTitleGenerated?: (title: string) => void
}

function splitTitleAndContent(raw: string): { title: string; body: string } {
  const text = raw.trimStart()
  const firstNewline = text.indexOf('\n')
  if (firstNewline === -1) return { title: '', body: text }

  const firstLine = text.slice(0, firstNewline).trim()
  // Only treat as title if it's plain text (no HTML tags)
  if (firstLine && !firstLine.startsWith('<')) {
    return { title: firstLine, body: text.slice(firstNewline).trimStart() }
  }
  return { title: '', body: text }
}

function GenerateTab({ editor, model, isStreaming, streamedContent, startStream, cancel, reset, onTitleGenerated }: TabProps) {
  const [topic, setTopic] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    if (!topic.trim()) return
    setError('')
    try {
      await startStream({ action: 'generate', model, prompt: topic, context: notes || undefined })
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const insertContent = () => {
    const { title, body } = splitTitleAndContent(streamedContent)
    if (title && onTitleGenerated) onTitleGenerated(title)
    editor.commands.setContent(body)
    reset()
  }

  const appendContent = () => {
    const { title, body } = splitTitleAndContent(streamedContent)
    if (title && onTitleGenerated) onTitleGenerated(title)
    editor.commands.insertContentAt(editor.state.doc.content.size - 1, body)
    reset()
  }

  return (
    <div className="p-4 space-y-3">
      <div>
        <label className="block text-xs text-muted-light mb-1.5">Topic / Title</label>
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g. How to build a REST API with Node.js"
          className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-gold/50"
          onKeyDown={(e) => e.key === 'Enter' && !isStreaming && handleGenerate()}
        />
      </div>
      <div>
        <label className="block text-xs text-muted-light mb-1.5">Notes (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Key points, audience, tone..."
          rows={3}
          className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-gold/50 resize-none"
        />
      </div>

      <div className="flex gap-2">
        {isStreaming ? (
          <button onClick={cancel} className="flex-1 px-4 py-2 bg-red-500/20 text-red-400 text-sm rounded-lg hover:bg-red-500/30 transition-colors">
            Stop
          </button>
        ) : (
          <button
            onClick={handleGenerate}
            disabled={!topic.trim()}
            className="flex-1 px-4 py-2 bg-gold text-black text-sm font-semibold rounded-lg hover:bg-[#ffe066] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Generate
          </button>
        )}
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {streamedContent && (
        <div className="space-y-3">
          <div className="border border-[var(--border)] rounded-lg overflow-hidden">
            <div className="px-3 py-2 bg-[var(--surface-elevated)] border-b border-[var(--border)] flex items-center justify-between">
              <span className="text-xs text-muted-light">Preview</span>
              {isStreaming && <span className="ai-streaming-dot" />}
            </div>
            <div
              className="p-3 text-sm max-h-[300px] overflow-y-auto article-body ai-preview-content"
              dangerouslySetInnerHTML={{ __html: streamedContent }}
            />
          </div>
          {!isStreaming && (
            <div className="flex gap-2">
              <button onClick={insertContent} className="flex-1 px-3 py-2 bg-gold text-black text-xs font-semibold rounded-lg hover:bg-[#ffe066] transition-colors">
                Replace Editor
              </button>
              <button onClick={appendContent} className="flex-1 px-3 py-2 border border-[var(--border)] text-foreground text-xs rounded-lg hover:bg-[var(--surface-hover)] transition-colors">
                Append
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function TutorialTab({ editor, model, isStreaming, streamedContent, startStream, cancel, reset, onTitleGenerated }: TabProps) {
  const [transcript, setTranscript] = useState('')
  const [transcribing, setTranscribing] = useState(false)
  const [editableResult, setEditableResult] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const handleTranscribe = async (file: File) => {
    setTranscribing(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/ai/transcribe', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setTranscript(data.transcript)
    } catch (err) {
      setError((err as Error).message)
    }
    setTranscribing(false)
  }

  const handleGenerate = async () => {
    if (!transcript.trim()) return
    setError('')
    setEditableResult('')
    try {
      const result = await startStream({
        action: 'tutorial',
        model,
        prompt: 'Write a tutorial based on this transcript',
        options: { transcript },
      })
      if (result) setEditableResult(result)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  // Sync streamed content into editable result when streaming finishes
  const currentResult = isStreaming ? streamedContent : editableResult || streamedContent

  const insertContent = () => {
    const raw = editableResult || streamedContent
    const { title, body } = splitTitleAndContent(raw)
    if (title && onTitleGenerated) onTitleGenerated(title)
    editor.commands.setContent(body)
    reset()
    setEditableResult('')
  }

  const appendContent = () => {
    const raw = editableResult || streamedContent
    const { title, body } = splitTitleAndContent(raw)
    if (title && onTitleGenerated) onTitleGenerated(title)
    editor.commands.insertContentAt(editor.state.doc.content.size - 1, body)
    reset()
    setEditableResult('')
  }

  return (
    <div className="p-4 space-y-3">
      {/* Step 1: Get transcript */}
      <div className="flex items-center gap-2">
        <input ref={fileRef} type="file" accept="audio/*,video/*" className="hidden" onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleTranscribe(file)
        }} />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={transcribing}
          className="flex-1 px-3 py-2 text-xs border border-[var(--border)] text-muted-light rounded-lg hover:text-foreground hover:bg-[var(--surface-hover)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {transcribing ? (
            <>
              <span className="ai-streaming-dot" />
              Transcribing...
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" />
              </svg>
              Upload Audio / Video
            </>
          )}
        </button>
      </div>

      <textarea
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder="Upload a file above or paste your transcript here..."
        rows={6}
        className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-gold/50 resize-none"
      />

      {/* Step 2: Generate tutorial */}
      <div className="flex gap-2">
        {isStreaming ? (
          <button onClick={cancel} className="flex-1 px-4 py-2 bg-red-500/20 text-red-400 text-sm rounded-lg hover:bg-red-500/30 transition-colors">
            Stop
          </button>
        ) : (
          <button
            onClick={handleGenerate}
            disabled={!transcript.trim()}
            className="flex-1 px-4 py-2 bg-gold text-black text-sm font-semibold rounded-lg hover:bg-[#ffe066] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Generate Tutorial
          </button>
        )}
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {/* Step 3: Edit result before inserting */}
      {currentResult && (
        <div className="space-y-3">
          <div className="border border-[var(--border)] rounded-lg overflow-hidden">
            <div className="px-3 py-2 bg-[var(--surface-elevated)] border-b border-[var(--border)] flex items-center justify-between">
              <span className="text-xs text-muted-light">{isStreaming ? 'Generating...' : 'Edit before inserting'}</span>
              {isStreaming && <span className="ai-streaming-dot" />}
            </div>
            {isStreaming ? (
              <div
                className="p-3 text-sm max-h-[300px] overflow-y-auto article-body ai-preview-content"
                dangerouslySetInnerHTML={{ __html: currentResult }}
              />
            ) : (
              <textarea
                value={editableResult || streamedContent}
                onChange={(e) => setEditableResult(e.target.value)}
                rows={12}
                className="w-full bg-[var(--surface)] px-3 py-2 text-sm text-foreground font-mono focus:outline-none resize-none max-h-[400px] overflow-y-auto"
              />
            )}
          </div>
          {!isStreaming && (
            <div className="flex gap-2">
              <button onClick={insertContent} className="flex-1 px-3 py-2 bg-gold text-black text-xs font-semibold rounded-lg hover:bg-[#ffe066] transition-colors">
                Replace Editor
              </button>
              <button onClick={appendContent} className="flex-1 px-3 py-2 border border-[var(--border)] text-foreground text-xs rounded-lg hover:bg-[var(--surface-hover)] transition-colors">
                Append
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
