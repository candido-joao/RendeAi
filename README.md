# RendeAí

[![CI/CD Pipeline](https://github.com/candido-joao/RendeAi/actions/workflows/ci.yml/badge.svg)](https://github.com/candido-joao/RendeAi/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/typescript-5.3-blue)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/tests-95%20passing-success)](https://github.com/candido-joao/RendeAi/actions)

**Uma plataforma escalável de finanças pessoais focada em investimentos de longo prazo e acumulação de patrimônio baseada em dividendos.**

## 🎯 Filosofia Central

- Regras financeiras são **fixas e opinativas**
- Todos os valores numéricos (contribuições, metas, alocações) são **configuráveis pelo usuário**
- O sistema **orienta iniciantes com padrões seguros**
- Lógica de reinvestimento e regras de acumulação permanecem **imutáveis**

## 🏗 Arquitetura

```text
RendeAí/
├── backend/          # NestJS + Prisma + PostgreSQL
├── web/              # Next.js + React + Tailwind CSS
├── mobile/           # React Native + Expo
└── docs/             # Documentação e arquitetura
```

## 🛠 Stack Tecnológica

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

## 🚀 Início Rápido

### Pré-requisitos

- Node.js 20+
- npm 10+
- PostgreSQL 14+ (ou Docker)

### Instalação

```bash
# 1. Inicie o PostgreSQL com Docker (recomendado)
docker-compose up -d

# Ou instale PostgreSQL localmente:
# Windows: https://www.postgresql.org/download/windows/
# Mac: brew install postgresql

# 2. Instale as dependências para todos os workspaces
npm install

# 3. Configure o banco de dados do backend
cd backend
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed

# 4. Inicie os servidores de desenvolvimento
cd ..
npm run dev
```

### Desenvolvimento Backend

```bash
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

### Desenvolvimento Web

```bash
cd web
npm install
npm run dev
```

### Desenvolvimento Mobile

```bash
cd mobile
npm install
npm start
```

## 📊 Funcionalidades Principais

### Perfis de Risco

- **Conservador**: Baixo risco, retornos estáveis
- **Moderado**: Risco/retorno equilibrado
- **Agressivo**: Alto risco, crescimento máximo

### Parâmetros Configuráveis pelo Usuário

- Valores de contribuição mensal
- Cronograma de escalação de contribuições
- Metas de rendimento de dividendos
- Metas de alocação de portfólio

### Regras Fixas do Sistema

- Contribuições mensais recorrentes
- Escalação de contribuições baseada em tempo
- Reinvestimento automático de dividendos
- Rastreamento cumulativo de portfólio
- Simulações visuais de quedas de mercado

## 🔐 Segurança

- Autenticação baseada em JWT
- Hash seguro de senhas (bcrypt)
- Limitação de taxa
- Validação de entrada
- Proteção CORS

## 📖 Documentação

Consulte a pasta [docs](./docs) para documentação detalhada:

- [Visão Geral da Arquitetura](./docs/architecture.md)
- [Documentação da API](./docs/api.md)
- [Esquema do Banco de Dados](./docs/database.md)
- [Guia de Implantação](./docs/deployment.md)

## 📄 Licença

Proprietário - Todos os direitos reservados

## 👥 Contato

Para dúvidas ou suporte, entre em contato com a equipe de desenvolvimento.
