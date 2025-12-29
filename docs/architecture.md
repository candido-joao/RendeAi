# RendeAí Architecture

## Overview

RendeAí is a production-ready personal finance platform built with a **backend-first** architecture, emphasizing correctness, safety, and long-term maintainability.

## Architecture Principles

### 1. Backend-First Philosophy
- All financial calculations happen server-side
- Frontend is presentation layer only
- Single source of truth in the database
- Immutable financial rules

### 2. Separation of Concerns
```
┌─────────────────┐
│   Mobile/Web    │  Presentation Layer
│   (React/RN)    │  - UI/UX
│                 │  - State Management
└────────┬────────┘  - API Integration
         │
         │ REST API
         │
┌────────┴────────┐
│   Backend API   │  Business Logic Layer
│   (NestJS)      │  - Financial Calculations
│                 │  - Authentication
│                 │  - Business Rules
└────────┬────────┘  - Validation
         │
         │ Prisma ORM
         │
┌────────┴────────┐
│   Database      │  Data Layer
│  (PostgreSQL)   │  - User Data
│                 │  - Financial Records
└─────────────────┘  - Immutable History
```

### 3. Fixed vs Configurable

**Fixed System Rules (Immutable):**
- Monthly contribution frequency
- Dividend reinvestment logic
- Portfolio value accumulation
- Market crash simulation formulas
- Snapshot and historical tracking

**User-Configurable Parameters:**
- Monthly contribution amounts
- Contribution escalation schedules
- Risk profile selection
- Portfolio allocation targets
- Financial goals and milestones

## Technology Stack

### Backend
- **Framework**: NestJS (Node.js + TypeScript)
- **ORM**: Prisma
- **Database**: PostgreSQL (production), SQLite (development)
- **Authentication**: JWT (JSON Web Tokens)
- **API Style**: REST
- **Documentation**: Swagger/OpenAPI

### Web Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand + React Query
- **Charts**: Recharts
- **Icons**: Lucide React

### Mobile
- **Framework**: React Native + Expo
- **Language**: TypeScript
- **Navigation**: Expo Router
- **State Management**: Zustand + React Query
- **Storage**: AsyncStorage

## Core Domain Models

### User Management
```
User
├── Profile
│   ├── RiskProfile (Conservative/Moderate/Aggressive)
│   ├── ContributionRules
│   └── AllocationRules
├── Portfolio
│   ├── Snapshots (monthly)
│   └── Dividends
├── Contributions
├── Goals
│   └── Milestones
└── Simulations
```

### Risk Profiles

**Conservative (🛡️)**
- 50% Fixed Income, 30% Funds, 20% Stocks
- Target: 0.5% monthly dividend yield (6% annual)
- Default contribution: R$ 500/month

**Moderate (⚖️)**
- 40% Funds, 40% Stocks, 20% Fixed Income
- Target: 0.6% monthly dividend yield (7.2% annual)
- Default contribution: R$ 750/month

**Aggressive (🚀)**
- 60% Stocks, 30% Funds, 10% Fixed Income
- Target: 0.75% monthly dividend yield (9% annual)
- Default contribution: R$ 1,000/month

## Data Flow

### Contribution Recording
```
User triggers contribution
    ↓
API validates request
    ↓
Calculate contribution amount (base + escalation)
    ↓
Update Portfolio (apply allocation rules)
    ↓
Create Contribution record
    ↓
Update portfolio values
    ↓
Return updated portfolio
```

### Dividend Processing
```
User records dividend
    ↓
API validates dividend data
    ↓
Add to total dividends
    ↓
Reinvest (default behavior)
    ↓
Apply allocation rules
    ↓
Update portfolio values
    ↓
Create Dividend record
```

### Market Crash Simulation
```
User configures simulation
    ↓
API calculates projection
    ↓
Month-by-month iteration:
  - Apply crash impact (if crash month)
  - Apply recovery (linear over time)
  - Add monthly contribution
  - Calculate dividends
  - Reinvest dividends
  - Apply market growth
    ↓
Return complete scenario
    ↓
Store simulation for future reference
```

## Security

### Authentication Flow
1. User registers → password hashed with bcrypt
2. User logs in → JWT token issued (7-day expiry)
3. Token stored in localStorage (web) / AsyncStorage (mobile)
4. All API requests include Bearer token
5. Backend validates token on protected routes

### Data Protection
- Passwords never stored in plain text
- JWT tokens expire and must be refreshed
- CORS configured for allowed origins
- Input validation on all endpoints
- SQL injection prevention via Prisma

## Scalability Considerations

### Database
- Indexed foreign keys for fast joins
- Composite indexes on frequently queried fields
- Snapshot system prevents full recalculation
- Prepared statements via Prisma

### API
- Pagination for large datasets
- Efficient query patterns (avoid N+1)
- Response caching opportunities
- Stateless design (horizontal scaling)

### Frontend
- React Query caching
- Optimistic updates
- Code splitting
- Lazy loading

## Deployment Strategy

### Backend
```bash
# Production
DATABASE_URL=postgresql://...
JWT_SECRET=<strong-secret>
NODE_ENV=production
PORT=3001
```

Recommended: Docker + Kubernetes or Platform-as-a-Service

### Web
```bash
# Production
NEXT_PUBLIC_API_URL=https://api.rendeai.com
```

Recommended: Vercel, Netlify, or similar

### Mobile
Build with Expo EAS:
```bash
eas build --platform android
eas build --platform ios
eas submit
```

## Future Enhancements

1. **Real Market Data Integration**
   - Connect to stock market APIs
   - Real-time portfolio tracking
   - Automatic dividend detection

2. **Advanced Analytics**
   - Machine learning projections
   - Tax optimization
   - Rebalancing recommendations

3. **Social Features**
   - Community goals
   - Achievement sharing
   - Educational content

4. **Automation**
   - Automatic contribution tracking
   - Bank account integration
   - Smart notifications

## Testing Strategy

### Backend
- Unit tests for services
- Integration tests for API endpoints
- E2E tests for critical flows

### Frontend
- Component testing with React Testing Library
- Integration tests for user flows
- E2E tests with Playwright

## Monitoring & Observability

Recommended tools:
- **Logging**: Winston + CloudWatch/DataDog
- **Error Tracking**: Sentry
- **Performance**: New Relic / DataDog APM
- **Uptime**: Pingdom / UptimeRobot

## Conclusion

RendeAí is architected for **production use**, not as a demo. Every decision prioritizes:
- **Correctness**: Financial calculations are server-side and auditable
- **Safety**: User data is protected and immutable where appropriate
- **Maintainability**: Clean code, clear separation, comprehensive types
- **Scalability**: Designed to handle growth from day one
