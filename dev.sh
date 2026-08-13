#!/usr/bin/env bash

# ==============================================================================
# DevLogger Management Script (Docker / Local Orchestration)
# ==============================================================================

set -e

# --- Color Tokens ---
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color
BOLD='\033[1m'

# --- Project Constants ---
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PG_CONTAINER="devlogger-postgres"
NEO4J_CONTAINER="devlogger-neo4j"
APP_CONTAINER="devlogger-app"

# Detect Compose availability
HAS_COMPOSE=false
if docker compose version >/dev/null 2>&1; then
  COMPOSE_CMD="docker compose"
  HAS_COMPOSE=true
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE_CMD="docker-compose"
  HAS_COMPOSE=true
fi

# --- Helper Functions ---
log_info() {
  echo -e "${CYAN}${BOLD}[DevLogger]${NC} $1"
}

log_success() {
  echo -e "${GREEN}${BOLD}[DevLogger]${NC} $1"
}

log_warn() {
  echo -e "${YELLOW}${BOLD}[DevLogger]${NC} $1"
}

log_error() {
  echo -e "${RED}${BOLD}[DevLogger]${NC} $1"
}

# Ensure Docker is reachable
check_docker() {
  if ! docker info >/dev/null 2>&1; then
    log_error "Docker is not running or socket is unreachable."
    if command -v colima >/dev/null 2>&1; then
      log_info "Attempting to start Colima..."
      colima start
    else
      log_error "Please start Docker Desktop or Colima and try again."
      exit 1
    fi
  fi
}

# Start using Docker Compose
start_compose() {
  log_info "Starting full stack with $COMPOSE_CMD..."
  $COMPOSE_CMD up -d --build
  log_success "All services are up and running!"
  echo ""
  echo -e "  🌐 ${BOLD}DevLogger Web App:${NC} http://localhost:3000"
  echo -e "  📊 ${BOLD}Neo4j Browser:${NC}     http://localhost:7474 (neo4j / neo4jpass)"
  echo -e "  🗄️ ${BOLD}PostgreSQL DB:${NC}     localhost:5432 (pg / pgpass / devlogger)"
  echo ""
  log_info "Run './dev.sh logs app' to view application logs."
}

# Start using standalone docker run
start_standalone() {
  log_info "Starting isolated PostgreSQL container..."
  if ! docker ps -a --format '{{.Names}}' | grep -q "^${PG_CONTAINER}$"; then
    docker run -d \
      --name "$PG_CONTAINER" \
      -p 5432:5432 \
      -e POSTGRES_USER=pg \
      -e POSTGRES_PASSWORD=pgpass \
      -e POSTGRES_DB=devlogger \
      -v devlogger_postgres_data:/var/lib/postgresql/data \
      --restart unless-stopped \
      postgres:16-alpine >/dev/null
  else
    docker start "$PG_CONTAINER" >/dev/null
  fi

  log_info "Starting isolated Neo4j container..."
  if ! docker ps -a --format '{{.Names}}' | grep -q "^${NEO4J_CONTAINER}$"; then
    docker run -d \
      --name "$NEO4J_CONTAINER" \
      -p 7474:7474 \
      -p 7687:7687 \
      -e NEO4J_AUTH=neo4j/neo4jpass \
      -v devlogger_neo4j_data:/data \
      -v devlogger_neo4j_logs:/logs \
      --restart unless-stopped \
      neo4j:5-community >/dev/null
  else
    docker start "$NEO4J_CONTAINER" >/dev/null
  fi

  log_info "Waiting for PostgreSQL to be ready..."
  MAX_RETRIES=15
  COUNT=0
  until docker exec "$PG_CONTAINER" pg_isready -U pg -d devlogger >/dev/null 2>&1; do
    sleep 1
    COUNT=$((COUNT+1))
    if [ $COUNT -ge $MAX_RETRIES ]; then
      log_warn "Postgres took longer than expected to initialize. Proceeding..."
      break
    fi
  done

  log_info "Pushing Prisma schema to PostgreSQL..."
  cd "$PROJECT_DIR"
  npm run db:push

  log_success "Databases are ready!"
  echo ""
  echo -e "  🗄️ ${BOLD}PostgreSQL:${NC} localhost:5432 (pg / pgpass / devlogger)"
  echo -e "  📊 ${BOLD}Neo4j UI:${NC}   http://localhost:7474 (neo4j / neo4jpass)"
  echo ""
  log_info "Starting Next.js development server..."
  npm run dev
}

# Stop all services
stop_services() {
  log_info "Stopping DevLogger services..."
  if [ "$HAS_COMPOSE" = true ]; then
    $COMPOSE_CMD down
  fi

  for container in "$APP_CONTAINER" "$PG_CONTAINER" "$NEO4J_CONTAINER"; do
    if docker ps -a --format '{{.Names}}' | grep -q "^${container}$"; then
      log_info "Stopping and removing container $container..."
      docker stop "$container" >/dev/null 2>&1 || true
      docker rm "$container" >/dev/null 2>&1 || true
    fi
  done

  log_success "All DevLogger services stopped."
}

# Status of services
show_status() {
  log_info "Checking container status..."
  echo ""
  docker ps -a --filter "name=devlogger" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
  echo ""
}

# View logs
view_logs() {
  local service="$1"
  if [ "$HAS_COMPOSE" = true ]; then
    if [ -n "$service" ]; then
      $COMPOSE_CMD logs -f "$service"
    else
      $COMPOSE_CMD logs -f
    fi
  else
    case "$service" in
      postgres|pg)
        docker logs -f "$PG_CONTAINER"
        ;;
      neo4j|graph)
        docker logs -f "$NEO4J_CONTAINER"
        ;;
      *)
        docker logs -f "$PG_CONTAINER"
        ;;
    esac
  fi
}

# Clean volumes and containers
clean_all() {
  log_warn "This will remove all DevLogger containers and data volumes."
  read -p "Are you sure you want to proceed? [y/N] " -n 1 -r
  echo ""
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    stop_services
    log_info "Removing data volumes..."
    docker volume rm devlogger_postgres_data devlogger_neo4j_data devlogger_neo4j_logs >/dev/null 2>&1 || true
    log_success "Cleaned up all containers and volumes."
  else
    log_info "Cleanup canceled."
  fi
}

# Display help
show_help() {
  echo -e "${BOLD}DevLogger Control CLI${NC}"
  echo ""
  echo "Usage: ./dev.sh [COMMAND]"
  echo ""
  echo "Commands:"
  echo -e "  ${CYAN}start | up${NC}         Start all services (PostgreSQL, Neo4j, App)"
  echo -e "  ${CYAN}stop | down${NC}        Stop and shut down all services"
  echo -e "  ${CYAN}restart${NC}            Restart all services"
  echo -e "  ${CYAN}status | ps${NC}        Check status of running containers"
  echo -e "  ${CYAN}logs [service]${NC}     Stream logs (e.g. ./dev.sh logs app, postgres, neo4j)"
  echo -e "  ${CYAN}db:push${NC}            Push Prisma schema updates to PostgreSQL"
  echo -e "  ${CYAN}clean${NC}              Remove all containers and reset data volumes"
  echo -e "  ${CYAN}help${NC}               Show this help menu"
  echo ""
}

# --- Main Dispatcher ---
COMMAND="${1:-start}"

check_docker

case "$COMMAND" in
  start|up)
    if [ "$HAS_COMPOSE" = true ]; then
      start_compose
    else
      start_standalone
    fi
    ;;
  stop|down)
    stop_services
    ;;
  restart)
    stop_services
    if [ "$HAS_COMPOSE" = true ]; then
      start_compose
    else
      start_standalone
    fi
    ;;
  status|ps)
    show_status
    ;;
  logs)
    view_logs "$2"
    ;;
  db:push)
    log_info "Pushing Prisma schema to database..."
    npm run db:push
    ;;
  clean)
    clean_all
    ;;
  help|--help|-h)
    show_help
    ;;
  *)
    log_error "Unknown command: $COMMAND"
    show_help
    exit 1
    ;;
esac
