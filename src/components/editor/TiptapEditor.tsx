'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import ImageExtension from '@tiptap/extension-image'
import Youtube from '@tiptap/extension-youtube'
import LinkExtension from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import Underline from '@tiptap/extension-underline'
import { useCallback, useEffect, useState } from 'react'
import ImageCropper from './ImageCropper'
import AIInlineMenu from './AIInlineMenu'
import AIPanel from './AIPanel'
import { useModelSelection } from './ModelSelector'
import { useAIStream } from '@/lib/ai/useAIStream'

// Compress and resize image before upload
function compressImage(file: File, maxWidth = 1200, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    const reader = new FileReader()

    reader.onload = () => {
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let { width, height } = img

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width)
          width = maxWidth
        }

        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('No canvas context'))

        ctx.drawImage(img, 0, 0, width, height)

        const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
        const dataUrl = canvas.toDataURL(mimeType, quality)
        resolve(dataUrl)
      }
      img.onerror = reject
      img.src = reader.result as string
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',')
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg'
  const bytes = atob(parts[1])
  const arr = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i)
  return new Blob([arr], { type: mime })
}

interface TiptapEditorProps {
  content?: Record<string, unknown>
  onChange?: (content: Record<string, unknown>) => void
  onTitleGenerated?: (title: string) => void
}

export default function TiptapEditor({ content, onChange, onTitleGenerated }: TiptapEditorProps) {
  const [cropperSrc, setCropperSrc] = useState<string | null>(null)
  const [aiPanelOpen, setAiPanelOpen] = useState(false)
  const [linkInput, setLinkInput] = useState<{ url: string; show: boolean }>({ url: '', show: false })
  const { model, selectModel } = useModelSelection()
  const { startStream } = useAIStream()

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      ImageExtension.configure({ allowBase64: true }),
      Youtube.configure({ controls: true, nocookie: true }),
      LinkExtension.configure({ openOnClick: false }),
      Underline,
      Placeholder.configure({ placeholder: 'Start writing your article...' }),
    ],
    content: content || '',
    onUpdate: ({ editor }) => {
      onChange?.(editor.getJSON() as Record<string, unknown>)
    },
    editorProps: {
      attributes: {
        class: 'tiptap',
      },
    },
  })

  // Cmd+J shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'j') {
        e.preventDefault()
        if (!editor) return

        const { empty } = editor.state.selection
        if (empty) {
          // Continue writing at cursor
          const endPos = editor.state.doc.content.size
          const docText = editor.state.doc.textContent
          const lastChunk = docText.slice(-500)

          startStream({
            action: 'continue',
            model,
            content: lastChunk,
          }).then((result) => {
            if (result) {
              editor.commands.insertContentAt(endPos - 1, result)
            }
          }).catch(() => {})
        } else {
          // Open AI panel when text is selected
          setAiPanelOpen(true)
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [editor, model, startStream])

  const addImage = useCallback(() => {
    if (!editor) return
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      try {
        const dataUrl = await compressImage(file)
        setCropperSrc(dataUrl)
      } catch {
        const reader = new FileReader()
        reader.onload = () => {
          if (reader.result) setCropperSrc(reader.result as string)
        }
        reader.readAsDataURL(file)
      }
    }
    input.click()
  }, [editor])

  const handleCropComplete = useCallback(async (croppedDataUrl: string) => {
    if (!editor) return
    setCropperSrc(null)
    editor.chain().focus().setImage({ src: croppedDataUrl }).run()

    try {
      const blob = dataUrlToBlob(croppedDataUrl)
      const formData = new FormData()
      formData.append('file', new File([blob], 'image.jpg', { type: blob.type }))
      formData.append('bucket', 'images')
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (res.ok && data.url) {
        const { state } = editor
        let imagePos: number | null = null
        state.doc.descendants((node, pos) => {
          if (node.type.name === 'image' && node.attrs.src === croppedDataUrl) {
            imagePos = pos
            return false
          }
        })
        if (imagePos !== null) {
          const tr = state.tr.setNodeMarkup(imagePos, undefined, {
            ...state.doc.nodeAt(imagePos)?.attrs,
            src: data.url,
          })
          editor.view.dispatch(tr)
        }
      }
    } catch {
      // base64 image is already showing
    }
  }, [editor])

  const addImageUrl = useCallback(() => {
    if (!editor) return
    const url = prompt('Enter image URL:')
    if (url) editor.chain().focus().setImage({ src: url }).run()
  }, [editor])

  const addYoutube = useCallback(() => {
    if (!editor) return
    const url = prompt('Enter YouTube URL:')
    if (url) editor.commands.setYoutubeVideo({ src: url })
  }, [editor])

  const setLink = useCallback(() => {
    if (!editor) return
    if (editor.isActive('link')) {
      editor.chain().focus().unsetLink().run()
      return
    }
    const existingHref = editor.getAttributes('link').href || ''
    setLinkInput({ url: existingHref, show: true })
  }, [editor])

  const applyLink = useCallback(() => {
    if (!editor) return
    const url = linkInput.url.trim()
    if (url) {
      editor.chain().focus().setLink({ href: url }).run()
    }
    setLinkInput({ url: '', show: false })
  }, [editor, linkInput.url])

  const removeLink = useCallback(() => {
    if (!editor) return
    editor.chain().focus().unsetLink().run()
    setLinkInput({ url: '', show: false })
  }, [editor])

  if (!editor) return null

  return (
    <>
      <div className="border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--surface)]">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-1 p-3 border-b border-[var(--border)] bg-[var(--surface-elevated)]">
          <ToolbarGroup>
            <ToolbarButton active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">
              <strong>B</strong>
            </ToolbarButton>
            <ToolbarButton active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">
              <em>I</em>
            </ToolbarButton>
            <ToolbarButton active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline">
              <span className="underline">U</span>
            </ToolbarButton>
            <ToolbarButton active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough">
              <span className="line-through">S</span>
            </ToolbarButton>
          </ToolbarGroup>

          <ToolbarDivider />

          <ToolbarGroup>
            <ToolbarButton active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1">H1</ToolbarButton>
            <ToolbarButton active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2">H2</ToolbarButton>
            <ToolbarButton active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Heading 3">H3</ToolbarButton>
          </ToolbarGroup>

          <ToolbarDivider />

          <ToolbarGroup>
            <ToolbarButton active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet List">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
                <circle cx="4" cy="6" r="1" fill="currentColor" /><circle cx="4" cy="12" r="1" fill="currentColor" /><circle cx="4" cy="18" r="1" fill="currentColor" />
              </svg>
            </ToolbarButton>
            <ToolbarButton active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered List">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="10" y1="6" x2="21" y2="6" /><line x1="10" y1="12" x2="21" y2="12" /><line x1="10" y1="18" x2="21" y2="18" />
                <text x="2" y="8" fontSize="8" fill="currentColor" stroke="none">1</text>
                <text x="2" y="14" fontSize="8" fill="currentColor" stroke="none">2</text>
                <text x="2" y="20" fontSize="8" fill="currentColor" stroke="none">3</text>
              </svg>
            </ToolbarButton>
            <ToolbarButton active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Quote">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21" />
                <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3" />
              </svg>
            </ToolbarButton>
            <ToolbarButton active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code Block">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
              </svg>
            </ToolbarButton>
          </ToolbarGroup>

          <ToolbarDivider />

          <ToolbarGroup>
            <ToolbarButton onClick={addImage} title="Upload Image">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </ToolbarButton>
            <ToolbarButton onClick={addImageUrl} title="Image from URL">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            </ToolbarButton>
            <ToolbarButton onClick={addYoutube} title="YouTube Video">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </ToolbarButton>
            <ToolbarButton onClick={setLink} active={editor.isActive('link')} title="Link">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 7h3a5 5 0 0 1 0 10h-3m-6 0H6a5 5 0 0 1 0-10h3" /><line x1="8" y1="12" x2="16" y2="12" />
              </svg>
            </ToolbarButton>
          </ToolbarGroup>

          <ToolbarDivider />

          <ToolbarGroup>
            <ToolbarButton onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Divider">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="2" y1="12" x2="22" y2="12" />
              </svg>
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().undo().run()} title="Undo">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
              </svg>
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().redo().run()} title="Redo">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
            </ToolbarButton>
          </ToolbarGroup>

          <ToolbarDivider />

          {/* AI Button */}
          <ToolbarGroup>
            <ToolbarButton onClick={() => setAiPanelOpen(!aiPanelOpen)} title="AI Assistant (Cmd+J)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
              </svg>
            </ToolbarButton>
          </ToolbarGroup>
        </div>

        {/* Link input bar */}
        {linkInput.show && (
          <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--border)] bg-[var(--surface)]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--muted-light)" strokeWidth="2">
              <path d="M15 7h3a5 5 0 0 1 0 10h-3m-6 0H6a5 5 0 0 1 0-10h3" /><line x1="8" y1="12" x2="16" y2="12" />
            </svg>
            <input
              type="url"
              value={linkInput.url}
              onChange={(e) => setLinkInput({ ...linkInput, url: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); applyLink() }
                if (e.key === 'Escape') setLinkInput({ url: '', show: false })
              }}
              placeholder="Paste or type a link..."
              autoFocus
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
            />
            <button onClick={applyLink} className="px-3 py-1 bg-gold text-black text-xs font-semibold rounded hover:bg-[#ffe066] transition-colors">
              Apply
            </button>
            {editor.isActive('link') && (
              <button onClick={removeLink} className="px-3 py-1 text-red-400 text-xs rounded hover:bg-red-500/10 transition-colors">
                Remove
              </button>
            )}
            <button onClick={() => setLinkInput({ url: '', show: false })} className="p-1 text-muted-light hover:text-foreground transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        )}

        {/* Editor */}
        <div className="relative max-w-[680px] mx-auto px-6 py-6 min-h-[500px]">
          <EditorContent editor={editor} />
          <AIInlineMenu editor={editor} model={model} />
        </div>

        {/* Image Cropper Modal */}
        {cropperSrc && (
          <ImageCropper
            imageSrc={cropperSrc}
            onCrop={handleCropComplete}
            onCancel={() => setCropperSrc(null)}
          />
        )}
      </div>

      {/* AI Panel */}
      {aiPanelOpen && (
        <AIPanel
          editor={editor}
          model={model}
          onModelChange={selectModel}
          onClose={() => setAiPanelOpen(false)}
          onTitleGenerated={onTitleGenerated}
        />
      )}
    </>
  )
}

function ToolbarButton({ children, active, onClick, title }: { children: React.ReactNode; active?: boolean; onClick: () => void; title: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-2 rounded text-sm transition-colors ${active ? 'bg-gold/20 text-gold' : 'text-muted-light hover:text-foreground hover:bg-[var(--surface-hover)]'}`}
    >
      {children}
    </button>
  )
}

function ToolbarGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-0.5">{children}</div>
}

function ToolbarDivider() {
  return <div className="w-px h-6 bg-[var(--border)] mx-2" />
}
