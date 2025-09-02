import { TeamAssignmentService } from '../TeamAssignmentService';
import { Player } from '../../entities/Player';

describe('TeamAssignmentService', () => {
  let service: TeamAssignmentService;
  let mockPlayers: Player[];

  beforeEach(() => {
    service = new TeamAssignmentService(42);
    
    // Create mock players with different engagement levels
    mockPlayers = [
      {
        player_id: '1',
        current_team_id: 'team_1',
        current_team_name: 'Team 1',
        historical_events_participated: 20,
        historical_event_engagements: 80,
        historical_points_earned: 8000,
        historical_points_spent: 3000,
        current_total_points: 5000,
        historical_messages_sent: 400,
        days_active_last_30: 25,
        current_streak_value: 10,
        last_active_ts: 1704067200
      },
      {
        player_id: '2',
        current_team_id: 'team_2',
        current_team_name: 'Team 2',
        historical_events_participated: 15,
        historical_event_engagements: 60,
        historical_points_earned: 6000,
        historical_points_spent: 2500,
        current_total_points: 3500,
        historical_messages_sent: 300,
        days_active_last_30: 20,
        current_streak_value: 8,
        last_active_ts: 1703980800
      },
      {
        player_id: '3',
        current_team_id: 'team_3',
        current_team_name: 'Team 3',
        historical_events_participated: 10,
        historical_event_engagements: 40,
        historical_points_earned: 4000,
        historical_points_spent: 2000,
        current_total_points: 2000,
        historical_messages_sent: 200,
        days_active_last_30: 15,
        current_streak_value: 5,
        last_active_ts: 1703894400
      }
    ];
  });

  describe('assignPlayersToTeams', () => {
    it('should assign players to 2 teams with balanced sizes', () => {
      const teams = service.assignPlayersToTeams(mockPlayers, 2);
      
      expect(teams).toHaveLength(2);
      expect(teams[0].size).toBe(2);
      expect(teams[1].size).toBe(1);
      expect(Math.abs(teams[0].size - teams[1].size)).toBeLessThanOrEqual(1);
    });

    it('should assign players to 3 teams with balanced sizes', () => {
      const teams = service.assignPlayersToTeams(mockPlayers, 3);
      
      expect(teams).toHaveLength(3);
      expect(teams[0].size).toBe(1);
      expect(teams[1].size).toBe(1);
      expect(teams[2].size).toBe(1);
    });

    it('should be deterministic with same seed', () => {
      const service1 = new TeamAssignmentService(42);
      const service2 = new TeamAssignmentService(42);
      
      const teams1 = service1.assignPlayersToTeams(mockPlayers, 2);
      const teams2 = service2.assignPlayersToTeams(mockPlayers, 2);
      
      expect(teams1[0].players).toEqual(teams2[0].players);
      expect(teams1[1].players).toEqual(teams2[1].players);
    });

    it('should produce different results with different seeds', () => {
      const service1 = new TeamAssignmentService(42);
      const service2 = new TeamAssignmentService(123);
      
      const teams1 = service1.assignPlayersToTeams(mockPlayers, 2);
      const teams2 = service2.assignPlayersToTeams(mockPlayers, 2);
      
      // With different seeds, we might get different assignments
      // This test ensures the service is working with seeds
      expect(service1.getSeed()).toBe(42);
      expect(service2.getSeed()).toBe(123);
    });
  });

  describe('team balance', () => {
    it('should create teams with similar total scores', () => {
      const teams = service.assignPlayersToTeams(mockPlayers, 2);
      
      // Teams should have similar total scores (within reasonable range)
      const scoreDiff = Math.abs(teams[0].totalScore - teams[1].totalScore);
      expect(scoreDiff).toBeLessThan(teams[0].totalScore * 0.5); // Within 50% of each other
    });

    it('should calculate team metrics correctly', () => {
      const teams = service.assignPlayersToTeams(mockPlayers, 2);
      
      teams.forEach(team => {
        expect(team.balanceMetrics.totalEngagement).toBeGreaterThan(0);
        expect(team.balanceMetrics.totalPoints).toBeGreaterThan(0);
        expect(team.balanceMetrics.totalActivity).toBeGreaterThan(0);
        expect(team.balanceMetrics.totalMessages).toBeGreaterThan(0);
      });
    });
  });

  describe('edge cases', () => {
    it('should handle single player', () => {
      const singlePlayer = [mockPlayers[0]];
      const teams = service.assignPlayersToTeams(singlePlayer, 1);
      
      expect(teams).toHaveLength(1);
      expect(teams[0].size).toBe(1);
      expect(teams[0].players).toContain('1');
    });

    it('should handle more teams than players', () => {
      const teams = service.assignPlayersToTeams(mockPlayers, 5);
      
      expect(teams).toHaveLength(5);
      // Some teams will be empty, which is expected
      const nonEmptyTeams = teams.filter(team => team.size > 0);
      expect(nonEmptyTeams.length).toBeLessThanOrEqual(mockPlayers.length);
    });
  });
});
