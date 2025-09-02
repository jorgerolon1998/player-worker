import { Command } from 'commander';
import { ReassignTeamsUseCase } from '../../application/use-cases/ReassignTeamsUseCase';
import { TeamAssignmentService } from '../../domain/services/TeamAssignmentService';
import { CSVPlayerRepositoryImpl } from '../csv/CSVPlayerRepository';
import { RawDataRepositoryImpl } from '../database/RawDataRepository';
import { Player } from '../../domain/entities/Player';
import * as fs from 'fs';
import * as path from 'path';

export class CLIInterface {
  private program: Command;

  constructor() {
    this.program = new Command();
    this.setupCommands();
  }

  private setupCommands(): void {
    this.program
      .name('glyd-team-reassignment')
      .description('Team reassignment system for Gyld seasons')
      .version('1.0.0');

    this.program
      .command('reassign')
      .description('Reassign players to new teams')
      .requiredOption('--teams <number>', 'Number of teams to create')
      .option('--seed <number>', 'Random seed for deterministic results')
      .option('--level-a <path>', 'Path to Level A CSV file', 'data/level_a_players - Sheet1.csv')
      .option('--level-b-events <path>', 'Path to Level B events CSV file', 'data/level_b_events - Sheet1.csv')
      .option('--level-b-spend <path>', 'Path to Level B spend CSV file', 'data/level_b_spend - Sheet1.csv')
      .option('--level-b-messages <path>', 'Path to Level B messages CSV file', 'data/level_b_messages - Sheet1.csv')
      .option('--output <path>', 'Output file path for results')
      .action(async (options) => {
        await this.handleReassign(options);
      });

    this.program
      .command('analyze')
      .description('Analyze existing team balance')
      .option('--level-a <path>', 'Path to Level A CSV file', 'data/level_a_players - Sheet1.csv')
      .action(async (options) => {
        await this.handleAnalyze(options);
      });
  }

  private async handleReassign(options: any): Promise<void> {
    try {
      console.log('🚀 Starting team reassignment...\n');
      
      const numTeams = parseInt(options.teams);
      const seed = options.seed ? parseInt(options.seed) : undefined;
      
      console.log(`📊 Target teams: ${numTeams}`);
      console.log(`🎲 Seed: ${seed || 'random'}\n`);
      
      // Load players data
      const players = await this.loadPlayersData(options);
      console.log(`👥 Loaded ${players.length} players\n`);
      
      // Execute reassignment
      const useCase = new ReassignTeamsUseCase(new TeamAssignmentService());
      const result = await useCase.execute({
        players,
        numTeams,
        seed
      });
      
      // Display results
      this.displayResults(result, options.output);
      
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  }

  private async handleAnalyze(options: any): Promise<void> {
    try {
      console.log('📈 Analyzing team balance...\n');
      
      const players = await this.loadPlayersData(options);
      console.log(`👥 Loaded ${players.length} players\n`);
      
      // Group by current teams
      const teamGroups = new Map<string, Player[]>();
      players.forEach(player => {
        if (!teamGroups.has(player.current_team_id)) {
          teamGroups.set(player.current_team_id, []);
        }
        teamGroups.get(player.current_team_id)!.push(player);
      });
      
      console.log('📊 Current Team Analysis:');
      console.log('========================\n');
      
      teamGroups.forEach((teamPlayers, teamId) => {
        const totalScore = teamPlayers.reduce((sum, p) => sum + this.calculatePlayerScore(p), 0);
        const avgScore = totalScore / teamPlayers.length;
        
        console.log(`🏆 ${teamId} (${teamPlayers.length} players):`);
        console.log(`   Average Score: ${avgScore.toFixed(2)}`);
        console.log(`   Total Score: ${totalScore.toFixed(2)}`);
        console.log(`   Engagement Range: ${Math.min(...teamPlayers.map(p => p.historical_event_engagements))} - ${Math.max(...teamPlayers.map(p => p.historical_event_engagements))}`);
        console.log('');
      });
      
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  }

  private async loadPlayersData(options: any): Promise<Player[]> {
    const csvRepo = new CSVPlayerRepositoryImpl();
    let players: Player[] = [];
    
    // Try to load Level A data first
    if (fs.existsSync(options.levelA)) {
      console.log('📁 Loading Level A data...');
      players = await csvRepo.loadPlayers(options.levelA);
    }
    
    // If Level B data is available, enhance the data
    if (options.levelBEvents || options.levelBSpend || options.levelBMessages) {
      console.log('📁 Loading Level B data...');
      const rawRepo = new RawDataRepositoryImpl();
      
      const events = options.levelBEvents ? await rawRepo.loadEvents(options.levelBEvents) : [];
      const spend = options.levelBSpend ? await rawRepo.loadSpend(options.levelBSpend) : [];
      const messages = options.levelBMessages ? await rawRepo.loadMessages(options.levelBMessages) : [];
      
      if (events.length > 0 || spend.length > 0 || messages.length > 0) {
        const aggregates = rawRepo.calculatePlayerAggregates(events, spend, messages);
        players = this.enhancePlayersWithLevelB(players, aggregates);
      }
    }
    
    if (players.length === 0) {
      throw new Error('No player data found. Please check your file paths.');
    }
    
    return players;
  }

  private enhancePlayersWithLevelB(players: Player[], aggregates: any[]): Player[] {
    const aggregateMap = new Map(aggregates.map(a => [a.player_id, a]));
    
    return players.map(player => {
      const aggregate = aggregateMap.get(player.player_id);
      if (aggregate) {
        // Enhance with Level B data if available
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

  private calculatePlayerScore(player: Player): number {
    // Simple score calculation for analysis
    return (
      player.historical_events_participated * 0.3 +
      player.historical_event_engagements * 0.2 +
      player.historical_points_earned * 0.2 +
      player.days_active_last_30 * 0.2 +
      player.historical_messages_sent * 0.1
    );
  }

  private displayResults(result: any, outputPath?: string): void {
    console.log('🎯 Team Reassignment Results');
    console.log('============================\n');
    console.log(`🎲 Seed used: ${result.seed}\n`);
    
    // Display team summaries
    result.summary.forEach((team: any) => {
      console.log(`🏆 ${team.teamName} (${team.teamId})`);
      console.log(`   Size: ${team.size} players`);
      console.log(`   Total Score: ${team.totalScore.toFixed(2)}`);
      console.log(`   Average Score: ${team.averageScore.toFixed(2)}`);
      console.log(`   Fairness: ${team.fairnessStat}`);
      console.log(`   Justification: ${team.justification}\n`);
    });
    
    // Display player assignments
    console.log('👥 Player Assignments:');
    console.log('======================\n');
    
    const assignments = Array.from(result.assignments.entries()) as [string, string][];
    assignments.sort((a, b) => a[0].localeCompare(b[0]));
    
    assignments.forEach(([playerId, teamId]) => {
      console.log(`${playerId} → ${teamId}`);
    });
    
    // Save to file if output path specified
    if (outputPath) {
      this.saveResultsToFile(result, outputPath);
    }
  }

  private saveResultsToFile(result: any, outputPath: string): void {
    const output = {
      timestamp: new Date().toISOString(),
      seed: result.seed,
      teams: result.teams,
      assignments: Object.fromEntries(result.assignments),
      summary: result.summary
    };
    
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
    console.log(`\n💾 Results saved to: ${outputPath}`);
  }

  run(): void {
    this.program.parse();
  }
}
