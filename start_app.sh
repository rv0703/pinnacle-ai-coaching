#!/usr/bin/env bash
# =============================================================================
#  AI Coaching Centre — Application Startup Script
# =============================================================================
set -euo pipefail

# ── Configuration ─────────────────────────────────────────────────────────────
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"
VENV_DIR="$BACKEND_DIR/venv311"
BACKEND_HOST="127.0.0.1"
BACKEND_PORT=8002
FRONTEND_PORT=5173
LOG_DIR="$PROJECT_ROOT/logs"
BACKEND_LOG="$LOG_DIR/backend.log"
FRONTEND_LOG="$LOG_DIR/frontend.log"
PID_FILE="$PROJECT_ROOT/.pids"

# ── Colours ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
DIM='\033[2m'
RESET='\033[0m'

# ── Helpers ───────────────────────────────────────────────────────────────────
log()     { echo -e "${DIM}[$(date '+%H:%M:%S')]${RESET} $*"; }
info()    { echo -e "${CYAN}${BOLD}  →${RESET} $*"; }
success() { echo -e "${GREEN}${BOLD}  ✔${RESET} $*"; }
warn()    { echo -e "${YELLOW}${BOLD}  ⚠${RESET} $*"; }
error()   { echo -e "${RED}${BOLD}  ✖${RESET} $*" >&2; }

divider() { echo -e "${DIM}──────────────────────────────────────────────────${RESET}"; }

# ── Cleanup on exit ───────────────────────────────────────────────────────────
cleanup() {
  echo ""
  divider
  warn "Shutting down services…"

  if [[ -f "$PID_FILE" ]]; then
    while IFS='=' read -r name pid; do
      if kill -0 "$pid" 2>/dev/null; then
        kill "$pid" 2>/dev/null && success "Stopped $name (PID $pid)"
      fi
    done < "$PID_FILE"
    rm -f "$PID_FILE"
  fi

  success "All services stopped. Goodbye!"
  divider
}
trap cleanup EXIT INT TERM

# ── Preflight checks ──────────────────────────────────────────────────────────
preflight_checks() {
  divider
  log "Running preflight checks…"

  # Check virtualenv exists
  if [[ ! -f "$VENV_DIR/bin/activate" ]]; then
    error "Python virtualenv not found at: $VENV_DIR"
    error "Run: cd backend && python3.11 -m venv venv311 && pip install -r requirements.txt"
    exit 1
  fi
  success "Python virtualenv found"

  # Check uvicorn is available inside venv
  if [[ ! -x "$VENV_DIR/bin/uvicorn" ]]; then
    error "uvicorn not found inside virtualenv. Run: pip install -r requirements.txt"
    exit 1
  fi
  success "uvicorn available"

  # Check Node / npm
  if ! command -v npm &>/dev/null; then
    error "npm not found. Please install Node.js: https://nodejs.org"
    exit 1
  fi
  success "npm found ($(npm --version))"

  # Check node_modules
  if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
    warn "node_modules missing — running npm install…"
    npm install --prefix "$FRONTEND_DIR" --silent
    success "Dependencies installed"
  fi

  # Check for port conflicts
  for port in $BACKEND_PORT $FRONTEND_PORT; do
    if lsof -iTCP:"$port" -sTCP:LISTEN &>/dev/null; then
      error "Port $port is already in use. Free it before starting."
      exit 1
    fi
  done
  success "Ports $BACKEND_PORT and $FRONTEND_PORT are available"
}

# ── Health check helper ───────────────────────────────────────────────────────
wait_for_service() {
  local name="$1" url="$2" retries=20 delay=1
  info "Waiting for $name to be ready…"
  for ((i=1; i<=retries; i++)); do
    if curl -sf "$url" &>/dev/null; then
      success "$name is up"
      return 0
    fi
    sleep "$delay"
  done
  error "$name did not start within $((retries * delay))s. Check $LOG_DIR for logs."
  return 1
}

# ── Banner ────────────────────────────────────────────────────────────────────
print_banner() {
  echo ""
  echo -e "${CYAN}${BOLD}"
  echo "  ╔══════════════════════════════════════╗"
  echo "  ║       AI Coaching Centre             ║"
  echo "  ║       Development Server             ║"
  echo "  ╚══════════════════════════════════════╝"
  echo -e "${RESET}"
}

# ── Main ──────────────────────────────────────────────────────────────────────
main() {
  print_banner
  preflight_checks

  # Prepare logs directory
  mkdir -p "$LOG_DIR"
  rm -f "$PID_FILE"

  divider
  log "Starting services…"
  echo ""

  # ── Backend ────────────────────────────────────────────────────────────────
  info "Starting ${BOLD}Backend${RESET} (FastAPI / Uvicorn)…"
  export PATH="$HOME/.local/bin:$PATH"
  # shellcheck source=/dev/null
  source "$VENV_DIR/bin/activate"
  cd "$BACKEND_DIR"

  uvicorn app.main:app \
    --host "$BACKEND_HOST" \
    --port "$BACKEND_PORT" \
    --reload \
    >> "$BACKEND_LOG" 2>&1 &
  BACKEND_PID=$!
  echo "backend=$BACKEND_PID" >> "$PID_FILE"
  log "Backend PID: ${DIM}$BACKEND_PID${RESET} — logging to ${DIM}$BACKEND_LOG${RESET}"

  # ── Frontend ───────────────────────────────────────────────────────────────
  info "Starting ${BOLD}Frontend${RESET} (Vite / React)…"
  npm run dev --prefix "$FRONTEND_DIR" -- --port "$FRONTEND_PORT" \
    >> "$FRONTEND_LOG" 2>&1 &
  FRONTEND_PID=$!
  echo "frontend=$FRONTEND_PID" >> "$PID_FILE"
  log "Frontend PID: ${DIM}$FRONTEND_PID${RESET} — logging to ${DIM}$FRONTEND_LOG${RESET}"

  echo ""

  # ── Health checks ──────────────────────────────────────────────────────────
  wait_for_service "Backend" "http://$BACKEND_HOST:$BACKEND_PORT/docs"
  wait_for_service "Frontend" "http://localhost:$FRONTEND_PORT"

  # ── Ready summary ──────────────────────────────────────────────────────────
  echo ""
  divider
  echo -e "${GREEN}${BOLD}  🚀 Application is running!${RESET}"
  divider
  echo -e "  ${BOLD}Frontend${RESET}   →  ${CYAN}http://localhost:${FRONTEND_PORT}${RESET}"
  echo -e "  ${BOLD}Backend${RESET}    →  ${CYAN}http://${BACKEND_HOST}:${BACKEND_PORT}${RESET}"
  echo -e "  ${BOLD}API Docs${RESET}   →  ${CYAN}http://${BACKEND_HOST}:${BACKEND_PORT}/docs${RESET}"
  echo ""
  echo -e "  ${DIM}Logs: $LOG_DIR/${RESET}"
  echo -e "  ${DIM}Press Ctrl+C to stop all services.${RESET}"
  divider
  echo ""

  # Keep alive until Ctrl+C
  wait
}

main "$@"
