#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { program } = require('commander');
const { table } = require('table');
const chalk = require('chalk');
const { formatNumber, formatDuration, logInfo, logError } = require('./utils');

program
  .version('1.0.0')
  .description('Analyze GraphQL benchmark results')
  .option('-f, --file <file>', 'results file to analyze')
  .option('-d, --directory <dir>', 'directory containing result files')
  .option('--format <format>', 'output format (table, json, csv)', 'table')
  .option('--sort <field>', 'sort by field (rps, latency, language, framework)', 'rps')
  .option('--query <query>', 'filter by query type')
  .option('--language <language>', 'filter by language')
  .parse();

const options = program.opts();

function loadResults() {
  let results = [];
  
  if (options.file) {
    const filePath = path.resolve(options.file);
    if (!fs.existsSync(filePath)) {
      logError(`File not found: ${filePath}`);
      process.exit(1);
    }
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    results = data.results || [];
  } else if (options.directory) {
    const dirPath = path.resolve(options.directory);
    if (!fs.existsSync(dirPath)) {
      logError(`Directory not found: ${dirPath}`);
      process.exit(1);
    }
    
    const files = fs.readdirSync(dirPath)
      .filter(file => file.endsWith('.json'))
      .map(file => path.join(dirPath, file));
    
    for (const file of files) {
      try {
        const data = JSON.parse(fs.readFileSync(file, 'utf8'));
        results = results.concat(data.results || []);
      } catch (error) {
        console.warn(`Failed to load ${file}: ${error.message}`);
      }
    }
  } else {
    // Default to latest result in results directory
    const resultsDir = path.resolve(__dirname, '../results');
    if (!fs.existsSync(resultsDir)) {
      logError('No results directory found. Run benchmarks first.');
      process.exit(1);
    }
    
    const files = fs.readdirSync(resultsDir)
      .filter(file => file.endsWith('.json'))
      .sort()
      .reverse();
    
    if (files.length === 0) {
      logError('No result files found. Run benchmarks first.');
      process.exit(1);
    }
    
    const latestFile = path.join(resultsDir, files[0]);
    logInfo(`Using latest results: ${files[0]}`);
    const data = JSON.parse(fs.readFileSync(latestFile, 'utf8'));
    results = data.results || [];
  }
  
  return results;
}

function filterResults(results) {
  let filtered = [...results];
  
  if (options.query) {
    filtered = filtered.filter(r => r.query === options.query);
  }
  
  if (options.language) {
    filtered = filtered.filter(r => r.language.toLowerCase() === options.language.toLowerCase());
  }
  
  return filtered;
}

function sortResults(results) {
  return results.sort((a, b) => {
    switch (options.sort) {
      case 'rps':
        return b.requestsPerSecond - a.requestsPerSecond;
      case 'latency':
        return a.latencyAvg - b.latencyAvg;
      case 'language':
        return a.language.localeCompare(b.language);
      case 'framework':
        return a.framework.localeCompare(b.framework);
      default:
        return b.requestsPerSecond - a.requestsPerSecond;
    }
  });
}

function generateTable(results) {
  const headers = [
    'Rank',
    'Server',
    'Language',
    'Framework',
    'Query',
    'RPS',
    'Avg Latency',
    'P95 Latency',
    'P99 Latency'
  ];
  
  const rows = results.map((result, index) => [
    index + 1,
    result.server,
    result.language,
    result.framework,
    result.queryName,
    formatNumber(Math.round(result.requestsPerSecond)),
    formatDuration(result.latencyAvg),
    formatDuration(result.latencyP95),
    formatDuration(result.latencyP99)
  ]);
  
  return table([headers, ...rows], {
    border: {
      topBody: '─',
      topJoin: '┬',
      topLeft: '┌',
      topRight: '┐',
      bottomBody: '─',
      bottomJoin: '┴',
      bottomLeft: '└',
      bottomRight: '┘',
      bodyLeft: '│',
      bodyRight: '│',
      bodyJoin: '│',
      joinBody: '─',
      joinLeft: '├',
      joinRight: '┤',
      joinJoin: '┼'
    }
  });
}

function generateJSON(results) {
  return JSON.stringify(results, null, 2);
}

function generateCSV(results) {
  const headers = [
    'rank',
    'server',
    'language',
    'framework',
    'query',
    'queryName',
    'requestsPerSecond',
    'latencyAvg',
    'latencyP50',
    'latencyP95',
    'latencyP99',
    'throughputBytes',
    'totalRequests',
    'totalErrors',
    'duration',
    'timestamp'
  ];
  
  const rows = results.map((result, index) => [
    index + 1,
    result.server,
    result.language,
    result.framework,
    result.query,
    result.queryName,
    result.requestsPerSecond,
    result.latencyAvg,
    result.latencyP50,
    result.latencyP95,
    result.latencyP99,
    result.throughputBytes,
    result.totalRequests,
    result.totalErrors,
    result.duration,
    result.timestamp
  ]);
  
  return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
}

function generateSummary(results) {
  console.log('\n📊 Summary Statistics:');
  
  // Group by language
  const byLanguage = {};
  results.forEach(result => {
    if (!byLanguage[result.language]) {
      byLanguage[result.language] = [];
    }
    byLanguage[result.language].push(result);
  });
  
  Object.entries(byLanguage).forEach(([language, langResults]) => {
    const avgRps = langResults.reduce((sum, r) => sum + r.requestsPerSecond, 0) / langResults.length;
    const avgLatency = langResults.reduce((sum, r) => sum + r.latencyAvg, 0) / langResults.length;
    
    console.log(`${language}:`);
    console.log(`  Average RPS: ${formatNumber(Math.round(avgRps))}`);
    console.log(`  Average Latency: ${formatDuration(avgLatency)}`);
    console.log(`  Implementations: ${langResults.length}`);
    console.log('');
  });
  
  // Top performers
  const topRps = [...results].sort((a, b) => b.requestsPerSecond - a.requestsPerSecond)[0];
  const topLatency = [...results].sort((a, b) => a.latencyAvg - b.latencyAvg)[0];
  
  console.log('🏆 Top Performers:');
  console.log(`Highest RPS: ${chalk.green(topRps.framework)} (${formatNumber(Math.round(topRps.requestsPerSecond))} req/s)`);
  console.log(`Lowest Latency: ${chalk.green(topLatency.framework)} (${formatDuration(topLatency.latencyAvg)})`);
}

function main() {
  const results = loadResults();
  
  if (results.length === 0) {
    logError('No results found');
    process.exit(1);
  }
  
  logInfo(`Loaded ${results.length} benchmark results`);
  
  const filtered = filterResults(results);
  const sorted = sortResults(filtered);
  
  switch (options.format) {
    case 'table':
      console.log(generateTable(sorted));
      generateSummary(sorted);
      break;
    case 'json':
      console.log(generateJSON(sorted));
      break;
    case 'csv':
      console.log(generateCSV(sorted));
      break;
    default:
      logError(`Unknown format: ${options.format}`);
      process.exit(1);
  }
}

if (require.main === module) {
  main();
}