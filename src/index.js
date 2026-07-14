#!/usr/bin/env node

import scraperEngine from './services/scraperEngine.js';
import config from './config/scraper.config.js';
import logger from './logger/logger.js';

/**
 * Main Entry Point
 * CLI interface for running the scraper
 */
async function main() {
  try {
    // Parse command line arguments
    const args = process.argv.slice(2);
    const command = args[0] || 'scrape';

    switch (command) {
      case 'scrape':
        await runScraper();
        break;

      case 'config':
        showConfig();
        break;

      case 'health':
        await healthCheck();
        break;

      case 'help':
        showHelp();
        break;

      default:
        console.log(`Unknown command: ${command}\nRun 'node src/index.js help' for usage`);
        process.exit(1);
    }
  } catch (error) {
    logger.error('Unexpected error', { error: error.message });
    process.exit(1);
  }
}

/**
 * Run the scraper
 */
async function runScraper() {
  logger.info('🚀 Starting WooCommerce REST API Scraper');
  logger.info('📊 Memory-Optimized Streaming Architecture');
  logger.info('📸 Image Download: ' + (config.images.enabled ? 'ENABLED' : 'DISABLED'));
  logger.info('⚙️ Worker Threads: ' + config.workers.imageDownloadWorkers);
  logger.info('Target API', { url: config.api.fullUrl });

  const success = await scraperEngine.scrapeAll();

  if (success) {
    logger.success('✅ Scraper completed successfully');
    logger.info('📁 Output saved to: ' + config.storage.fullPath);
    if (config.images.enabled) {
      logger.info('🖼️ Images saved to: ' + config.storage.imagePath);
    }
    process.exit(0);
  } else {
    logger.error('❌ Scraper completed with errors');
    process.exit(1);
  }
}

/**
 * Show configuration
 */
function showConfig() {
  console.log('\n' + '='.repeat(60));
  console.log('Current Configuration');
  console.log('='.repeat(60));
  console.log(JSON.stringify(config.getSummary(), null, 2));
  console.log('='.repeat(60) + '\n');

  // Show environment variables
  console.log('Environment Variables:');
  console.log(JSON.stringify(
    {
      NODE_ENV: process.env.NODE_ENV,
      API_BASE_URL: process.env.API_BASE_URL,
      API_ENDPOINT: process.env.API_ENDPOINT,
      PAGE_SIZE: process.env.PAGE_SIZE,
      MAX_RETRIES: process.env.MAX_RETRIES,
      REQUEST_TIMEOUT: process.env.REQUEST_TIMEOUT,
    },
    null,
    2
  ));
}

/**
 * Health check
 */
async function healthCheck() {
  logger.info('Running health check...');

  const check = await scraperEngine.initialize();

  if (check) {
    logger.success('Health check passed - API is accessible');
    process.exit(0);
  } else {
    logger.error('Health check failed - API is not accessible');
    process.exit(1);
  }
}

/**
 * Show help
 */
function showHelp() {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║  WooCommerce REST API Scraper - Enterprise Edition             ║
║  Memory-Optimized with Streaming & Parallel Image Download    ║
╚════════════════════════════════════════════════════════════════╝

Usage:
  node src/index.js [command]

Commands:
  scrape                Start the scraper (default)
  health                Run API health check
  config                Show current configuration
  help                  Show this help message

Environment Variables:
  NODE_ENV              Execution environment (development/production)
  API_BASE_URL          Target WooCommerce store URL
  API_ENDPOINT          WooCommerce REST API endpoint
  PAGE_SIZE             Products per page (default: 100)
  MAX_RETRIES           Retry attempts on failure (default: 3)
  REQUEST_TIMEOUT       Request timeout in milliseconds (default: 15000)
  MIN_DELAY             Minimum delay between requests (default: 800)
  MAX_DELAY             Maximum delay between requests (default: 2000)
  CONCURRENT_REQUESTS   Max concurrent requests (default: 2)
  ENABLE_LOGGING        Enable logging (default: true)
  LOG_LEVEL             Log level: debug, info, warn, error
  OUTPUT_DIR            Output directory (default: ./output)
  ENABLE_IMAGE_DOWNLOAD Enable image downloading (default: true)
  MAX_WORKERS           Max parallel image workers (default: 5, max: 5)

Examples:
  # Run scraper with default configuration
  node src/index.js

  # Run with custom environment
  API_BASE_URL=https://example.com node src/index.js

  # Run health check
  node src/index.js health

  # Show configuration
  node src/index.js config

  # Disable image downloading (faster)
  ENABLE_IMAGE_DOWNLOAD=false npm start

  # More workers for image downloading
  MAX_WORKERS=5 npm start

Features:
  ✅ Memory-Optimized Streaming (no large arrays in RAM)
  ✅ Automatic Image Download with slug-based naming
  ✅ Parallel Processing (up to 5 workers)
  ✅ Automatic Pagination
  ✅ Error Recovery & Retry Logic
  ✅ Rate Limiting (800-2000ms delays)
  ✅ Never Crashes - Graceful Error Handling

Performance:
  - Streams products directly to disk (memory efficient)
  - Downloads images in parallel (configurable workers)
  - Automatic pagination (handles all pages)
  - Smart rate limiting with exponential backoff

Support:
  For issues, check logs in console output or enable 'debug' LOG_LEVEL

`);
}

// Run main function
main().catch((error) => {
  logger.error('Fatal error', { error: error.message, stack: error.stack });
  process.exit(1);
});
