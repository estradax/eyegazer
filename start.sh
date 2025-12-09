#!/bin/bash

# Function to cleanup background processes on exit
cleanup() {
    echo "Shutting down services..."
    # Kill all processes in the current process group
    trap - SIGTERM && kill -- -$$
}

# Trap SIGINT (Ctrl+C) and SIGTERM
trap cleanup SIGINT SIGTERM EXIT

echo "Starting Backend (Port 8000)..."
(cd backend && uv run fastapi dev main.py) &

echo "Starting Frontend..."
(cd frontend && npm run dev) &

# Wait for all background processes to finish
wait
