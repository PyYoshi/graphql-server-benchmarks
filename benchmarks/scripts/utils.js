const axios = require('axios');
const chalk = require('chalk');

async function checkServerHealth(server) {
  try {
    const healthUrl = `http://localhost:${server.port}/health`;
    const response = await axios.get(healthUrl, { timeout: 2000 });
    return response.status === 200;
  } catch (error) {
    return false;
  }
}

async function waitForServer(server, maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    if (await checkServerHealth(server)) {
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  return false;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatNumber(num) {
  return num.toLocaleString();
}

function formatDuration(ms) {
  if (ms < 1000) return `${ms.toFixed(2)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function logInfo(message) {
  console.log(chalk.blue('ℹ'), message);
}

function logSuccess(message) {
  console.log(chalk.green('✓'), message);
}

function logError(message) {
  console.log(chalk.red('✗'), message);
}

function logWarning(message) {
  console.log(chalk.yellow('⚠'), message);
}

function createTimestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
}

module.exports = {
  checkServerHealth,
  waitForServer,
  formatBytes,
  formatNumber,
  formatDuration,
  logInfo,
  logSuccess,
  logError,
  logWarning,
  createTimestamp
};