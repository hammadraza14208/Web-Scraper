import logger from '../logger/logger.js';

/**
 * Data Parser Utility
 * Extracts and validates data from WooCommerce products
 */
class DataParser {
  /**
   * Extract image URLs from product
   */
  static extractImages(product) {
    const images = {
      main: null,
      gallery: [],
    };

    if (product.images && Array.isArray(product.images)) {
      product.images.forEach((image, index) => {
        const imageUrl = image.src || image.url || null;
        if (imageUrl) {
          if (index === 0) {
            images.main = imageUrl;
          }
          images.gallery.push(imageUrl);
        }
      });
    }

    return images;
  }

  /**
   * Extract categories from product
   */
  static extractCategories(product) {
    const categories = [];

    if (product.categories && Array.isArray(product.categories)) {
      product.categories.forEach((category) => {
        const categoryName = category.name || category;
        if (categoryName) {
          categories.push(categoryName);
        }
      });
    }

    return categories.length > 0 ? categories : null;
  }

  /**
   * Extract variations from product
   */
  static extractVariations(product) {
    const variations = [];

    if (product.variations && Array.isArray(product.variations)) {
      product.variations.forEach((variation) => {
        const variationData = {
          id: variation.id || null,
          attributes: variation.attributes || {},
          price: this.parsePrice(variation.price),
        };
        variations.push(variationData);
      });
    }

    return variations.length > 0 ? variations : null;
  }

  /**
   * Parse price safely
   */
  static parsePrice(price) {
    if (price === null || price === undefined) return null;

    const parsed = parseFloat(price);
    return isNaN(parsed) ? null : parsed;
  }

  /**
   * Extract currency from product
   */
  static extractCurrency(product) {
    return product.currency || product.prices?.currency_code || 'AED';
  }

  /**
   * Check stock availability
   */
  static getStockAvailability(product) {
    if (product.stock === undefined || product.stock === null) {
      return null;
    }

    return {
      in_stock: product.in_stock !== false,
      quantity: parseInt(product.stock, 10) || 0,
    };
  }

  /**
   * Extract product URL
   */
  static extractProductUrl(product) {
    return product.permalink || product.link || null;
  }

  /**
   * Parse and validate single product
   */
  static parseProduct(product) {
    if (!product || typeof product !== 'object') {
      logger.warn('Invalid product object');
      return null;
    }

    try {
      const images = this.extractImages(product);

      const parsedProduct = {
        // Mandatory fields
        id: product.id || null,
        name: product.name || null,
        slug: product.slug || null,
        url: this.extractProductUrl(product),
        price: this.parsePrice(product.price),
        currency: this.extractCurrency(product),
        stock: this.getStockAvailability(product),
        image: images.main,

        // Optional fields
        description: product.description || product.short_description || null,
        gallery_images: images.gallery.length > 0 ? images.gallery : null,
        categories: this.extractCategories(product),
        variations: this.extractVariations(product),
        sku: product.sku || null,

        // Additional useful fields
        rating: product.rating || null,
        review_count: product.review_count || 0,
        on_sale: product.on_sale || false,
        sale_price: product.sale_price ? this.parsePrice(product.sale_price) : null,
        created_at: product.date_created || null,
        updated_at: product.date_modified || null,
      };

      // Remove null primary required fields - mark as invalid
      if (!parsedProduct.id || !parsedProduct.name) {
        logger.warn('Product missing required fields', {
          id: parsedProduct.id,
          name: parsedProduct.name,
        });
        return null;
      }

      return parsedProduct;
    } catch (error) {
      logger.error('Error parsing product', { error: error.message });
      return null;
    }
  }

  /**
   * Parse batch of products
   */
  static parseProductBatch(products) {
    if (!Array.isArray(products)) {
      logger.warn('Invalid products array');
      return [];
    }

    const parsed = [];
    const duplicates = new Set();

    products.forEach((product) => {
      const parsedProduct = this.parseProduct(product);

      if (parsedProduct) {
        // Check for duplicates using ID
        if (!duplicates.has(parsedProduct.id)) {
          parsed.push(parsedProduct);
          duplicates.add(parsedProduct.id);
        }
      }
    });

    return parsed;
  }

  /**
   * Merge products and remove duplicates
   */
  static mergeAndDeduplicate(existingProducts, newProducts) {
    const productMap = new Map();

    // Add existing products
    existingProducts.forEach((product) => {
      productMap.set(product.id, product);
    });

    // Add new products (will overwrite if duplicate)
    newProducts.forEach((product) => {
      productMap.set(product.id, product);
    });

    return Array.from(productMap.values());
  }

  /**
   * Validate product structure
   */
  static isValidProduct(product) {
    return (
      product &&
      typeof product === 'object' &&
      (product.id !== null && product.id !== undefined) &&
      (product.name !== null && product.name !== undefined)
    );
  }
}

export default DataParser;
