'use client'

import { useState, useRef, useEffect, useCallback } from 'react'

// Lightweight unsharp mask — sharpens resized images
function sharpen(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  const imageData = ctx.getImageData(0, 0, w, h)
  const pixels = imageData.data
  const copy = new Uint8ClampedArray(pixels)

  // 3x3 sharpen kernel weighted by amount
  const mix = amount
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4
      for (let c = 0; c < 3; c++) {
        const idx = i + c
        // Center pixel * 5 minus 4 neighbors
        const sharp =
          copy[idx] * 5 -
          copy[idx - 4] -
          copy[idx + 4] -
          copy[idx - w * 4] -
          copy[idx + w * 4]
        // Blend original with sharpened
        pixels[idx] = Math.round(copy[idx] * (1 - mix) + Math.max(0, Math.min(255, sharp)) * mix)
      }
    }
  }
  ctx.putImageData(imageData, 0, 0)
}

interface ImageResizerProps {
  imageSrc: string
  onCrop: (resizedDataUrl: string) => void
  onCancel: () => void
}

const SIZE_PRESETS = [
  { label: 'Original', value: 'original' },
  { label: 'Full width (680px)', value: '680' },
  { label: 'Large (1200px)', value: '1200' },
  { label: 'Medium (800px)', value: '800' },
  { label: 'Small (480px)', value: '480' },
  { label: 'Thumbnail (240px)', value: '240' },
]

const SHAPE_PRESETS = [
  { label: 'Keep ratio', w: 0, h: 0 },
  { label: 'Banner (3:1)', w: 3, h: 1 },
  { label: 'Wide (2:1)', w: 2, h: 1 },
  { label: 'Landscape (16:9)', w: 16, h: 9 },
  { label: 'Standard (4:3)', w: 4, h: 3 },
  { label: 'Square (1:1)', w: 1, h: 1 },
]

export default function ImageCropper({ imageSrc, onCrop, onCancel }: ImageResizerProps) {
  const imageRef = useRef<HTMLImageElement | null>(null)
  const [originalSize, setOriginalSize] = useState({ width: 0, height: 0 })
  const [targetWidth, setTargetWidth] = useState(680)
  const [targetHeight, setTargetHeight] = useState(0)
  const [activeSizePreset, setActiveSizePreset] = useState('680')
  const [activeShape, setActiveShape] = useState(0) // index into SHAPE_PRESETS, 0 = keep ratio
  const [quality, setQuality] = useState(85)

  // Load image and get original dimensions
  useEffect(() => {
    const img = new window.Image()
    img.onload = () => {
      imageRef.current = img
      setOriginalSize({ width: img.width, height: img.height })

      const w = Math.min(680, img.width)
      const h = Math.round((w / img.width) * img.height)
      setTargetWidth(w)
      setTargetHeight(h)
    }
    img.src = imageSrc
  }, [imageSrc])

  // Recalculate height when width or shape changes
  useEffect(() => {
    if (originalSize.width === 0) return
    const shape = SHAPE_PRESETS[activeShape]
    if (shape.w === 0) {
      // Keep original ratio
      const ratio = originalSize.height / originalSize.width
      setTargetHeight(Math.round(targetWidth * ratio))
    } else {
      // Use shape ratio
      setTargetHeight(Math.round(targetWidth * (shape.h / shape.w)))
    }
  }, [targetWidth, activeShape, originalSize])

  const handleSizePreset = useCallback((value: string) => {
    setActiveSizePreset(value)
    if (value === 'original') {
      setTargetWidth(originalSize.width)
    } else {
      const w = Math.min(parseInt(value), originalSize.width)
      setTargetWidth(w)
    }
  }, [originalSize])

  const handleShapePreset = useCallback((index: number) => {
    setActiveShape(index)
  }, [])

  const handleResize = useCallback(() => {
    const img = imageRef.current
    if (!img) return

    const shape = SHAPE_PRESETS[activeShape]

    // Determine source crop region
    let sx = 0, sy = 0, sw = img.width, sh = img.height
    if (shape.w !== 0) {
      const targetRatio = shape.w / shape.h
      const imgRatio = img.width / img.height
      if (imgRatio > targetRatio) {
        sw = Math.round(img.height * targetRatio)
        sx = Math.round((img.width - sw) / 2)
      } else {
        sh = Math.round(img.width / targetRatio)
        sy = Math.round((img.height - sh) / 2)
      }
    }

    // Step-down resize for sharper results
    // Instead of jumping from e.g. 3000px to 480px in one step,
    // halve the size repeatedly until close, then do the final resize
    let stepCanvas = document.createElement('canvas')
    let stepCtx = stepCanvas.getContext('2d')
    if (!stepCtx) return

    // First step: draw the cropped source at full crop size
    stepCanvas.width = sw
    stepCanvas.height = sh
    stepCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)

    // Step down by halves until within 2x of target
    let currentW = sw
    let currentH = sh
    while (currentW / 2 > targetWidth) {
      const nextW = Math.round(currentW / 2)
      const nextH = Math.round(currentH / 2)
      const nextCanvas = document.createElement('canvas')
      nextCanvas.width = nextW
      nextCanvas.height = nextH
      const nextCtx = nextCanvas.getContext('2d')
      if (!nextCtx) break
      nextCtx.imageSmoothingEnabled = true
      nextCtx.imageSmoothingQuality = 'high'
      nextCtx.drawImage(stepCanvas, 0, 0, nextW, nextH)
      stepCanvas = nextCanvas
      stepCtx = nextCtx
      currentW = nextW
      currentH = nextH
    }

    // Final resize to exact target dimensions
    const finalCanvas = document.createElement('canvas')
    finalCanvas.width = targetWidth
    finalCanvas.height = targetHeight
    const finalCtx = finalCanvas.getContext('2d')
    if (!finalCtx) return
    finalCtx.imageSmoothingEnabled = true
    finalCtx.imageSmoothingQuality = 'high'
    finalCtx.drawImage(stepCanvas, 0, 0, targetWidth, targetHeight)

    // Apply unsharp mask for crispness
    sharpen(finalCtx, targetWidth, targetHeight, 0.3)

    const mimeType = imageSrc.includes('image/png') ? 'image/png' : 'image/jpeg'
    const dataUrl = finalCanvas.toDataURL(mimeType, quality / 100)
    onCrop(dataUrl)
  }, [targetWidth, targetHeight, activeShape, quality, imageSrc, onCrop])

  // Preview: show what the output will look like
  const previewMaxW = 480
  const previewMaxH = 300
  const previewScale = targetWidth > 0 && targetHeight > 0
    ? Math.min(previewMaxW / targetWidth, previewMaxH / targetHeight, 1)
    : 1
  const previewW = Math.round(targetWidth * previewScale)
  const previewH = Math.round(targetHeight * previewScale)

  // Calculate crop region for preview
  const getPreviewStyle = (): React.CSSProperties => {
    const shape = SHAPE_PRESETS[activeShape]
    if (shape.w === 0 || originalSize.width === 0) {
      return { width: previewW, height: previewH, objectFit: 'cover' as const }
    }
    return { width: previewW, height: previewH, objectFit: 'cover' as const }
  }

  const reductionPercent = originalSize.width > 0
    ? Math.max(0, Math.round((1 - (targetWidth * targetHeight) / (originalSize.width * originalSize.height)) * 100))
    : 0

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onCancel} />

      <div className="relative bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl p-6 max-w-[600px] w-full max-h-[90vh] overflow-y-auto">
        <div className="absolute top-0 left-8 right-8 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Resize Image</h3>
          <button onClick={onCancel} className="text-muted hover:text-foreground transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Live preview — shows output shape */}
        <div className="flex justify-center items-center mb-4 bg-black/20 rounded-lg p-4 min-h-[200px]">
          {imageSrc && (
            <img
              src={imageSrc}
              alt="Preview"
              style={getPreviewStyle()}
              className="rounded"
            />
          )}
        </div>

        <p className="text-xs text-muted text-center mb-5">
          Original: {originalSize.width} &times; {originalSize.height}px
        </p>

        {/* Shape presets */}
        <div className="mb-4">
          <label className="text-xs text-muted-light font-medium mb-2 block">Shape</label>
          <div className="flex flex-wrap gap-2">
            {SHAPE_PRESETS.map((s, i) => (
              <button
                key={s.label}
                onClick={() => handleShapePreset(i)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  activeShape === i
                    ? 'bg-gold text-black'
                    : 'bg-[var(--surface)] text-muted-light hover:text-foreground border border-[var(--border)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Size presets */}
        <div className="mb-4">
          <label className="text-xs text-muted-light font-medium mb-2 block">Width</label>
          <div className="flex flex-wrap gap-2">
            {SIZE_PRESETS.map((p) => (
              <button
                key={p.value}
                onClick={() => handleSizePreset(p.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  activeSizePreset === p.value
                    ? 'bg-gold text-black'
                    : 'bg-[var(--surface)] text-muted-light hover:text-foreground border border-[var(--border)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom width + computed height */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-xs text-muted-light font-medium mb-1.5 block">Width (px)</label>
            <input
              type="number"
              value={targetWidth}
              onChange={(e) => {
                const w = Math.max(1, Math.min(parseInt(e.target.value) || 1, originalSize.width))
                setTargetWidth(w)
                setActiveSizePreset('custom')
              }}
              className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-gold/50"
            />
          </div>
          <div>
            <label className="text-xs text-muted-light font-medium mb-1.5 block">Height (px)</label>
            <div className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-muted-light">
              {targetHeight}
              <span className="text-xs text-muted ml-1">(auto)</span>
            </div>
          </div>
        </div>

        {/* Quality slider */}
        <div className="flex items-center gap-3 mb-5">
          <span className="text-xs text-muted-light">Quality:</span>
          <input
            type="range"
            min={30}
            max={100}
            value={quality}
            onChange={(e) => setQuality(parseInt(e.target.value))}
            className="flex-1 accent-[var(--gold)]"
          />
          <span className="text-xs text-muted-light w-8 text-right">{quality}%</span>
        </div>

        {/* Output info */}
        <div className="bg-[var(--surface)] rounded-lg px-4 py-3 mb-5 text-center">
          <p className="text-sm text-foreground">
            Output: <span className="font-[family-name:var(--font-display)] text-gold font-bold">{targetWidth} &times; {targetHeight}</span>px
            {reductionPercent > 0 && (
              <span className="text-xs text-muted ml-2">({reductionPercent}% smaller)</span>
            )}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-5 py-2.5 text-sm text-muted-light hover:text-foreground transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleResize}
            className="px-6 py-2.5 bg-gold text-black font-semibold rounded-full hover:bg-[#ffe066] transition-colors text-sm"
          >
            Insert Image
          </button>
        </div>
      </div>
    </div>
  )
}
