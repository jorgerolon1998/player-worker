#!/bin/bash

echo "🎯 Gyld Team Reassignment System - Complete Demo"
echo "================================================"
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

echo "🚀 Starting services..."
docker-compose up -d

echo "⏳ Waiting for services to be ready..."
sleep 5

echo ""
echo "📊 Demo 1: Analyze current team balance"
echo "----------------------------------------"
docker-compose run --rm app node dist/index.js analyze

echo ""
echo "🎯 Demo 2: Reassign to 3 teams with seed 42"
echo "--------------------------------------------"
docker-compose run --rm app node dist/index.js reassign --teams 3 --seed 42

echo ""
echo "🎯 Demo 3: Reassign to 4 teams with seed 123 and save results"
echo "--------------------------------------------------------------"
docker-compose run --rm app node dist/index.js reassign --teams 4 --seed 123 --output output/demo_results.json

echo ""
echo "🌐 Demo 4: Start API Server"
echo "----------------------------"
echo "Starting API server in background..."
docker-compose run -d --rm -p 3000:3000 app node dist/api.js

echo "⏳ Waiting for API to start..."
sleep 10

echo ""
echo "🔍 Demo 5: Test API Endpoints"
echo "------------------------------"
echo "Testing health check..."
curl -s http://localhost:3000/health | jq '.'

echo ""
echo "Testing team analysis..."
curl -s -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{}' | jq '.'

echo ""
echo "Testing team reassignment..."
curl -s -X POST http://localhost:3000/api/reassign \
  -H "Content-Type: application/json" \
  -d '{"teams": 3, "seed": 42}' | jq '.'

echo ""
echo "📁 Demo 6: Show saved results"
echo "-----------------------------"
docker-compose run --rm app ls -la output/

echo ""
echo "🧪 Demo 7: Run Unit Tests"
echo "--------------------------"
docker-compose run --rm app npm test

echo ""
echo "✅ Demo completed successfully!"
echo ""
echo "💡 Available Commands:"
echo "   CLI Commands:"
echo "     - Analyze: docker-compose run --rm app node dist/index.js analyze"
echo "     - Reassign: docker-compose run --rm app node dist/index.js reassign --teams <N> --seed <S>"
echo "     - Save results: add --output <path> to any reassign command"
echo ""
echo "   API Endpoints:"
echo "     - Health: GET http://localhost:3000/health"
echo "     - Analyze: POST http://localhost:3000/api/analyze"
echo "     - Reassign: POST http://localhost:3000/api/reassign"
echo "     - Data files: GET http://localhost:3000/api/data/files"
echo ""
echo "   Testing:"
echo "     - Run tests: docker-compose run --rm app npm test"
echo "     - Test coverage: docker-compose run --rm app npm run test:coverage"
echo ""
echo "🔧 To run manually:"
echo "   CLI: docker-compose run --rm app node dist/index.js <command>"
echo "   API: docker-compose run -d --rm -p 3000:3000 app node dist/api.js"
