import config from '../config/scraper.config.js';
import logger from '../logger/logger.js';
import apiService from './apiService.js';
import DataParser from '../utils/dataParser.js';
import ErrorHandler from '../utils/errorHandler.js';
import imageDownloader from './imageDownloader.js';
import WorkerPool from './workerPool.js';
import fs from 'fs';
import path from 'path';

/**
 * Scraper Engine
 * Orchestrates the scraping process with streaming architecture
 * Memory-optimized: writes data directly to disk, not stored in arrays
 */
class ScraperEngine {
  constructor() {
    this.processedPages = 0;
    this.currentPage = config.pagination.startPage;
    this.isRunning = false;
    this.startTime = null;
    this.writeStream = null;
    this.downloadedIds = new Set();
    this.workerPool = new WorkerPool(config.workers.imageDownloadWorkers);
    this.stats = {
      totalFetched: 0,
      totalProcessed: 0,
      totalDuplicates: 0,
      failedPages: 0,
      successfulPages: 0,
      totalDownloaded: 0,
    };
  }

  /**
   * Initialize scraper
   */
  async initialize() {
    try {
      logger.logStartup(config.getSummary());

      // Initialize image downloader
      if (config.images.enabled) {
        await imageDownloader.initialize();
        logger.info('Image downloader initialized');
      }

      // Create output directory
      const outputDir = config.storage.outputDir;
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      // Initialize write stream for products
      const outputPath = config.storage.fullPath;
      this.writeStream = fs.createWriteStream(outputPath, { encoding: 'utf-8' });

      // Write JSON array start
      this.writeStream.write('[\n');
      this.isFirstProduct = true;

      // Health check
      const healthCheck = await apiService.healthCheck();
      if (!healthCheck.healthy) {
        throw new Error(`API health check failed: ${healthCheck.error}`);
      }

      logger.success('API health check passed');
      logger.info('Write stream initialized for: ' + outputPath);
      return true;
    } catch (error) {
      logger.error('Initialization failed', {
        error: error.message,
      });
      this.closeStream();
      return false;
    }
  }

  /**
   * Close write stream properly
   */
  closeStream() {
    return new Promise((resolve, reject) => {
      if (!this.writeStream) {
        resolve();
        return;
      }

      try {
        // Write JSON array end
        this.writeStream.write('\n]');

        this.writeStream.end((error) => {
          if (error) {
            logger.error('Error closing write stream', { error: error.message });
            reject(error);
          } else {
            logger.debug('Write stream closed successfully');
            resolve();
          }
        });
      } catch (error) {
        logger.error('Error closing stream', { error: error.message });
        reject(error);
      }
    });
  }

  /**
   * Write product to stream
   * Handles JSON formatting (commas, newlines)
   */
  async writeProductToStream(product) {
    return new Promise((resolve, reject) => {
      try {
        // Add comma before product (not before first one)
        if (!this.isFirstProduct) {
          this.writeStream.write(',\n');
        }

        // Write product JSON
        const productJson = JSON.stringify(product, null, 2);
        this.writeStream.write('  ' + productJson.replace(/\n/g, '\n  '));

        this.isFirstProduct = false;
        resolve();
      } catch (error) {
        logger.error('Error writing product to stream', { error: error.message });
        reject(error);
      }
    });
  }

  /**
   * Queue image downloads for product
   */
  async queueImageDownloads(product) {
    if (!config.images.enabled || !product.slug) {
      return;
    }

    // Create a task for downloading this product's images
    try {
      await this.workerPool.addTask(async () => {
        const downloadedImages = await imageDownloader.downloadProductImages(product);

        if (downloadedImages.length > 0) {
          this.stats.totalDownloaded += downloadedImages.length;
          logger.debug(`Downloaded ${downloadedImages.length} images for: ${product.name}`);
        }

        return downloadedImages;
      }, `Image download: ${product.name}`);
    } catch (error) {
      logger.debug('Failed to queue image download', {
        productId: product.id,
        error: error.message,
      });
    }
  }

  /**
   * Scrape all products with pagination and streaming
   */
  async scrapeAll() {
    if (this.isRunning) {
      logger.warn('Scraper already running');
      return false;
    }

    this.isRunning = true;
    this.startTime = Date.now();

    try {
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize scraper');
      }

      // Start pagination loop
      await this.paginationLoop();

      // Wait for all image downloads to complete
      if (config.images.enabled) {
        logger.info('Waiting for image downloads to complete...');
        await this.workerPool.waitAll();
      }

      // Close stream and finalize output
      await this.closeStream();

      // Log final results
      await this.logFinalStats();

      return true;
    } catch (error) {
      logger.error('Fatal error during scraping', { error: error.message });

      try {
        await this.closeStream();
      } catch (closeError) {
        logger.error('Error closing stream after failure', { error: closeError.message });
      }

      return false;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Main pagination loop with streaming
   */
  async paginationLoop() {
    let consecutiveFailures = 0;
    const maxConsecutiveFailures = 3;

    while (true) {
      // Check memory usage
      if (!ErrorHandler.checkMemoryUsage()) {
        logger.warn('Memory limit reached, stopping scraper');
        break;
      }

      try {
        const pageStartTime = Date.now();

        logger.info(`Fetching page ${this.currentPage}...`);

        // Fetch products for current page
        const response = await apiService.fetchProducts(
          this.currentPage,
          config.pagination.pageSize
        );

        // Check for errors
        const errorCheck = ErrorHandler.handleAPIError(response);
        if (errorCheck.shouldStop || response.isPageNotFound) {
          logger.info('End of pagination reached', {
            page: this.currentPage,
            totalPages: this.currentPage - 1,
          });
          break;
        }

        // Validate response
        const validation = ErrorHandler.validateAPIResponse(response.data);
        if (!validation.valid) {
          logger.error('Invalid API response', { error: validation.error });
          consecutiveFailures++;

          if (consecutiveFailures >= maxConsecutiveFailures) {
            logger.error(`${maxConsecutiveFailures} consecutive failures, stopping`);
            break;
          }

          this.currentPage++;
          continue;
        }

        // Process empty response (end of pagination)
        if (response.data.length === 0) {
          logger.info('Empty response received - pagination complete');
          break;
        }

        // Parse and process products
        const parsedProducts = DataParser.parseProductBatch(response.data);

        if (parsedProducts.length === 0) {
          logger.warn(`Page ${this.currentPage} has no valid products`);
          this.stats.failedPages++;
        } else {
          let newProducts = 0;
          let duplicates = 0;

          // Process each product
          for (const product of parsedProducts) {
            // Check for duplicates
            if (this.downloadedIds.has(product.id)) {
              duplicates++;
              continue;
            }

            // Mark as processed
            this.downloadedIds.add(product.id);
            newProducts++;

            try {
              // Write to stream (async)
              await this.writeProductToStream(product);

              // Queue image downloads (non-blocking, concurrent)
              if (config.images.enabled) {
                await this.queueImageDownloads(product);
              }
            } catch (writeError) {
              logger.error('Error writing product', {
                productId: product.id,
                error: writeError.message,
              });
            }
          }

          this.stats.totalFetched += response.data.length;
          this.stats.totalProcessed += parsedProducts.length;
          this.stats.totalDuplicates += duplicates;
          this.stats.successfulPages++;

          const pageTime = Date.now() - pageStartTime;
          logger.logProgress(this.currentPage, newProducts, this.stats.totalProcessed, pageTime);
        }

        // Reset consecutive failures counter
        consecutiveFailures = 0;
        this.processedPages++;
        this.currentPage++;
      } catch (error) {
        logger.error('Error in pagination loop', {
          page: this.currentPage,
          error: error.message,
        });

        consecutiveFailures++;
        if (consecutiveFailures >= maxConsecutiveFailures) {
          logger.error('Max consecutive failures reached, stopping');
          break;
        }

        this.currentPage++;
      }

      // Small delay to prevent overwhelming the API
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    logger.success('Pagination loop completed', {
      pagesProcessed: this.processedPages,
      totalProducts: this.stats.totalProcessed,
    });
  }

  /**
   * Log final statistics
   */
  async logFinalStats() {
    try {
      const totalTime = Date.now() - this.startTime;

      logger.logCompletion(this.stats.totalProcessed, totalTime, config.storage.fullPath);

      // Log detailed stats
      logger.info('Scraping statistics', {
        totalFetched: this.stats.totalFetched,
        totalProcessed: this.stats.totalProcessed,
        totalDuplicates: this.stats.totalDuplicates,
        successfulPages: this.stats.successfulPages,
        failedPages: this.stats.failedPages,
        imagesDownloaded: this.stats.totalDownloaded,
        timeElapsed: `${(totalTime / 1000).toFixed(2)}s`,
        avgTimePerProduct: this.stats.totalProcessed > 0 
          ? `${(totalTime / this.stats.totalProcessed).toFixed(0)}ms`
          : 'N/A',
      });

      return true;
    } catch (error) {
      logger.error('Failed to log statistics', { error: error.message });
      return false;
    }
  }

  /**
   * Get scraper statistics
   */
  getStats() {
    return {
      ...this.stats,
      currentPage: this.currentPage,
      totalProductsWritten: this.stats.totalProcessed,
      isRunning: this.isRunning,
      elapsedTime: this.startTime ? Date.now() - this.startTime : 0,
      workerStatus: this.workerPool.getStatus(),
    };
  }

}

export default new ScraperEngine();
