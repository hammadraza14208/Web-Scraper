# Usage Examples & Advanced Scenarios

Real-world examples and advanced use cases for the WooCommerce Scraper.

## Table of Contents

1. [Basic Usage Examples](#basic-usage-examples)
2. [Advanced Scenarios](#advanced-scenarios)
3. [Data Processing Examples](#data-processing-examples)
4. [Integration Examples](#integration-examples)
5. [Performance Tuning](#performance-tuning)
6. [Troubleshooting Examples](#troubleshooting-examples)

## Basic Usage Examples

### Example 1: Simple One-Off Scrape

**Goal:** Quickly scrape a WooCommerce store and save products to JSON

```bash
# Setup
npm install
cp .env.example .env

# Edit .env with target store
API_BASE_URL=https://your-woocommerce-store.com
LOG_LEVEL=info

# Run
npm start

# Results
cat output/products.json | jq '.[0:3]'  # View first 3 products
```

**Output:**
```json
[
  {
    "id": 1,
    "name": "Product 1",
    "price": 99.99,
    "currency": "AED",
    "url": "https://...",
    "image": "https://...",
    ...
  },
  ...
]
```

### Example 2: Scrape with Debug Logging

**Goal:** Troubleshoot scraping issues with detailed logging

```bash
# Enable debug mode
LOG_LEVEL=debug npm start

# Output shows:
# [DEBUG] Fetching page 1
# [DEBUG] API request successful
# [DEBUG] Parsing 100 products
# [PROGRESS] Page 1 | Fetched 100 products | Total 100
```

### Example 3: Scrape with Custom Settings

**Goal:** Tune scraper for slow or reactive servers

```bash
# Slower, safer scraping
MIN_DELAY=3000 \
MAX_DELAY=5000 \
REQUEST_TIMEOUT=20000 \
MAX_RETRIES=5 \
npm start

# Or with page size reduction
PAGE_SIZE=50 npm start

# Or increase concurrency (use with caution)
CONCURRENT_REQUESTS=3 npm start
```

### Example 4: Scheduled Daily Scraping

**Goal:** Scrape every day at 2 AM

```bash
# Setup PM2
npm install -g pm2

# Create ecosystem config
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'woocommerce-scraper',
    script: './src/index.js',
    cron_restart: '0 2 * * *',  // Daily at 2 AM
    max_memory_restart: '1G',
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss ZZ'
  }]
}
EOF

# Start
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## Advanced Scenarios

### Scenario 1: Multi-Store Scraping

**Goal:** Scrape multiple WooCommerce stores in sequence

```bash
#!/bin/bash
# File: scrape_multiple_stores.sh

STORES=(
  "store1.com"
  "store2.com"
  "store3.com"
)

for store in "${STORES[@]}"; do
  echo "Scraping $store..."
  
  API_BASE_URL="https://$store" npm start
  
  # Backup results
  mv output/products.json "output/products_$store.json"
  
  # Wait before next store (be respectful)
  sleep 300
done

echo "All stores scraped!"
```

**Usage:**
```bash
chmod +x scrape_multiple_stores.sh
./scrape_multiple_stores.sh
```

### Scenario 2: Incremental Scraping with Deduplication

**Goal:** Scrape periodically and merge with existing data

```bash
#!/bin/bash
# File: scrape_incremental.sh

BACKUP_DIR="backups"
mkdir -p "$BACKUP_DIR"

# Backup existing data
if [ -f "output/products.json" ]; then
  cp "output/products.json" "$BACKUP_DIR/products_$(date +%Y%m%d_%H%M%S).json"
fi

# Scrape fresh data
npm start

# Count products
TOTAL=$(jq 'length' output/products.json)
echo "Total products: $TOTAL"

# Find duplicates
jq 'group_by(.id) | .[] | select(length > 1) | .[0].name' output/products.json
```

**Usage:**
```bash
chmod +x scrape_incremental.sh
./scrape_incremental.sh
```

### Scenario 3: Conditional Scraping Based on Changes

**Goal:** Check if store has new products before scraping

```bash
#!/bin/bash
# File: smart_scrape.sh

API_URL="https://your-store.com/wp-json/wc/store/products"

# Get current product count
CURRENT_COUNT=$(curl -s "$API_URL?page=1&per_page=1" | jq 'length')

# Read last known count
if [ -f ".last_count" ]; then
  LAST_COUNT=$(cat .last_count)
else
  LAST_COUNT=0
fi

echo "Last count: $LAST_COUNT, Current count: $CURRENT_COUNT"

# Only scrape if count changed
if [ "$CURRENT_COUNT" -gt "$LAST_COUNT" ]; then
  echo "New products detected! Scraping..."
  npm start
  echo "$CURRENT_COUNT" > .last_count
else
  echo "No new products detected. Skipping scrape."
fi
```

### Scenario 4: Scraping with Proxy Rotation

**Goal:** Use multiple proxies to avoid blocking

```bash
# File: .env.proxy
ENABLE_PROXY=true

# Store multiple proxies
PROXIES=(
  "http://proxy1.com:8080"
  "http://proxy2.com:8080"
  "http://proxy3.com:8080"
)

# Script to rotate
#!/bin/bash
for PROXY in "${PROXIES[@]}"; do
  echo "Using proxy: $PROXY"
  PROXY_URL="$PROXY" npm start
  sleep 600  # Wait 10 minutes between proxies
done
```

### Scenario 5: Filtering Specific Product Categories

**Goal:** Extract only products from specific categories

```bash
#!/bin/bash
# File: filter_categories.sh

CATEGORIES=("Electronics" "Furniture" "Home Decor")

# Create filtered output
jq '
  [
    .[] | 
    select(
      .categories != null and 
      (.categories[] | IN("Electronics", "Furniture", "Home Decor"))
    )
  ]
' output/products.json > output/filtered_products.json

echo "Filtered $(jq 'length' output/filtered_products.json) products"
```

## Data Processing Examples

### Example 1: Export to CSV

```bash
#!/bin/bash
# File: export_to_csv.sh

node << 'NODEJS_EOF'
const fs = require('fs');
const products = JSON.parse(fs.readFileSync('output/products.json', 'utf8'));

// Define CSV headers
const headers = ['ID', 'Name', 'Price', 'Currency', 'Stock', 'URL'];

// Create CSV rows
const rows = [headers.join(',')];

products.forEach(product => {
  const stock = product.stock ? product.stock.quantity : 'N/A';
  const row = [
    product.id,
    `"${product.name}"`,
    product.price || 0,
    product.currency,
    stock,
    `"${product.url}"`
  ];
  rows.push(row.join(','));
});

// Write CSV file
fs.writeFileSync('output/products.csv', rows.join('\n'));
console.log(`Exported ${products.length} products to CSV`);
NODEJS_EOF
```

### Example 2: Find Products on Sale

```bash
#!/bin/bash
jq '
  [
    .[] | 
    select(.on_sale == true) | 
    {
      id: .id,
      name: .name,
      original_price: .price,
      sale_price: .sale_price,
      discount_percent: (((.price - .sale_price) / .price) * 100 | floor)
    }
  ] | 
  sort_by(.discount_percent) | 
  reverse
' output/products.json > output/sale_products.json

echo "Found $(jq 'length' output/sale_products.json) products on sale"
```

### Example 3: Generate Price Statistics

```bash
node << 'NODEJS_EOF'
const fs = require('fs');
const products = JSON.parse(fs.readFileSync('output/products.json', 'utf8'));

const prices = products.map(p => p.price).filter(p => p !== null);
const sorted = prices.sort((a, b) => a - b);

const stats = {
  total_products: products.length,
  products_with_price: prices.length,
  min_price: sorted[0],
  max_price: sorted[sorted.length - 1],
  avg_price: (prices.reduce((a, b) => a + b) / prices.length).toFixed(2),
  median_price: sorted[Math.floor(sorted.length / 2)],
  currency: products[0].currency
};

console.table(stats);
fs.writeFileSync('output/price_stats.json', JSON.stringify(stats, null, 2));
NODEJS_EOF
```

### Example 4: Find Low Stock Products

```bash
jq '
  [
    .[] | 
    select(.stock != null and .stock.quantity < 10) | 
    {
      id: .id,
      name: .name,
      quantity: .stock.quantity,
      status: (
        if .stock.quantity == 0 then "Out of Stock"
        elif .stock.quantity < 3 then "Critical"
        else "Low"
        end
      )
    }
  ] | 
  sort_by(.quantity)
' output/products.json > output/low_stock.json

echo "Low stock products: $(jq 'length' output/low_stock.json)"
```

### Example 5: Generate Inventory Report

```bash
node << 'NODEJS_EOF'
const fs = require('fs');
const products = JSON.parse(fs.readFileSync('output/products.json', 'utf8'));

const report = {
  total_products: products.length,
  in_stock: products.filter(p => p.stock?.in_stock).length,
  out_of_stock: products.filter(p => !p.stock?.in_stock).length,
  total_quantity: products.reduce((sum, p) => sum + (p.stock?.quantity || 0), 0),
  products_with_images: products.filter(p => p.image).length,
  products_with_description: products.filter(p => p.description).length,
  average_rating: (
    products.reduce((sum, p) => sum + (p.rating || 0), 0) / products.length
  ).toFixed(2),
  on_sale_products: products.filter(p => p.on_sale).length
};

console.table(report);
fs.writeFileSync('output/inventory_report.json', JSON.stringify(report, null, 2));
NODEJS_EOF
```

## Integration Examples

### Example 1: MongoDB Integration

```javascript
// File: src/storage/mongoStorage.js
import { MongoClient } from 'mongodb';

class MongoStorage {
  constructor(connectionString) {
    this.client = new MongoClient(connectionString);
  }

  async connect() {
    await this.client.connect();
    this.db = this.client.db('woocommerce');
  }

  async saveProducts(products) {
    const collection = this.db.collection('products');
    
    // Clear old data or create unique index
    await collection.deleteMany({});
    
    // Insert all products
    const result = await collection.insertMany(products);
    
    console.log(`Inserted ${result.insertedCount} products`);
  }

  async getProduct(id) {
    const collection = this.db.collection('products');
    return await collection.findOne({ id });
  }

  async close() {
    await this.client.close();
  }
}

export default MongoStorage;
```

**Usage:**
```javascript
// In scraperEngine.js
import MongoStorage from './storage/mongoStorage.js';

const storage = new MongoStorage('mongodb://localhost:27017');
await storage.connect();
await storage.saveProducts(this.products);
```

### Example 2: PostgreSQL Integration

```javascript
// File: src/storage/postgresStorage.js
import pg from 'pg';

class PostgresStorage {
  constructor(connectionString) {
    this.pool = new pg.Pool({ connectionString });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id BIGINT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        price DECIMAL(10, 2),
        currency VARCHAR(10),
        url TEXT,
        image TEXT,
        in_stock BOOLEAN,
        quantity INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  async saveProducts(products) {
    for (const product of products) {
      await this.pool.query(
        'INSERT INTO products (id, name, price, currency, url, image, in_stock, quantity) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO UPDATE SET name = $2',
        [
          product.id,
          product.name,
          product.price,
          product.currency,
          product.url,
          product.image,
          product.stock?.in_stock,
          product.stock?.quantity
        ]
      );
    }
  }

  async close() {
    await this.pool.end();
  }
}

export default PostgresStorage;
```

### Example 3: Webhook Integration

```javascript
// File: src/services/webhookService.js
import axios from 'axios';

class WebhookService {
  constructor(webhook_url) {
    this.webhookUrl = webhook_url;
  }

  async notifyCompletion(stats) {
    try {
      await axios.post(this.webhookUrl, {
        event: 'scrape_completed',
        timestamp: new Date().toISOString(),
        stats: {
          total_products: stats.totalProducts,
          time_elapsed: stats.timeElapsed,
          products_fetched: stats.totalFetched,
          duplicates_removed: stats.totalDuplicates
        }
      });
      console.log('Webhook notification sent');
    } catch (error) {
      console.error('Failed to send webhook', error.message);
    }
  }

  async notifyError(error, context) {
    try {
      await axios.post(this.webhookUrl, {
        event: 'scrape_failed',
        timestamp: new Date().toISOString(),
        error: error.message,
        context
      });
    } catch (e) {
      console.error('Failed to send error webhook', e.message);
    }
  }
}

export default WebhookService;
```

## Performance Tuning

### Scenario: Large E-Commerce Store (500K+ Products)

**Configuration:**
```env
NODE_ENV=production

# API Settings
PAGE_SIZE=100
MAX_RETRIES=3

# Network Settings
REQUEST_TIMEOUT=20000
MIN_DELAY=1000
MAX_DELAY=3000
CONCURRENT_REQUESTS=2

# Resource Settings
OUTPUT_DIR=/large_dataset/output
LOG_LEVEL=warn

# Memory
NODE_OPTIONS="--max-old-space-size=4096"
```

**Execution:**
```bash
NODE_OPTIONS="--max-old-space-size=4096" npm start

# Process monitoring
watch 'ps aux | grep node'

# Expected time: 5-10 hours for 500K products
```

### Scenario: Small Store Quick Sync (100-1000 Products)

**Configuration:**
```env
PAGE_SIZE=100
MIN_DELAY=500
MAX_DELAY=1000
REQUEST_TIMEOUT=10000
MAX_RETRIES=2
LOG_LEVEL=info
```

**Execution:**
```bash
npm start  # Should complete in <5 minutes
```

### Scenario: Unreliable/Slow Network

**Configuration:**
```env
MIN_DELAY=3000
MAX_DELAY=5000
REQUEST_TIMEOUT=30000
MAX_RETRIES=5
PAGE_SIZE=50
LOG_LEVEL=debug
ENABLE_PROXY=true
```

**Execution:**
```bash
PROXY_URL=http://proxy.company.com:8080 npm start
```

## Troubleshooting Examples

### Debug: Why is scraping so slow?

```bash
# Step 1: Enable debug logging
LOG_LEVEL=debug npm start 2>&1 | tee debug.log

# Step 2: Analyze timing
grep "Time:" debug.log | awk '{print $NF}' | stats  # Check per-page time

# Step 3: Check network
ping poshhousefurniture.ae
curl -w "@curl-format.txt" -o /dev/null -s https://poshhousefurniture.ae/wp-json/wc/store/products

# Step 4: Monitor system
while true; do
  echo "=== CPU ==="
  top -bn1 | grep "node"
  echo "=== Memory ==="
  ps aux | grep node | grep -v grep | awk '{print $6" KB"}'
  sleep 2
done
```

### Debug: Why am I getting rate limited?

```bash
# Check response headers
curl -i https://your-store.com/wp-json/wc/store/products | grep "X-RateLimit\|Retry-After"

# Increase delays
MIN_DELAY=5000 MAX_DELAY=10000 npm start

# Use proxy if available
ENABLE_PROXY=true PROXY_URL=<proxy> npm start

# Reduce page size
PAGE_SIZE=50 npm start
```

### Debug: Data parsing issues

```bash
# Run with debug
LOG_LEVEL=debug npm start

# Check raw API response
curl "https://your-store.com/wp-json/wc/store/products?page=1&per_page=5" | jq '.' | head -100

# Validate JSON
jq . output/products.json > /dev/null

# Find invalid products
jq '.[] | select(.id == null)' output/products.json
```

---

**Version:** 1.0.0  
**Last Updated:** March 2, 2026  
**Status:** Production Ready ✅
