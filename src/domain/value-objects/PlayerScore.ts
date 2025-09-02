export class PlayerScore {
  static calculateScore(player: any): number {
    // Weighted scoring system based on multiple engagement factors
    const weights = {
      events: 0.25,        // Event participation
      engagement: 0.20,    // Event engagement
      points: 0.20,        // Points earned
      activity: 0.20,      // Recent activity
      messages: 0.15       // Community participation
    };

    // Normalize each metric to 0-1 scale
    const normalizedEvents = Math.min(player.historical_events_participated / 50, 1);
    const normalizedEngagement = Math.min(player.historical_event_engagements / 200, 1);
    const normalizedPoints = Math.min(player.historical_points_earned / 10000, 1);
    const normalizedActivity = Math.min(player.days_active_last_30 / 30, 1);
    const normalizedMessages = Math.min(player.historical_messages_sent / 1000, 1);

    // Calculate weighted score
    const score = (
      normalizedEvents * weights.events +
      normalizedEngagement * weights.engagement +
      normalizedPoints * weights.points +
      normalizedActivity * weights.activity +
      normalizedMessages * weights.messages
    );

    return Math.round(score * 1000) / 1000; // Round to 3 decimal places
  }

  static normalizeScore(score: number, minScore: number, maxScore: number): number {
    if (maxScore === minScore) return 0.5;
    return (score - minScore) / (maxScore - minScore);
  }
}
