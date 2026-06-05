import { describe, it, expect } from 'vitest'
import {
  calculateNextReview,
  getDueCards,
  getCardsDueIn,
  updateCardReview,
  getFlashcardStats,
  sortCardsByPriority,
} from '../spacedRepetition'

describe('spacedRepetition', () => {
  describe('calculateNextReview', () => {
    it('resets card when quality < 2 (again)', () => {
      const result = calculateNextReview(0, 10, 5, 2.5)
      expect(result.interval).toBe(1)
      expect(result.repetitions).toBe(0)
      expect(result.easeFactor).toBe(2.3)
      expect(result.nextReviewDate).toBeInstanceOf(Date)
    })

    it('resets card when quality is 1 (hard)', () => {
      const result = calculateNextReview(1, 10, 5, 2.5)
      expect(result.interval).toBe(1)
      expect(result.repetitions).toBe(0)
      expect(result.easeFactor).toBe(2.3)
    })

    it('does not let ease factor drop below 1.3', () => {
      const result = calculateNextReview(0, 1, 0, 1.3)
      expect(result.easeFactor).toBe(1.3)
    })

    it('sets interval to 1 for first successful review (repetitions=0)', () => {
      const result = calculateNextReview(3, 0, 0, 2.5)
      expect(result.interval).toBe(1)
      expect(result.repetitions).toBe(1)
    })

    it('sets interval to 6 for second successful review (repetitions=1)', () => {
      const result = calculateNextReview(3, 1, 1, 2.5)
      expect(result.interval).toBe(6)
      expect(result.repetitions).toBe(2)
    })

    it('multiplies interval by ease factor for subsequent reviews', () => {
      const result = calculateNextReview(3, 6, 2, 2.5)
      expect(result.interval).toBe(Math.round(6 * result.easeFactor))
      expect(result.repetitions).toBe(3)
    })

    it('caps interval at 365 days', () => {
      const result = calculateNextReview(5, 300, 10, 3.0)
      expect(result.interval).toBeLessThanOrEqual(365)
    })

    it('increases ease factor for quality=5 (easy)', () => {
      const result = calculateNextReview(5, 6, 2, 2.5)
      expect(result.easeFactor).toBeGreaterThan(2.5)
    })

    it('decreases ease factor for quality=2 (minimum passing)', () => {
      const result = calculateNextReview(2, 6, 2, 2.5)
      expect(result.easeFactor).toBeLessThan(2.5)
    })

    it('uses default values when no args provided', () => {
      const result = calculateNextReview(3)
      expect(result.interval).toBe(1)
      expect(result.repetitions).toBe(1)
      expect(result.easeFactor).toBeGreaterThanOrEqual(1.3)
    })

    it('returns a nextReviewDate in the future', () => {
      const result = calculateNextReview(3, 6, 2, 2.5)
      expect(result.nextReviewDate.getTime()).toBeGreaterThan(Date.now())
    })
  })

  describe('getDueCards', () => {
    it('returns cards with no nextReviewDate (new cards)', () => {
      const cards = [{ id: 1 }, { id: 2, nextReviewDate: null }]
      expect(getDueCards(cards)).toHaveLength(2)
    })

    it('returns cards whose nextReviewDate is in the past', () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString()
      const futureDate = new Date(Date.now() + 86400000).toISOString()
      const cards = [
        { id: 1, nextReviewDate: pastDate },
        { id: 2, nextReviewDate: futureDate },
      ]
      const due = getDueCards(cards)
      expect(due).toHaveLength(1)
      expect(due[0].id).toBe(1)
    })

    it('returns empty array when no cards are due', () => {
      const futureDate = new Date(Date.now() + 86400000).toISOString()
      const cards = [{ id: 1, nextReviewDate: futureDate }]
      expect(getDueCards(cards)).toHaveLength(0)
    })

    it('handles empty array', () => {
      expect(getDueCards([])).toHaveLength(0)
    })
  })

  describe('getCardsDueIn', () => {
    it('returns cards due within specified days', () => {
      const tomorrow = new Date(Date.now() + 86400000).toISOString()
      const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString()
      const cards = [
        { id: 1, nextReviewDate: tomorrow },
        { id: 2, nextReviewDate: nextWeek },
      ]
      const result = getCardsDueIn(cards, 3)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
    })

    it('includes new cards (no nextReviewDate)', () => {
      const cards = [{ id: 1 }]
      expect(getCardsDueIn(cards, 7)).toHaveLength(1)
    })

    it('excludes cards already past due', () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString()
      const cards = [{ id: 1, nextReviewDate: pastDate }]
      expect(getCardsDueIn(cards, 7)).toHaveLength(0)
    })

    it('handles empty array', () => {
      expect(getCardsDueIn([], 7)).toHaveLength(0)
    })
  })

  describe('updateCardReview', () => {
    it('returns updated card with new review data', () => {
      const card = { id: 1, question: 'Q1', answer: 'A1' }
      const updated = updateCardReview(card, 3)
      expect(updated.id).toBe(1)
      expect(updated.question).toBe('Q1')
      expect(updated.interval).toBeDefined()
      expect(updated.repetitions).toBe(1)
      expect(updated.easeFactor).toBeDefined()
      expect(updated.nextReviewDate).toBeDefined()
      expect(updated.lastReviewDate).toBeDefined()
      expect(updated.totalReviews).toBe(1)
    })

    it('increments totalReviews on successive reviews', () => {
      const card = { id: 1, totalReviews: 5, repetitions: 3, interval: 6, easeFactor: 2.5 }
      const updated = updateCardReview(card, 3)
      expect(updated.totalReviews).toBe(6)
    })

    it('resets repetitions on failed review', () => {
      const card = { id: 1, repetitions: 5, interval: 30, easeFactor: 2.5 }
      const updated = updateCardReview(card, 0)
      expect(updated.repetitions).toBe(0)
      expect(updated.interval).toBe(1)
    })

    it('preserves original card properties', () => {
      const card = { id: 1, question: 'Q', answer: 'A', tags: ['math'] }
      const updated = updateCardReview(card, 3)
      expect(updated.tags).toEqual(['math'])
    })
  })

  describe('getFlashcardStats', () => {
    it('returns correct stats for mixed cards', () => {
      const cards = [
        { id: 1, repetitions: 3, easeFactor: 2.5 },
        { id: 2, repetitions: 0 },
        { id: 3, repetitions: 1, easeFactor: 1.8 },
      ]
      const stats = getFlashcardStats(cards)
      expect(stats.total).toBe(3)
      expect(stats.learned).toBe(2)
      expect(stats.newCards).toBe(1)
      expect(stats.avgEaseFactor).toBeCloseTo((2.5 + 1.8) / 2)
    })

    it('handles empty array', () => {
      const stats = getFlashcardStats([])
      expect(stats.total).toBe(0)
      expect(stats.due).toBe(0)
      expect(stats.learned).toBe(0)
      expect(stats.newCards).toBe(0)
      expect(stats.avgEaseFactor).toBe(2.5)
      expect(stats.retentionRate).toBe(0)
    })

    it('calculates retention rate correctly', () => {
      const cards = [
        { id: 1, easeFactor: 2.5 },
        { id: 2, easeFactor: 2.1 },
        { id: 3, easeFactor: 1.5 },
      ]
      const stats = getFlashcardStats(cards)
      // 2 out of 3 have ease > 2.0
      expect(stats.retentionRate).toBeCloseTo((2 / 3) * 100)
    })
  })

  describe('sortCardsByPriority', () => {
    it('puts due cards before non-due cards', () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString()
      const futureDate = new Date(Date.now() + 86400000).toISOString()
      const cards = [
        { id: 1, nextReviewDate: futureDate, easeFactor: 2.5 },
        { id: 2, nextReviewDate: pastDate },
      ]
      const sorted = sortCardsByPriority(cards)
      expect(sorted[0].id).toBe(2)
    })

    it('puts new cards (no nextReviewDate) first as due', () => {
      const futureDate = new Date(Date.now() + 86400000).toISOString()
      const cards = [
        { id: 1, nextReviewDate: futureDate, easeFactor: 2.5 },
        { id: 2 },
      ]
      const sorted = sortCardsByPriority(cards)
      expect(sorted[0].id).toBe(2)
    })

    it('sorts non-due cards by ease factor (lower first)', () => {
      const futureDate = new Date(Date.now() + 86400000).toISOString()
      const cards = [
        { id: 1, nextReviewDate: futureDate, easeFactor: 2.8 },
        { id: 2, nextReviewDate: futureDate, easeFactor: 1.5 },
      ]
      const sorted = sortCardsByPriority(cards)
      expect(sorted[0].id).toBe(2)
    })

    it('does not mutate original array', () => {
      const cards = [{ id: 1 }, { id: 2 }]
      const sorted = sortCardsByPriority(cards)
      expect(sorted).not.toBe(cards)
    })

    it('handles empty array', () => {
      expect(sortCardsByPriority([])).toEqual([])
    })
  })
})
