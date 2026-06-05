import { describe, it, expect, vi, beforeEach } from 'vitest'
import { sendChatMessage, testAiConnection } from '../client'

// Mock the providers module
vi.mock('../providers', () => ({
  getProvider: vi.fn((id) => ({
    id,
    base: 'https://api.openai.com/v1',
  })),
  getModelId: vi.fn((providerId, customName) => {
    if (providerId === 'custom' && customName) return customName
    return 'gemini-1.5-flash'
  }),
  isGeminiProvider: vi.fn((id) => id === 'geminiflash' || id === 'gemini15pro'),
  isAnthropicProvider: vi.fn((id) => id === 'claude35' || id === 'claude3haiku'),
}))

describe('ai/client', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  describe('sendChatMessage', () => {
    it('throws error if no API key is provided', async () => {
      await expect(sendChatMessage({}, [{ role: 'user', content: 'hi' }]))
        .rejects.toThrow('Add your API key in AI Hub first')
    })

    it('throws error if API key is empty string', async () => {
      await expect(sendChatMessage({ apiKey: '  ' }, [{ role: 'user', content: 'hi' }]))
        .rejects.toThrow('Add your API key in AI Hub first')
    })

    it('throws error if messages are empty', async () => {
      await expect(sendChatMessage({ apiKey: 'test-key', provider: 'gpt4o' }, []))
        .rejects.toThrow('Message is empty')
    })

    it('throws error if all messages have empty content', async () => {
      await expect(
        sendChatMessage({ apiKey: 'test-key', provider: 'gpt4o' }, [
          { role: 'user', content: '  ' },
        ])
      ).rejects.toThrow('Message is empty')
    })

    it('calls Gemini API for geminiflash provider', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          candidates: [{ content: { parts: [{ text: 'Hello!' }] } }],
        }),
      })
      globalThis.fetch = mockFetch

      const result = await sendChatMessage(
        { apiKey: 'test-key', provider: 'geminiflash' },
        [{ role: 'user', content: 'Hi' }]
      )

      expect(result).toBe('Hello!')
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('generativelanguage.googleapis.com'),
        expect.any(Object)
      )
    })

    it('calls Anthropic API for claude35 provider', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          content: [{ type: 'text', text: 'Hello from Claude!' }],
        }),
      })
      globalThis.fetch = mockFetch

      const result = await sendChatMessage(
        { apiKey: 'test-key', provider: 'claude35' },
        [{ role: 'user', content: 'Hi' }]
      )

      expect(result).toBe('Hello from Claude!')
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.anthropic.com/v1/messages',
        expect.any(Object)
      )
    })

    it('calls OpenAI-compatible API for gpt4o provider', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          choices: [{ message: { content: 'Hello from GPT!' } }],
        }),
      })
      globalThis.fetch = mockFetch

      const result = await sendChatMessage(
        { apiKey: 'test-key', provider: 'gpt4o' },
        [{ role: 'user', content: 'Hi' }]
      )

      expect(result).toBe('Hello from GPT!')
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.openai.com/v1/chat/completions',
        expect.any(Object)
      )
    })

    it('throws on Gemini API error', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ error: { message: 'Invalid key' } }),
      })

      await expect(
        sendChatMessage(
          { apiKey: 'bad-key', provider: 'geminiflash' },
          [{ role: 'user', content: 'Hi' }]
        )
      ).rejects.toThrow('Invalid key')
    })

    it('throws on empty Gemini response', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ candidates: [{ content: { parts: [] } }] }),
      })

      await expect(
        sendChatMessage(
          { apiKey: 'test-key', provider: 'geminiflash' },
          [{ role: 'user', content: 'Hi' }]
        )
      ).rejects.toThrow('Gemini returned an empty response')
    })

    it('filters out messages with empty content', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          choices: [{ message: { content: 'Response' } }],
        }),
      })

      const result = await sendChatMessage(
        { apiKey: 'test-key', provider: 'gpt4o' },
        [
          { role: 'user', content: '' },
          { role: 'user', content: 'Real message' },
        ]
      )

      expect(result).toBe('Response')
      const body = JSON.parse(globalThis.fetch.mock.calls[0][1].body)
      // System message + one user message (the empty one is filtered)
      const userMessages = body.messages.filter((m) => m.role === 'user')
      expect(userMessages).toHaveLength(1)
      expect(userMessages[0].content).toBe('Real message')
    })

    it('normalizes assistant roles', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          choices: [{ message: { content: 'Response' } }],
        }),
      })

      await sendChatMessage(
        { apiKey: 'test-key', provider: 'gpt4o' },
        [
          { role: 'user', content: 'Hi' },
          { role: 'bot', content: 'Hello' },
        ]
      )

      const body = JSON.parse(globalThis.fetch.mock.calls[0][1].body)
      const nonSystemMessages = body.messages.filter((m) => m.role !== 'system')
      expect(nonSystemMessages[1].role).toBe('assistant')
    })
  })

  describe('testAiConnection', () => {
    it('returns reply from model', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          candidates: [{ content: { parts: [{ text: 'Synapse connected' }] } }],
        }),
      })

      const result = await testAiConnection({ apiKey: 'test-key', provider: 'geminiflash' })
      expect(result).toBe('Synapse connected')
    })

    it('returns reply even if it does not contain synapse', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          candidates: [{ content: { parts: [{ text: 'Hello there!' }] } }],
        }),
      })

      const result = await testAiConnection({ apiKey: 'test-key', provider: 'geminiflash' })
      expect(result).toBe('Hello there!')
    })
  })
})
