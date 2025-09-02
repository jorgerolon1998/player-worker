#!/usr/bin/env node

import { CLIInterface } from './infrastructure/cli/CLIInterface';

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Main application entry point
async function main() {
  try {
    const cli = new CLIInterface();
    cli.run();
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run the application
main().catch((error) => {
  console.error('❌ Application failed to start:', error);
  process.exit(1);
});
