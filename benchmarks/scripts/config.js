const fs = require('fs');
const path = require('path');

const SERVERS = [
  { name: 'apollo-server', port: 8000, path: '/graphql', language: 'Node.js', framework: 'Apollo Server' },
  { name: 'graphql-js', port: 8001, path: '/graphql', language: 'Node.js', framework: 'GraphQL.js' },
  { name: 'express-graphql', port: 8002, path: '/graphql', language: 'Node.js', framework: 'Express + GraphQL' },
  { name: 'async-graphql', port: 8003, path: '/graphql', language: 'Rust', framework: 'async-graphql + Warp' },
  { name: 'juniper-warp', port: 8004, path: '/graphql', language: 'Rust', framework: 'juniper + Warp' },
  { name: 'gqlgen', port: 8005, path: '/query', language: 'Go', framework: 'gqlgen' },
  { name: 'graphql-go', port: 8006, path: '/graphql', language: 'Go', framework: 'graphql-go' },
  { name: 'juniper-actix', port: 8007, path: '/graphql', language: 'Rust', framework: 'juniper + Actix Web' },
  { name: 'juniper-axum', port: 8008, path: '/graphql', language: 'Rust', framework: 'juniper + Axum' },
  { name: 'juniper-hyper', port: 8009, path: '/graphql', language: 'Rust', framework: 'juniper + Hyper' },
  { name: 'juniper-rocket', port: 8010, path: '/graphql', language: 'Rust', framework: 'juniper + Rocket' },
];

const QUERIES = {
  simple: {
    name: 'Simple Query',
    description: 'Basic user list query',
    file: 'simple.graphql'
  },
  complex: {
    name: 'Complex Query',
    description: 'Posts with nested relations',
    file: 'complex.graphql'
  },
  stats: {
    name: 'Stats Query',
    description: 'Heavy computation query',
    file: 'stats.graphql'
  },
  mixed: {
    name: 'Mixed Query',
    description: 'Multiple queries combined',
    file: 'mixed.graphql'
  }
};

const BENCHMARK_CONFIG = {
  duration: 30, // seconds
  connections: 10,
  pipelining: 1,
  warmup: 5, // seconds
  timeout: 10000 // ms
};

function loadQuery(queryName) {
  const queryFile = path.join(__dirname, '../queries', QUERIES[queryName].file);
  return fs.readFileSync(queryFile, 'utf8');
}

function createRequestBody(queryName) {
  return JSON.stringify({
    query: loadQuery(queryName)
  });
}

module.exports = {
  SERVERS,
  QUERIES,
  BENCHMARK_CONFIG,
  loadQuery,
  createRequestBody
};