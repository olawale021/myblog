import { NextRequest } from 'next/server'
import { getAIStream, type ModelId } from '@/lib/ai/providers'
import { GENERATE_DRAFT, TUTORIAL, INLINE_PROMPTS } from '@/lib/ai/prompts'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action, model, prompt, content, context, options } = body as {
      action: string
      model: ModelId
      prompt?: string
      content?: string
      context?: string
      options?: { steps?: string; transcript?: string; tone?: string }
    }

    let systemPrompt: string
    let userMessage: string

    switch (action) {
      case 'generate': {
        systemPrompt = GENERATE_DRAFT
        userMessage = `Write an article about: ${prompt}`
        if (context) userMessage += `\n\nAdditional notes:\n${context}`
        break
      }
      case 'tutorial': {
        systemPrompt = TUTORIAL
        userMessage = `Write a tutorial: ${prompt}`
        if (options?.steps) userMessage += `\n\nSteps:\n${options.steps}`
        if (options?.transcript) userMessage += `\n\nTranscript/notes:\n${options.transcript}`
        break
      }
      case 'rewrite':
      case 'expand':
      case 'summarize':
      case 'fix_grammar':
      case 'continue':
      case 'formal':
      case 'casual': {
        systemPrompt = INLINE_PROMPTS[action]
        if (!systemPrompt) return Response.json({ error: 'Unknown inline action' }, { status: 400 })
        userMessage = content || ''
        if (context) userMessage += `\n\nContext from the article:\n${context}`
        break
      }
      default:
        return Response.json({ error: 'Unknown action' }, { status: 400 })
    }

    const stream = getAIStream({ model, systemPrompt, userMessage })

    const encoder = new TextEncoder()
    const readable = new ReadableStream({
      async start(controller) {
        const reader = stream.getReader()
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            controller.enqueue(encoder.encode(value))
          }
          controller.close()
        } catch (err) {
          controller.error(err)
        }
      },
    })

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI request failed'
    return Response.json({ error: message }, { status: 500 })
  }
}
