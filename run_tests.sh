#!/bin/bash

# Start backend
export PATH="$HOME/.local/bin:$PATH"
cd /Users/rajvaghani/.gemini/antigravity/scratch/ai-coaching-centre/backend
source venv311/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8002 &
BACKEND_PID=$!

# Start frontend
cd /Users/rajvaghani/.gemini/antigravity/scratch/ai-coaching-centre/frontend
npm run dev -- --port 5173 &
FRONTEND_PID=$!

# Wait for services to be ready
echo "Waiting for services to start..."
sleep 5

# Run playwright
cd /Users/rajvaghani/.gemini/antigravity/scratch/ai-coaching-centre/tests
npx playwright test

TEST_EXIT_CODE=$?

# Kill background processes
kill $BACKEND_PID
kill $FRONTEND_PID

exit $TEST_EXIT_CODE
