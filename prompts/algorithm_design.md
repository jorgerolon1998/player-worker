# AI Prompt: Team Balancing Algorithm

**Context**: I need to design an algorithm that assigns players to teams in a balanced way. The algorithm should be deterministic and create teams that feel fair to the community.

**Requirements**:
- Teams should be roughly the same size (max 1 player difference)
- Distribution should reflect player engagement levels
- Algorithm must be deterministic (same input = same output)
- Should support a seed for reproducible results
- Output should look reasonable to players

**Player Data Available**:
- Historical events participated
- Event engagements
- Points earned/spent
- Messages sent
- Days active
- Activity streaks

**Questions**:
1. What's the best approach for calculating a "player score"?
2. How should I distribute players to ensure balance?
3. What tie-breaking strategy should I use?
4. How can I make the algorithm deterministic?
5. What metrics would show the teams are balanced?

**Please provide**:
- Algorithm approach with pseudocode
- Scoring formula suggestions
- Distribution strategy
- Tie-breaking logic
- Balance validation metrics
