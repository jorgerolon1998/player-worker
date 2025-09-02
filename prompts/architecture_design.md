# AI Prompt: Architecture Design

**Context**: I need to design a hexagonal architecture for a team reassignment system that processes CSV data and assigns players to balanced teams.

**Request**: Help me design the folder structure and class responsibilities for a TypeScript project following hexagonal architecture principles. The system needs to:
- Load player data from CSV files
- Calculate player scores based on engagement metrics
- Assign players to teams using a balancing algorithm
- Provide a CLI interface
- Support both Level A (aggregated) and Level B (raw) data

**Key Requirements**:
- Domain layer should contain business logic
- Application layer should contain use cases
- Infrastructure layer should handle external concerns
- Clear separation of concerns
- TypeScript interfaces for dependency inversion

**Please provide**:
1. Folder structure with explanations
2. Key interfaces and classes
3. Dependency flow between layers
4. Example of how data flows through the system
