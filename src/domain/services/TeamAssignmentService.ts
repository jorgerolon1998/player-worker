import { Player, PlayerWithScore } from '../entities/Player';
import { Team, TeamBalanceMetrics } from '../entities/Team';
import { PlayerScore } from '../value-objects/PlayerScore';

export class TeamAssignmentService {
  private seed: number;

  constructor(seed?: number) {
    this.seed = seed || Math.floor(Math.random() * 1000000);
  }

  assignPlayersToTeams(players: Player[], numTeams: number): Team[] {
    // Calculate scores for all players
    const playersWithScores = this.calculatePlayerScores(players);
    
    // Sort players by score (descending) for deterministic assignment
    const sortedPlayers = this.sortPlayersDeterministically(playersWithScores);
    
    // Initialize teams
    const teams: Team[] = this.initializeTeams(numTeams);
    
    // Distribute players using snake draft pattern for balance
    this.distributePlayersSnakeDraft(sortedPlayers, teams);
    
    // Calculate team metrics
    teams.forEach(team => this.calculateTeamMetrics(team, playersWithScores));
    
    return teams;
  }

  private calculatePlayerScores(players: Player[]): PlayerWithScore[] {
    const scores = players.map(player => ({
      ...player,
      score: PlayerScore.calculateScore(player),
      normalizedScore: 0
    }));

    // Normalize scores
    const minScore = Math.min(...scores.map(p => p.score));
    const maxScore = Math.max(...scores.map(p => p.score));
    
    scores.forEach(player => {
      player.normalizedScore = PlayerScore.normalizeScore(player.score, minScore, maxScore);
    });

    return scores;
  }

  private sortPlayersDeterministically(players: PlayerWithScore[]): PlayerWithScore[] {
    // Use seed for deterministic sorting
    const seededRandom = this.createSeededRandom();
    
    return [...players].sort((a, b) => {
      // Primary sort: by score (descending)
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      
      // Secondary sort: by engagement (descending)
      if (b.historical_event_engagements !== a.historical_event_engagements) {
        return b.historical_event_engagements - a.historical_event_engagements;
      }
      
      // Tertiary sort: by points (descending)
      if (b.historical_points_earned !== a.historical_points_earned) {
        return b.historical_points_earned - a.historical_points_earned;
      }
      
      // Quaternary sort: by activity (descending)
      if (b.days_active_last_30 !== a.days_active_last_30) {
        return b.days_active_last_30 - a.days_active_last_30;
      }
      
      // Final tie-breaker: seeded random (deterministic)
      return seededRandom() - 0.5;
    });
  }

  private createSeededRandom(): () => number {
    // Simple seeded random number generator
    let seed = this.seed;
    return () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
  }

  private initializeTeams(numTeams: number): Team[] {
    const teams: Team[] = [];
    for (let i = 0; i < numTeams; i++) {
      teams.push({
        id: `team_${i + 1}`,
        name: `Team ${i + 1}`,
        players: [],
        size: 0,
        totalScore: 0,
        averageScore: 0,
        balanceMetrics: {
          totalEngagement: 0,
          totalPoints: 0,
          totalActivity: 0,
          totalMessages: 0,
          averageEngagement: 0,
          averagePoints: 0,
          averageActivity: 0,
          averageMessages: 0
        }
      });
    }
    return teams;
  }

  private distributePlayersSnakeDraft(players: PlayerWithScore[], teams: Team[]): void {
    let forward = true;
    let teamIndex = 0;
    
    for (const player of players) {
      teams[teamIndex].players.push(player.player_id);
      teams[teamIndex].size++;
      teams[teamIndex].totalScore += player.score;
      
      // Snake draft: go forward then backward
      if (forward) {
        teamIndex++;
        if (teamIndex >= teams.length) {
          forward = false;
          teamIndex = teams.length - 1;
        }
      } else {
        teamIndex--;
        if (teamIndex < 0) {
          forward = true;
          teamIndex = 0;
        }
      }
    }
  }

  private calculateTeamMetrics(team: Team, players: PlayerWithScore[]): void {
    const teamPlayers = players.filter(p => team.players.includes(p.player_id));
    
    if (teamPlayers.length === 0) return;
    
    team.averageScore = team.totalScore / team.size;
    
    team.balanceMetrics = {
      totalEngagement: teamPlayers.reduce((sum, p) => sum + p.historical_event_engagements, 0),
      totalPoints: teamPlayers.reduce((sum, p) => sum + p.historical_points_earned, 0),
      totalActivity: teamPlayers.reduce((sum, p) => sum + p.days_active_last_30, 0),
      totalMessages: teamPlayers.reduce((sum, p) => sum + p.historical_messages_sent, 0),
      averageEngagement: teamPlayers.reduce((sum, p) => sum + p.historical_event_engagements, 0) / team.size,
      averagePoints: teamPlayers.reduce((sum, p) => sum + p.historical_points_earned, 0) / team.size,
      averageActivity: teamPlayers.reduce((sum, p) => sum + p.days_active_last_30, 0) / team.size,
      averageMessages: teamPlayers.reduce((sum, p) => sum + p.historical_messages_sent, 0) / team.size
    };
  }

  getSeed(): number {
    return this.seed;
  }
}
