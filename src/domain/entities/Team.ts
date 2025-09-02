export interface Team {
  id: string;
  name: string;
  players: string[]; // player_ids
  size: number;
  totalScore: number;
  averageScore: number;
  balanceMetrics: TeamBalanceMetrics;
}

export interface TeamBalanceMetrics {
  totalEngagement: number;
  totalPoints: number;
  totalActivity: number;
  totalMessages: number;
  averageEngagement: number;
  averagePoints: number;
  averageActivity: number;
  averageMessages: number;
}
