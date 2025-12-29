# RendeAí - Technical Specification

## Executive Summary

**RendeAí** is a production-ready personal finance platform designed for long-term investing and dividend-based wealth accumulation. Built with a backend-first architecture, it emphasizes correctness, safety, and maintainability.

**Version**: 1.0.0  
**Target Audience**: Brazilian investors focused on long-term wealth building  
**Platforms**: Web (Next.js), Mobile (React Native)

---

## Product Requirements

### Functional Requirements

#### FR-1: User Management

- Users can register with email and password
- Users can login and receive JWT token
- Users can update profile information
- Passwords are hashed with bcrypt

#### FR-2: Risk Profile Selection

- System provides 3 risk profiles: Conservative, Moderate, Aggressive
- Each profile has predefined defaults for allocations and goals
- Users select profile during onboarding
- All defaults are user-configurable after selection

#### FR-3: Contribution Management

- Users configure monthly contribution amount
- Users can set escalation rules (increase over time)
- System tracks contribution history
- System projects future contributions
- Contributions follow time-based escalation logic

#### FR-4: Portfolio Tracking

- System automatically allocates contributions
- Portfolio split across: Stocks, Funds, Fixed Income
- System maintains cumulative portfolio value
- Monthly snapshots preserve historical data
- Portfolio value is immutable (append-only)

#### FR-5: Dividend Management

- Users record dividend payments
- Dividends are automatically reinvested by default
- System tracks dividend history
- System calculates dividend yield
- Dividend source tracked (Stocks/Funds/Fixed Income)

#### FR-6: Goal Setting

- Users create financial goals with target amounts
- Goals can have target dates
- Goals can have target monthly dividends
- Goals support milestones
- System calculates progress automatically

#### FR-7: Market Crash Simulations

- Users configure crash scenarios (%, timing, recovery)
- System runs visual-only simulations
- Simulations show month-by-month projections
- System can compare multiple scenarios
- Simulations are stored for future reference

### Non-Functional Requirements

#### NFR-1: Performance

- API response time < 200ms for 95th percentile
- Database queries optimized with proper indexes
- Frontend initial load < 2 seconds
- Support 1000 concurrent users

#### NFR-2: Security

- All passwords hashed with bcrypt (10 rounds)
- JWT tokens expire after 7 days
- HTTPS required in production
- Input validation on all endpoints
- SQL injection prevention via Prisma
- CORS configured for specific origins

#### NFR-3: Scalability

- Stateless backend (horizontal scaling ready)
- Database connection pooling
- Efficient pagination for large datasets
- Snapshot system prevents full recalculation

#### NFR-4: Maintainability

- TypeScript for type safety
- Clean code architecture
- Comprehensive documentation
- Automated testing
- Code linting and formatting

#### NFR-5: Availability

- 99.9% uptime target
- Daily automated backups
- Database replication
- Health check endpoints

---

## System Architecture

### High-Level Architecture

```text
┌─────────────┐
│   Clients   │
│  Web/Mobile │
└──────┬──────┘
       │ HTTPS
       │
┌──────┴──────┐
│  API Server │
│   (NestJS)  │
└──────┬──────┘
       │ Prisma ORM
       │
┌──────┴──────┐
│  Database   │
│ (PostgreSQL)│
└─────────────┘
```

### Technology Stack

**Backend:**

- Runtime: Node.js 20+
- Framework: NestJS 10
- Language: TypeScript 5.3
- ORM: Prisma 5
- Database: PostgreSQL 14+ (SQLite for dev)
- Auth: JWT (passport-jwt)
- Validation: class-validator
- Documentation: Swagger/OpenAPI

**Web Frontend:**

- Framework: Next.js 14 (App Router)
- Language: TypeScript 5.3
- Styling: Tailwind CSS 3.4
- State: Zustand + TanStack Query
- HTTP Client: Axios
- Charts: Recharts
- Icons: Lucide React

**Mobile:**

- Framework: React Native 0.73
- Runtime: Expo 50
- Language: TypeScript 5.3
- Navigation: Expo Router
- State: Zustand + TanStack Query
- Storage: AsyncStorage

---

## Data Models

### Core Entities

#### User

- Authentication identity
- One profile, one portfolio
- Multiple contributions, goals, simulations

#### RiskProfile

- Predefined templates (Conservative, Moderate, Aggressive)
- Default values for allocations and targets

#### Profile

- User's financial configuration
- Links to risk profile
- Contribution and allocation rules

#### Portfolio

- Current financial state
- Total value, contributions, dividends
- Allocation across asset types

#### Contribution

- Historical contribution records
- Month-indexed for easy tracking
- Projected vs actual flag

#### Dividend

- Dividend payment records
- Source tracking
- Reinvestment flag

#### Goal

- Financial targets
- Progress tracking
- Optional milestones

#### Simulation

- Market crash scenarios
- Full month-by-month results
- Stored as JSON

### Relationships

```text
User (1) ─── (1) Profile
User (1) ─── (1) Portfolio
User (1) ─── (N) Contribution
User (1) ─── (N) Goal
User (1) ─── (N) Simulation

Portfolio (1) ─── (N) Snapshot
Portfolio (1) ─── (N) Dividend

Goal (1) ─── (N) Milestone

Profile (1) ─── (1) ContributionRules
Profile (1) ─── (N) AllocationRules
Profile (N) ─── (1) RiskProfile
```

---

## Business Logic

### Fixed System Rules

These rules are **immutable** and cannot be changed by users:

1. **Monthly Contribution Frequency**
   - Contributions are always monthly
   - Month index starts at 0

2. **Dividend Reinvestment**
   - All dividends are reinvested by default
   - Applied according to allocation rules

3. **Portfolio Value Calculation**
   - Always cumulative (never decreases except in simulations)
   - Formula: `totalValue = totalContributed + totalDividends + marketGain`

4. **Market Crash Simulation Logic**
   - Linear recovery model
   - Month-by-month iteration
   - Visual-only (doesn't affect real portfolio)

5. **Snapshot System**
   - Monthly snapshots for historical tracking
   - Immutable once created

### User-Configurable Parameters

Users can modify these values:

1. **Monthly Contribution Amount**
   - Base amount per month
   - Can be changed anytime

2. **Contribution Escalation**
   - Type: None, Annual, Biannual, Milestone
   - Amount: How much to increase
   - Frequency: How often to increase

3. **Portfolio Allocation**
   - Stocks percentage (0-100)
   - Funds percentage (0-100)
   - Fixed Income percentage (0-100)
   - Must sum to 100%

4. **Goals and Targets**
   - Target portfolio values
   - Target monthly dividends
   - Target dates

---

## API Design

### REST Principles

- Resource-based URLs
- HTTP methods: GET, POST, PATCH, DELETE
- JSON request/response bodies
- Standard HTTP status codes
- Bearer token authentication

### Endpoint Structure

```text
/api/v1/auth/*          - Authentication
/api/v1/users/*         - User management
/api/v1/profiles/*      - Profile configuration
/api/v1/contributions/* - Contribution tracking
/api/v1/portfolios/*    - Portfolio data
/api/v1/dividends/*     - Dividend management
/api/v1/goals/*         - Goal tracking
/api/v1/simulations/*   - Market simulations
```

### Authentication Flow

```text
1. User registers → POST /auth/register
2. On success (web): backend sets HttpOnly, Secure, SameSite cookies containing auth tokens
   On success (mobile): client receives JWT token
3. Web: browser automatically includes cookies on subsequent requests (no storage in localStorage)
   Mobile: app stores token in AsyncStorage (or platform-secure storage) and sends Authorization: Bearer <token>
4. Web: CSRF protection is enforced (e.g., separate CSRF token sent as a header on state-changing requests)
5. Tokens expire after 7 days (with refresh/rotation strategy defined at API level)
```

---

## Security Specifications

### Password Security

- Minimum length: 8 characters
- Hashed with bcrypt (10 rounds)
- Never stored in plain text
- Never returned in API responses

### JWT Tokens

- Signed with strong secret (32+ characters)
- Payload: { sub: userId, email: userEmail }
- Expiration: 7 days
- Validated on every protected route

### Data Protection

- All production traffic over HTTPS
- CORS limited to specific origins
- Input validation with class-validator
- SQL injection prevention via Prisma
- XSS protection in frontend

### Rate Limiting

- Development: Unlimited
- Production: 100 requests/minute per IP

---

## Testing Strategy

### Backend Tests

**Unit Tests:**

- Services: Business logic validation
- Coverage target: 80%+

**Integration Tests:**

- API endpoints with real database
- Authentication flows
- Database transactions

**E2E Tests:**

- Complete user journeys
- Critical financial calculations

### Frontend Tests

**Component Tests:**

- React Testing Library
- User interaction testing

**Integration Tests:**

- API integration
- State management

**E2E Tests:**

- Playwright or Cypress
- Complete user flows

---

## Performance Specifications

### Backend Performance

| Metric                  | Target      | Measurement     |
| ----------------------- | ----------- | --------------- |
| API Response Time (p50) | < 100ms     | 95% of requests |
| API Response Time (p95) | < 200ms     | 99% of requests |
| Database Query Time     | < 50ms      | Average         |
| Concurrent Users        | 1000+       | Load testing    |
| Throughput              | 100 req/sec | Per instance    |

### Frontend Performance

| Metric                 | Target  | Measurement  |
| ---------------------- | ------- | ------------ |
| First Contentful Paint | < 1.5s  | Mobile 4G    |
| Time to Interactive    | < 2.5s  | Mobile 4G    |
| Lighthouse Score       | > 90    | Performance  |
| Bundle Size            | < 500KB | Initial load |

### Database Performance

| Metric               | Target              |
| -------------------- | ------------------- |
| Index Usage          | 100% of queries     |
| Connection Pool      | 10-20 connections   |
| Query Cache Hit Rate | > 90%               |
| Backup Time          | < 5 minutes         |

---

## Deployment Specifications

### Infrastructure

**Recommended Setup:**

- Backend: Platform-as-a-Service (Heroku, Railway, Render)
- Web: Edge hosting (Vercel, Netlify)
- Mobile: Expo EAS Build + App Stores
- Database: Managed PostgreSQL (AWS RDS, Railway, Render)
- CDN: CloudFlare

**Minimum Requirements:**

- CPU: 1 vCPU
- RAM: 512MB
- Storage: 10GB
- Bandwidth: Unlimited

### Environment Variables

**Backend (Production):**

```bash
NODE_ENV=production
PORT=3001
DATABASE_URL=postgresql://...
JWT_SECRET=<32+ character secret>
CORS_ORIGIN=https://app.rendeai.com
```

**Web (Production):**

```bash
NEXT_PUBLIC_API_URL=https://api.rendeai.com/api/v1
```

---

## Monitoring & Observability

### Logging

- Application logs: Winston
- Log levels: error, warn, info, debug
- Structured logging (JSON)

### Error Tracking

- Sentry for error aggregation
- Alert on critical errors
- 24h response time

### Metrics

- Response times
- Error rates
- User activity
- Database performance

### Uptime Monitoring

- UptimeRobot or similar
- 5-minute checks
- Alert on downtime

---

## Compliance & Data Privacy

### LGPD (Brazilian GDPR)

**User Rights:**

- Right to access data
- Right to delete data
- Right to data portability

**Implementation:**

- User can download their data (TODO)
- User can delete their account (cascading delete)
- Passwords encrypted
- No sensitive data logging

---

## Future Enhancements

### Phase 2 Features

- Real market data integration (B3, Yahoo Finance)
- Automatic contribution tracking (bank integration)
- Tax optimization recommendations
- Rebalancing suggestions

### Phase 3 Features

- Social features (community goals)
- Educational content
- Financial advisor matching
- Portfolio sharing

### Technical Improvements

- GraphQL API option
- Real-time updates (WebSockets)
- Advanced caching (Redis)
- Microservices architecture

---

## Glossary

**Contribution**: Monthly investment added to portfolio  
**Dividend**: Payment received from investments  
**Portfolio**: Total of all investments  
**Risk Profile**: Investment strategy (Conservative/Moderate/Aggressive)  
**Allocation**: Distribution across asset types (Stocks/Funds/Fixed Income)  
**Escalation**: Planned increase in contributions over time  
**Snapshot**: Historical record of portfolio at a specific time  
**Simulation**: Visual projection of portfolio under market conditions  
**Goal**: Financial target (amount, date, dividend yield)  
**Milestone**: Intermediate target within a goal  

---

## References

- [NestJS Documentation](https://docs.nestjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Native Documentation](https://reactnative.dev/)
- [Expo Documentation](https://docs.expo.dev/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

**Document Version**: 1.0.0  
**Last Updated**: December 29, 2025  
**Status**: Production Ready
