# Quick Start Guide - WooCommerce Scraper

Get started in 5 minutes with zero configuration!

## ⚡ 5-Minute Quick Start

### Step 1: Install (30 seconds)
```bash
cd /home/hamad-raza/Documents/nodejs2
npm install
```

### Step 2: Verify Installation (10 seconds)
```bash
# Check health
node src/index.js health

# You should see:
# [SUCCESS] API health check passed
```

### Step 3: Run Scraper (3-10 minutes depending on store size)
```bash
npm start
```

That's it! Check your results:
```bash
cat output/products.json | jq '.' | head -50
```

---

## 🚀 Common Commands

### Basic Scraping
```bash
# Default mode
npm start

# Development mode (auto-reload)
npm run dev

# Check health
node src/index.js health

# Show configuration
node src/index.js config

# Get help
node src/index.js help
```

### Custom Configuration

```bash
# Slow & Safe (for reactive servers)
MIN_DELAY=2000 MAX_DELAY=5000 npm start

# Fast & Aggressive (for trusted servers)
MIN_DELAY=500 MAX_DELAY=1000 npm start

# Debug mode (see all details)
LOG_LEVEL=debug npm start

# Small pages (safer for unknown servers)
PAGE_SIZE=50 npm start
```

### Using Different Store
```bash
API_BASE_URL=https://your-store.com npm start
```

---

## 📊 What You'll Get

### Output File: `output/products.json`

A complete JSON file with all products:

```json
[
  {
    "id": 1,
    "name": "Product Name",
    "price": 99.99,
    "currency": "AED",
    "url": "https://...",
    "image": "https://...",
    "stock": { "in_stock": true, "quantity": 50 },
    "description": "...",
    "sku": "SKU-123",
    "rating": 4.5,
    "on_sale": false,
    "categories": ["Electronics"],
    "gallery_images": ["url1", "url2"],
    "variations": null,
    "review_count": 25,
    "sale_price": null,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-15T12:30:00Z"
  },
  // ... more products
]
```

---

## ✅ Verification Checklist

After running the scraper:

- [x] Check output file exists: `ls -lh output/products.json`
- [x] Verify JSON is valid: `jq . output/products.json > /dev/null && echo "Valid JSON"`
- [x] Count products: `jq 'length' output/products.json`
- [x] View first product: `jq '.[0]' output/products.json`

---

## 🛠 Troubleshooting Quick Fixes

### Problem: "Cannot find module"
```bash
# Solution: Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Problem: "API is not accessible"
```bash
# Solution: Check if target API is correct
node src/index.js health

# Or test manually
curl https://poshhousefurniture.ae/wp-json/wc/store/products?page=1 | head -20
```

### Problem: "Out of memory"
```bash
# Solution: Increase Node.js memory
NODE_OPTIONS="--max-old-space-size=2048" npm start

# Or reduce page size
PAGE_SIZE=50 npm start
```

### Problem: "Slow scraping"
```bash
# Solution: Reduce delays
MIN_DELAY=500 MAX_DELAY=1000 npm start

# Check network speed
ping poshhousefurniture.ae
```

---

## 📚 Documentation

For detailed information, see:

- **[README.md](README.md)** - Complete feature overview
- **[INSTALLATION.md](INSTALLATION.md)** - Detailed setup & deployment
- **[ARCHITECTURE.md](ARCHITECTURE.md)** - Design patterns & internals
- **[EXAMPLES.md](EXAMPLES.md)** - Real-world usage examples

---

## 🔧 Environment Customization

Create an `.env` file (optional) to customize behavior:

```bash
cp .env.example .env
nano .env
```

**Essential Variables:**
```env
API_BASE_URL=https://your-store.com          # Target store
PAGE_SIZE=100                                 # Products per page
MAX_RETRIES=3                                 # Retry attempts
REQUEST_TIMEOUT=15000                        # Timeout in ms
MIN_DELAY=800                                 # Min delay in ms
MAX_DELAY=2000                                # Max delay in ms
LOG_LEVEL=info                                # debug/info/warn/error
```

---

## 📈 Performance Expectations

### Speed by Store Size

| Store Size | Products | Expected Time |
|-----------|----------|----------------|
| Tiny | 100-500 | 30 seconds - 1 min |
| Small | 500-5K | 1-5 min |
| Medium | 5K-50K | 5-30 min |
| Large | 50K-500K | 30 min - 5 hours |
| Huge | 500K+ | 5-20 hours |

---

## 🔐 Security Notes

✅ **Safe by Default:**
- Uses official REST API (no HTML scraping)
- Respects server resources
- Includes rate limiting
- No hardcoded credentials

⚠️ **Best Practices:**
- Check store's Terms of Service
- Don't overload servers
- Use appropriate delays
- Keep `.env` file private (not in git)

---

## 📞 Getting Help

### Check Configuration
```bash
node src/index.js config
```

### Enable Debug Logging
```bash
LOG_LEVEL=debug npm start
```

### Monitor in Real-time
```bash
# In one terminal
npm start

# In another terminal
watch 'ls -lh output/products.json'
tail -f output.log
```

### Validate Output
```bash
# Check if JSON is valid
jq . output/products.json > /dev/null && echo "✓ Valid"

# Count products
jq 'length' output/products.json

# Sample first product
jq '.[0]' output/products.json
```

---

## 🎯 Next Steps

### After First Successful Scrape:

1. **Review the data:**
   ```bash
   cat output/products.json | jq '.[0:3]'
   ```

2. **Schedule regular scrapes:**
   ```bash
   # Add to crontab
   crontab -e
   # 0 2 * * * cd ~/Documents/nodejs2 && npm start
   ```

3. **Set up backups:**
   ```bash
   mkdir backups
   cp output/products.json backups/products_$(date +%Y%m%d).json
   ```

4. **Integrate with database:** (See EXAMPLES.md)
   - MongoDB
   - PostgreSQL
   - MySQL

5. **Monitor performance:**
   ```bash
   # Install PM2 for process management
   npm install -g pm2
   pm2 start src/index.js
   pm2 monit
   ```

---

## 📝 Command Reference

```bash
# Display this guide
cat QUICKSTART.md

# Run scraper
npm start

# Run in development mode
npm run dev

# API health check
node src/index.js health

# Show configuration
node src/index.js config

# Show help
node src/index.js help

# Check output
cat output/products.json

# Pretty print JSON
jq . output/products.json | less

# Count products
jq 'length' output/products.json

# Find specific product
jq '.[] | select(.name | contains("keyword"))' output/products.json

# Export to CSV
jq -r '["ID", "Name", "Price"] | @csv' output/products.json
```

---

## 🎓 Learning Path

**Beginner:**
1. Run `npm start` - see it work
2. Read [README.md](README.md) - understand features
3. Try environment variables - customize behavior

**Intermediate:**
1. Read [INSTALLATION.md](INSTALLATION.md) - setup for production
2. Try examples in [EXAMPLES.md](EXAMPLES.md) - real-world scenarios
3. Setup scheduling/automation

**Advanced:**
1. Read [ARCHITECTURE.md](ARCHITECTURE.md) - understand design
2. Extend with custom storage (MongoDB, PostgreSQL)
3. Setup monitoring and alerting
4. Integrate with other systems

---

**Ready to scrape?** 🚀

```bash
npm start
```

---

**Version:** 1.0.0  
**Last Updated:** March 2, 2026  
**Status:** Production Ready ✅
