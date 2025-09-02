import express from 'express';
import cors from 'cors';
import { ReassignTeamsUseCase } from '../../application/use-cases/ReassignTeamsUseCase';
import { TeamAssignmentService } from '../../domain/services/TeamAssignmentService';
import { CSVPlayerRepositoryImpl } from '../csv/CSVPlayerRepository';
import { RawDataRepositoryImpl } from '../database/RawDataRepository';

export class APIServer {
  private app: express.Application;
  private port: number;

  constructor(port: number = 3000) {
    this.app = express();
    this.port = port;
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  private setupRoutes(): void {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ status: 'OK', timestamp: new Date().toISOString() });
    });

    // Team reassignment endpoint
    this.app.post('/api/reassign', async (req, res) => {
      try {
        const { teams, seed, levelA, levelBEvents, levelBSpend, levelBMessages } = req.body;

        if (!teams || teams < 2) {
          return res.status(400).json({ 
            error: 'teams parameter is required and must be >= 2' 
          });
        }

        // Load data
        const csvRepo = new CSVPlayerRepositoryImpl();
        const players = await csvRepo.loadPlayers(levelA || 'data/level_a_players - Sheet1.csv');

        // Load Level B data if provided
        let enhancedPlayers = players;
        if (levelBEvents || levelBSpend || levelBMessages) {
          const rawRepo = new RawDataRepositoryImpl();
          const events = levelBEvents ? await rawRepo.loadEvents(levelBEvents) : [];
          const spend = levelBSpend ? await rawRepo.loadSpend(levelBSpend) : [];
          const messages = levelBMessages ? await rawRepo.loadMessages(levelBMessages) : [];

          if (events.length > 0 || spend.length > 0 || messages.length > 0) {
            const aggregates = rawRepo.calculatePlayerAggregates(events, spend, messages);
            enhancedPlayers = this.enhancePlayersWithLevelB(players, aggregates);
          }
        }

        // Execute reassignment
        const useCase = new ReassignTeamsUseCase(new TeamAssignmentService());
        const result = await useCase.execute({
          players: enhancedPlayers,
          numTeams: teams,
          seed: seed || undefined
        });

        res.json({
          success: true,
          data: result,
          timestamp: new Date().toISOString()
        });

      } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : 'Internal server error',
          timestamp: new Date().toISOString()
        });
      }
    });

    // Team analysis endpoint
    this.app.post('/api/analyze', async (req, res) => {
      try {
        const { levelA } = req.body;
        
        const csvRepo = new CSVPlayerRepositoryImpl();
        const players = await csvRepo.loadPlayers(levelA || 'data/level_a_players - Sheet1.csv');

        // Group by current teams
        const teamGroups = new Map<string, any[]>();
        players.forEach(player => {
          if (!teamGroups.has(player.current_team_id)) {
            teamGroups.set(player.current_team_id, []);
          }
          teamGroups.get(player.current_team_id)!.push(player);
        });

        const analysis = Array.from(teamGroups.entries()).map(([teamId, teamPlayers]) => {
          const totalScore = teamPlayers.reduce((sum, p) => sum + this.calculatePlayerScore(p), 0);
          const avgScore = totalScore / teamPlayers.length;
          
          return {
            teamId,
            size: teamPlayers.length,
            totalScore: totalScore.toFixed(2),
            averageScore: avgScore.toFixed(2),
            engagementRange: {
              min: Math.min(...teamPlayers.map(p => p.historical_event_engagements)),
              max: Math.max(...teamPlayers.map(p => p.historical_event_engagements))
            }
          };
        });

        res.json({
          success: true,
          data: {
            totalPlayers: players.length,
            teams: analysis
          },
          timestamp: new Date().toISOString()
        });

      } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : 'Internal server error',
          timestamp: new Date().toISOString()
        });
      }
    });

    // Get available data files
    this.app.get('/api/data/files', (req, res) => {
      res.json({
        success: true,
        data: {
          levelA: 'data/level_a_players - Sheet1.csv',
          levelB: {
            events: 'data/level_b_events - Sheet1.csv',
            spend: 'data/level_b_spend - Sheet1.csv',
            messages: 'data/level_b_messages - Sheet1.csv'
          }
        }
      });
    });
  }

  private enhancePlayersWithLevelB(players: any[], aggregates: any[]): any[] {
    const aggregateMap = new Map(aggregates.map(a => [a.player_id, a]));
    
    return players.map(player => {
      const aggregate = aggregateMap.get(player.player_id);
      if (aggregate) {
        return {
          ...player,
          historical_events_participated: aggregate.total_events || player.historical_events_participated,
          historical_event_engagements: aggregate.total_engagements || player.historical_event_engagements,
          historical_points_earned: aggregate.total_points_earned || player.historical_points_earned,
          historical_points_spent: aggregate.total_points_spent || player.historical_points_spent,
          historical_messages_sent: aggregate.total_messages || player.historical_messages_sent,
          last_active_ts: aggregate.last_activity || player.last_active_ts
        };
      }
      return player;
    });
  }

  private calculatePlayerScore(player: any): number {
    return (
      player.historical_events_participated * 0.3 +
      player.historical_event_engagements * 0.2 +
      player.historical_points_earned * 0.2 +
      player.days_active_last_30 * 0.2 +
      player.historical_messages_sent * 0.1
    );
  }

  start(): void {
    this.app.listen(this.port, () => {
      console.log(`🚀 API Server running on http://localhost:${this.port}`);
      console.log(`📊 Health check: http://localhost:${this.port}/health`);
      console.log(`🎯 Reassign teams: POST http://localhost:${this.port}/api/reassign`);
      console.log(`📈 Analyze teams: POST http://localhost:${this.port}/api/analyze`);
    });
  }
}
