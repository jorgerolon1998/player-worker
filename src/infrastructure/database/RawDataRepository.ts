import * as fs from 'fs';
import * as csv from 'csv-parser';

export interface RawEvent {
  id: string;
  player_id: string;
  ts: number;
  event_id: string;
  event_instance_id: string;
  engagement_kind: string;
  points_used: number;
}

export interface RawSpend {
  id: string;
  player_id: string;
  ts: number;
  item_id: string;
  item_category: string;
  points_spent: number;
  is_consumable: boolean;
  is_consumed: boolean;
  consumed_ts?: number;
}

export interface RawMessage {
  id: string;
  player_id: string;
  ts: number;
  text_length: number;
  is_message_reply: boolean;
  message_reply_to_id?: string;
}

export interface PlayerAggregates {
  player_id: string;
  total_events: number;
  total_engagements: number;
  total_points_earned: number;
  total_points_spent: number;
  total_messages: number;
  avg_message_length: number;
  last_activity: number;
  engagement_diversity: number;
}

export interface RawDataRepository {
  loadEvents(filePath: string): Promise<RawEvent[]>;
  loadSpend(filePath: string): Promise<RawSpend[]>;
  loadMessages(filePath: string): Promise<RawMessage[]>;
  calculatePlayerAggregates(
    events: RawEvent[],
    spend: RawSpend[],
    messages: RawMessage[]
  ): PlayerAggregates[];
}

export class RawDataRepositoryImpl implements RawDataRepository {
  async loadEvents(filePath: string): Promise<RawEvent[]> {
    return this.loadCSV<RawEvent>(filePath, (row) => ({
      id: String(row.id || ''),
      player_id: String(row.player_id || ''),
      ts: parseInt(row.ts) || 0,
      event_id: String(row.event_id || ''),
      event_instance_id: String(row.event_instance_id || ''),
      engagement_kind: String(row.engagement_kind || ''),
      points_used: parseInt(row.points_used) || 0
    }));
  }

  async loadSpend(filePath: string): Promise<RawSpend[]> {
    return this.loadCSV<RawSpend>(filePath, (row) => ({
      id: String(row.id || ''),
      player_id: String(row.player_id || ''),
      ts: parseInt(row.ts) || 0,
      item_id: String(row.item_id || ''),
      item_category: String(row.item_category || ''),
      points_spent: parseInt(row.points_spent) || 0,
      is_consumable: row.is_consumable === 'TRUE',
      is_consumed: row.is_consumed === 'TRUE',
      consumed_ts: row.consumed_ts ? parseInt(row.consumed_ts) : undefined
    }));
  }

  async loadMessages(filePath: string): Promise<RawMessage[]> {
    return this.loadCSV<RawMessage>(filePath, (row) => ({
      id: String(row.id || ''),
      player_id: String(row.player_id || ''),
      ts: parseInt(row.ts) || 0,
      text_length: parseInt(row.text_length) || 0,
      is_message_reply: row.is_message_reply === 'TRUE',
      message_reply_to_id: row.message_reply_to_id || undefined
    }));
  }

  private async loadCSV<T>(filePath: string, mapper: (row: any) => T): Promise<T[]> {
    return new Promise((resolve, reject) => {
      const data: T[] = [];
      
      if (!fs.existsSync(filePath)) {
        resolve([]); // Return empty array if file doesn't exist
        return;
      }

      fs.createReadStream(filePath)
        .pipe(csv.default())
        .on('data', (row: any) => {
          data.push(mapper(row));
        })
        .on('end', () => {
          resolve(data);
        })
        .on('error', (error: any) => {
          reject(error);
        });
    });
  }

  calculatePlayerAggregates(
    events: RawEvent[],
    spend: RawSpend[],
    messages: RawMessage[]
  ): PlayerAggregates[] {
    const playerMap = new Map<string, PlayerAggregates>();
    
    // Process events
    events.forEach(event => {
      if (!playerMap.has(event.player_id)) {
        playerMap.set(event.player_id, {
          player_id: event.player_id,
          total_events: 0,
          total_engagements: 0,
          total_points_earned: 0,
          total_points_spent: 0,
          total_messages: 0,
          avg_message_length: 0,
          last_activity: 0,
          engagement_diversity: 0
        });
      }
      
      const player = playerMap.get(event.player_id)!;
      player.total_events++;
      player.total_engagements++;
      player.last_activity = Math.max(player.last_activity, event.ts);
    });

    // Process spend
    spend.forEach(spendItem => {
      if (!playerMap.has(spendItem.player_id)) {
        playerMap.set(spendItem.player_id, {
          player_id: spendItem.player_id,
          total_events: 0,
          total_engagements: 0,
          total_points_earned: 0,
          total_points_spent: 0,
          total_messages: 0,
          avg_message_length: 0,
          last_activity: 0,
          engagement_diversity: 0
        });
      }
      
      const player = playerMap.get(spendItem.player_id)!;
      player.total_points_spent += spendItem.points_spent;
      player.last_activity = Math.max(player.last_activity, spendItem.ts);
    });

    // Process messages
    const messageLengths = new Map<string, number[]>();
    messages.forEach(message => {
      if (!playerMap.has(message.player_id)) {
        playerMap.set(message.player_id, {
          player_id: message.player_id,
          total_events: 0,
          total_engagements: 0,
          total_points_earned: 0,
          total_points_spent: 0,
          total_messages: 0,
          avg_message_length: 0,
          last_activity: 0,
          engagement_diversity: 0
        });
      }
      
      const player = playerMap.get(message.player_id)!;
      player.total_messages++;
      player.last_activity = Math.max(player.last_activity, message.ts);
      
      if (!messageLengths.has(message.player_id)) {
        messageLengths.set(message.player_id, []);
      }
      messageLengths.get(message.player_id)!.push(message.text_length);
    });

    // Calculate averages and finalize
    return Array.from(playerMap.values()).map(player => {
      const lengths = messageLengths.get(player.player_id) || [];
      player.avg_message_length = lengths.length > 0 
        ? lengths.reduce((sum, len) => sum + len, 0) / lengths.length 
        : 0;
      
      // Calculate engagement diversity (unique engagement types)
      const uniqueEngagements = new Set(
        events
          .filter(e => e.player_id === player.player_id)
          .map(e => e.engagement_kind)
      );
      player.engagement_diversity = uniqueEngagements.size;
      
      return player;
    });
  }
}
