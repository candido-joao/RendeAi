# Database Schema

## Overview

RendeAí uses **PostgreSQL** for production and **SQLite** for development. The schema is managed by **Prisma ORM**.

---

## Entity-Relationship Diagram

```
┌─────────────┐
│    User     │
└──────┬──────┘
       │
       ├──────────────┐
       │              │
       ▼              ▼
┌─────────────┐  ┌─────────────┐
│   Profile   │  │  Portfolio  │
└──────┬──────┘  └──────┬──────┘
       │                │
       │                ├──────┬──────────┐
       ▼                ▼      ▼          ▼
┌─────────────┐   ┌────────┐ ┌────────┐ ┌────────┐
│Contribution │   │Snapshot│ │Dividend│ │  Goal  │
│   Rules     │   └────────┘ └────────┘ └───┬────┘
└─────────────┘                              │
                                             ▼
                                        ┌────────┐
                                        │Milestone│
                                        └────────┘
```

---

## Tables

### users
Stores user account information.

| Column    | Type      | Constraints         | Description                |
|-----------|-----------|---------------------|----------------------------|
| id        | UUID      | PRIMARY KEY         | Unique user identifier     |
| email     | String    | UNIQUE, NOT NULL    | User email (login)         |
| password  | String    | NOT NULL            | Bcrypt hashed password     |
| name      | String    | NOT NULL            | User full name             |
| createdAt | DateTime  | DEFAULT now()       | Account creation timestamp |
| updatedAt | DateTime  | AUTO UPDATE         | Last update timestamp      |

**Indexes:**
- Primary: `id`
- Unique: `email`

**Relationships:**
- One-to-one: `Profile`
- One-to-one: `Portfolio`
- One-to-many: `Contribution`, `Goal`, `Simulation`

---

### risk_profiles
Predefined risk profile templates.

| Column                       | Type      | Constraints  | Description                    |
|------------------------------|-----------|--------------|--------------------------------|
| type                         | Enum      | PRIMARY KEY  | CONSERVATIVE/MODERATE/AGGRESSIVE |
| name                         | String    | NOT NULL     | Display name                   |
| description                  | String    | NOT NULL     | Profile description            |
| defaultMonthlyContribution   | Decimal   | NOT NULL     | Default monthly contribution   |
| defaultDividendYieldGoal     | Decimal   | NOT NULL     | Target monthly yield %         |
| defaultStocksAllocation      | Integer   | NOT NULL     | Default stocks %               |
| defaultFundsAllocation       | Integer   | NOT NULL     | Default funds %                |
| defaultFixedIncomeAllocation | Integer   | NOT NULL     | Default fixed income %         |
| createdAt                    | DateTime  | DEFAULT now()| Creation timestamp             |
| updatedAt                    | DateTime  | AUTO UPDATE  | Update timestamp               |

**Data:**
- CONSERVATIVE: 50/30/20 (Fixed/Funds/Stocks), 0.5% monthly yield
- MODERATE: 40/40/20 (Funds/Stocks/Fixed), 0.6% monthly yield
- AGGRESSIVE: 60/30/10 (Stocks/Funds/Fixed), 0.75% monthly yield

---

### profiles
User's personalized financial profile.

| Column             | Type       | Constraints         | Description                    |
|--------------------|------------|---------------------|--------------------------------|
| id                 | UUID       | PRIMARY KEY         | Profile ID                     |
| userId             | UUID       | UNIQUE, FK          | Reference to user              |
| riskProfileType    | Enum       | FK, NOT NULL        | Selected risk profile          |
| monthlyIncome      | Decimal    | NOT NULL            | User's monthly income          |
| currentSavings     | Decimal    | DEFAULT 0           | Initial savings                |
| onboardingComplete | Boolean    | DEFAULT false       | Onboarding status              |
| createdAt          | DateTime   | DEFAULT now()       | Creation timestamp             |
| updatedAt          | DateTime   | AUTO UPDATE         | Update timestamp               |

**Relationships:**
- Many-to-one: `User`
- Many-to-one: `RiskProfile`
- One-to-one: `ContributionRules`
- One-to-many: `AllocationRules`

---

### contribution_rules
User's contribution configuration.

| Column              | Type     | Constraints   | Description                     |
|---------------------|----------|---------------|---------------------------------|
| id                  | UUID     | PRIMARY KEY   | Rules ID                        |
| profileId           | UUID     | UNIQUE, FK    | Reference to profile            |
| monthlyAmount       | Decimal  | NOT NULL      | Base monthly contribution       |
| escalationType      | Enum     | NOT NULL      | NONE/ANNUAL/BIANNUAL/MILESTONE  |
| escalationAmount    | Decimal  | DEFAULT 0     | Amount to increase each period  |
| escalationFrequency | Integer  | DEFAULT 12    | Frequency in months             |
| startDate           | DateTime | DEFAULT now() | Start date for calculations     |
| createdAt           | DateTime | DEFAULT now() | Creation timestamp              |
| updatedAt           | DateTime | AUTO UPDATE   | Update timestamp                |

---

### contributions
Historical record of user contributions.

| Column           | Type     | Constraints   | Description                    |
|------------------|----------|---------------|--------------------------------|
| id               | UUID     | PRIMARY KEY   | Contribution ID                |
| userId           | UUID     | FK, NOT NULL  | Reference to user              |
| contributionRulesId | UUID  | FK, NOT NULL  | Reference to rules             |
| amount           | Decimal  | NOT NULL      | Contribution amount            |
| monthIndex       | Integer  | NOT NULL      | 0-based month since start      |
| contributionDate | DateTime | NOT NULL      | Date of contribution           |
| isProjected      | Boolean  | DEFAULT false | Future/simulated contribution  |
| createdAt        | DateTime | DEFAULT now() | Record creation timestamp      |

**Indexes:**
- Composite: `(userId, monthIndex)`

---

### allocation_rules
Portfolio allocation configuration history.

| Column                | Type     | Constraints   | Description                |
|-----------------------|----------|---------------|----------------------------|
| id                    | UUID     | PRIMARY KEY   | Rules ID                   |
| profileId             | UUID     | FK, NOT NULL  | Reference to profile       |
| stocksPercentage      | Integer  | NOT NULL      | Stocks allocation %        |
| fundsPercentage       | Integer  | NOT NULL      | Funds allocation %         |
| fixedIncomePercentage | Integer  | NOT NULL      | Fixed income allocation %  |
| isActive              | Boolean  | DEFAULT true  | Current active rules       |
| createdAt             | DateTime | DEFAULT now() | Creation timestamp         |
| updatedAt             | DateTime | AUTO UPDATE   | Update timestamp           |

**Note:** Sum of percentages must equal 100.

---

### portfolios
User's current portfolio state.

| Column           | Type     | Constraints   | Description                    |
|------------------|----------|---------------|--------------------------------|
| id               | UUID     | PRIMARY KEY   | Portfolio ID                   |
| userId           | UUID     | UNIQUE, FK    | Reference to user              |
| totalContributed | Decimal  | DEFAULT 0     | Sum of all contributions       |
| totalDividends   | Decimal  | DEFAULT 0     | Sum of all dividends           |
| totalValue       | Decimal  | DEFAULT 0     | Current portfolio value        |
| stocksValue      | Decimal  | DEFAULT 0     | Value in stocks                |
| fundsValue       | Decimal  | DEFAULT 0     | Value in funds                 |
| fixedIncomeValue | Decimal  | DEFAULT 0     | Value in fixed income          |
| lastCalculatedAt | DateTime | DEFAULT now() | Last calculation timestamp     |
| createdAt        | DateTime | DEFAULT now() | Creation timestamp             |
| updatedAt        | DateTime | AUTO UPDATE   | Update timestamp               |

**Relationships:**
- One-to-one: `User`
- One-to-many: `Snapshot`, `Dividend`

---

### snapshots
Monthly portfolio snapshots for historical tracking.

| Column           | Type     | Constraints    | Description                    |
|------------------|----------|----------------|--------------------------------|
| id               | UUID     | PRIMARY KEY    | Snapshot ID                    |
| portfolioId      | UUID     | FK, NOT NULL   | Reference to portfolio         |
| monthIndex       | Integer  | NOT NULL       | Month since start              |
| totalValue       | Decimal  | NOT NULL       | Portfolio value at snapshot    |
| totalContributed | Decimal  | NOT NULL       | Contributed at snapshot        |
| totalDividends   | Decimal  | NOT NULL       | Dividends at snapshot          |
| stocksValue      | Decimal  | NOT NULL       | Stocks value                   |
| fundsValue       | Decimal  | NOT NULL       | Funds value                    |
| fixedIncomeValue | Decimal  | NOT NULL       | Fixed income value             |
| snapshotDate     | DateTime | NOT NULL       | Date of snapshot               |
| createdAt        | DateTime | DEFAULT now()  | Creation timestamp             |

**Indexes:**
- Unique: `(portfolioId, monthIndex)`
- Composite: `(portfolioId, snapshotDate)`

---

### dividends
Dividend payment records.

| Column      | Type     | Constraints   | Description                    |
|-------------|----------|---------------|--------------------------------|
| id          | UUID     | PRIMARY KEY   | Dividend ID                    |
| portfolioId | UUID     | FK, NOT NULL  | Reference to portfolio         |
| amount      | Decimal  | NOT NULL      | Dividend amount                |
| monthIndex  | Integer  | NOT NULL      | Month index                    |
| source      | String   | NOT NULL      | Source (Stocks/Funds/Fixed)    |
| paymentDate | DateTime | NOT NULL      | Date of payment                |
| reinvested  | Boolean  | DEFAULT true  | Whether reinvested             |
| createdAt   | DateTime | DEFAULT now() | Creation timestamp             |

**Indexes:**
- Composite: `(portfolioId, monthIndex)`

---

### goals
User's financial goals.

| Column                | Type     | Constraints    | Description                    |
|-----------------------|----------|----------------|--------------------------------|
| id                    | UUID     | PRIMARY KEY    | Goal ID                        |
| userId                | UUID     | FK, NOT NULL   | Reference to user              |
| title                 | String   | NOT NULL       | Goal title                     |
| targetAmount          | Decimal  | NOT NULL       | Target portfolio value         |
| targetMonthlyDividend | Decimal  | NULL           | Target monthly dividend        |
| targetDate            | DateTime | NULL           | Target completion date         |
| isActive              | Boolean  | DEFAULT true   | Goal active status             |
| progress              | Decimal  | DEFAULT 0      | Progress percentage (0-100)    |
| createdAt             | DateTime | DEFAULT now()  | Creation timestamp             |
| updatedAt             | DateTime | AUTO UPDATE    | Update timestamp               |

**Relationships:**
- Many-to-one: `User`
- One-to-many: `Milestone`

---

### milestones
Milestones within a goal.

| Column       | Type     | Constraints   | Description                    |
|--------------|----------|---------------|--------------------------------|
| id           | UUID     | PRIMARY KEY   | Milestone ID                   |
| goalId       | UUID     | FK, NOT NULL  | Reference to goal              |
| title        | String   | NOT NULL      | Milestone title                |
| targetAmount | Decimal  | NOT NULL      | Target amount                  |
| achieved     | Boolean  | DEFAULT false | Achievement status             |
| achievedAt   | DateTime | NULL          | Achievement timestamp          |
| createdAt    | DateTime | DEFAULT now() | Creation timestamp             |

---

### simulations
Market crash simulations.

| Column          | Type     | Constraints   | Description                    |
|-----------------|----------|---------------|--------------------------------|
| id              | UUID     | PRIMARY KEY   | Simulation ID                  |
| userId          | UUID     | FK, NOT NULL  | Reference to user              |
| name            | String   | NOT NULL      | Simulation name                |
| crashPercentage | Decimal  | NOT NULL      | Crash impact % (0-100)         |
| recoveryMonths  | Integer  | NOT NULL      | Months to recover              |
| startMonth      | Integer  | NOT NULL      | Month when crash occurs        |
| results         | JSON     | NOT NULL      | Full simulation results        |
| createdAt       | DateTime | DEFAULT now() | Creation timestamp             |

**Note:** Results stored as JSON array of month-by-month data.

---

## Migrations

### Running Migrations

**Development:**
```bash
cd backend
pnpm prisma migrate dev --name init
```

**Production:**
```bash
pnpm prisma migrate deploy
```

### Generating Prisma Client

```bash
pnpm prisma generate
```

### Seeding Database

```bash
pnpm prisma db seed
```

Seeds the database with:
- 3 risk profiles (Conservative, Moderate, Aggressive)

---

## Data Integrity

### Constraints

1. **User email uniqueness**: Enforced at database level
2. **Profile per user**: One-to-one relationship
3. **Portfolio per user**: One-to-one relationship
4. **Allocation percentages**: Must sum to 100 (enforced in API)
5. **Positive amounts**: All financial values must be >= 0
6. **Month index**: Must be >= 0

### Cascading Deletes

- Deleting a User cascades to:
  - Profile
  - Portfolio (and its Snapshots/Dividends)
  - Contributions
  - Goals (and their Milestones)
  - Simulations

---

## Performance Optimization

### Indexes

- All foreign keys are indexed
- Composite indexes on frequently queried fields:
  - `(userId, monthIndex)` for contributions
  - `(portfolioId, monthIndex)` for snapshots and dividends
  - `(portfolioId, snapshotDate)` for time-based queries

### Query Optimization

- Use `include` to eagerly load related data
- Use `select` to retrieve only needed fields
- Batch operations where possible
- Pagination for large datasets

---

## Backup Strategy

**Recommended:**
- Daily automated backups
- Point-in-time recovery enabled
- Backup retention: 30 days minimum
- Test restore procedures monthly

**PostgreSQL:**
```bash
pg_dump -U postgres -d rendeai > backup.sql
```

**Restore:**
```bash
psql -U postgres -d rendeai < backup.sql
```

---

## Schema Evolution

When adding new features:

1. Create migration: `pnpm prisma migrate dev --name feature_name`
2. Update seed data if needed
3. Update API types and DTOs
4. Update documentation
5. Test migrations on staging environment
6. Deploy to production with `pnpm prisma migrate deploy`
