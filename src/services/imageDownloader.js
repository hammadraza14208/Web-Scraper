import axios from 'axios';
import fs from 'fs';
import path from 'path';
import logger from '../logger/logger.js';
import config from '../config/scraper.config.js';

/**
 * Image Downloader Service
 * Handles product image downloads with retry logic and slug-based naming
 */
class ImageDownloader {
  constructor() {
    this.downloadedImages = new Set();
    this.failedImages = new Set();
    this.downloadCount = 0;
    this.skipCount = 0;
  }

  /**
   * Initialize image directory
   */
  async initialize() {
    try {
      const imagePath = config.storage.imagePath;

      if (!fs.existsSync(imagePath)) {
        fs.mkdirSync(imagePath, { recursive: true });
        logger.info(`Created image directory: ${imagePath}`);
      }

      return true;
    } catch (error) {
      logger.error('Failed to initialize image directory', { error: error.message });
      return false;
    }
  }

  /**
   * Clean URL by removing query parameters and fragments
   */
  cleanUrl(url) {
    if (!url) return null;

    try {
      const urlObj = new URL(url);
      // Remove query parameters
      urlObj.search = '';
      urlObj.hash = '';
      return urlObj.toString();
    } catch (error) {
      logger.debug('Invalid URL format', { url });
      return null;
    }
  }

  /**
   * Get file extension from URL
   */
  getFileExtension(url) {
    try {
      const pathname = new URL(url).pathname;
      const ext = path.extname(pathname);
      // Return common image extensions
      if (ext.match(/\.(jpg|jpeg|png|gif|webp|avif)$/i)) {
        return ext.toLowerCase();
      }
      // Default to jpg if no extension found
      return '.jpg';
    } catch (error) {
      return '.jpg';
    }
  }

  /**
   * Generate filename for image
   */
  generateFilename(slug, imageIndex = null) {
    if (!slug) {
      return null;
    }

    // Sanitize slug
    const sanitized = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');

    if (imageIndex === null || imageIndex === 0 || imageIndex === undefined) {
      return `${sanitized}-main`;
    } else {
      return `${sanitized}-gallery-${imageIndex}`;
    }
  }

  /**
   * Download single image with retry logic
   */
  async downloadImage(imageUrl, filename) {
    if (!imageUrl || !filename) {
      return null;
    }

    // Clean URL
    const cleanedUrl = this.cleanUrl(imageUrl);
    if (!cleanedUrl) {
      logger.debug('Skipped invalid image URL', { url: imageUrl });
      this.skipCount++;
      return null;
    }

    // Check if already downloaded
    if (this.downloadedImages.has(cleanedUrl)) {
      return filename;
    }

    const ext = this.getFileExtension(cleanedUrl);
    const filepath = path.join(config.storage.imagePath, `${filename}${ext}`);

    // Check if file already exists locally
    if (fs.existsSync(filepath)) {
      this.downloadedImages.add(cleanedUrl);
      return filename + ext;
    }

    // Retry logic
    let lastError = null;
    for (let attempt = 1; attempt <= config.images.maxRetries; attempt++) {
      try {
        const response = await axios.get(cleanedUrl, {
          responseType: 'arraybuffer',
          timeout: config.images.timeout,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          },
        });

        // Validate response
        if (!response.data || response.data.length === 0) {
          throw new Error('Empty response body');
        }

        // Write image to disk
        fs.writeFileSync(filepath, response.data);

        this.downloadedImages.add(cleanedUrl);
        this.downloadCount++;

        logger.debug(`Downloaded image: ${filename}${ext}`);
        return filename + ext;
      } catch (error) {
        lastError = error;

        logger.debug(`Image download failed (attempt ${attempt}/${config.images.maxRetries})`, {
          filename,
          error: error.message,
        });

        if (attempt < config.images.maxRetries) {
          // Exponential backoff
          const delay = Math.pow(2, attempt - 1) * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    // All retries exhausted
    this.failedImages.add(cleanedUrl);
    this.skipCount++;

    logger.debug(`Failed to download image after ${config.images.maxRetries} attempts`, {
      filename,
      url: cleanedUrl,
      error: lastError?.message,
    });

    return null;
  }

  /**
   * Download all images for a product
   */
  async downloadProductImages(product) {
    if (!config.images.enabled || !product.slug) {
      return [];
    }

    const downloadedImages = [];

    try {
      // Download main image
      if (product.image) {
        const mainFilename = this.generateFilename(product.slug, null);
        const downloaded = await this.downloadImage(product.image, mainFilename);
        if (downloaded) {
          downloadedImages.push({
            type: 'main',
            filename: downloaded,
            url: product.image,
          });
        }
      }

      // Download gallery images
      if (product.gallery_images && Array.isArray(product.gallery_images)) {
        for (let i = 0; i < product.gallery_images.length; i++) {
          const galleryUrl = product.gallery_images[i];
          if (galleryUrl) {
            const galleryFilename = this.generateFilename(product.slug, i + 1);
            const downloaded = await this.downloadImage(galleryUrl, galleryFilename);
            if (downloaded) {
              downloadedImages.push({
                type: 'gallery',
                index: i + 1,
                filename: downloaded,
                url: galleryUrl,
              });
            }
          }
        }
      }

      return downloadedImages;
    } catch (error) {
      logger.debug('Error downloading product images', {
        productId: product.id,
        error: error.message,
      });
      return downloadedImages;
    }
  }

  /**
   * Get download statistics
   */
  getStats() {
    return {
      downloaded: this.downloadCount,
      failed: this.failedImages.size,
      skipped: this.skipCount,
      totalAttempted: this.downloadCount + this.failedImages.size + this.skipCount,
    };
  }

  /**
   * Reset downloader state
   */
  reset() {
    this.downloadedImages.clear();
    this.failedImages.clear();
    this.downloadCount = 0;
    this.skipCount = 0;
  }
}

export default new ImageDownloader();
