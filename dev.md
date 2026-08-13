I have created a dedicated management script:
  **dev.sh**.

  It automatically handles starting, stopping, checking
  status, viewing logs, and running database
  migrations. It also automatically detects whether
  docker compose is installed or falls back gracefully
  to standalone container mode.
  ──────
  ### **How to Use dev.sh**

  Make it executable once:

    chmod +x dev.sh

  #### 1. Start Everything

    ./dev.sh start
    # or: bash dev.sh start

  • Starts isolated PostgreSQL & Neo4j containers
  • Automatically applies the Prisma schema
  • Starts the web application on http://localhost:3000
  ──────
  #### 2. Stop Everything

    ./dev.sh stop
    # or: bash dev.sh stop

  • Gracefully stops and shuts down all containers
  ──────
  #### 3. Check Status

    ./dev.sh status

  • Shows the live status and port bindings of the
  database and application containers
  ──────
  #### 4. Stream Logs

    ./dev.sh logs           # All logs
    ./dev.sh logs postgres  # PostgreSQL logs
    ./dev.sh logs neo4j     # Neo4j logs
    ./dev.sh logs app       # Application logs
  ──────
  #### 5. Push Schema Updates or Reset Data

    ./dev.sh db:push        # Push schema updates
    ./dev.sh clean          # Wipe containers and data
  volumes for a fresh start