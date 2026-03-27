#!/bin/bash

# Navigate to the script's directory (absolute path)
cd "$(dirname "$0")"

# Start the Next.js app in the background
echo "Starting ComptaAI..."
npm run dev &
PID=$!

# Function to check if the server is up
check_server() {
    curl -s http://localhost:3000 > /dev/null
    return $?
}

# Wait for the server to be ready
echo "Waiting for server to start at http://localhost:3000..."
count=0
while ! check_server; do
    sleep 1
    count=$((count+1))
    if [ $count -ge 30 ]; then
        echo "Server took too long to start."
        exit 1
    fi
done

# Open Safari
echo "Opening Safari..."
open -a Safari http://localhost:3000

# Keep the script running to maintain the server process
wait $PID
