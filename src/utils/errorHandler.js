import logger from '../logger/logger.js';
import fs from 'fs';
import path from 'path';

/**
 * Error Handler Utility
 * Centralized error handling with graceful recovery
 */
class ErrorHandler {
  /**
   * Classify error type
   */
  static classifyError(error) {
    if (!error) return 'UNKNOWN';

    // Network errors
    if (error.code === 'ECONNREFUSED') return 'CONNECTION_REFUSED';
    if (error.code === 'ECONNRESET') return 'CONNECTION_RESET';
    if (error.code === 'ENOTFOUND') return 'DNS_FAILURE';
    if (error.code === 'ETIMEDOUT') return 'TIMEOUT';
    if (error.message.includes('timeout')) return 'TIMEOUT';

    // HTTP errors
    if (error.response) {
      const status = error.response.status;
      if (status >= 500) return 'SERVER_ERROR';
      if (status >= 400) return 'CLIENT_ERROR';
    }

    // JSON errors
    if (error.message.includes('JSON')) return 'INVALID_JSON';

    // Unknown
    return 'UNKNOWN';
  }

  /**
   * Get user-friendly error message
   */
  static getErrorMessage(error) {
    const errorType = this.classifyError(error);

    const messages = {
      CONNECTION_REFUSED: 'Cannot connect to the server. Check if the server is running.',
      CONNECTION_RESET: 'Connection was reset by the server.',
      DNS_FAILURE: 'DNS resolution failed. Check the domain name.',
      TIMEOUT: 'Request timed out. The server is not responding.',
      SERVER_ERROR: 'Server error (5xx). The server is having problems.',
      CLIENT_ERROR: 'Client error (4xx). Check your request parameters.',
      INVALID_JSON: 'Invalid JSON response from server.',
      UNKNOWN: 'Unknown error occurred.',
    };

    return messages[errorType] || messages.UNKNOWN;
  }

  /**
   * Get error details for logging
   */
  static getErrorDetails(error) {
    const details = {
      type: this.classifyError(error),
      message: error.message,
    };

    if (error.response) {
      details.status = error.response.status;
      details.statusText = error.response.statusText;
    }

    if (error.code) {
      details.code = error.code;
    }

    return details;
  }

  /**
   * Handle fatal error with graceful exit
   */
  static async handleFatalError(error, context = {}) {
    logger.error('FATAL ERROR', {
      ...this.getErrorDetails(error),
      context,
    });

    // Try to save progress if data is available
    if (context.products && context.outputPath) {
      try {
        await this.saveProgress(context.products, context.outputPath);
        logger.info('Progress saved before exit', {
          productCount: context.products.length,
          path: context.outputPath,
        });
      } catch (saveError) {
        logger.error('Failed to save progress', {
          error: saveError.message,
        });
      }
    }

    logger.error(`Application terminating due to: ${this.getErrorMessage(error)}`);
  }

  /**
   * Save progress to file
   */
  static async saveProgress(products, outputPath) {
    try {
      const dir = path.dirname(outputPath);

      // Create directory if it doesn't exist
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Write data
      fs.writeFileSync(outputPath, JSON.stringify(products, null, 2), 'utf-8');
      return true;
    } catch (error) {
      logger.error('Error saving progress', { error: error.message });
      throw error;
    }
  }

  /**
   * Handle API response errors
   */
  static handleAPIError(response, context = {}) {
    if (!response.success) {
      const errorInfo = {
        status: response.status,
        error: response.error,
        ...context,
      };

      if (response.isPageNotFound) {
        logger.debug('Page not found - end of data reached');
        return { shouldStop: true };
      }

      logger.warn('API request failed', errorInfo);
      return { shouldStop: false, shouldRetry: true };
    }

    return { shouldStop: false, shouldRetry: false };
  }

  /**
   * Validate response data
   */
  static validateAPIResponse(response) {
    if (!response) {
      return {
        valid: false,
        error: 'No response received',
      };
    }

    if (!Array.isArray(response)) {
      return {
        valid: false,
        error: 'Response is not an array',
      };
    }

    return {
      valid: true,
      error: null,
    };
  }

  /**
   * Handle memory optimization
   */
  static checkMemoryUsage() {
    const usage = process.memoryUsage();
    const heapUsedPercent = (usage.heapUsed / usage.heapTotal) * 100;

    if (heapUsedPercent > 90) {
      logger.warn('High memory usage detected', {
        heapUsed: `${(usage.heapUsed / 1024 / 1024).toFixed(2)}MB`,
        heapTotal: `${(usage.heapTotal / 1024 / 1024).toFixed(2)}MB`,
        percentage: `${heapUsedPercent.toFixed(2)}%`,
      });
      return false; // Signal to stop collecting more data
    }

    return true; // OK to continue
  }
}

export default ErrorHandler;
