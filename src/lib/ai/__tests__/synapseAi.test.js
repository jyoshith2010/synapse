import { describe, it, expect } from 'vitest'
import { formatSynapseError } from '../synapseAi'

describe('ai/synapseAi', () => {
  describe('formatSynapseError', () => {
    it('returns API key message for API key errors', () => {
      const result = formatSynapseError(new Error('API key not configured'))
      expect(result).toBe('API key not configured. Please check your environment variables.')
    })

    it('returns busy message for resource_exhausted errors', () => {
      const result = formatSynapseError(new Error('resource_exhausted'))
      expect(result).toBe('AI service is busy. Please try again in a moment.')
    })

    it('returns busy message for overloaded errors', () => {
      const result = formatSynapseError(new Error('Model overloaded'))
      expect(result).toBe('AI service is busy. Please try again in a moment.')
    })

    it('returns model unavailable for 404 errors', () => {
      const result = formatSynapseError(new Error('404'))
      expect(result).toBe('AI model not available. Please try again later.')
    })

    it('returns model unavailable for not found errors', () => {
      const result = formatSynapseError(new Error('Model not found'))
      expect(result).toBe('AI model not available. Please try again later.')
    })

    it('returns raw message for unknown errors', () => {
      const result = formatSynapseError(new Error('Network timeout'))
      expect(result).toBe('Network timeout')
    })

    it('handles null/undefined error', () => {
      const result = formatSynapseError(null)
      expect(result).toBe('Something went wrong.')
    })

    it('handles error object without message', () => {
      const result = formatSynapseError({})
      expect(result).toBe('Something went wrong.')
    })
  })
})
