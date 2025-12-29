# RendeAí

**A scalable personal finance platform focused on long-term investing and dividend-based wealth accumulation.**

## 🎯 Core Philosophy

- Financial rules are **fixed and opinionated**
- All numeric values (contributions, goals, allocations) are **user-configurable**
- The system **guides beginners with safe defaults**
- Reinvestment logic and accumulation rules remain **immutable**

## 🏗 Architecture

```text
RendeAí/
├── backend/          # NestJS + Prisma + PostgreSQL
├── web/              # Next.js + React + Tailwind CSS
├── mobile/           # React Native + Expo
└── docs/             # Documentation and architecture
```

## 🛠 Tech Stack

### Backend

- **Framework**: NestJS + TypeScript
- **ORM**: Prisma
- **Database**: SQLite (dev), PostgreSQL (prod)
- **Auth**: JWT

### Web

- **Framework**: Next.js 14+ (App Router)
- **UI**: React + Tailwind CSS
- **State**: React Query + Context

### Mobile

- **Framework**: React Native + Expo
- **Navigation**: React Navigation
- **State**: React Query + Context

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL 14+ (ou Docker)

### Installation

```bash
# 1. Inicie o PostgreSQL com Docker (recomendado)
docker-compose up -d

# Ou instale PostgreSQL localmente:
# Windows: https://www.postgresql.org/download/windows/
# Mac: brew install postgresql

# 2. Install dependencies for all workspaces
npm install

# 3. Setup backend database
cd backend
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed

# 4. Start development servers
cd ..
npm run dev
```

### Backend Development

```bash
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

### Web Development

```bash
cd web
npm install
npm run dev
```

### Mobile Development

```bash
cd mobile
npm install
npm start
```

## 📊 Core Features

### Risk Profiles

- **Conservative**: Low-risk, stable returns
- **Moderate**: Balanced risk/reward
- **Aggressive**: High-risk, maximum growth

### User-Configurable Parameters

- Monthly contribution amounts
- Contribution escalation schedule
- Dividend yield goals
- Portfolio allocation targets

### Fixed System Rules

- Monthly recurring contributions
- Time-based contribution escalation
- Automatic dividend reinvestment
- Cumulative portfolio tracking
- Visual-only market crash simulations

## 🔐 Security

- JWT-based authentication
- Secure password hashing (bcrypt)
- Rate limiting
- Input validation
- CORS protection

## 📖 Documentation

See the [docs](./docs) folder for detailed documentation:

- [Architecture Overview](./docs/architecture.md)
- [API Documentation](./docs/api.md)
- [Database Schema](./docs/database.md)
- [Deployment Guide](./docs/deployment.md)

## 📄 License

Proprietary - All rights reserved

## 👥 Contact

For questions or support, please contact the development team.
