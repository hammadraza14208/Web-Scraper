# WooCommerce REST API Scraper - Enterprise Edition

A production-ready, enterprise-grade backend for scraping WooCommerce products using the official REST API. Built with Node.js, optimized for large datasets, and protected against blocking with intelligent rate limiting and retry mechanisms.

## 🌟 Features

✅ **Official REST API Integration** - No HTML scraping, uses WooCommerce Store REST API exclusively
✅ **Anti-Blocking Protection** - Realistic headers, rate limiting, exponential backoff retry strategy
✅ **Enterprise Logging** - Structured console logging with progress tracking
✅ **Pagination Support** - Automatic pagination with 100 products per page
✅ **Error Resilience** - Graceful error handling with automatic recovery
✅ **Memory Optimized** - Efficient duplicate filtering using Set data structure
✅ **Data Validation** - Comprehensive data parsing with null safety
✅ **Configurable** - Environment-based configuration for easy deployment
✅ **Extensible** - Ready for MongoDB, PostgreSQL, Redis integration
✅ **Production Ready** - Clean modular architecture, comprehensive error handling

## 📋 System Requirements

- **Node.js**: 18.0.0 or higher
- **npm**: 9.0.0 or higher
- **Memory**: 512MB minimum (for large datasets: 2GB+)
- **Disk**: 100MB for dependencies and output

## 🚀 Quick Start

### 1. Installation

```bash
# Clone or navigate to the project directory
cd nodejs2

# Install dependencies
npm install
```

### 2. Configuration

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
NODE_ENV=production
API_BASE_URL=https://poshhousefurniture.ae
API_ENDPOINT=/wp-json/wc/store/products
PAGE_SIZE=100
MAX_RETRIES=3
REQUEST_TIMEOUT=15000
MIN_DELAY=800
MAX_DELAY=2000
ENABLE_LOGGING=true
LOG_LEVEL=info
CONCURRENT_REQUESTS=2
OUTPUT_DIR=./output
```

### 3. Run the Scraper

```bash
# Start scraping
npm start

# Or run directly
node src/index.js

# Run with custom environment
API_BASE_URL=https://your-store.com node src/index.js
```

### 4. View Results

Output will be saved to `./output/products.json`

```bash
# Check output
cat output/products.json

# Get product count
cat output/products.json | grep -o '"id"' | wc -l
```

## 📖 Usage Guide

### Basic Commands

```bash
# Run scraper with default config
npm start

# Health check the API
node src/index.js health

# Show configuration
node src/index.js config

# Show help
node src/index.js help
```

### Advanced Usage

```bash
# Development mode with watch
npm run dev

# Custom timeout (20 seconds)
REQUEST_TIMEOUT=20000 npm start

# Slower rate limiting (safer)
MIN_DELAY=2000 MAX_DELAY=5000 npm start

# Fast mode (for trusted server)
MIN_DELAY=500 MAX_DELAY=1000 npm start

# Debug logging
LOG_LEVEL=debug npm start

# Batch processing with custom page size
PAGE_SIZE=50 npm start
```

## 🏗 Architecture

### Project Structure

```
src/
├── config/
│   └── scraper.config.js          # Configuration management
├── services/
│   ├── apiService.js              # API calls with retry logic
│   └── scraperEngine.js           # Main scraping orchestration
├── utils/
│   ├── dataParser.js              # Data extraction and validation
│   └── errorHandler.js            # Error handling and recovery
├── logger/
│   └── logger.js                  # Structured logging
└── index.js                       # CLI entry point

output/
└── products.json                  # Output file

.env.example                       # Environment template
.gitignore                         # Git ignore rules
package.json                       # Dependencies
README.md                          # This file
```

### Component Overview

#### 1. **Config Layer** (`config/scraper.config.js`)
- Centralized configuration management
- Environment variable support
- Default values with safety checks
- Automatic directory creation

#### 2. **API Service** (`services/apiService.js`)
- HTTP client with axios
- Automatic retry mechanism (up to 3 times)
- Exponential backoff delay: 1s → 2s → 4s
- Random rate limiting: 800-2000ms delays
- Realistic browser headers
- Timeout protection (15 seconds default)

#### 3. **Scraper Engine** (`services/scraperEngine.js`)
- Pagination traversal with infinite loop until empty
- Duplicate product filtering (using Set)
- Memory optimization
- Progress logging
- Statistics tracking
- Graceful shutdown

#### 4. **Data Parser** (`utils/dataParser.js`)
- Product field extraction
- Price parsing with float validation
- Image URL handling
- Category list extraction
- Stock availability checking
- Null-safe data handling

#### 5. **Logger** (`logger/logger.js`)
- Structured logging with timestamps
- Color-coded output
- Progress tracking
- Error classification

## 📊 Data Output Format

Each product in `output/products.json` contains:

### Mandatory Fields
```json
{
  "id": 1234,
  "name": "Product Name",
  "slug": "product-slug",
  "url": "https://example.com/product/slug",
  "price": 99.99,
  "currency": "AED",
  "stock": {
    "in_stock": true,
    "quantity": 45
  },
  "image": "https://example.com/image.jpg"
}
```

### Optional Fields (If Available)
```json
{
  "description": "Product description...",
  "gallery_images": ["url1", "url2", "url3"],
  "categories": ["Category 1", "Category 2"],
  "variations": [
    {
      "id": 100,
      "attributes": { "color": "red" },
      "price": 99.99
    }
  ],
  "sku": "SKU-123",
  "rating": 4.5,
  "review_count": 25,
  "on_sale": true,
  "sale_price": 79.99,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-15T12:30:00Z"
}
```

## ⚙️ Configuration Options

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Execution environment |
| `API_BASE_URL` | `https://poshhousefurniture.ae` | Target store URL |
| `API_ENDPOINT` | `/wp-json/wc/store/products` | REST API path |
| `PAGE_SIZE` | `100` | Products per page (max) |
| `MAX_RETRIES` | `3` | Retry attempts |
| `REQUEST_TIMEOUT` | `15000` | Timeout in ms |
| `MIN_DELAY` | `800` | Min delay in ms |
| `MAX_DELAY` | `2000` | Max delay in ms |
| `ENABLE_LOGGING` | `true` | Enable console logs |
| `LOG_LEVEL` | `info` | Log level: debug, info, warn, error |
| `CONCURRENT_REQUESTS` | `2` | Max concurrent requests |
| `OUTPUT_DIR` | `./output` | Output directory |
| `ENABLE_PROXY` | `false` | Use proxy server |

## 🔄 Retry & Recovery Strategy

### Exponential Backoff
```
Retry 1: Wait 1 second, then retry
Retry 2: Wait 2 seconds, then retry
Retry 3: Wait 4 seconds, then retry
Success: Reset counter, continue
```

### Rate Limiting
```
Random delay between: 800ms - 2000ms
Between each successful request
Prevents IP blocking and rate limiting
```

### Graceful Failure
```
Empty page response     → Stop pagination
HTTP 400 (page limit)   → Stop pagination
HTTP 5xx (server error) → Retry up to 3 times
Network timeout         → Retry up to 3 times
API unreachable         → Graceful exit with saved data
```

## 🚨 Error Handling

The system handles these error scenarios:

| Error Type | Behavior |
|-----------|----------|
| Connection Refused | Retry with backoff |
| DNS Failure | Retry with backoff |
| Request Timeout | Retry with backoff |
| HTTP 5xx | Retry with backoff |
| HTTP 429 (Rate Limited) | Retry with exponential backoff |
| HTTP 400 (Invalid Request) | Skip page, stop pagination |
| HTTP 404 (Not Found) | Skip, continue next page |
| Memory Full (>90%) | Stop scraping gracefully |
| Invalid JSON | Log and skip product |
| Missing Required Fields | Mark as invalid, skip |

### Failure Recovery

When a fatal error occurs:
1. Current products are saved to `output/products.json`
2. Error details are logged
3. Application exits gracefully with error code

## 📊 Performance Metrics

### Expected Performance

- **Small Store**: 10,000 products in ~5-10 minutes
- **Medium Store**: 50,000 products in ~30-50 minutes
- **Large Store**: 100,000+ products in ~2-3 hours

### Optimization Tips

**For Speed (Trusted Server)**
```bash
MIN_DELAY=500 MAX_DELAY=1000 PAGE_SIZE=100 npm start
```

**For Safety (Unknown Server)**
```bash
MIN_DELAY=2000 MAX_DELAY=5000 PAGE_SIZE=50 npm start
```

**For Large Datasets**
```bash
REQUEST_TIMEOUT=20000 NODE_OPTIONS="--max-old-space-size=2048" npm start
```

### Memory Usage
- ~1KB per product in memory
- 10,000 products ≈ 10MB RAM
- 100,000 products ≈ 100MB RAM

### Network Usage
- ~5-10KB per request
- Per 1000 products ≈ 100-150 requests ≈ 1MB network

## 🛡️ Anti-Blocking Features

### 1. Realistic Headers
- Chrome 120.0 User-Agent
- Standard Accept headers
- Language preferences
- Cache control headers
- All headers validated for legitimacy

### 2. Rate Limiting
- Random delay: 800-2000ms (customizable)
- Respects server response times
- Exponential backoff on retries

### 3. Timeout Protection
- 15-second timeout per request
- Prevents hanging requests
- Automatic retry on timeout

### 4. Proxy Support (Optional)
```bash
# Enable proxy in .env
ENABLE_PROXY=true
PROXY_URL=http://proxy.example.com:8080
PROXY_USERNAME=username
PROXY_PASSWORD=password
```

## 🔐 Security Considerations

✅ **What This Scraper Does Right:**
- Uses official REST API (no HTML scraping)
- Respects server resources
- Proper error handling
- No hardcoded credentials
- Optional proxy support
- Realistic request patterns

⚠️ **Things to Consider:**
- Check website's Terms of Service
- Verify API rate limits
- Respect `robots.txt`
- Don't overload the server
- Use appropriate delays
- Monitor IP reputation
- Obtain permission if needed

## 📦 Dependencies

```json
{
  "axios": "^1.6.0",        // HTTP client
  "dotenv": "^16.3.1",      // Environment variables
  "chalk": "^5.3.0"         // Terminal colors (optional)
}
```

All dependencies are standard, well-maintained JavaScript packages suitable for production.

## 🧪 Testing the Scraper

### Health Check
```bash
node src/index.js health
```

Expected output:
```
API health check passed
```

### Test with Single Page
```bash
PAGE_SIZE=10 ENABLE_LOGGING=true node src/index.js
```

### Check Configuration
```bash
node src/index.js config
```

### View Sample Output
```bash
# After scraping completes
head -50 output/products.json
```

## 🐛 Troubleshooting

### Issue: "Cannot connect to the server"
**Solution:**
```bash
node src/index.js health           # Verify API is accessible
curl -I https://your-api-url       # Check manually
```

### Issue: Slow scraping
**Solution:**
```bash
MIN_DELAY=500 MAX_DELAY=1000 npm start  # Reduce delays
REQUEST_TIMEOUT=20000 npm start         # Increase timeout
```

### Issue: High memory usage
**Solution:**
```bash
# For Node.js version 16+
NODE_OPTIONS="--max-old-space-size=2048" npm start

# Monitor memory
while true; do ps aux | grep node; sleep 2; done
```

### Issue: IP blocked / Rate limited
**Solution:**
```bash
MIN_DELAY=3000 MAX_DELAY=5000 npm start  # Add longer delays
ENABLE_PROXY=true npm start              # Use proxy if available
```

### Issue: "Invalid JSON response"
**Likely Causes:**
- API returning HTML error page
- Network proxy injecting content
- API version mismatch

**Solution:**
```bash
LOG_LEVEL=debug npm start  # Enable debug logging
curl https://api-url       # Test API manually
```

## 📈 Monitoring & Logging

### Real-time Statistics
During scraping, watch:
```bash
tail -f output/products.json | head -c 500
```

### Log Levels
```bash
LOG_LEVEL=debug npm start   # All messages (verbose)
LOG_LEVEL=info npm start    # Standard (default)
LOG_LEVEL=warn npm start    # Warnings only
LOG_LEVEL=error npm start   # Errors only
```

### Example Log Output
```
[2024-03-02T10:30:45.123Z] [INFO] Page 1 | Fetched 100 products | Total 100 | Time: 1.50s
[2024-03-02T10:30:47.456Z] [SUCCESS] Page 2 | Fetched 100 products | Total 200 | Time: 1.45s
[2024-03-02T10:30:49.789Z] [WARN] Retry 1/3 | Waiting 1.00s
[2024-03-02T10:30:50.900Z] [SUCCESS] Page 3 | Fetched 98 products | Total 298 | Time: 2.80s
```

## 🔄 Advanced Usage

### Batch Processing
```bash
#!/bin/bash
# Scrape multiple stores
for url in "store1.com" "store2.com" "store3.com"; do
  echo "Scraping $url..."
  API_BASE_URL="https://$url" npm start
  mv output/products.json "output/products_$url.json"
done
```

### Scheduled Scraping
```bash
# Using cron (crontab -e)
0 2 * * * cd /path/to/nodejs2 && npm start >> logs/scraper.log 2>&1
```

### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm ci --only=production
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t woocommerce-scraper .
docker run -e API_BASE_URL=https://your-store.com woocommerce-scraper
```

## 📝 Output Analysis

### Get Product Count
```bash
cat output/products.json | grep -o '"id"' | wc -l
```

### Get Unique Categories
```bash
cat output/products.json | grep -o '"[^"]*"' | sort | uniq | grep -i categor
```

### Get Average Price
```bash
jq '[.[].price] | add / length' output/products.json
```

### Find On-Sale Products
```bash
jq '[.[] | select(.on_sale == true)]' output/products.json > on_sale_products.json
```

### Export to CSV
```bash
# Node script to convert JSON to CSV
node -e "
const fs = require('fs');
const data = JSON.parse(fs.readFileSync('output/products.json'));
// Custom CSV export logic here
"
```

## 🤝 Contributing

To extend this scraper:

1. Add new services in `src/services/`
2. Add utilities in `src/utils/`
3. Update configuration in `src/config/`
4. Maintain backward compatibility

Example: Adding MongoDB storage
```javascript
// src/storage/mongoStorage.js
class MongoStorage {
  async save(products) {
    // MongoDB save logic
  }
}
```

## 📜 License

MIT License - Use freely in commercial and personal projects

## 🆘 Support & Documentation

For detailed API documentation, visit:
- WooCommerce REST API: https://developer.woocommerce.com/docs/plugins/woocommerce/woocommerce-rest-api/
- Store API: https://developer.woocommerce.com/docs/plugins/woocommerce/woocommerce-rest-api/rest-api-store-endpoints/

## ⚡ Quick Reference

```bash
# Installation
npm install

# Run
npm start

# Development
npm run dev

# Health check
node src/index.js health

# Show config
node src/index.js config

# Custom settings
API_BASE_URL=https://your-store.com MAX_RETRIES=5 npm start

# Check output
cat output/products.json | jq '.[0]'
```

---

**Last Updated**: March 2, 2026
**Version**: 1.0.0
**Status**: Production Ready ✅
