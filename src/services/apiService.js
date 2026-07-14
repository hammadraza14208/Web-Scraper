import axios from 'axios';
import config from '../config/scraper.config.js';
import logger from '../logger/logger.js';

/**
 * API Service
 * Handles all HTTP requests with retry mechanism, timeout protection, and anti-blocking headers
 */
class APIService {
  constructor() {
    this.client = this.initializeClient();
    this.retries = 0;
  }

  /**
   * Initialize axios client with default headers and timeout
   */
  initializeClient() {
    const clientConfig = {
      baseURL: config.api.baseUrl,
      timeout: config.network.timeout,
      headers: config.headers,
    };

    // Add proxy configuration if enabled
    if (config.proxy.enabled && config.proxy.url) {
      clientConfig.proxy = false; // Disable default proxy
      clientConfig.httpAgent = new (require('http').Agent)({
        httpProxy: config.proxy.url,
      });
      clientConfig.httpsAgent = new (require('https').Agent)({
        httpProxy: config.proxy.url,
      });

      logger.info('Proxy enabled', { url: config.proxy.url });
    }

    return axios.create(clientConfig);
  }

  /**
   * Calculate exponential backoff delay
   */
  calculateExponentialDelay(attemptNumber) {
    const baseDelay = config.retry.initialDelay;
    const exponentialDelay = baseDelay * Math.pow(config.retry.exponentialBase, attemptNumber - 1);
    return Math.min(exponentialDelay, 30000); // Cap at 30 seconds
  }

  /**
   * Calculate random delay for rate limiting
   */
  calculateRandomDelay() {
    return Math.floor(Math.random() * (config.network.maxDelay - config.network.minDelay + 1)) +
      config.network.minDelay;
  }

  /**
   * Sleep function for delays
   */
  sleep(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  /**
   * Fetch products from WooCommerce REST API with retry mechanism
   * @param {number} page - Page number to fetch
   * @param {number} perPage - Items per page
   * @returns {Promise<Object>} - Response data with products
   */
  async fetchProducts(page = 1, perPage = 100) {
    let lastError = null;

    for (let attempt = 1; attempt <= config.retry.maxAttempts; attempt++) {
      try {
        // Add random delay to prevent rate limiting (on every attempt)
        const delay = this.calculateRandomDelay();
        logger.debug(`Rate limit delay: ${delay}ms`);
        await this.sleep(delay);

        logger.debug(`Fetching page ${page}`, {
          attempt,
          delay: `${delay}ms`,
        });

        // Make the API request
        const response = await this.client.get(config.api.endpoint, {
          params: {
            page,
            per_page: perPage,
            orderby: 'date',
            order: 'desc',
          },
        });

        // Reset retry counter on success
        this.retries = 0;

        logger.debug('API request successful', {
          page,
          statusCode: response.status,
          productCount: response.data.length,
        });

        return {
          success: true,
          data: response.data,
          status: response.status,
          headers: response.headers,
        };
      } catch (error) {
        lastError = error;

        // Log the error
        const errorInfo = {
          attempt,
          maxAttempts: config.retry.maxAttempts,
          errorMessage: error.message,
          errorCode: error.code,
        };

        if (error.response) {
          errorInfo.statusCode = error.response.status;
          errorInfo.statusText = error.response.statusText;
        }

        logger.debug('API request failed', errorInfo);

        // Check if we should retry
        if (attempt < config.retry.maxAttempts) {
          // Don't retry on 4xx errors (client error) except specific cases
          if (error.response && error.response.status >= 400 && error.response.status < 500) {
            if (error.response.status === 429) {
              // Rate limited, retry with longer delay
              const retryDelay = this.calculateExponentialDelay(attempt);
              logger.logRetry(attempt, config.retry.maxAttempts, retryDelay);
              await this.sleep(retryDelay);
            } else if (error.response.status === 400) {
              // Bad request, likely page overflow
              logger.debug('Page not found (400)', { page });
              return {
                success: false,
                status: 400,
                data: [],
                isPageNotFound: true,
              };
            } else {
              // Don't retry other 4xx errors
              break;
            }
          } else {
            // Network errors, timeout, 5xx errors - retry with exponential backoff
            const retryDelay = this.calculateExponentialDelay(attempt);
            logger.logRetry(attempt, config.retry.maxAttempts, retryDelay);
            await this.sleep(retryDelay);
          }
        }
      }
    }

    // All retries exhausted
    return {
      success: false,
      status: lastError?.response?.status || 500,
      data: [],
      error: lastError?.message,
    };
  }

  /**
   * Check if API is accessible
   */
  async healthCheck() {
    try {
      const response = await this.client.get(config.api.endpoint, {
        params: {
          page: 1,
          per_page: 1,
        },
        timeout: 5000,
      });

      return {
        healthy: true,
        status: response.status,
      };
    } catch (error) {
      return {
        healthy: false,
        error: error.message,
        status: error.response?.status || 'unknown',
      };
    }
  }
}

export default new APIService();
