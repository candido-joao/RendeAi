# Getting Started with RendeAí

Welcome! This guide will help you set up and run RendeAí locally.

## Quick Start

### Prerequisites

Make sure you have these installed:

- **Node.js** 20 or higher ([Download](https://nodejs.org/))
- **npm** 10 or higher (included with Node.js)
- **PostgreSQL** 14+ (see [INSTALL_POSTGRES.md](INSTALL_POSTGRES.md) for detailed setup)
- **Git** ([Download](https://git-scm.com/))

### Quick Setup with Docker (Recommended)

1. **Install Docker Desktop**
   - Download: <https://www.docker.com/products/docker-desktop/>
   - Start Docker Desktop

2. **Start PostgreSQL**

   ```bash
   docker-compose up -d
   ```

### Installation

1. **Clone the repository**

   ```bash
   git clone <your-repo-url>
   cd RendeAí
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up the backend**

   ```bash
   cd backend
   
   # Create environment file (already configured for Docker PostgreSQL)
   # If not using Docker, edit .env with your PostgreSQL credentials
   
   # Generate Prisma client
   npm run prisma:generate
   
   # Run database migrations
   npm run prisma:migrate
   
   # Seed the database
   npm run prisma:seed
   ```

4. **Start the development servers**

   **Option A - All at once (from root):**

   ```bash
   npm run dev
   ```
   
   **Option B - Separate terminals:**
   
   **Terminal 1 - Backend:**

   ```bash
   cd backend
   npm run dev
   ```
   
   Backend will run on `http://localhost:3001`
   
   **Terminal 2 - Web:**

   ```bash
   cd web
   npm run dev
   ```
   
   Web app will run on `http://localhost:3000`

5. **Open your browser**
   
   Navigate to `http://localhost:3000` and create an account!

## Project Structure

```text
RendeAí/
├── backend/              # NestJS API server
│   ├── prisma/          # Database schema and migrations
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── auth/        # Authentication (JWT)
│       ├── users/       # User management
│       ├── profiles/    # User profiles & risk profiles
│       ├── contributions/ # Monthly contributions
│       ├── portfolios/  # Portfolio tracking
│       ├── dividends/   # Dividend management
│       ├── goals/       # Financial goals
│       └── simulations/ # Market crash simulations
│
├── web/                 # Next.js web application
│   └── src/
│       ├── app/         # Pages (App Router)
│       ├── components/  # React components
│       ├── lib/         # Utilities and API client
│       └── store/       # State management
│
├── mobile/              # React Native + Expo app
│   └── app/
│       ├── (tabs)/      # Bottom tab navigation
│       └── index.tsx    # Entry point
│
└── docs/                # Documentation
    ├── architecture.md  # System architecture
    ├── api.md          # API documentation
    ├── database.md     # Database schema
    └── deployment.md   # Deployment guide
```

## Understanding the App

### Core Concepts

### 1. Risk Profiles

- Choose Conservative, Moderate, or Aggressive
- Each has default allocations and dividend targets
- You can customize everything after onboarding

### 2. Monthly Contributions

- Set up recurring monthly investments
- Configure escalation (increase over time)
- System tracks all contributions automatically

### 3. Portfolio

- Automatically allocated across:
  - Stocks
  - Funds
  - Fixed Income
- Track total value, contributions, and dividends

### 4. Dividends

- Record dividend payments
- Automatically reinvested by default
- Track yield over time

### 5. Goals

- Set financial targets
- Create milestones
- Track progress automatically

### 6. Simulations

- Visualize market crash scenarios
- See recovery timelines
- Compare different strategies

## First Steps

### 1. Register an Account

Navigate to `http://localhost:3000/register` and create your account.

### 2. Complete Onboarding

After registration, you'll be guided through:

- **Step 1**: Select your risk profile
- **Step 2**: Enter financial information
- **Step 3**: Review and confirm

### 3. Explore the Dashboard

The dashboard shows:

- Total portfolio value
- Total invested
- Total dividends received
- Active goals
- Portfolio allocation

### 4. Record Your First Contribution

1. Click "Contribuições"
2. Enter month index (0 for first month)
3. System calculates amount based on your rules
4. Portfolio updates automatically

### 5. Set a Financial Goal

1. Click "Metas"
2. Create a new goal
3. Set target amount and optional milestones
4. Watch progress update as you contribute

## API Exploration

### Swagger Documentation

Visit `http://localhost:3001/api/docs` to:

- Browse all API endpoints
- Test requests directly
- See request/response schemas

### Example API Calls

**Get Portfolio Summary:**

```bash
curl http://localhost:3001/api/v1/portfolios/summary \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Record Contribution:**

```bash
curl -X POST http://localhost:3001/api/v1/contributions/record \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"monthIndex": 0}'
```

## Common Tasks

### View Database

```bash
cd backend
pnpm prisma:studio
```

Opens a visual database browser at `http://localhost:5555`

### Reset Database

```bash
cd backend
pnpm prisma migrate reset
pnpm prisma:seed
```

**Warning**: This deletes all data!

### Check for Errors

Backend logs appear in the terminal where you ran `pnpm dev`

### Update Dependencies

```bash
pnpm update
```

## Development Workflow

### Making Changes

**Backend:**

1. Edit files in `backend/src/`
2. Server auto-restarts (watch mode)
3. Test at `http://localhost:3001`

**Web:**

1. Edit files in `web/src/`
2. Browser auto-refreshes (hot reload)
3. View at `http://localhost:3000`

**Database Schema:**

1. Edit `backend/prisma/schema.prisma`
2. Run `pnpm prisma migrate dev --name change_description`
3. Prisma client regenerates automatically

### Running Tests

```bash
# Backend
cd backend
npm test

# Web
cd web
npm test
```

## Troubleshooting

### Port Already in Use

**Error**: `Port 3001 is already in use`

**Solution**:

```bash
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:3001 | xargs kill -9
```

### Database Connection Error

**Error**: `Can't reach database server`

**Solution**:

- Check `backend/.env` has correct `DATABASE_URL`
- For SQLite (default), ensure file path is correct
- For PostgreSQL, ensure database is running

### Prisma Client Not Found

**Error**: `Cannot find module '@prisma/client'`

**Solution**:

```bash
cd backend
npm run prisma:generate
```

### Module Not Found

**Error**: `Cannot find module 'something'`

**Solution**:

```bash
npm install
```

## Next Steps

### Learn More

- Read [Architecture Documentation](./docs/architecture.md)
- Explore [API Documentation](./docs/api.md)
- Review [Database Schema](./docs/database.md)
- Check [Deployment Guide](./docs/deployment.md)

### Customize

- Modify risk profile defaults in `backend/prisma/seed.ts`
- Customize UI colors in `web/tailwind.config.js`
- Add new endpoints in `backend/src/`
- Create new pages in `web/src/app/`

### Extend

Ideas for enhancements:

- Real-time stock prices integration
- Tax calculation features
- Expense tracking
- Budget planning tools
- Investment recommendations
- Social features

## Getting Help

### Resources

- **Swagger UI**: `http://localhost:3001/api/docs`
- **Prisma Studio**: `http://localhost:5555`
- **Documentation**: `/docs` folder

### Common Questions

**Q: Can I use a different database?**
A: Yes! Edit `DATABASE_URL` in `backend/.env`. Prisma supports PostgreSQL, MySQL, SQLite, SQL Server, MongoDB.

**Q: How do I add new API endpoints?**
A: Create a module in `backend/src/`, add controller, service, and DTOs. See existing modules as examples.

**Q: Can I customize the risk profiles?**
A: Yes! Edit `backend/prisma/seed.ts` and re-run `npm run prisma:seed`.

**Q: How do I deploy this?**
A: See [Deployment Guide](./docs/deployment.md) for detailed instructions.

## Support

For issues or questions:

1. Check existing documentation
2. Review API docs at `/api/docs`
3. Inspect database with Prisma Studio
4. Check server logs for errors

---

### Happy Investing! 🚀
