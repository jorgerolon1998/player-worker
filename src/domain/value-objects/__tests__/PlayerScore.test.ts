import { PlayerScore } from '../PlayerScore';

describe('PlayerScore', () => {
  describe('calculateScore', () => {
    it('should calculate score correctly for a high-engagement player', () => {
      const player = {
        historical_events_participated: 25,
        historical_event_engagements: 80,
        historical_points_earned: 8000,
        days_active_last_30: 25,
        historical_messages_sent: 500
      };

      const score = PlayerScore.calculateScore(player);
      expect(score).toBeGreaterThan(0.5);
      expect(score).toBeLessThanOrEqual(1.0);
    });

    it('should calculate score correctly for a low-engagement player', () => {
      const player = {
        historical_events_participated: 2,
        historical_event_engagements: 10,
        historical_points_earned: 500,
        days_active_last_30: 5,
        historical_messages_sent: 50
      };

      const score = PlayerScore.calculateScore(player);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThan(0.3);
    });

    it('should handle edge cases with zero values', () => {
      const player = {
        historical_events_participated: 0,
        historical_event_engagements: 0,
        historical_points_earned: 0,
        days_active_last_30: 0,
        historical_messages_sent: 0
      };

      const score = PlayerScore.calculateScore(player);
      expect(score).toBe(0);
    });

    it('should cap values at maximum thresholds', () => {
      const player = {
        historical_events_participated: 100, // Above 50 threshold
        historical_event_engagements: 300,   // Above 200 threshold
        historical_points_earned: 20000,     // Above 10000 threshold
        days_active_last_30: 40,            // Above 30 threshold
        historical_messages_sent: 2000       // Above 1000 threshold
      };

      const score = PlayerScore.calculateScore(player);
      expect(score).toBeLessThanOrEqual(1.0);
    });
  });

  describe('normalizeScore', () => {
    it('should normalize score between 0 and 1', () => {
      const normalized = PlayerScore.normalizeScore(75, 0, 100);
      expect(normalized).toBe(0.75);
    });

    it('should handle same min and max values', () => {
      const normalized = PlayerScore.normalizeScore(50, 50, 50);
      expect(normalized).toBe(0.5);
    });

    it('should handle edge cases', () => {
      expect(PlayerScore.normalizeScore(0, 0, 100)).toBe(0);
      expect(PlayerScore.normalizeScore(100, 0, 100)).toBe(1);
    });
  });
});
