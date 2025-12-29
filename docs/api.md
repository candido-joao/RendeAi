# RendeAí API Documentation

**Base URL**: `http://localhost:3001/api/v1` (development)

**Interactive Documentation**: `http://localhost:3001/api/docs` (Swagger UI)

## Authentication

All authenticated endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

---

## Auth Endpoints

### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "email": "john@example.com",
  "name": "John Doe",
  "password": "SecurePass123!"
}
```

**Response:** `201 Created`
```json
{
  "user": {
    "id": "uuid",
    "email": "john@example.com",
    "name": "John Doe"
  },
  "access_token": "jwt-token"
}
```

### POST /auth/login
Login with email and password.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response:** `200 OK`
```json
{
  "user": {
    "id": "uuid",
    "email": "john@example.com",
    "name": "John Doe"
  },
  "access_token": "jwt-token"
}
```

---

## User Endpoints

### GET /users/me 🔒
Get current user profile.

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "email": "john@example.com",
  "name": "John Doe",
  "profile": { ... },
  "portfolio": { ... }
}
```

### PATCH /users/me 🔒
Update current user profile.

**Request Body:**
```json
{
  "name": "John Silva"
}
```

---

## Profile Endpoints

### GET /profiles/risk-profiles 🔒
Get all available risk profiles.

**Response:** `200 OK`
```json
[
  {
    "type": "CONSERVATIVE",
    "name": "Conservative",
    "description": "Low risk, stable returns...",
    "defaultMonthlyContribution": 500.00,
    "defaultDividendYieldGoal": 0.50,
    "defaultStocksAllocation": 20,
    "defaultFundsAllocation": 30,
    "defaultFixedIncomeAllocation": 50
  },
  // ... MODERATE, AGGRESSIVE
]
```

### POST /profiles 🔒
Create user profile (onboarding).

**Request Body:**
```json
{
  "riskProfileType": "MODERATE",
  "monthlyIncome": 5000.00,
  "currentSavings": 10000.00,
  "monthlyContribution": 750.00,
  "escalationType": "ANNUAL",
  "escalationAmount": 100.00,
  "escalationFrequency": 12
}
```

**Response:** `201 Created`

### GET /profiles 🔒
Get current user's profile.

### PATCH /profiles 🔒
Update user profile.

**Request Body:**
```json
{
  "monthlyContribution": 1000.00,
  "stocksPercentage": 50,
  "fundsPercentage": 30,
  "fixedIncomePercentage": 20
}
```

### POST /profiles/complete-onboarding 🔒
Mark onboarding as complete.

---

## Contribution Endpoints

### POST /contributions/record 🔒
Record a monthly contribution.

**Request Body:**
```json
{
  "monthIndex": 0
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "amount": 750.00,
  "monthIndex": 0,
  "contributionDate": "2024-01-01T00:00:00Z",
  "isProjected": false
}
```

### GET /contributions/history 🔒
Get contribution history.

**Query Parameters:**
- `limit` (optional): Number of records to return

**Response:** `200 OK`
```json
[
  {
    "id": "uuid",
    "amount": 750.00,
    "monthIndex": 2,
    "contributionDate": "2024-03-01T00:00:00Z",
    "isProjected": false
  },
  // ...
]
```

### GET /contributions/projections 🔒
Project future contributions.

**Query Parameters:**
- `months` (required): Number of months to project

**Response:** `200 OK`
```json
[
  {
    "monthIndex": 3,
    "amount": 750.00,
    "contributionDate": "2024-04-01T00:00:00Z"
  },
  // ...
]
```

### GET /contributions/statistics 🔒
Get contribution statistics.

**Response:** `200 OK`
```json
{
  "totalContributed": 2250.00,
  "contributionCount": 3,
  "averageContribution": 750.00,
  "lastContribution": {
    "amount": 750.00,
    "date": "2024-03-01T00:00:00Z",
    "monthIndex": 2
  }
}
```

---

## Portfolio Endpoints

### GET /portfolios 🔒
Get user's portfolio with recent snapshots and dividends.

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "totalValue": 25000.00,
  "totalContributed": 22500.00,
  "totalDividends": 1250.00,
  "stocksValue": 10000.00,
  "fundsValue": 10000.00,
  "fixedIncomeValue": 5000.00,
  "snapshots": [...],
  "dividends": [...]
}
```

### GET /portfolios/summary 🔒
Get portfolio summary with calculated metrics.

**Response:** `200 OK`
```json
{
  "totalValue": 25000.00,
  "totalContributed": 22500.00,
  "totalDividends": 1250.00,
  "totalReturn": 2500.00,
  "returnPercentage": 11.11,
  "allocation": {
    "stocks": {
      "value": 10000.00,
      "percentage": 40.00
    },
    "funds": {
      "value": 10000.00,
      "percentage": 40.00
    },
    "fixedIncome": {
      "value": 5000.00,
      "percentage": 20.00
    }
  }
}
```

### POST /portfolios/snapshot 🔒
Create a portfolio snapshot.

**Request Body:**
```json
{
  "monthIndex": 3
}
```

### GET /portfolios/growth 🔒
Get portfolio growth history.

**Query Parameters:**
- `months` (optional, default: 12): Number of months to retrieve

**Response:** `200 OK`
```json
[
  {
    "monthIndex": 0,
    "date": "2024-01-01T00:00:00Z",
    "totalValue": 10750.00,
    "totalContributed": 10000.00,
    "totalDividends": 500.00,
    "gain": 750.00
  },
  // ...
]
```

### GET /portfolios/metrics 🔒
Get performance metrics.

**Response:** `200 OK`
```json
{
  "monthlyAverageReturn": 416.67,
  "totalGrowth": 2500.00,
  "dividendYield": 5.00,
  "monthsTracked": 6
}
```

---

## Dividend Endpoints

### POST /dividends/record 🔒
Record a dividend payment.

**Request Body:**
```json
{
  "amount": 150.00,
  "monthIndex": 0,
  "source": "Stocks",
  "paymentDate": "2024-01-15T00:00:00Z",
  "reinvested": true
}
```

### GET /dividends/history 🔒
Get dividend payment history.

**Query Parameters:**
- `limit` (optional): Number of records

### GET /dividends/statistics 🔒
Get dividend statistics.

**Response:** `200 OK`
```json
{
  "totalDividends": 1250.00,
  "dividendCount": 8,
  "averageDividend": 156.25,
  "monthlyBreakdown": {
    "0": 150.00,
    "1": 155.00,
    // ...
  },
  "lastDividend": {
    "amount": 180.00,
    "date": "2024-08-15T00:00:00Z",
    "source": "Stocks"
  }
}
```

### GET /dividends/projection 🔒
Get monthly dividend projection based on current portfolio.

**Response:** `200 OK`
```json
{
  "currentPortfolioValue": 25000.00,
  "targetMonthlyYield": 0.60,
  "projectedMonthlyDividend": 150.00,
  "projectedAnnualDividend": 1800.00
}
```

---

## Goal Endpoints

### POST /goals 🔒
Create a new financial goal.

**Request Body:**
```json
{
  "title": "Financial Independence",
  "targetAmount": 1000000.00,
  "targetMonthlyDividend": 5000.00,
  "targetDate": "2035-12-31",
  "milestones": [
    {
      "title": "First R$100k",
      "targetAmount": 100000.00
    },
    {
      "title": "First R$500k",
      "targetAmount": 500000.00
    }
  ]
}
```

### GET /goals 🔒
Get all user goals.

### GET /goals/:id 🔒
Get specific goal details.

### PATCH /goals/:id 🔒
Update a goal.

### DELETE /goals/:id 🔒
Delete a goal.

### POST /goals/calculate-progress 🔒
Calculate progress for all active goals.

### GET /goals/:id/projection 🔒
Get projection for when goal will be reached.

**Response:** `200 OK`
```json
{
  "goalReached": false,
  "monthsToGoal": 48,
  "projectedDate": "2028-12-01T00:00:00Z",
  "currentValue": 25000.00,
  "targetAmount": 100000.00,
  "remaining": 75000.00,
  "monthlyContribution": 1000.00
}
```

---

## Simulation Endpoints

### POST /simulations 🔒
Create a market crash simulation.

**Request Body:**
```json
{
  "name": "Market Crash 2025",
  "crashPercentage": 30,
  "startMonth": 24,
  "recoveryMonths": 18,
  "simulationMonths": 120
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "name": "Market Crash 2025",
  "crashPercentage": 30,
  "recoveryMonths": 18,
  "startMonth": 24,
  "results": [
    {
      "monthIndex": 0,
      "portfolioValue": 10750.00,
      "contributions": 750.00,
      "dividends": 64.50,
      "isCrashPeriod": false
    },
    // ...
  ]
}
```

### GET /simulations 🔒
Get all user simulations.

### GET /simulations/compare 🔒
Compare normal vs mild vs severe crash scenarios.

**Response:** `200 OK`
```json
{
  "normal": {
    "name": "Normal Growth",
    "finalValue": 250000.00,
    "results": [...]
  },
  "mildCrash": {
    "name": "Mild Crisis (-20%)",
    "crashMonth": 24,
    "recoveryMonths": 12,
    "finalValue": 235000.00,
    "results": [...]
  },
  "severeCrash": {
    "name": "Severe Crisis (-40%)",
    "crashMonth": 24,
    "recoveryMonths": 24,
    "finalValue": 215000.00,
    "results": [...]
  }
}
```

### GET /simulations/:id 🔒
Get specific simulation.

### DELETE /simulations/:id 🔒
Delete a simulation.

---

## Error Responses

All endpoints may return these error responses:

**400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

**401 Unauthorized**
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

**404 Not Found**
```json
{
  "statusCode": 404,
  "message": "Resource not found",
  "error": "Not Found"
}
```

**500 Internal Server Error**
```json
{
  "statusCode": 500,
  "message": "Internal server error"
}
```

---

## Rate Limiting

- **Development**: No rate limiting
- **Production**: 100 requests per minute per IP

---

## Pagination

For endpoints that return lists, pagination can be controlled with:
- `limit`: Number of items per page
- `offset`: Number of items to skip

Example: `GET /contributions/history?limit=10&offset=20`

---

## Date Formats

All dates use ISO 8601 format: `YYYY-MM-DDTHH:mm:ss.sssZ`

---

## Currency

All monetary values are in Brazilian Real (BRL) and represented as decimal numbers with 2 decimal places.
