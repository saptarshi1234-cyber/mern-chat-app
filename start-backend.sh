#!/bin/bash

# Start the backend server with proper environment loading
cd /Users/user/Desktop/mern-chat-app

# Export environment variables
export PORT=5001
export MONGO_URI=mongodb://localhost:27017/chatapp
export JWT_SECRET=mySuperSecretKey123
export NODE_ENV=development

echo "Starting backend server on port $PORT..."
echo "MongoDB URI: $MONGO_URI"

# Start the server
node backend/server.js
