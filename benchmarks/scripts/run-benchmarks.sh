#!/bin/bash

# GraphQL Server Benchmarks Runner - Improved Version
# Features:
# - Clean output with progress indicators
# - Result summary with Markdown export
# - Suppressed build warnings
# - Better error handling

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# Configuration
DEFAULT_PORT=8182
DURATION=30
CONNECTIONS=10
WARMUP=5
QUERY_TYPES="simple,complex,mixed,stats"
SERVERS=""
SKIP_BUILD=false
QUIET_MODE=false
MARKDOWN_OUTPUT=false
RESULTS_DIR="$PROJECT_ROOT/benchmarks/results"
SUMMARY_FILE=""

# PID storage for safe process management
SERVER_PID=0

# Results storage
declare -A BENCHMARK_RESULTS
declare -A BENCHMARK_STATUS

# Server configurations
declare -A SERVER_CONFIGS
SERVER_CONFIGS[apollo-server]="nodejs/apollo-server"
SERVER_CONFIGS[graphql-js]="nodejs/graphql-js"
SERVER_CONFIGS[express-graphql]="nodejs/express-graphql"
SERVER_CONFIGS[async-graphql]="rust/async-graphql"
SERVER_CONFIGS[juniper-warp]="rust/juniper-warp"
SERVER_CONFIGS[juniper-actix]="rust/juniper-actix"
SERVER_CONFIGS[juniper-axum]="rust/juniper-axum"
SERVER_CONFIGS[juniper-hyper]="rust/juniper-hyper"
SERVER_CONFIGS[juniper-rocket]="rust/juniper-rocket"
SERVER_CONFIGS[gqlgen]="go/gqlgen"
SERVER_CONFIGS[graphql-go]="go/graphql-go"

print_usage() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  -d, --duration SECONDS    Benchmark duration (default: 30)"
    echo "  -c, --connections NUM     Number of connections (default: 10)"
    echo "  -w, --warmup SECONDS      Warmup duration (default: 5)"
    echo "  -p, --port PORT           Port number for all servers (default: 8182)"
    echo "  -q, --queries TYPES       Comma-separated query types (default: simple)"
    echo "  -s, --servers NAMES       Comma-separated server names to benchmark"
    echo "  --skip-build              Skip building servers"
    echo "  --quiet                   Suppress build output and server logs"
    echo "  --markdown FILE           Output results as Markdown to FILE"
    echo "  --nodejs-only             Benchmark only Node.js servers"
    echo "  --rust-only               Benchmark only Rust servers"
    echo "  --go-only                 Benchmark only Go servers"
    echo "  -h, --help                Show this help"
    echo ""
    echo "Available servers:"
    echo "  apollo-server, graphql-js, express-graphql (Node.js)"
    echo "  async-graphql, juniper-warp, juniper-actix, juniper-axum, juniper-hyper, juniper-rocket (Rust)"
    echo "  gqlgen, graphql-go (Go)"
}

# Progress bar function
show_progress() {
    local current=$1
    local total=$2
    local width=40
    local percentage=$((current * 100 / total))
    local filled=$((width * current / total))
    
    printf "\r["
    printf "%${filled}s" | tr ' ' '='
    printf "%$((width - filled))s" | tr ' ' ' '
    printf "] %3d%% " "$percentage"
}

# Spinner animation
spinner() {
    local pid=$1
    local delay=0.1
    local spinstr='⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'
    while kill -0 $pid 2>/dev/null; do
        local temp=${spinstr#?}
        printf " [%c]  " "$spinstr"
        local spinstr=$temp${spinstr%"$temp"}
        sleep $delay
        printf "\b\b\b\b\b\b"
    done
    printf "    \b\b\b\b"
}

log_info() {
    if [[ "$QUIET_MODE" != true ]]; then
        echo -e "${BLUE}ℹ${NC} $1"
    fi
}

log_success() {
    echo -e "${GREEN}✓${NC} $1"
}

log_error() {
    echo -e "${RED}✗${NC} $1"
}

log_warning() {
    if [[ "$QUIET_MODE" != true ]]; then
        echo -e "${YELLOW}⚠${NC} $1"
    fi
}

log_progress() {
    echo -e "${CYAN}◆${NC} $1"
}

check_dependencies() {
    log_info "Checking dependencies..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        log_error "Node.js is required but not installed"
        exit 1
    fi
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        log_error "npm is required but not installed"
        exit 1
    fi
    
    # Check if benchmark dependencies are installed
    if [[ ! -d "$SCRIPT_DIR/node_modules" ]]; then
        log_info "Installing benchmark dependencies..."
        cd "$SCRIPT_DIR"
        if [[ "$QUIET_MODE" == true ]]; then
            npm install --silent > /dev/null 2>&1
        else
            npm install --silent
        fi
    fi
    
    log_success "Dependencies ready"
}

build_server() {
    local server_name=$1
    local server_path="${SERVER_CONFIGS[$server_name]}"
    
    if [[ "$SKIP_BUILD" == true ]]; then
        return
    fi
    
    echo -ne "${CYAN}◆${NC} Building ${BOLD}$server_name${NC}..."
    
    cd "$PROJECT_ROOT/$server_path"
    
    if [[ "$server_path" == nodejs/* ]]; then
        # Node.js servers
        if [[ "$QUIET_MODE" == true ]]; then
            npm install --silent > /dev/null 2>&1
        else
            npm install --silent 2>&1 | tail -1
        fi
    elif [[ "$server_path" == rust/* ]]; then
        # Rust servers
        if [[ "$QUIET_MODE" == true ]]; then
            cargo build --release > /dev/null 2>&1
        else
            cargo build --release 2>&1 | grep -E "Compiling|Finished" | tail -1
        fi
    elif [[ "$server_path" == go/* ]]; then
        # Go servers
        if [[ "$QUIET_MODE" == true ]]; then
            go build -o server > /dev/null 2>&1
        else
            go build -o server 2>&1 | tail -1
        fi
    fi
    
    echo -e "\r${GREEN}✓${NC} Built ${BOLD}$server_name${NC}                    "
}

start_server() {
    local server_name=$1
    local server_path="${SERVER_CONFIGS[$server_name]}"
    local port=${DEFAULT_PORT}
    
    echo -ne "${CYAN}◆${NC} Starting ${BOLD}$server_name${NC}...\n"
    
    cd "$PROJECT_ROOT/$server_path"
    
    # Kill any existing process on the port
    if lsof -ti:$port &>/dev/null; then
        kill $(lsof -ti:$port) 2>/dev/null || true
        sleep 3
    fi
    
    if [[ "$server_path" == nodejs/* ]]; then
        # Node.js servers - modify package.json to use specified port
        if [[ -f "package.json" ]]; then
            # Create temporary script that sets PORT environment variable
            # Use setsid to create a new session group for proper cleanup
            if [[ "$QUIET_MODE" == true ]]; then
                setsid bash -c "PORT=$port exec npm start" > /dev/null 2>&1 &
            else
                setsid bash -c "PORT=$port exec npm start" 2>&1 | head -5 &
            fi
            SERVER_PID=$!
        fi
    elif [[ "$server_path" == rust/* ]]; then
        # Rust servers - we'll need to modify their main.rs to accept PORT env var
        # Use setsid to create a new session group for proper cleanup
        if [[ "$QUIET_MODE" == true ]]; then
            setsid bash -c "PORT=$port exec cargo run --release" > /dev/null 2>&1 &
        else
            setsid bash -c "PORT=$port exec cargo run --release" 2>&1 | grep -E "ready|listening" | head -1 &
        fi
        SERVER_PID=$!
    elif [[ "$server_path" == go/* ]]; then
        # Go servers
        # Use setsid to create a new session group for proper cleanup
        if [[ "$QUIET_MODE" == true ]]; then
            setsid bash -c "PORT=$port exec ./server" > /dev/null 2>&1 &
        else
            setsid bash -c "PORT=$port exec ./server" 2>&1 | head -2 &
        fi
        SERVER_PID=$!
    fi
    
    if [[ $SERVER_PID -eq 0 ]]; then
        echo -e "\r${RED}✗${NC} Failed to start ${BOLD}$server_name${NC}        "
        return 1
    fi
    
    # Wait for server to be ready with spinner
    local max_attempts=30
    local attempt=0
    
    while [[ $attempt -lt $max_attempts ]]; do
        # Try GraphQL endpoint first, then health endpoint, then root endpoint as fallback
        if curl -s -X POST -H "Content-Type: application/json" \
            -d '{"query":"{ __typename }"}' \
            "http://localhost:$port/graphql" &>/dev/null; then
            echo -e "\r${GREEN}✓${NC} Started ${BOLD}$server_name${NC}              "
            return 0
        elif curl -s "http://localhost:$port/health" &>/dev/null; then
            echo -e "\r${GREEN}✓${NC} Started ${BOLD}$server_name${NC}              "
            return 0
        elif curl -s "http://localhost:$port/" &>/dev/null; then
            echo -e "\r${GREEN}✓${NC} Started ${BOLD}$server_name${NC}              "
            return 0
        fi
        
        # Check if process is still running
        if ! kill -0 $SERVER_PID 2>/dev/null; then
            echo -e "\r${RED}✗${NC} ${BOLD}$server_name${NC} process died        "
            return 1
        fi
        
        sleep 1
        ((attempt++))
    done
    
    echo -e "\r${RED}✗${NC} ${BOLD}$server_name${NC} failed to become ready   "
    return 1
}

stop_server() {
    if [[ $SERVER_PID -ne 0 ]]; then
        # First, try to kill the process group (all processes in the session)
        if kill -0 $SERVER_PID 2>/dev/null; then
            # Get all PIDs using the port to ensure complete cleanup
            local port_pids=$(lsof -ti:$DEFAULT_PORT 2>/dev/null || true)
            
            # Send SIGTERM to the session leader and its group
            pkill -TERM -s $SERVER_PID 2>/dev/null || true
            kill -TERM -$SERVER_PID 2>/dev/null || kill -TERM $SERVER_PID 2>/dev/null || true
            
            # Also kill any processes still holding the port
            if [[ -n "$port_pids" ]]; then
                echo "$port_pids" | xargs -r kill -TERM 2>/dev/null || true
            fi
            
            # Wait up to 5 seconds for graceful shutdown
            local timeout=5
            while [[ $timeout -gt 0 ]] && (kill -0 $SERVER_PID 2>/dev/null || lsof -ti:$DEFAULT_PORT &>/dev/null); do
                sleep 1
                ((timeout--))
            done
            
            # Force kill if still running
            if kill -0 $SERVER_PID 2>/dev/null; then
                pkill -KILL -s $SERVER_PID 2>/dev/null || true
                kill -KILL -$SERVER_PID 2>/dev/null || kill -KILL $SERVER_PID 2>/dev/null || true
            fi
            
            # Final cleanup - kill anything still on the port
            port_pids=$(lsof -ti:$DEFAULT_PORT 2>/dev/null || true)
            if [[ -n "$port_pids" ]]; then
                echo "$port_pids" | xargs -r kill -KILL 2>/dev/null || true
            fi
        fi
        
        wait $SERVER_PID 2>/dev/null || true
        SERVER_PID=0
        
        # Final verification that port is free
        if lsof -ti:$DEFAULT_PORT &>/dev/null; then
            fuser -k $DEFAULT_PORT/tcp 2>/dev/null || true
            sleep 2
        fi
    fi
}

parse_benchmark_result() {
    local json_file=$1
    local server_name=$2
    local query_type=$3
    
    if [[ -f "$json_file" ]]; then
        # Extract key metrics from autocannon JSON output
        local requests=$(jq -r '.requests.total' "$json_file" 2>/dev/null || echo "0")
        local avg_latency=$(jq -r '.latency.mean' "$json_file" 2>/dev/null || echo "0")
        local throughput=$(jq -r '.throughput.mean' "$json_file" 2>/dev/null || echo "0")
        local rps=$(jq -r '.requests.mean' "$json_file" 2>/dev/null || echo "0")
        
        # Store in results array
        BENCHMARK_RESULTS["${server_name}_${query_type}_requests"]=$requests
        BENCHMARK_RESULTS["${server_name}_${query_type}_latency"]=$avg_latency
        BENCHMARK_RESULTS["${server_name}_${query_type}_throughput"]=$throughput
        BENCHMARK_RESULTS["${server_name}_${query_type}_rps"]=$rps
    fi
}

run_benchmark_for_server() {
    local server_name=$1
    local port=${DEFAULT_PORT}
    
    echo -ne "${CYAN}◆${NC} Benchmarking ${BOLD}$server_name${NC}..."
    
    cd "$SCRIPT_DIR"
    
    # Create results directory if it doesn't exist
    mkdir -p "$RESULTS_DIR"
    
    local timestamp=$(date +%Y%m%d_%H%M%S)
    local success_count=0
    local total_count=0
    
    # Run autocannon for each query type
    IFS=',' read -ra QUERY_ARRAY <<< "$QUERY_TYPES"
    for query_type in "${QUERY_ARRAY[@]}"; do
        ((total_count++))
        local query_file="$PROJECT_ROOT/benchmarks/queries/${query_type}.json"
        if [[ ! -f "$query_file" ]]; then
            continue
        fi
        
        local query_body=$(cat "$query_file")
        local result_file="$RESULTS_DIR/${server_name}_${timestamp}_${query_type}.json"
        
        # Run benchmark (suppress output in quiet mode)
        if [[ "$QUIET_MODE" == true ]]; then
            npx autocannon \
                -c "$CONNECTIONS" \
                -d "$DURATION" \
                -t 30 \
                --headers "Content-Type=application/json" \
                -m POST \
                "http://localhost:$port/graphql" \
                -b "$query_body" \
                --json > "$result_file" 2>/dev/null
        else
            npx autocannon \
                -c "$CONNECTIONS" \
                -d "$DURATION" \
                -t 30 \
                --headers "Content-Type=application/json" \
                -m POST \
                "http://localhost:$port/graphql" \
                -b "$query_body" \
                --json 2>/dev/null | jq -r '.requests.mean' > /dev/null
        fi
        
        if [[ $? -eq 0 ]]; then
            ((success_count++))
            parse_benchmark_result "$result_file" "$server_name" "$query_type"
        fi
    done
    
    if [[ $success_count -eq $total_count ]]; then
        echo -e "\r${GREEN}✓${NC} Benchmarked ${BOLD}$server_name${NC} ($success_count/$total_count queries)   "
        BENCHMARK_STATUS[$server_name]="success"
    else
        echo -e "\r${YELLOW}⚠${NC} Benchmarked ${BOLD}$server_name${NC} ($success_count/$total_count queries)   "
        BENCHMARK_STATUS[$server_name]="partial"
    fi
}

format_number() {
    local num=$1
    printf "%'d" "${num%.*}" 2>/dev/null || echo "$num"
}

print_summary() {
    echo ""
    echo -e "${BOLD}================== BENCHMARK SUMMARY ==================${NC}"
    echo ""
    
    # Print configuration
    echo -e "${CYAN}Configuration:${NC}"
    echo "  Duration: ${DURATION}s | Connections: $CONNECTIONS | Port: $DEFAULT_PORT"
    echo "  Query types: $QUERY_TYPES"
    echo ""
    
    # Print results table
    echo -e "${CYAN}Results:${NC}"
    printf "%-20s %-10s %-15s %-12s %-15s\n" "Server" "Status" "Requests/sec" "Latency(ms)" "Throughput"
    printf "%-20s %-10s %-15s %-12s %-15s\n" "--------------------" "----------" "---------------" "------------" "---------------"
    
    local server_list=$(get_server_list)
    IFS=',' read -ra SERVER_ARRAY <<< "$server_list"
    
    for server_name in "${SERVER_ARRAY[@]}"; do
        local status="${BENCHMARK_STATUS[$server_name]}"
        if [[ -z "$status" ]]; then
            continue
        fi
        
        # Get metrics for simple query (as default display)
        local rps="${BENCHMARK_RESULTS[${server_name}_simple_rps]:-0}"
        local latency="${BENCHMARK_RESULTS[${server_name}_simple_latency]:-0}"
        local throughput="${BENCHMARK_RESULTS[${server_name}_simple_throughput]:-0}"
        
        # Format throughput
        local throughput_mb=$(echo "scale=2; $throughput / 1048576" | bc 2>/dev/null || echo "0")
        
        # Color code status
        local status_display=""
        if [[ "$status" == "success" ]]; then
            status_display="${GREEN}✓ Success${NC}"
        elif [[ "$status" == "partial" ]]; then
            status_display="${YELLOW}⚠ Partial${NC}"
        else
            status_display="${RED}✗ Failed${NC}"
        fi
        
        printf "%-20s " "$server_name"
        echo -ne "$status_display"
        printf "   %-15.0f %-12.2f %-15s\n" "$rps" "$latency" "${throughput_mb} MB/s"
    done
    
    echo ""
    echo -e "${BOLD}========================================================${NC}"
}

generate_markdown_summary() {
    local output_file=$1
    
    cat > "$output_file" << EOF
# GraphQL Server Benchmarks Results

**Date:** $(date '+%Y-%m-%d %H:%M:%S')
**Configuration:**
- Duration: ${DURATION} seconds
- Connections: ${CONNECTIONS}
- Port: ${DEFAULT_PORT}
- Query types: ${QUERY_TYPES}

## Results Summary

| Server | Status | Requests/sec | Latency (ms) | Throughput (MB/s) |
|--------|--------|--------------|--------------|-------------------|
EOF

    local server_list=$(get_server_list)
    IFS=',' read -ra SERVER_ARRAY <<< "$server_list"
    
    for server_name in "${SERVER_ARRAY[@]}"; do
        local status="${BENCHMARK_STATUS[$server_name]}"
        if [[ -z "$status" ]]; then
            continue
        fi
        
        # Get metrics for simple query
        local rps="${BENCHMARK_RESULTS[${server_name}_simple_rps]:-0}"
        local latency="${BENCHMARK_RESULTS[${server_name}_simple_latency]:-0}"
        local throughput="${BENCHMARK_RESULTS[${server_name}_simple_throughput]:-0}"
        local throughput_mb=$(echo "scale=2; $throughput / 1048576" | bc 2>/dev/null || echo "0")
        
        # Status emoji
        local status_emoji=""
        if [[ "$status" == "success" ]]; then
            status_emoji="✅"
        elif [[ "$status" == "partial" ]]; then
            status_emoji="⚠️"
        else
            status_emoji="❌"
        fi
        
        printf "| %-18s | %-8s | %12.0f | %12.2f | %17.2f |\n" \
            "$server_name" "$status_emoji" "$rps" "$latency" "$throughput_mb" >> "$output_file"
    done
    
    cat >> "$output_file" << EOF

## Detailed Results

### Top Performers
EOF
    
    # Find top performer by RPS
    local top_rps_server=""
    local top_rps=0
    for server_name in "${SERVER_ARRAY[@]}"; do
        local rps="${BENCHMARK_RESULTS[${server_name}_simple_rps]:-0}"
        if (( $(echo "$rps > $top_rps" | bc -l) )); then
            top_rps=$rps
            top_rps_server=$server_name
        fi
    done
    
    if [[ -n "$top_rps_server" ]]; then
        echo "- **Highest Requests/sec:** $top_rps_server ($(printf "%.0f" $top_rps) req/s)" >> "$output_file"
    fi
    
    # Find lowest latency
    local low_latency_server=""
    local low_latency=999999
    for server_name in "${SERVER_ARRAY[@]}"; do
        local latency="${BENCHMARK_RESULTS[${server_name}_simple_latency]:-999999}"
        if (( $(echo "$latency < $low_latency && $latency > 0" | bc -l) )); then
            low_latency=$latency
            low_latency_server=$server_name
        fi
    done
    
    if [[ -n "$low_latency_server" ]]; then
        echo "- **Lowest Latency:** $low_latency_server ($(printf "%.2f" $low_latency) ms)" >> "$output_file"
    fi
    
    echo "" >> "$output_file"
    echo "---" >> "$output_file"
    echo "*Generated by GraphQL Server Benchmarks*" >> "$output_file"
}

get_server_list() {
    if [[ -n "$SERVERS" ]]; then
        echo "$SERVERS"
    else
        echo "apollo-server,graphql-js,express-graphql,async-graphql,juniper-warp,juniper-actix,juniper-axum,juniper-hyper,juniper-rocket,gqlgen,graphql-go"
    fi
}

cleanup() {
    stop_server
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -d|--duration)
            DURATION="$2"
            shift 2
            ;;
        -c|--connections)
            CONNECTIONS="$2"
            shift 2
            ;;
        -w|--warmup)
            WARMUP="$2"
            shift 2
            ;;
        -p|--port)
            DEFAULT_PORT="$2"
            shift 2
            ;;
        -q|--queries)
            QUERY_TYPES="$2"
            shift 2
            ;;
        -s|--servers)
            SERVERS="$2"
            shift 2
            ;;
        --skip-build)
            SKIP_BUILD=true
            shift
            ;;
        --quiet)
            QUIET_MODE=true
            shift
            ;;
        --markdown)
            MARKDOWN_OUTPUT=true
            SUMMARY_FILE="$2"
            shift 2
            ;;
        --nodejs-only)
            SERVERS="apollo-server,graphql-js,express-graphql"
            shift
            ;;
        --rust-only)
            SERVERS="async-graphql,juniper-warp,juniper-actix,juniper-axum,juniper-hyper,juniper-rocket"
            shift
            ;;
        --go-only)
            SERVERS="gqlgen,graphql-go"
            shift
            ;;
        -h|--help)
            print_usage
            exit 0
            ;;
        *)
            log_error "Unknown option: $1"
            print_usage
            exit 1
            ;;
    esac
done

# Set trap for cleanup
trap cleanup EXIT

# Main execution
main() {
    echo -e "${BOLD}🚀 GraphQL Server Benchmarks${NC}"
    echo -e "${BOLD}================================${NC}"
    echo ""
    
    check_dependencies
    
    local server_list=$(get_server_list)
    IFS=',' read -ra SERVER_ARRAY <<< "$server_list"
    
    local total_servers=${#SERVER_ARRAY[@]}
    local current=0
    
    echo ""
    echo -e "${CYAN}Running benchmarks for $total_servers servers...${NC}"
    echo ""
    
    for server_name in "${SERVER_ARRAY[@]}"; do
        ((current++))
        
        # Progress header
        echo -e "${BOLD}[$current/$total_servers] ${server_name}${NC}"
        
        # Check if server exists
        if [[ -z "${SERVER_CONFIGS[$server_name]}" ]]; then
            log_error "Unknown server: $server_name"
            BENCHMARK_STATUS[$server_name]="failed"
            continue
        fi
        
        # Build server
        if ! build_server "$server_name"; then
            log_error "Failed to build $server_name"
            BENCHMARK_STATUS[$server_name]="failed"
            continue
        fi
        
        # Start server
        if ! start_server "$server_name"; then
            log_error "Failed to start $server_name"
            BENCHMARK_STATUS[$server_name]="failed"
            continue
        fi
        
        # Run benchmark
        run_benchmark_for_server "$server_name"
        
        # Stop server
        stop_server
        
        # Progress indicator
        if [[ $current -lt $total_servers ]]; then
            echo ""
        fi
    done
    
    # Print summary
    print_summary
    
    # Generate Markdown if requested
    if [[ "$MARKDOWN_OUTPUT" == true ]]; then
        if [[ -z "$SUMMARY_FILE" ]]; then
            SUMMARY_FILE="$RESULTS_DIR/summary_$(date +%Y%m%d_%H%M%S).md"
        fi
        generate_markdown_summary "$SUMMARY_FILE"
        echo ""
        echo -e "${GREEN}✓${NC} Markdown summary saved to: ${BOLD}$SUMMARY_FILE${NC}"
    fi
    
    echo ""
    echo -e "${GREEN}✅ All benchmarks completed!${NC}"
    
    if [[ -d "$RESULTS_DIR" ]]; then
        echo ""
        echo "📊 Raw results saved in: $RESULTS_DIR"
    fi
}

# Run main function
main