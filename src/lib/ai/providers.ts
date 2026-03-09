import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { GoogleGenerativeAI } from '@google/generative-ai'

export type ModelId = 'claude-sonnet-4-20250514' | 'gpt-4o' | 'gemini-2.5-flash'

export const MODEL_OPTIONS: { id: ModelId; label: string }[] = [
  { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet' },
  { id: 'gpt-4o', label: 'GPT-4o' },
  { id: 'gemini-2.5-flash', label: 'Gemini Flash' },
]

interface StreamOptions {
  model: ModelId
  systemPrompt: string
  userMessage: string
}

export function getAIStream({ model, systemPrompt, userMessage }: StreamOptions): ReadableStream<string> {
  if (model.startsWith('claude')) {
    return streamClaude({ model, systemPrompt, userMessage })
  } else if (model.startsWith('gpt')) {
    return streamOpenAI({ model, systemPrompt, userMessage })
  } else if (model.startsWith('gemini')) {
    return streamGemini({ model, systemPrompt, userMessage })
  }
  throw new Error(`Unknown model: ${model}`)
}

function streamClaude({ systemPrompt, userMessage }: StreamOptions): ReadableStream<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set')

  const client = new Anthropic({ apiKey })

  return new ReadableStream<string>({
    async start(controller) {
      try {
        const stream = await client.messages.stream({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          system: systemPrompt,
          messages: [{ role: 'user', content: userMessage }],
        })

        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            controller.enqueue(event.delta.text)
          }
        }
        controller.close()
      } catch (err) {
        controller.error(err)
      }
    },
  })
}

function streamOpenAI({ systemPrompt, userMessage }: StreamOptions): ReadableStream<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set')

  const client = new OpenAI({ apiKey })

  return new ReadableStream<string>({
    async start(controller) {
      try {
        const stream = await client.chat.completions.create({
          model: 'gpt-4o',
          stream: true,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
        })

        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content
          if (text) controller.enqueue(text)
        }
        controller.close()
      } catch (err) {
        controller.error(err)
      }
    },
  })
}

function streamGemini({ systemPrompt, userMessage }: StreamOptions): ReadableStream<string> {
  const apiKey = process.env.GOOGLE_AI_API_KEY
  if (!apiKey) throw new Error('GOOGLE_AI_API_KEY is not set')

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction: systemPrompt,
  })

  return new ReadableStream<string>({
    async start(controller) {
      try {
        const result = await model.generateContentStream(userMessage)

        for await (const chunk of result.stream) {
          const text = chunk.text()
          if (text) controller.enqueue(text)
        }
        controller.close()
      } catch (err) {
        controller.error(err)
      }
    },
  })
}
