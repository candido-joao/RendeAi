# Deployment Guide

## Prerequisites

### Development
- Node.js 20+
- pnpm (recommended) or npm
- PostgreSQL 14+ (or SQLite for local dev)
- Git

### Production
- Linux server or PaaS (Heroku, Railway, Render)
- PostgreSQL database (managed service recommended)
- Domain name
- SSL certificate (Let's Encrypt or CloudFlare)

---

## Local Development Setup

### 1. Clone Repository

```bash
git clone https://github.com/your-org/rendeai.git
cd rendeai
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Backend Setup

```bash
cd backend

# Copy environment file
cp .env.example .env

# Edit .env with your settings
# For development, SQLite is fine:
# DATABASE_URL="file:./dev.db"

# Generate Prisma client
pnpm prisma generate

# Run migrations
pnpm prisma migrate dev

# Seed database
pnpm prisma db seed
```

### 4. Start Backend

```bash
cd backend
pnpm dev
```

Backend runs on `http://localhost:3001`

API docs available at `http://localhost:3001/api/docs`

### 5. Start Web Frontend

```bash
cd web
pnpm dev
```

Web app runs on `http://localhost:3000`

### 6. Start Mobile App

```bash
cd mobile
pnpm start
```

Then:
- Press `a` for Android emulator
- Press `i` for iOS simulator
- Scan QR code with Expo Go app

---

## Production Deployment

### Backend Deployment

#### Option 1: Docker

**Create `backend/Dockerfile`:**
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY prisma ./prisma
RUN npx prisma generate

COPY . .
RUN npm run build

EXPOSE 3001

CMD ["npm", "run", "start:prod"]
```

**Build and run:**
```bash
docker build -t rendeai-backend .
docker run -p 3001:3001 \
  -e DATABASE_URL="postgresql://..." \
  -e JWT_SECRET="your-secret" \
  rendeai-backend
```

#### Option 2: Platform-as-a-Service

**Heroku:**
```bash
cd backend

# Create Heroku app
heroku create rendeai-api

# Add PostgreSQL
heroku addons:create heroku-postgresql:mini

# Set environment variables
heroku config:set JWT_SECRET="your-super-secret-key"
heroku config:set NODE_ENV=production

# Deploy
git push heroku main

# Run migrations
heroku run npm run prisma:migrate:prod

# Seed database
heroku run npm run prisma:seed
```

**Railway:**
1. Connect GitHub repo
2. Add PostgreSQL service
3. Set environment variables
4. Deploy automatically on push

**Render:**
1. Create new Web Service
2. Connect repository
3. Set build command: `npm install && npx prisma generate && npm run build`
4. Set start command: `npm run start:prod`
5. Add PostgreSQL database
6. Set environment variables

### Environment Variables (Production)

```bash
# Database
DATABASE_URL="postgresql://user:password@host:5432/dbname"

# Server
NODE_ENV=production
PORT=3001
API_PREFIX=api/v1

# JWT
JWT_SECRET="your-super-secure-secret-key-minimum-32-characters"
JWT_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=https://app.rendeai.com
```

### Web Frontend Deployment

#### Vercel (Recommended)

```bash
cd web

# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set production environment variable
vercel env add NEXT_PUBLIC_API_URL production
# Enter: https://api.rendeai.com/api/v1

# Deploy to production
vercel --prod
```

#### Netlify

```bash
cd web

# Build
npm run build

# Deploy via Netlify CLI or drag & drop
```

**Build settings:**
- Build command: `npm run build`
- Publish directory: `.next`

#### Environment Variables (Web)

```bash
NEXT_PUBLIC_API_URL=https://api.rendeai.com/api/v1
```

### Mobile App Deployment

#### Build with Expo EAS

**Setup:**
```bash
cd mobile

# Install EAS CLI
npm install -g eas-cli

# Login
eas login

# Configure
eas build:configure
```

**Android:**
```bash
# Build APK (for testing)
eas build --platform android --profile preview

# Build AAB (for Play Store)
eas build --platform android --profile production
```

**iOS:**
```bash
# Build for TestFlight
eas build --platform ios --profile production
```

**Submit to stores:**
```bash
# Android
eas submit --platform android

# iOS
eas submit --platform ios
```

---

## Database Management

### Backups

**Automated daily backups (PostgreSQL):**
```bash
# Create backup script
cat > backup.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump $DATABASE_URL > backup_$DATE.sql
# Upload to S3 or similar
EOF

chmod +x backup.sh

# Add to crontab (daily at 2 AM)
0 2 * * * /path/to/backup.sh
```

### Monitoring

**Health check endpoint:**
```typescript
// Add to backend/src/health/health.controller.ts
@Get('health')
check() {
  return { status: 'ok', timestamp: new Date().toISOString() };
}
```

**Uptime monitoring:**
- UptimeRobot
- Pingdom
- StatusCake

---

## SSL/HTTPS

### Let's Encrypt (Free)

**Using Certbot:**
```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Generate certificate
sudo certbot --nginx -d api.rendeai.com

# Auto-renewal (runs twice daily)
sudo certbot renew --dry-run
```

### CloudFlare (Recommended)

1. Add domain to CloudFlare
2. Update nameservers
3. Enable "Always Use HTTPS"
4. Set SSL/TLS mode to "Full (strict)"
5. Enable "Automatic HTTPS Rewrites"

---

## CI/CD Pipeline

### GitHub Actions

**`.github/workflows/deploy.yml`:**
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm ci
      - run: npm test

  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Heroku
        uses: akhileshns/heroku-deploy@v3.12.14
        with:
          heroku_api_key: ${{secrets.HEROKU_API_KEY}}
          heroku_app_name: "rendeai-api"
          heroku_email: "your@email.com"

  deploy-web:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
```

---

## Performance Optimization

### Backend

**1. Enable compression:**
```typescript
// main.ts
import * as compression from 'compression';
app.use(compression());
```

**2. Add caching:**
```typescript
// Use Redis for session storage
import * as session from 'express-session';
import * as RedisStore from 'connect-redis';
```

**3. Connection pooling:**
```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  connectionLimit = 10
}
```

### Frontend

**1. Image optimization:**
```typescript
// Use Next.js Image component
import Image from 'next/image';
```

**2. Code splitting:**
```typescript
// Lazy load components
const HeavyComponent = dynamic(() => import('./HeavyComponent'));
```

**3. Enable caching:**
```typescript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};
```

---

## Security Checklist

- [ ] Use strong JWT secret (32+ characters)
- [ ] Enable CORS with specific origins
- [ ] Use HTTPS everywhere
- [ ] Keep dependencies updated
- [ ] Enable rate limiting
- [ ] Sanitize user inputs
- [ ] Use prepared statements (Prisma does this)
- [ ] Implement request logging
- [ ] Set up error tracking (Sentry)
- [ ] Regular security audits
- [ ] Backup database daily
- [ ] Use environment variables for secrets
- [ ] Enable 2FA for admin accounts
- [ ] Implement session timeout
- [ ] Add CSP headers

---

## Troubleshooting

### Database Connection Issues

```bash
# Test connection
psql $DATABASE_URL -c "SELECT 1"

# Check Prisma connection
cd backend
npx prisma db push
```

### Migration Failures

```bash
# Reset database (development only!)
npx prisma migrate reset

# Production: Manual intervention required
# 1. Backup database
# 2. Identify failed migration
# 3. Fix manually or rollback
```

### Port Already in Use

```bash
# Find process using port 3001
lsof -i :3001

# Kill process
kill -9 <PID>
```

---

## Monitoring & Logging

### Application Logs

**Winston logger setup:**
```typescript
import * as winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});
```

### Error Tracking

**Sentry integration:**
```bash
npm install @sentry/node
```

```typescript
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

---

## Scaling Considerations

### Horizontal Scaling

- Deploy multiple backend instances behind load balancer
- Use sticky sessions or stateless JWT
- Share Redis instance for caching

### Database Scaling

- Read replicas for read-heavy workloads
- Connection pooling (PgBouncer)
- Query optimization
- Partitioning for large tables

### CDN

- CloudFlare for web assets
- Serve static files from CDN
- Cache API responses where appropriate

---

## Support & Maintenance

- Monitor error rates and response times
- Review logs daily
- Update dependencies monthly
- Perform security audits quarterly
- Test backup restoration quarterly
- Review and optimize slow queries
- Scale resources based on traffic
