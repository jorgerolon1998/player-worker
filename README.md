# Gyld Team Reassignment System

A deterministic team reassignment system for Gyld seasons that creates balanced teams based on player engagement metrics.

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose

### Quick Demo
```bash
# Run the complete demo (CLI + API + Tests)
./demo.sh
```

### Manual Usage
```bash
# Start services
docker-compose up -d

# CLI Commands
docker-compose run --rm app node dist/index.js analyze
docker-compose run --rm app node dist/index.js reassign --teams 3 --seed 42

# API Server
docker-compose run -d --rm -p 3000:3000 app node dist/api.js

# Run Tests
docker-compose run --rm app npm test
```

## 📊 Features

### Level A Support (Required)
- **Player Metrics**: Events, engagement, points, activity, messages
- **Balanced Assignment**: Snake draft algorithm for fair distribution
- **Deterministic Results**: Same input + seed = same output

### Level B Support (Optional)
- **Raw Data Processing**: Events, spend, and messages aggregation
- **Enhanced Metrics**: Engagement diversity, activity patterns
- **Data Enrichment**: Combines Level A and B for better insights

### Team Balancing
- **Size Balance**: Teams differ by maximum 1 player
- **Engagement Balance**: Weighted scoring system
- **Fairness Metrics**: Team-level statistics and justifications

### API REST
- **Health Check**: `/health`
- **Team Analysis**: `POST /api/analyze`
- **Team Reassignment**: `POST /api/reassign`
- **Data Files**: `GET /api/data/files`

### Testing
- **Unit Tests**: Jest with TypeScript support
- **Test Coverage**: Comprehensive coverage reporting
- **Mock Data**: Isolated testing environment

## 🏗️ Architecture

This project follows **Hexagonal Architecture** principles:

```
src/
├── domain/           # Business logic & entities
│   ├── entities/     # Player, Team
│   ├── services/     # TeamAssignmentService
│   └── value-objects/ # PlayerScore
├── application/      # Use cases
│   └── use-cases/    # ReassignTeamsUseCase
├── infrastructure/   # External adapters
│   ├── csv/          # CSV data loading
│   ├── database/     # Raw data processing
│   ├── cli/          # Command line interface
│   └── api/          # REST API server
└── shared/           # Common utilities
```

## 🎯 Algorithm Details

### Player Scoring System
Weights applied to normalized metrics (0-1 scale):
- **Events Participation** (25%): Historical events joined
- **Event Engagement** (20%): Total interactions across events  
- **Points Earned** (20%): Historical points earned
- **Recent Activity** (20%): Days active in last 30 days
- **Community Messages** (15%): Public chat participation

### Team Assignment Algorithm
1. **Score Calculation**: Compute weighted scores for all players
2. **Deterministic Sorting**: Sort by score + tie-breakers + seeded random
3. **Snake Draft Distribution**: Distribute players in forward/backward pattern
4. **Balance Validation**: Ensure team size differences ≤ 1

### Tie-Breaking Order
1. **Primary**: Player score (descending)
2. **Secondary**: Event engagements (descending)  
3. **Tertiary**: Points earned (descending)
4. **Quaternary**: Recent activity (descending)
5. **Final**: Seeded random number (deterministic)

## 🌐 API Endpoints

### Health Check
```bash
GET /health
```
Returns server status and timestamp.

### Team Analysis
```bash
POST /api/analyze
Content-Type: application/json

{
  "levelA": "data/level_a_players - Sheet1.csv"
}
```
Analyzes current team balance and returns statistics.

### Team Reassignment
```bash
POST /api/reassign
Content-Type: application/json

{
  "teams": 3,
  "seed": 42,
  "levelA": "data/level_a_players - Sheet1.csv",
  "levelBEvents": "data/level_b_events - Sheet1.csv",
  "levelBSpend": "data/level_b_spend - Sheet1.csv",
  "levelBMessages": "data/level_b_messages - Sheet1.csv"
}
```
Reassigns players to new teams and returns results.

### Data Files
```bash
GET /api/data/files
```
Returns available data file paths.

## 📁 Data Structure

### Level A CSV Format
```csv
player_id,current_team_id,current_team_name,historical_events_participated,historical_event_engagements,historical_points_earned,historical_points_spent,current_total_points,historical_messages_sent,days_active_last_30,current_streak_value,last_active_ts
```

### Level B CSV Files
- **events.csv**: Event participation and engagement
- **spend.csv**: Item purchases and consumption  
- **messages.csv**: Chat message activity

## 🔧 Configuration

### Docker Services
- **PostgreSQL**: For future database integration
- **Redis**: For caching and session management
- **App**: Main application container (CLI + API)

### Environment Variables
- `PORT`: API server port (default: 3000)
- `NODE_ENV`: Environment mode

## 📈 Output Format

### Console Output
```
🎯 Team Reassignment Results
============================

🏆 Team 1 (team_1)
   Size: 67 players
   Total Score: 11.67
   Average Score: 0.17
   Fairness: High Engagement
   Justification: This team of 67 players has high average engagement...

👥 Player Assignments
======================
1 → team_2
10 → team_1
100 → team_2
...
```

### JSON Output
```json
{
  "timestamp": "2024-01-01T00:00:00.000Z",
  "seed": 42,
  "teams": [...],
  "assignments": {...},
  "summary": [...]
}
```

### API Response
```json
{
  "success": true,
  "data": {...},
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 🧪 Testing

### Run Tests
```bash
# All tests
docker-compose run --rm app npm test

# Watch mode
docker-compose run --rm app npm run test:watch

# Coverage report
docker-compose run --rm app npm run test:coverage
```

### Test Coverage
- **PlayerScore**: Score calculation and normalization
- **TeamAssignmentService**: Team assignment and balancing
- **CSV Parsing**: Data loading and validation
- **API Endpoints**: REST API functionality

## 🚀 Advanced Usage

### Level B Data Enhancement
```bash
# CLI
docker-compose run --rm app node dist/index.js reassign --teams 3 \
  --level-a "data/level_a_players - Sheet1.csv" \
  --level-b-events "data/level_b_events - Sheet1.csv" \
  --level-b-spend "data/level_b_spend - Sheet1.csv" \
  --level-b-messages "data/level_b_messages - Sheet1.csv"

# API
curl -X POST http://localhost:3000/api/reassign \
  -H "Content-Type: application/json" \
  -d '{"teams": 3, "seed": 42}'
```

### Custom Output Paths
```bash
docker-compose run --rm app node dist/index.js reassign --teams 3 \
  --output output/season_2024_teams.json
```

## 🔍 Trade-offs & Decisions

### Time Limit Constraints (2 hours)
- **Simplified Metrics**: Used weighted averages instead of complex statistical analysis
- **Basic Fairness**: Simple engagement categorization vs. advanced ML models
- **Limited Validation**: Basic input validation vs. comprehensive schema validation

### Modeling Choices
**Why Snake Draft?** Snake draft ensures the highest-scoring players are distributed evenly across teams, preventing any single team from getting all the "star" players. This creates more competitive and balanced teams that feel fair to the community.

### What I Would Add With More Time
1. **Advanced Analytics**: Gini coefficient for team balance, statistical significance testing
2. **Machine Learning**: Player clustering, engagement pattern recognition
3. **Web Interface**: React dashboard for team visualization and management
4. **Database Integration**: PostgreSQL with proper indexing and query optimization
5. **Performance Optimization**: Caching, batch processing for large datasets
6. **Comprehensive Testing**: Integration tests, performance benchmarks

## 🤖 AI Usage

**Yes, I used AI assistance for this project.**

### AI Contributions
- **Code Structure**: Helped design the hexagonal architecture
- **Algorithm Design**: Assisted with the team balancing algorithm
- **TypeScript Types**: Helped define interfaces and type safety
- **Error Handling**: Suggested robust error handling patterns

### Human Decisions & Corrections
- **Business Logic**: All scoring weights and balance criteria were human-defined
- **Architecture Patterns**: Chose hexagonal architecture for maintainability
- **Data Processing**: Designed the Level B aggregation logic
- **CLI Interface**: Created the command-line interface structure
- **API Design**: Designed REST endpoints and response formats
- **Testing Strategy**: Created comprehensive unit tests

## ⏱️ Time Spent

**Total: 2:45 hours**

- **Planning & Architecture**: 0:30
- **Core Implementation**: 1:15  
- **Level B Features**: 0:20
- **Docker Setup**: 0:15
- **API Development**: 0:30
- **Testing**: 0:20
- **Documentation**: 0:15

## 📝 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

This is a take-home challenge project. For questions or feedback, please contact the development team.
