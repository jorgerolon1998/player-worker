#!/usr/bin/env node

import { APIServer } from './infrastructure/api/APIServer';

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Main API server entry point
async function main() {
  try {
    const port = parseInt(process.env.PORT || '3000');
    const apiServer = new APIServer(port);
    apiServer.start();
  } catch (error) {
    console.error('❌ API Server failed to start:', error);
    process.exit(1);
  }
}

// Run the API server
main().catch((error) => {
  console.error('❌ API Server failed to start:', error);
  process.exit(1);
});
