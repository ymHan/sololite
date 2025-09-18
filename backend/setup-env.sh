#!/bin/bash

# Environment Setup Script for DB Connection
# Usage: ./setup-env.sh [local|production]

ENV=${1:-local}
PUBLIC_IP="110.93.129.25"
INTERNAL_IP="192.168.1.123"

echo "🔧 Setting up environment: $ENV"

# Function to setup environment for a service
setup_service_env() {
    local service_name=$1
    local env_file="apps/$service_name/.env"
    local example_file="apps/$service_name/env.example"
    
    if [ ! -f "$example_file" ]; then
        echo "⚠️  $example_file not found, skipping $service_name"
        return
    fi
    
    echo "📝 Setting up $service_name..."
    
    # Copy example to .env
    cp "$example_file" "$env_file"
    
    if [ "$ENV" = "production" ]; then
        # Replace public IP with internal IP for production
        sed -i "s/$PUBLIC_IP/$INTERNAL_IP/g" "$env_file"
        sed -i "s/NODE_ENV=development/NODE_ENV=production/g" "$env_file"
        sed -i "s/LOG_LEVEL=debug/LOG_LEVEL=info/g" "$env_file"
        echo "  ✅ Configured for production (Internal IP: $INTERNAL_IP)"
    else
        # Ensure public IP for local development
        sed -i "s/$INTERNAL_IP/$PUBLIC_IP/g" "$env_file"
        sed -i "s/NODE_ENV=production/NODE_ENV=development/g" "$env_file"
        sed -i "s/LOG_LEVEL=info/LOG_LEVEL=debug/g" "$env_file"
        echo "  ✅ Configured for local development (Public IP: $PUBLIC_IP)"
    fi
}

# Setup all services
services=(
    "api-auth"
    "api-admin"
    "api-camera"
    "api-partner"
    "api-bullmq"
    "api-wza-monitor"
    "api-media-router"
    "api-gateway"
)

for service in "${services[@]}"; do
    setup_service_env "$service"
done

echo ""
echo "🎉 Environment setup completed!"
echo "📋 Configuration Summary:"
echo "   Environment: $ENV"
if [ "$ENV" = "production" ]; then
    echo "   DB Host: $INTERNAL_IP (Internal)"
else
    echo "   DB Host: $PUBLIC_IP (Public)"
fi
echo ""
echo "🚀 To start services: ./start-all.sh"
echo "🛑 To stop services: ./stop-all.sh"
