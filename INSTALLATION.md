# Installation & Deployment Guide

Complete step-by-step guide for setting up, configuring, and deploying the WooCommerce Scraper in different environments.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Prerequisites](#prerequisites)
3. [Local Development Setup](#local-development-setup)
4. [Production Deployment](#production-deployment)
5. [Docker Deployment](#docker-deployment)
6. [Scheduling & Automation](#scheduling--automation)
7. [Environment-Specific Configurations](#environment-specific-configurations)
8. [Troubleshooting](#troubleshooting)

## Quick Start

### 30-Second Setup

```bash
# Navigate to project directory
cd nodejs2

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your target API
nano .env

# Run scraper
npm start

# Check output
cat output/products.json | head -20
```

## Prerequisites

### System Requirements

- **OS:** Linux, macOS, or Windows (WSL2)
- **Node.js:** 18.0.0 or higher
- **npm:** 9.0.0 or higher
- **Storage:** 100MB for base + output space
- **Memory:** 512MB minimum, 2GB recommended for large datasets

### Verify Installation

```bash
# Check Node.js
node --version    # Should be v18.0.0+

# Check npm
npm --version     # Should be 9.0.0+

# Check git (optional but recommended)
git --version
```

### Install Node.js

**On Linux (Ubuntu/Debian):**
```bash
# Update package list
sudo apt update

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify
node --version
```

**On macOS (Homebrew):**
```bash
# Install Homebrew if not exists
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node@18

# Link it
brew link node@18 --force

# Verify
node --version
```

**On Windows (PowerShell as Admin):**
```powershell
# Using Chocolatey
choco install nodejs

# Or download from https://nodejs.org
# Download LTS version and run installer
```

## Local Development Setup

### Step 1: Clone/Setup Project

```bash
# If using git
git clone <repository-url>
cd nodejs2

# Or if already in directory
cd nodejs2
```

### Step 2: Install Dependencies

```bash
# Install npm packages
npm install

# Verify installation
npm list

# Should show:
# woocommerce-scraper@1.0.0
# ├── axios@1.6.0
# ├── dotenv@16.3.1
# └── chalk@5.3.0
```

### Step 3: Create Environment File

```bash
# Copy template
cp .env.example .env

# Edit with your preferred editor
# Option 1: VS Code
code .env

# Option 2: vim
vim .env

# Option 3: nano
nano .env
```

**Example .env for Development:**
```env
NODE_ENV=development
API_BASE_URL=https://poshhousefurniture.ae
API_ENDPOINT=/wp-json/wc/store/products
PAGE_SIZE=50
MAX_RETRIES=3
REQUEST_TIMEOUT=15000
MIN_DELAY=500
MAX_DELAY=1000
ENABLE_LOGGING=true
LOG_LEVEL=debug
CONCURRENT_REQUESTS=2
OUTPUT_DIR=./output
ENABLE_PROXY=false
```

### Step 4: Test API Access

```bash
# Option 1: Health check via CLI
node src/index.js health

# Option 2: Manual curl test
curl -I "https://poshhousefurniture.ae/wp-json/wc/store/products?page=1&per_page=10"

# Expected response: HTTP 200
```

### Step 5: Run Scraper

```bash
# Single run
npm start

# Development mode with auto-restart
npm run dev

# Custom timeout
REQUEST_TIMEOUT=20000 npm start

# Check output
cat output/products.json
```

### Step 6: Development Workflow

```bash
# Start in watch mode
npm run dev

# In another terminal, monitor output
tail -f output/products.json

# For debugging, enable debug logging
LOG_LEVEL=debug npm run dev
```

## Production Deployment

### Environment Preparation

Create `.env.production`:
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
OUTPUT_DIR=/var/www/woocommerce-scraper/output
ENABLE_PROXY=false
```

### Step 1: Setup Production Directories

```bash
# Create application directory
sudo mkdir -p /opt/woocommerce-scraper
sudo chown $USER:$USER /opt/woocommerce-scraper

# Create output directory
sudo mkdir -p /var/www/woocommerce-scraper/output
sudo chown $USER:$USER /var/www/woocommerce-scraper/output

# Create logs directory
sudo mkdir -p /var/log/woocommerce-scraper
sudo chown $USER:$USER /var/log/woocommerce-scraper

# Navigate to app directory
cd /opt/woocommerce-scraper
```

### Step 2: Clone Repository

```bash
# Clone or copy project files
git clone <repository-url> .

# Or copy if not using git
cp -r ~/nodejs2/* .
```

### Step 3: Setup Node.js Environment

```bash
# Use nvm for version management (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# Install dependencies
npm install --production

# Verify
node --version  # v18.x.x
npm --version   # 9.x.x
```

### Step 4: Create .env File

```bash
# Copy template
cp .env.example .env

# Edit for production
nano .env

# Add production settings:
# NODE_ENV=production
# API_BASE_URL=<your-store-url>
# OUTPUT_DIR=/var/www/woocommerce-scraper/output
# LOG_LEVEL=info
```

### Step 5: Setup Process Manager (PM2)

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start scraper with PM2
pm2 start src/index.js --name "woocommerce-scraper"

# Save PM2 config
pm2 save

# Setup startup on reboot
pm2 startup
# Run the command it outputs

# View logs
pm2 logs woocommerce-scraper

# Manage process
pm2 stop woocommerce-scraper
pm2 restart woocommerce-scraper
pm2 delete woocommerce-scraper
```

### Step 6: Setup Monitoring

```bash
# Monitor in real-time
pm2 monit

# Get status
pm2 status

# View detailed logs
pm2 logs woocommerce-scraper --lines 100
```

### Step 7: Backup Configuration

```bash
# Create backup directory
mkdir -p /opt/woocommerce-scraper/backups

# Backup current output
tar -czf /opt/woocommerce-scraper/backups/products-$(date +%Y%m%d).tar.gz output/

# Auto-backup before each run
```

## Docker Deployment

### Step 1: Create Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy source
COPY src ./src

# Create output directory
RUN mkdir -p /app/output

# Expose (optional)
EXPOSE 3000

# Run
CMD ["node", "src/index.js"]
```

File: `Dockerfile`

### Step 2: Create docker-compose.yml

```yaml
version: '3.8'

services:
  scraper:
    build:
      context: .
      dockerfile: Dockerfile
    
    environment:
      - NODE_ENV=production
      - API_BASE_URL=${API_BASE_URL}
      - API_ENDPOINT=/wp-json/wc/store/products
      - PAGE_SIZE=100
      - MAX_RETRIES=3
      - REQUEST_TIMEOUT=15000
      - MIN_DELAY=800
      - MAX_DELAY=2000
      - LOG_LEVEL=info
      - OUTPUT_DIR=/app/output
    
    volumes:
      - ./output:/app/output
      - ./logs:/app/logs
    
    restart: on-failure
    
    networks:
      - scraper-network

networks:
  scraper-network:
    driver: bridge
```

File: `docker-compose.yml`

### Step 3: Build & Run Docker Container

```bash
# Build image
docker build -t woocommerce-scraper:latest .

# Run container
docker run -e API_BASE_URL=https://your-store.com \
  -v $(pwd)/output:/app/output \
  woocommerce-scraper:latest

# Using docker-compose
docker-compose up -d

# View logs
docker-compose logs -f scraper

# Stop container
docker-compose down
```

### Step 4: Docker Registry (Optional)

```bash
# Tag image
docker tag woocommerce-scraper:latest your-registry/woocommerce-scraper:latest

# Push to registry
docker push your-registry/woocommerce-scraper:latest

# Pull from registry
docker pull your-registry/woocommerce-scraper:latest
```

## Scheduling & Automation

### Using Cron (Linux/macOS)

```bash
# Edit crontab
crontab -e

# Add entry:
# Run daily at 2:00 AM
0 2 * * * cd /opt/woocommerce-scraper && npm start >> /var/log/woocommerce-scraper/cron.log 2>&1

# Run weekly on Sunday at 3:00 AM
0 3 * * 0 cd /opt/woocommerce-scraper && npm start >> /var/log/woocommerce-scraper/cron.log 2>&1

# View cron logs
less /var/log/woocommerce-scraper/cron.log
```

### Using Windows Task Scheduler

```powershell
# Open Task Scheduler
tasksched.msc

# Manual steps:
# 1. Create Basic Task
# 2. Set trigger: Daily at 2:00 AM
# 3. Set action: Start program
# 4. Program: C:\Program Files\nodejs\node.exe
# 5. Arguments: src/index.js
# 6. Start in: C:\path\to\nodejs2
```

### Using PM2 Cron (Recommended)

```bash
# Install PM2
npm install -g pm2

# Create ecosystem.config.js
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'woocommerce-scraper',
    script: './src/index.js',
    instances: 1,
    exec_mode: 'cluster',
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    cron_restart: '0 2 * * *',  // Daily at 2:00 AM
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    }
  }]
}
EOF

# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 process list
pm2 save

# Restart on system boot
pm2 startup
pm2 save
```

### Using GitHub Actions (CI/CD)

```yaml
# .github/workflows/scrape.yml
name: Daily WooCommerce Scrape

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2:00 AM UTC
  workflow_dispatch: # Manual trigger

jobs:
  scrape:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm install
      
      - name: Run scraper
        env:
          API_BASE_URL: ${{ secrets.API_BASE_URL }}
        run: npm start
      
      - name: Upload results
        uses: actions/upload-artifact@v3
        with:
          name: products
          path: output/products.json
      
      - name: Commit results
        run: |
          git config user.name "GitHub Actions"
          git config user.email "actions@github.com"
          git add output/products.json
          git commit -m "Update products $(date +%Y-%m-%d)"
          git push
```

## Environment-Specific Configurations

### Development Configuration

```env
NODE_ENV=development
LOG_LEVEL=debug
MIN_DELAY=500
MAX_DELAY=1000
REQUEST_TIMEOUT=20000
PAGE_SIZE=10
ENABLE_LOGGING=true
```

**Characteristics:**
- Fast execution
- Detailed logging
- Small page sizes for quick testing
- Longer timeout for debugging

### Staging Configuration

```env
NODE_ENV=staging
LOG_LEVEL=info
MIN_DELAY=800
MAX_DELAY=2000
REQUEST_TIMEOUT=15000
PAGE_SIZE=50
ENABLE_LOGGING=true
```

**Characteristics:**
- Real data with smaller dataset
- Production-like behavior
- Monitoring enabled
- Medium page sizes

### Production Configuration

```env
NODE_ENV=production
LOG_LEVEL=info
MIN_DELAY=800
MAX_DELAY=2000
REQUEST_TIMEOUT=15000
PAGE_SIZE=100
ENABLE_LOGGING=true
ENABLE_PROXY=false
```

**Characteristics:**
- Full data extraction
- Standard delays
- Minimal logging
- Large page sizes
- Monitor with PM2/Docker

## Troubleshooting

### Issue: npm: command not found

**Solution:**
```bash
# Check if npm is installed
npm --version

# If not, reinstall Node.js
# See Prerequisites section

# Or use nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18
```

### Issue: Permission denied errors

**Solution:**
```bash
# Check file permissions
ls -la src/index.js

# Add execute permission
chmod +x src/index.js

# For directories
chmod -R 755 src/
chmod -R 755 output/

# Fix ownership
sudo chown -R $(whoami) /opt/woocommerce-scraper
```

### Issue: Cannot find module 'dotenv'

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Or install specific package
npm install dotenv
```

### Issue: Cannot connect to API

**Solution:**
```bash
# Test network
ping poshhousefurniture.ae

# Test API directly
curl -v https://poshhousefurniture.ae/wp-json/wc/store/products?page=1

# Check firewall
sudo ufw status

# Check proxy
echo $http_proxy
echo $https_proxy

# If behind corporate proxy
npm config set proxy http://proxy:port
npm config set https-proxy http://proxy:port
```

### Issue: Out of memory errors

**Solution:**
```bash
# Increase Node.js memory
NODE_OPTIONS="--max-old-space-size=2048" npm start

# Or with PM2
pm2 start src/index.js --max-memory-restart 1G

# Reduce page size
PAGE_SIZE=50 npm start

# Monitor memory
watch 'ps aux | grep node'
```

### Issue: Slow scraping performance

**Solution:**
```bash
# Reduce delays (if safe)
MIN_DELAY=500 MAX_DELAY=1000 npm start

# Increase timeout
REQUEST_TIMEOUT=20000 npm start

# Check network
speedtest-cli

# Use faster internet connection
# Consider proxy in different region
```

### Issue: Process keeps crashing

**Solution:**
```bash
# Check error logs
pm2 logs woocommerce-scraper --err

# Enable debug logging
LOG_LEVEL=debug npm start

# Check disk space
df -h

# Check memory usage
free -h

# Monitor in real-time
top -p $(pgrep node)

# Check system logs
journalctl -xe
```

## Performance Monitoring

### Real-time Monitoring

```bash
# Using PM2
pm2 monit

# Using System Monitor
watch -n 2 'ps aux | grep node'

# Using top
top -p $(pgrep node)

# Using htop (if installed)
htop -p $(pgrep node)
```

### Log Monitoring

```bash
# Real-time logs
pm2 logs woocommerce-scraper

# Last 100 lines
pm2 logs woocommerce-scraper --lines 100

# Filter logs
pm2 logs woocommerce-scraper | grep "success\|error"

# Save to file
pm2 logs woocommerce-scraper > logs/$(date +%Y%m%d).log
```

### Performance Metrics

```bash
# Extract stats from output
grep "Scraping statistics" output.log

# Count products
jq 'length' output/products.json

# Check file size
du -sh output/products.json

# Analyze execution time
time npm start
```

---

**Version:** 1.0.0  
**Last Updated:** March 2, 2026  
**Status:** Production Ready ✅
