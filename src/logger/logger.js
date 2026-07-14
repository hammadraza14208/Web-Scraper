import config from '../config/scraper.config.js';

/**
 * Structured Logging System
 * Enterprise-grade logging with different log levels
 */
class Logger {
  constructor() {
    this.enabled = config.logging.enabled;
    this.level = config.logging.level;
  }

  /**
   * Get timestamp in ISO format
   */
  getTimestamp() {
    if (!config.logging.logTimestamp) return '';
    return `[${new Date().toISOString()}]`;
  }

  /**
   * Format log message
   */
  formatMessage(category, message, data = null) {
    const timestamp = this.getTimestamp();
    const baseMessage = `${timestamp} [${category.toUpperCase()}] ${message}`;

    if (data) {
      return `${baseMessage} | ${JSON.stringify(data)}`;
    }
    return baseMessage;
  }

  /**
   * Log info level messages
   */
  info(message, data = null) {
    if (!this.enabled) return;
    const formatted = this.formatMessage('INFO', message, data);
    console.log(formatted);
  }

  /**
   * Log success messages
   */
  success(message, data = null) {
    if (!this.enabled) return;
    const formatted = this.formatMessage('SUCCESS', message, data);
    console.log(`\x1b[32m${formatted}\x1b[0m`); // Green color
  }

  /**
   * Log warning messages
   */
  warn(message, data = null) {
    if (!this.enabled) return;
    const formatted = this.formatMessage('WARN', message, data);
    console.warn(`\x1b[33m${formatted}\x1b[0m`); // Yellow color
  }

  /**
   * Log error messages
   */
  error(message, data = null) {
    if (!this.enabled) return;
    const formatted = this.formatMessage('ERROR', message, data);
    console.error(`\x1b[31m${formatted}\x1b[0m`); // Red color
  }

  /**
   * Log debug messages
   */
  debug(message, data = null) {
    if (!this.enabled || this.level !== 'debug') return;
    const formatted = this.formatMessage('DEBUG', message, data);
    console.log(`\x1b[36m${formatted}\x1b[0m`); // Cyan color
  }

  /**
   * Log scraper progress
   */
  logProgress(page, fetched, total, totalTime = null) {
    const timeInfo = totalTime ? ` | Time: ${(totalTime / 1000).toFixed(2)}s` : '';
    this.info(`Page ${page} | Fetched ${fetched} products | Total ${total}${timeInfo}`);
  }

  /**
   * Log retry attempt
   */
  logRetry(attempt, maxAttempts, delay) {
    this.warn(`Retry ${attempt}/${maxAttempts} | Waiting ${(delay / 1000).toFixed(2)}s`);
  }

  /**
   * Log image download
   */
  logImageDownload(filename) {
    this.info(`Downloading image: ${filename}`);
  }

  /**
   * Log completed scraping
   */
  logCompletion(totalProducts, totalTime, outputPath) {
    this.success('Scraping completed', {
      totalProducts,
      totalTime: `${(totalTime / 1000).toFixed(2)}s`,
      outputPath,
    });
  }

  /**
   * Log startup banner
   */
  logStartup(config) {
    console.log('\n' + '='.repeat(60));
    console.log('🌐 WooCommerce REST API Scraper - Production Ready');
    console.log('='.repeat(60));
    console.log(JSON.stringify(config, null, 2));
    console.log('='.repeat(60) + '\n');
  }
}

export default new Logger();
