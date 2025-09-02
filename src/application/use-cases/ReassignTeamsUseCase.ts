import { Player } from '../../domain/entities/Player';
import { Team } from '../../domain/entities/Team';
import { TeamAssignmentService } from '../../domain/services/TeamAssignmentService';

export interface ReassignTeamsRequest {
  players: Player[];
  numTeams: number;
  seed?: number;
}

export interface ReassignTeamsResponse {
  teams: Team[];
  assignments: Map<string, string>; // player_id -> team_id
  summary: TeamSummary[];
  seed: number;
}

export interface TeamSummary {
  teamId: string;
  teamName: string;
  size: number;
  totalScore: number;
  averageScore: number;
  fairnessStat: string;
  justification: string;
}

export class ReassignTeamsUseCase {
  constructor(private teamAssignmentService: TeamAssignmentService) {}

  async execute(request: ReassignTeamsRequest): Promise<ReassignTeamsResponse> {
    const { players, numTeams, seed } = request;
    
    // Validate input
    if (players.length === 0) {
      throw new Error('No players provided');
    }
    
    if (numTeams <= 0 || numTeams > players.length) {
      throw new Error(`Invalid number of teams: ${numTeams}. Must be between 1 and ${players.length}`);
    }

    // Create service with seed
    const service = new TeamAssignmentService(seed);
    
    // Assign players to teams
    const teams = service.assignPlayersToTeams(players, numTeams);
    
    // Create player assignments map
    const assignments = new Map<string, string>();
    teams.forEach(team => {
      team.players.forEach(playerId => {
        assignments.set(playerId, team.id);
      });
    });
    
    // Generate team summaries
    const summary = this.generateTeamSummaries(teams);
    
    return {
      teams,
      assignments,
      summary,
      seed: service.getSeed()
    };
  }

  private generateTeamSummaries(teams: Team[]): TeamSummary[] {
    return teams.map(team => {
      // Calculate fairness stat (coefficient of variation for scores)
      const fairnessStat = this.calculateFairnessStat(team);
      const justification = this.generateJustification(team, fairnessStat);
      
      return {
        teamId: team.id,
        teamName: team.name,
        size: team.size,
        totalScore: team.totalScore,
        averageScore: team.averageScore,
        fairnessStat,
        justification
      };
    });
  }

  private calculateFairnessStat(team: Team): string {
    // Use coefficient of variation (CV) as fairness metric
    // Lower CV = more balanced team
    if (team.size <= 1) return 'N/A (single player)';
    
    // For simplicity, we'll use a composite metric based on engagement balance
    const engagementBalance = team.balanceMetrics.averageEngagement;
    const pointsBalance = team.balanceMetrics.averagePoints;
    const activityBalance = team.balanceMetrics.averageActivity;
    
    const compositeBalance = (engagementBalance + pointsBalance + activityBalance) / 3;
    
    if (compositeBalance > 0.7) return 'High Engagement';
    if (compositeBalance > 0.4) return 'Balanced';
    return 'Developing';
  }

  private generateJustification(team: Team, fairnessStat: string): string {
    const size = team.size;
    const avgScore = team.averageScore.toFixed(2);
    
    if (fairnessStat === 'High Engagement') {
      return `This team of ${size} players has high average engagement (${avgScore} score) and represents a strong mix of active community members.`;
    } else if (fairnessStat === 'Balanced') {
      return `This team of ${size} players shows balanced engagement (${avgScore} score) with a mix of experience levels that will foster growth.`;
    } else {
      return `This team of ${size} players has developing engagement (${avgScore} score) and includes players who can learn from each other.`;
    }
  }
}
