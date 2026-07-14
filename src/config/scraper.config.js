import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

/**
 * Application Configuration
 * Production-ready configuration with environment variable support
 */
const config = {
  // Environment
  environment: process.env.NODE_ENV || 'development',
  isDevelopment: (process.env.NODE_ENV || 'development') === 'development',
  isProduction: (process.env.NODE_ENV || 'development') === 'production',

  // API Configuration
  api: {
    baseUrl: process.env.API_BASE_URL || 'https://poshhousefurniture.ae',
    endpoint: process.env.API_ENDPOINT || '/wp-json/wc/store/products',
    get fullUrl() {
      return `${this.baseUrl}${this.endpoint}`;
    },
  },

  // Pagination Settings
  pagination: {
    pageSize: parseInt(process.env.PAGE_SIZE, 10) || 100,
    startPage: 1,
  },

  // Network Configuration
  network: {
    timeout: parseInt(process.env.REQUEST_TIMEOUT, 10) || 15000, // 15 seconds
    maxRetries: parseInt(process.env.MAX_RETRIES, 10) || 3,
    minDelay: parseInt(process.env.MIN_DELAY, 10) || 800, // milliseconds
    maxDelay: parseInt(process.env.MAX_DELAY, 10) || 2000, // milliseconds
    concurrentRequests: parseInt(process.env.CONCURRENT_REQUESTS, 10) || 2,
  },

  // Retry Strategy Configuration
  retry: {
    maxAttempts: parseInt(process.env.MAX_RETRIES, 10) || 3,
    exponentialBase: 2, // 2^n seconds delay
    initialDelay: 1000, // 1 second
  },

  // Anti-blocking Headers
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'DNT': '1',
    'Connection': 'keep-alive',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache',
  },

  // Proxy Configuration
  proxy: {
    enabled: process.env.ENABLE_PROXY === 'true',
    url: process.env.PROXY_URL || null,
    auth: process.env.PROXY_USERNAME
      ? {
          username: process.env.PROXY_USERNAME,
          password: process.env.PROXY_PASSWORD,
        }
      : null,
  },

  // Logging Configuration
  logging: {
    enabled: process.env.ENABLE_LOGGING !== 'false',
    level: process.env.LOG_LEVEL || 'info',
    logTimestamp: true,
  },

  // Data Storage Configuration
  storage: {
    outputDir: process.env.OUTPUT_DIR || './output',
    outputFormat: process.env.OUTPUT_FORMAT || 'json',
    filename: 'products.json',
    imageDir: 'images',
    get fullPath() {
      return path.join(this.outputDir, this.filename);
    },
    get imagePath() {
      return path.join(this.outputDir, this.imageDir);
    },
  },

  // Image Download Configuration
  images: {
    enabled: process.env.ENABLE_IMAGE_DOWNLOAD !== 'false',
    maxRetries: 3,
    timeout: 10000, // 10 seconds per image
    skipBroken: true, // Skip broken image URLs
    removeQueryParams: true, // Remove ?query=params from URLs
  },

  // Worker Configuration
  workers: {
    maxConcurrent: parseInt(process.env.MAX_WORKERS, 10) || 5,
    imageDownloadWorkers: Math.min(parseInt(process.env.MAX_WORKERS, 10) || 5, 5),
  },

  // Validation
  validate() {
    if (!this.api.baseUrl) {
      throw new Error('API_BASE_URL is not configured');
    }

    if (this.network.timeout < 5000) {
      console.warn('⚠️  Timeout is very low, may cause request failures');
    }

    if (this.network.maxRetries < 1) {
      console.warn('⚠️  Max retries should be at least 1');
    }

    // Create output directory if it doesn't exist
    const outputDir = this.storage.outputDir;
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    return true;
  },

  // Get configuration summary
  getSummary() {
    return {
      environment: this.environment,
      apiBaseUrl: this.api.baseUrl,
      timeout: `${this.network.timeout}ms`,
      maxRetries: this.network.maxRetries,
      rateDelay: `${this.network.minDelay}ms - ${this.network.maxDelay}ms`,
      outputPath: this.storage.fullPath,
      proxyEnabled: this.proxy.enabled,
    };
  },
};

// Validate configuration on load
config.validate();

export default config;
