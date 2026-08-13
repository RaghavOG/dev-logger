#!/bin/sh
set -e

echo "=== Starting DevLogger Container ==="

# Wait for PostgreSQL to become reachable if DATABASE_URL is set
if [ -n "$DATABASE_URL" ]; then
  echo "Waiting for PostgreSQL database to be ready..."
  
  # Run a lightweight node script to test the database connection with retries
  MAX_RETRIES=30
  RETRY_COUNT=0
  
  until node -e "
    const { Client } = require('pg');
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    client.connect()
      .then(() => { client.end(); process.exit(0); })
      .catch((err) => { process.exit(1); });
  " 2>/dev/null; do
    RETRY_COUNT=$((RETRY_COUNT+1))
    if [ $RETRY_COUNT -ge $MAX_RETRIES ]; then
      echo "Warning: Database connection timed out after $MAX_RETRIES attempts. Proceeding anyway..."
      break
    fi
    echo "Database not ready yet (attempt $RETRY_COUNT/$MAX_RETRIES)... retrying in 2s"
    sleep 2
  done

  if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
    echo "PostgreSQL is reachable! Applying database schema via Prisma..."
    npx prisma db push --skip-generate || echo "Warning: prisma db push encountered an issue, proceeding..."
  fi
fi

echo "Starting application with: $@"
exec "$@"
