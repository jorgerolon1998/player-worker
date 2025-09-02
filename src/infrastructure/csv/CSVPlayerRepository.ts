import { Player } from '../../domain/entities/Player';
import * as fs from 'fs';
import * as csv from 'csv-parser';

export interface CSVPlayerRepository {
  loadPlayers(filePath: string): Promise<Player[]>;
}

export class CSVPlayerRepositoryImpl implements CSVPlayerRepository {
  async loadPlayers(filePath: string): Promise<Player[]> {
    return new Promise((resolve, reject) => {
      const players: Player[] = [];
      
      if (!fs.existsSync(filePath)) {
        reject(new Error(`File not found: ${filePath}`));
        return;
      }

      fs.createReadStream(filePath)
        .pipe(csv.default())
        .on('data', (row: any) => {
          // Parse and validate the CSV row based on actual data format
          const player: Player = {
            player_id: String(row.player_id || ''),
            current_team_id: String(row.current_team_id || ''),
            current_team_name: String(row.current_team_name || ''),
            historical_events_participated: parseInt(row.historical_events_participated) || 0,
            historical_event_engagements: parseInt(row.historical_event_engagements) || 0,
            historical_points_earned: parseInt(row.historical_points_earned) || 0,
            historical_points_spent: parseInt(row.historical_points_spent) || 0,
            current_total_points: parseInt(row.current_total_points) || 0,
            historical_messages_sent: parseInt(row.historical_messages_sent) || 0,
            days_active_last_30: parseInt(row.days_active_last_30) || 0,
            current_streak_value: parseInt(row.current_streak_value) || 0,
            last_active_ts: this.parseTimestamp(row.last_active_ts)
          };
          
          // Validate required fields
          if (player.player_id && player.player_id.trim() !== '') {
            players.push(player);
          }
        })
        .on('end', () => {
          resolve(players);
        })
        .on('error', (error: any) => {
          reject(error);
        });
    });
  }

  private parseTimestamp(timestamp: string | number): number {
    if (typeof timestamp === 'number') {
      return timestamp;
    }
    
    if (typeof timestamp === 'string') {
      // Handle date format like "2025-08-01 0:00:00"
      const date = new Date(timestamp);
      if (!isNaN(date.getTime())) {
        return Math.floor(date.getTime() / 1000);
      }
      
      // Handle unix timestamp as string
      const unix = parseInt(timestamp);
      if (!isNaN(unix)) {
        return unix;
      }
    }
    
    return 0;
  }
}
