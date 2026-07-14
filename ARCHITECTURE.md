# Architecture Documentation

## System Design Overview

This document describes the enterprise-grade architecture of the WooCommerce Scraper, including design patterns, scalability considerations, and future extension points.

## 1. Architecture Layers

### Layer 1: Configuration Layer
```
┌─────────────────────────────────────┐
│   Configuration Management           │ config/scraper.config.js
├─────────────────────────────────────┤
│ - Environment variables              │
│ - Sensible defaults                  │
│ - Validation                         │
│ - Runtime configuration              │
└─────────────────────────────────────┘
```

**Responsibilities:**
- Load configuration from `.env`
- Provide defaults for all settings
- Validate configuration on startup
- Create output directories
- Expose immutable config object

**Benefits:**
- Single source of truth
- Easy testing with different configs
- No hardcoded values
- Runtime flexibility

### Layer 2: HTTP Communication Layer
```
┌─────────────────────────────────────┐
│   API Service Layer                  │ services/apiService.js
├─────────────────────────────────────┤
│ - HTTP client (axios)                │
│ - Retry mechanism                    │
│ - Header management                  │
│ - Timeout protection                 │
│ - Rate limiting simulation           │
│ - Proxy support                      │
└─────────────────────────────────────┘
```

**Responsibilities:**
- Encapsulate all HTTP communication
- Implement retry logic with exponential backoff
- Handle rate limiting
- Manage request headers
- Support proxy configuration

**Design Pattern:** Service/Facade Pattern
```javascript
// Before: Multiple retry logic scattered
request() 
  .retry()
  .retry()
  .retry()

// After: Encapsulated in service
apiService.fetchProducts() // Handles all retries internally
```

### Layer 3: Data Processing Layer
```
┌─────────────────────────────────────┐
│   Data Processing Services           │
├─────────────────────────────────────┤
│ - Data Parser          (dataParser)  │
│ - Error Handler     (errorHandler)   │
├─────────────────────────────────────┤
│ - Field extraction & validation      │
│ - Error classification               │
│ - Data deduplication                 │
│ - Graceful recovery                  │
└─────────────────────────────────────┘
```

**DataParser Responsibilities:**
- Extract product fields safely
- Validate data types
- Handle null/undefined values
- Remove duplicates using Set
- Convert formats (price parsing)

**ErrorHandler Responsibilities:**
- Classify error types
- Determine recovery action
- Save progress on failure
- Memory monitoring
- Graceful shutdowns

### Layer 4: Orchestration Layer
```
┌─────────────────────────────────────┐
│   Scraper Engine                     │ services/scraperEngine.js
├─────────────────────────────────────┤
│ - Pagination control                 │
│ - Service orchestration              │
│ - Progress tracking                  │
│ - Output management                  │
│ - Statistics compilation             │
└─────────────────────────────────────┘
```

**Responsibilities:**
- Coordinate all services
- Implement pagination loop
- Track progress
- Manage product collection
- Export results

### Layer 5: Logging & Monitoring
```
┌─────────────────────────────────────┐
│   Logger Module                      │ logger/logger.js
├─────────────────────────────────────┤
│ - Structured logging                 │
│ - Progress tracking                  │
│ - Colored output                     │
│ - Timestamp management               │
└─────────────────────────────────────┘
```

**Responsibilities:**
- Provide consistent logging interface
- Support multiple log levels
- Format messages consistently
- Add timestamps
- Enable debugging

### Layer 6: CLI Interface
```
┌─────────────────────────────────────┐
│   Command Line Interface             │ src/index.js
├─────────────────────────────────────┤
│ - Command parsing                    │
│ - User interaction                   │
│ - Process management                 │
│ - Help system                        │
└─────────────────────────────────────┘
```

**Responsibilities:**
- Parse CLI arguments
- Route commands
- Display output
- Manage process lifecycle
- Provide help

## 2. Data Flow Diagram

```
┌──────────────────────────────────────────────────────────────┐
│ 1. START                                                     │
│    └─> Initialize & Validate Configuration               └──┐
└────────────┬─────────────────────────────────────────────────┘
             │
┌────────────▼─────────────────────────────────────────────────┐
│ 2. HEALTH CHECK                                              │
│    └─> Verify API Accessibility                          └──┤
└────────────┬─────────────────────────────────────────────────┘
             │
┌────────────▼─────────────────────────────────────────────────┐
│ 3. PAGINATION LOOP                                           │
│    ┌────────────────────────────────────────────────┐        │
│    │ Page 1: Fetch 100 products                     │        │
│    │ ↓                                              │        │
│    │ API Service: HTTP GET with retry logic        │        │
│    │ ↓                                              │        │
│    │ Parse Response: Extract/validate product data │        │
│    │ ↓                                              │        │
│    │ Deduplicate: Add to Set, prevent duplicates   │        │
│    │ ↓                                              │        │
│    │ Log Progress: "Page X | Fetched Y | Total Z"  │        │
│    │ ↓                                              │        │
│    │ Page 2: Repeat...                             │        │
│    └────────────────────────────────────────────────┘        │
│                      ↓                                        │
│              Empty page? → STOP                          └──┤
└────────────┬─────────────────────────────────────────────────┘
             │
┌────────────▼─────────────────────────────────────────────────┐
│ 4. SAVE RESULTS                                              │
│    └─> Write JSON to output/products.json               └──┤
└────────────┬─────────────────────────────────────────────────┘
             │
┌────────────▼─────────────────────────────────────────────────┐
│ 5. REPORT STATISTICS                                         │
│    └─> Display summary and performance metrics          └──┤
└────────────┬─────────────────────────────────────────────────┘
             │
┌────────────▼─────────────────────────────────────────────────┐
│ 6. EXIT                                                      │
│    Process termination with success status                  │
└──────────────────────────────────────────────────────────────┘
```

## 3. Key Design Patterns

### 3.1 Singleton Pattern
```javascript
// logger.js - Single instance used throughout
export default new Logger();

// apiService.js - Single HTTP client instance
export default new APIService();

// scraperEngine.js - Single engine instance
export default new ScraperEngine();
```

**Why:** Ensures consistent state and configuration across the application

### 3.2 Service/Facade Pattern
```javascript
// apiService abstracts HTTP complexity
apiService.fetchProducts(page) 
  // Internally handles:
  // - Random delays
  // - Retry logic
  // - Error handling
  // - Header management
  // - Timeout protection
```

**Why:** Simplifies client code, centralizes HTTP concerns

### 3.3 Strategy Pattern
```javascript
// DataParser supports multiple extraction strategies
DataParser.extractImages(product)
DataParser.extractCategories(product)
DataParser.extractVariations(product)

// Can be extended with new strategies without changing existing code
```

**Why:** Flexibility to add new data extraction methods

### 3.4 Observer/Progress Pattern
```javascript
// Logger observes progress
logger.logProgress(page, fetched, total)

// Can be extended with event-based monitoring
// Example: WebSocket updates to UI
```

**Why:** Decouples progress tracking from core logic

## 4. Retry & Recovery Strategy

### Exponential Backoff Algorithm

```
Request 1 (Initial)
  ↓ [Failure]
  
Retry 1: Wait 1s  = 2^0 × 1000ms
  ↓ [Failure]
  
Retry 2: Wait 2s  = 2^1 × 1000ms
  ↓ [Failure]
  
Retry 3: Wait 4s  = 2^2 × 1000ms
  ↓ [Failure]
  
Give up, save progress & exit
```

**Benefits:**
- Reduces server load on failures
- Gives server time to recover
- Doesn't hammer the API
- Prevents cascading failures

### Rate Limiting with Random Jitter

```
Request to Product A
  ↓
Generate Random Delay: 800-2000ms
  ↓
Sleep for delay
  ↓
Request to Product B
```

**Benefits:**
- Simulates human behavior
- Distributes load evenly
- Prevents pattern detection
- Harder to block

## 5. Error Classification & Handling

```javascript
Error Classification System:
│
├─ Network Errors
│  ├─ ECONNREFUSED    → Retry (Retry 3x)
│  ├─ ECONNRESET      → Retry
│  ├─ ENOTFOUND       → Retry
│  └─ ETIMEDOUT       → Retry
│
├─ HTTP 5xx (Server Error)  → Retry (Server problem)
│
├─ HTTP 429 (Rate Limited)  → Retry with backoff
│
├─ HTTP 400 (Bad Request)   → Stop (Page overflow)
│
├─ HTTP 4xx (Client Error)  → Skip (Invalid request)
│
├─ Invalid JSON             → Skip product
│
├─ Memory Full (>90%)       → Stop gracefully
│
└─ Data Validation          → Skip invalid products
```

## 6. Performance Optimization

### 6.1 Memory Efficiency

**Deduplication using Set:**
```javascript
// Instead of: O(n²) array lookup
products.find(p => p.id === newId)

// Use: O(1) Set lookup
if (!duplicates.has(productId)) {
  products.push(product)
}
```

**Memory Optimization:**
```
1 Product ≈ 1KB in memory
10,000 products ≈ 10MB
100,000 products ≈ 100MB
Auto-stop at >90% heap usage
```

### 6.2 Network Efficiency

**Batch Processing:**
- Fetch 100 products per request
- Reduces number of HTTP connections
- Minimizes overhead

**Request Reuse:**
```javascript
// Single axios instance with persistent connection
const client = axios.create({...})
// Reuses HTTP connections across requests
```

### 6.3 Pagination Strategy

```
WooCommerce Store API Behavior:
├─ per_page=100          (Maximum allowed)
├─ page=1 (Start)
│   Response: 100 products
│   
├─ page=2
│   Response: 100 products
│   
├─ page=N (Last full page)
│   Response: 100 products
│   
├─ page=N+1 (Partial page)
│   Response: <100 products
│   
└─ page=N+2 (Beyond data)
    Response: 400 Error or Empty Array
    Action: STOP
```

## 7. Scalability Considerations

### Current Implementation

**Designed for:**
- Small to medium stores (up to 100K products)
- Single-threaded Node.js process
- Machine with 512MB-2GB RAM

**Performance Profile:**
```
10,000 products: ~5-10 minutes
50,000 products: ~30-50 minutes
100,000 products: ~2-3 hours
```

### Future Extensions

#### 7.1 Database Integration

**MongoDB:**
```javascript
// services/storage/mongoStorage.js
class MongoStorage {
  async saveProducts(products) {
    await db.collection('products').insertMany(products)
  }
}
```

**PostgreSQL:**
```javascript
// services/storage/postgresStorage.js
class PostgresStorage {
  async saveProducts(products) {
    await pool.query(INSERT_QUERY, [products])
  }
}
```

#### 7.2 Distributed Systems

```javascript
// For 1M+ products, use:
// - Message Queues (Bull, RabbitMQ)
// - Worker Processes
// - Database caching (Redis)

import Bull from 'bull'

const scraperQueue = new Bull('woocommerce-scrape')

// Distribute page fetching across workers
scraperQueue.add({ page: 1 })
scraperQueue.add({ page: 2 })
// ... up to page N
```

#### 7.3 Multi-Store Scraping

```javascript
// services/orchestrator.js
class StoreOrchestrator {
  async scrapeMultiple(stores) {
    for (const store of stores) {
      config.api.baseUrl = store.url
      await scraperEngine.scrapeAll()
    }
  }
}
```

## 8. Security Considerations

### 8.1 Credentials Management

**What NOT to do:**
```javascript
// ❌ WRONG - Hardcoded credentials
const apiKey = "secret-key-123"
const proxyUrl = "http://user:pass@proxy.com"
```

**What TO do:**
```javascript
// ✅ CORRECT - Environment variables
const apiKey = process.env.API_KEY  // From .env
const proxyUrl = process.env.PROXY_URL

// .gitignore includes .env to prevent exposure
```

### 8.2 Request Security

**Anti-CSRF:** Not applicable (read-only API)

**Rate Limiting:** Built-in with 800-2000ms delays

**Bot Detection:** Realistic headers
- Chrome User-Agent
- Proper Accept headers
- Standard headers configuration

### 8.3 Data Privacy

**No Data Collection:** Only scrapes public WooCommerce API
**No Credentials Stored:** All config from environment
**No User Data:** Only product information extracted

## 9. Monitoring & Observability

### 9.1 Built-in Metrics

```javascript
stats = {
  totalFetched: 1200,        // Initial API responses
  totalProcessed: 1150,      // Valid products
  totalDuplicates: 50,       // Filtered out
  successfulPages: 12,       // Successful requests
  failedPages: 0,            // Failed pagination
  timeElapsed: 45000,        // Total time
}
```

### 9.2 Logging Levels

```
DEBUG   - Detailed execution flow, all API calls
INFO    - Major checkpoints, progress updates
WARN    - Recoverable errors, retries
ERROR   - Fatal errors, termination reasons
```

### 9.3 Progress Indicators

```
[2024-03-02T10:30:45.123Z] [SUCCESS] Page 1 | Fetched 100 products | Total 100 | Time: 1.50s
[2024-03-02T10:30:47.456Z] [SUCCESS] Page 2 | Fetched 100 products | Total 200 | Time: 1.45s
```

## 10. Testing Strategy

### Unit Test Examples

```javascript
// test/dataParser.test.js
describe('DataParser', () => {
  test('should extract price safely', () => {
    const product = { price: "99.99" }
    const result = DataParser.parsePrice(product.price)
    expect(result).toBe(99.99)
  })

  test('should handle null price', () => {
    const result = DataParser.parsePrice(null)
    expect(result).toBeNull()
  })
})

// test/errorHandler.test.js
describe('ErrorHandler', () => {
  test('should classify timeout error', () => {
    const error = { code: 'ETIMEDOUT' }
    const type = ErrorHandler.classifyError(error)
    expect(type).toBe('TIMEOUT')
  })
})
```

### Integration Test Example

```javascript
// test/integration.test.js
describe('Full Scrape', () => {
  test('should scrape and save products', async () => {
    const success = await scraperEngine.scrapeAll()
    expect(success).toBe(true)

    const products = JSON.parse(
      fs.readFileSync(config.storage.fullPath)
    )
    expect(products.length).toBeGreaterThan(0)
  })
})
```

## 11. Comparison Matrix

### vs. HTML Scraping

| Aspect | REST API | HTML Scraping |
|--------|----------|---------------|
| Official Support | ✅ Yes | ❌ No |
| API Stability | ✅ Stable | ❌ Fragile |
| Maintenance | ✅ Low | ❌ High |
| Data Extraction | ✅ Structured | ❌ Regex hell |
| Rate Limiting | ✅ Clean | ❌ IP blocks common |
| Performance | ✅ Fast | ❌ Slow |
| **Recommended** | ✅ ALWAYS | ❌ Last resort |

### vs. Browser Automation

| Aspect | REST API | Puppeteer/Playwright |
|--------|----------|----------------------|
| Resource Usage | ✅ Low (1-10MB) | ❌ High (100-500MB) |
| Speed | ✅ Fast (1-2s/page) | ❌ Slow (3-5s/page) |
| Reliability | ✅ Stable | ❌ Fragile |
| Maintenance | ✅ Simple | ❌ Complex |
| Headless Browser  | ❌ Not needed | ✅ Required |
| JavaScript Render | ❌ Not needed | ✅ Required |
| **Best For** | ✅ Most use cases | ⚠️ JS-heavy sites only |

## 12. Troubleshooting Guide

### Issue: Slow Performance

```
Diagnosis:
  1. Check network latency: time curl -I API_URL
  2. Monitor delays: LOG_LEVEL=debug npm start
  3. Check memory: node --expose-gc src/index.js

Solution:
  - Reduce MIN_DELAY and MAX_DELAY
  - Increase REQUEST_TIMEOUT
  - Use faster network/proxy
  - Increase machine memory
```

### Issue: Frequent Failures

```
Diagnosis:
  1. Check API health: node src/index.js health
  2. Verify network: ping, traceroute
  3. Check firewall/proxy rules

Solution:
  - Increase MAX_RETRIES
  - Add proxy if IP blocked
  - Use VPN/different network
  - Contact API support
```

### Issue: Memory Issues

```
Diagnosis:
  1. Monitor RSS: ps aux | grep node
  2. Check for leaks: node --inspect src/index.js

Solution:
  - Increase Node.js heap: NODE_OPTIONS="--max-old-space-size=4096"
  - Reduce PAGE_SIZE
  - Process in batches with restarts
  - Clear old output files
```

---

**Version:** 1.0.0  
**Last Updated:** March 2, 2026  
**Status:** Production Ready ✅
