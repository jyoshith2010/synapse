import { describe, it, expect } from 'vitest'
import {
  DEFAULT_AI_PROVIDER,
  AI_PROVIDERS,
  getProvider,
  getModelId,
  isGeminiProvider,
  isAnthropicProvider,
} from '../providers'

describe('ai/providers', () => {
  describe('DEFAULT_AI_PROVIDER', () => {
    it('is geminiflash', () => {
      expect(DEFAULT_AI_PROVIDER).toBe('geminiflash')
    })
  })

  describe('AI_PROVIDERS', () => {
    it('is a non-empty array', () => {
      expect(AI_PROVIDERS.length).toBeGreaterThan(0)
    })

    it('each provider has required fields', () => {
      AI_PROVIDERS.forEach((p) => {
        expect(p.id).toBeDefined()
        expect(p.name).toBeDefined()
        expect(p.by).toBeDefined()
        expect(p.desc).toBeDefined()
        expect(p.color).toBeDefined()
        expect(typeof p.base).toBe('string')
      })
    })

    it('has unique provider IDs', () => {
      const ids = AI_PROVIDERS.map((p) => p.id)
      expect(new Set(ids).size).toBe(ids.length)
    })

    it('includes geminiflash as the default provider', () => {
      const defaultProvider = AI_PROVIDERS.find((p) => p.id === 'geminiflash')
      expect(defaultProvider).toBeDefined()
      expect(defaultProvider.default).toBe(true)
    })
  })

  describe('getProvider', () => {
    it('returns provider by ID', () => {
      const provider = getProvider('gpt4o')
      expect(provider.id).toBe('gpt4o')
      expect(provider.name).toBe('GPT-4o')
    })

    it('returns first provider for unknown ID', () => {
      const provider = getProvider('nonexistent')
      expect(provider.id).toBe(AI_PROVIDERS[0].id)
    })

    it('returns correct provider for each known ID', () => {
      const knownIds = ['geminiflash', 'gemini15pro', 'gpt4o', 'gpt4mini', 'claude35', 'claude3haiku', 'grok2', 'mistral', 'deepseek', 'llama', 'custom']
      knownIds.forEach((id) => {
        const provider = getProvider(id)
        expect(provider.id).toBe(id)
      })
    })
  })

  describe('getModelId', () => {
    it('returns correct model ID for known providers', () => {
      expect(getModelId('gpt4o')).toBe('gpt-4o')
      expect(getModelId('gpt4mini')).toBe('gpt-4o-mini')
      expect(getModelId('claude35')).toBe('claude-3-5-sonnet-20241022')
      expect(getModelId('claude3haiku')).toBe('claude-3-haiku-20240307')
      expect(getModelId('geminiflash')).toBe('gemini-1.5-flash')
      expect(getModelId('gemini15pro')).toBe('gemini-1.5-pro')
      expect(getModelId('grok2')).toBe('grok-2-latest')
      expect(getModelId('mistral')).toBe('mistral-large-latest')
      expect(getModelId('deepseek')).toBe('deepseek-chat')
      expect(getModelId('llama')).toBe('llama-3.1-70b-versatile')
    })

    it('returns custom model name for custom provider', () => {
      expect(getModelId('custom', 'my-custom-model')).toBe('my-custom-model')
    })

    it('falls back to gemini-1.5-flash for unknown provider', () => {
      expect(getModelId('unknown')).toBe('gemini-1.5-flash')
    })

    it('falls back to gemini-1.5-flash for custom without customName', () => {
      expect(getModelId('custom', '')).toBe('gemini-1.5-flash')
      expect(getModelId('custom', null)).toBe('gemini-1.5-flash')
    })
  })

  describe('isGeminiProvider', () => {
    it('returns true for geminiflash', () => {
      expect(isGeminiProvider('geminiflash')).toBe(true)
    })

    it('returns true for gemini15pro', () => {
      expect(isGeminiProvider('gemini15pro')).toBe(true)
    })

    it('returns false for non-Gemini providers', () => {
      expect(isGeminiProvider('gpt4o')).toBe(false)
      expect(isGeminiProvider('claude35')).toBe(false)
      expect(isGeminiProvider('custom')).toBe(false)
    })
  })

  describe('isAnthropicProvider', () => {
    it('returns true for claude35', () => {
      expect(isAnthropicProvider('claude35')).toBe(true)
    })

    it('returns true for claude3haiku', () => {
      expect(isAnthropicProvider('claude3haiku')).toBe(true)
    })

    it('returns false for non-Anthropic providers', () => {
      expect(isAnthropicProvider('gpt4o')).toBe(false)
      expect(isAnthropicProvider('geminiflash')).toBe(false)
      expect(isAnthropicProvider('custom')).toBe(false)
    })
  })
})
