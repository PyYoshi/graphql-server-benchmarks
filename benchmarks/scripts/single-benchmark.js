#!/usr/bin/env node

const autocannon = require('autocannon');
const { program } = require('commander');
const ora = require('ora');
const { SERVERS, QUERIES, BENCHMARK_CONFIG, createRequestBody } = require('./config');
const { 
  checkServerHealth, 
  logInfo, 
  logSuccess, 
  logError,
  formatNumber,
  formatDuration
} = require('./utils');

program
  .version('1.0.0')
  .description('Single GraphQL Server Benchmark')
  .requiredOption('-s, --server <server>', 'server name to benchmark')
  .option('-q, --query <query>', 'query type (simple,complex,stats,mixed)', 'simple')
  .option('-d, --duration <seconds>', 'benchmark duration in seconds', parseInt, BENCHMARK_CONFIG.duration)
  .option('-c, --connections <num>', 'number of connections', parseInt, BENCHMARK_CONFIG.connections)
  .option('--warmup <seconds>', 'warmup duration in seconds', parseInt, BENCHMARK_CONFIG.warmup)
  .option('--detailed', 'show detailed output')
  .parse();

const options = program.opts();

const server = SERVERS.find(s => s.name === options.server);
if (!server) {
  logError(`Server '${options.server}' not found`);
  logInfo('Available servers:', SERVERS.map(s => s.name).join(', '));
  process.exit(1);
}

if (!QUERIES[options.query]) {
  logError(`Query '${options.query}' not found`);
  logInfo('Available queries:', Object.keys(QUERIES).join(', '));
  process.exit(1);
}

async function main() {
  logInfo(`Benchmarking ${server.name} with ${QUERIES[options.query].name}`);
  
  // Health check
  const isHealthy = await checkServerHealth(server);
  if (!isHealthy) {
    logError(`Server ${server.name} is not responding`);
    process.exit(1);
  }
  
  const url = `http://localhost:${server.port}${server.path}`;
  const body = createRequestBody(options.query);
  
  try {
    // Warmup
    if (options.warmup > 0) {
      const warmupSpinner = ora(`Warming up for ${options.warmup}s...`).start();
      await autocannon({
        url,
        method: 'POST',
        headers: {
          'content-type': 'application/json'
        },
        body,
        duration: options.warmup,
        connections: Math.min(options.connections, 5)
      });
      warmupSpinner.succeed('Warmup completed');
    }
    
    // Benchmark
    const spinner = ora(`Running benchmark for ${options.duration}s...`).start();
    
    const result = await autocannon({
      url,
      method: 'POST',
      headers: {
        'content-type': 'application/json'
      },
      body,
      duration: options.duration,
      connections: options.connections,
      pipelining: BENCHMARK_CONFIG.pipelining,
      timeout: BENCHMARK_CONFIG.timeout
    });
    
    spinner.succeed('Benchmark completed');
    
    // Results
    console.log('\n📊 Results:');
    console.log(`Server: ${server.framework} (${server.language})`);
    console.log(`Query: ${QUERIES[options.query].name}`);
    console.log(`Duration: ${formatDuration(result.duration)}`);
    console.log(`Connections: ${options.connections}`);
    console.log('');
    
    console.log('🚀 Throughput:');
    console.log(`  Requests/sec: ${formatNumber(Math.round(result.requests.average))}`);
    console.log(`  Total requests: ${formatNumber(result.requests.total)}`);
    console.log(`  Bytes/sec: ${formatNumber(Math.round(result.throughput.average))}`);
    console.log('');
    
    console.log('⏱️ Latency:');
    console.log(`  Average: ${formatDuration(result.latency.average)}`);
    console.log(`  50th percentile: ${formatDuration(result.latency.p50)}`);
    console.log(`  95th percentile: ${formatDuration(result.latency.p95)}`);
    console.log(`  99th percentile: ${formatDuration(result.latency.p99)}`);
    console.log('');
    
    if (result.errors > 0) {
      console.log(`❌ Errors: ${formatNumber(result.errors)}`);
    } else {
      console.log('✅ No errors');
    }
    
    if (options.detailed) {
      console.log('\n📈 Detailed Statistics:');
      console.log(JSON.stringify({
        requests: result.requests,
        latency: result.latency,
        throughput: result.throughput,
        errors: result.errors,
        timeouts: result.timeouts,
        duration: result.duration
      }, null, 2));
    }
    
  } catch (error) {
    logError(`Benchmark failed: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}