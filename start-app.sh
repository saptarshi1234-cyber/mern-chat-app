#!/bin/bash

echo "🚀 Starting MERN Chat Application"
echo "=================================="

# Function to start backend
start_backend() {
    echo "📡 Starting Backend Server..."
    echo "Backend will be available at http://localhost:5001"
    echo "MongoDB: mongodb://localhost:27017/chatapp"
    
    # Export environment variables
    export PORT=5001
    export MONGO_URI=mongodb://localhost:27017/chatapp
    export JWT_SECRET=mySuperSecretKey123
    export NODE_ENV=development
    
    cd /Users/user/Desktop/mern-chat-app
    node backend/server.js
}

# Function to start frontend
start_frontend() {
    echo "🌐 Starting Frontend Server..."
    echo "Frontend will be available at http://localhost:3000"
    
    cd /Users/user/Desktop/mern-chat-app/frontend
    npm start
}

# Check if MongoDB is running
echo "🔍 Checking MongoDB connection..."
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB not detected. Starting MongoDB..."
    brew services start mongodb-community
    sleep 3
fi

echo "✅ MongoDB is running"
echo ""

# Start both servers in background
echo "🚀 Starting servers..."

# Start backend in background
(start_backend) &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 5

# Start frontend
start_frontend

# If frontend stops, kill backend
kill $BACKEND_PID 2>/dev/null
