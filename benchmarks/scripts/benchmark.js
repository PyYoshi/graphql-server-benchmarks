#!/usr/bin/env node

const autocannon = require('autocannon');
const { program } = require('commander');
const ora = require('ora');
const fs = require('fs');
const path = require('path');
const { SERVERS, QUERIES, BENCHMARK_CONFIG, createRequestBody } = require('./config');
const { 
  checkServerHealth, 
  waitForServer, 
  logInfo, 
  logSuccess, 
  logError, 
  logWarning,
  createTimestamp,
  formatNumber,
  formatDuration
} = require('./utils');

program
  .version('1.0.0')
  .description('GraphQL Server Benchmark Tool')
  .option('-s, --servers <servers>', 'comma-separated list of server names to benchmark')
  .option('-q, --queries <queries>', 'comma-separated list of query types (simple,complex,stats,mixed)')
  .option('-d, --duration <seconds>', 'benchmark duration in seconds', parseInt, BENCHMARK_CONFIG.duration)
  .option('-c, --connections <num>', 'number of connections', parseInt, BENCHMARK_CONFIG.connections)
  .option('-o, --output <file>', 'output file for results')
  .option('--warmup <seconds>', 'warmup duration in seconds', parseInt, BENCHMARK_CONFIG.warmup)
  .option('--skip-health-check', 'skip server health checks')
  .parse();

const options = program.opts();

const selectedServers = options.servers 
  ? options.servers.split(',').map(name => SERVERS.find(s => s.name === name)).filter(Boolean)
  : SERVERS;

const selectedQueries = options.queries 
  ? options.queries.split(',').filter(q => QUERIES[q])
  : Object.keys(QUERIES);

async function runBenchmark(server, queryType) {
  const spinner = ora(`Benchmarking ${server.name} with ${QUERIES[queryType].name}...`).start();
  
  try {
    const url = `http://localhost:${server.port}${server.path}`;
    const body = createRequestBody(queryType);
    
    // Warmup
    if (options.warmup > 0) {
      spinner.text = `Warming up ${server.name}...`;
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
    }
    
    // Actual benchmark
    spinner.text = `Benchmarking ${server.name} with ${QUERIES[queryType].name}...`;
    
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

    spinner.succeed(`${server.name} - ${QUERIES[queryType].name}: ${formatNumber(result.requests.average)} req/s`);
    
    return {
      server: server.name,
      language: server.language,
      framework: server.framework,
      query: queryType,
      queryName: QUERIES[queryType].name,
      requestsPerSecond: result.requests.average,
      latencyAvg: result.latency.average,
      latencyP50: result.latency.p50,
      latencyP95: result.latency.p95,
      latencyP99: result.latency.p99,
      throughputBytes: result.throughput.average,
      totalRequests: result.requests.total,
      totalErrors: result.errors,
      duration: result.duration,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    spinner.fail(`${server.name} - ${QUERIES[queryType].name}: ${error.message}`);
    return null;
  }
}

async function main() {
  logInfo('Starting GraphQL Server Benchmarks');
  
  const results = [];
  const timestamp = createTimestamp();
  
  // Health check
  if (!options.skipHealthCheck) {
    logInfo('Checking server health...');
    const healthyServers = [];
    
    for (const server of selectedServers) {
      const isHealthy = await checkServerHealth(server);
      if (isHealthy) {
        logSuccess(`${server.name} is healthy`);
        healthyServers.push(server);
      } else {
        logWarning(`${server.name} is not responding, skipping...`);
      }
    }
    
    if (healthyServers.length === 0) {
      logError('No healthy servers found. Please start the servers first.');
      process.exit(1);
    }
    
    selectedServers.splice(0, selectedServers.length, ...healthyServers);
  }
  
  // Run benchmarks
  for (const server of selectedServers) {
    for (const queryType of selectedQueries) {
      const result = await runBenchmark(server, queryType);
      if (result) {
        results.push(result);
      }
      
      // Small delay between benchmarks
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  // Save results
  const outputFile = options.output || `../results/benchmark-${timestamp}.json`;
  const outputPath = path.resolve(__dirname, outputFile);
  
  // Ensure results directory exists
  const resultsDir = path.dirname(outputPath);
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }
  
  fs.writeFileSync(outputPath, JSON.stringify({
    metadata: {
      timestamp: new Date().toISOString(),
      duration: options.duration,
      connections: options.connections,
      warmup: options.warmup,
      totalBenchmarks: results.length
    },
    results
  }, null, 2));
  
  logSuccess(`Results saved to ${outputPath}`);
  logInfo(`Benchmarked ${results.length} server/query combinations`);
  
  // Summary
  console.log('\n📊 Summary:');
  results.forEach(result => {
    console.log(`${result.server.padEnd(16)} ${result.queryName.padEnd(20)} ${formatNumber(Math.round(result.requestsPerSecond)).padStart(8)} req/s`);
  });
}

if (require.main === module) {
  main().catch(error => {
    logError(`Benchmark failed: ${error.message}`);
    process.exit(1);
  });
}