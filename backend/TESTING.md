# 🧪 Guia de Testes - RendeAí

## 📋 Visão Geral

Este guia cobre a estratégia de testes do projeto RendeAí, incluindo configuração, execução e melhores práticas.

## 🎯 Filosofia de Testes

- **Testes são obrigatórios** para todo código novo
- **Coverage mínimo**: 80% para código crítico (services)
- **TDD quando possível**: Escreva testes antes do código
- **Testes devem ser rápidos**: < 10 segundos para suite completa

## 🏗 Estrutura de Testes

### Backend

```
backend/src/
├── auth/
│   ├── auth.service.ts
│   └── auth.service.spec.ts        # Testes unitários
├── contributions/
│   ├── contributions.service.ts
│   └── contributions.service.spec.ts
└── ...
```

### Tipos de Testes

1. **Unit Tests** (`.spec.ts`)
   - Testam unidades isoladas (services, utils)
   - Usam mocks para dependências
   - Devem ser rápidos (< 100ms cada)

2. **Integration Tests** (`.integration.spec.ts`)
   - Testam múltiplos componentes juntos
   - Usam banco de dados real (ou container)
   - Podem ser mais lentos

3. **E2E Tests** (`test/` folder)
   - Testam fluxos completos
   - Simulam comportamento real do usuário
   - Mais lentos, menos frequentes

## 🚀 Executando Testes

### Backend

```bash
cd backend

# Rodar todos os testes
npm test

# Rodar com watch mode (desenvolvimento)
npm run test:watch

# Rodar com coverage
npm run test:cov

# Rodar testes E2E
npm run test:e2e
```

### Web

```bash
cd web

# Rodar testes (quando implementados)
npm test

# Type checking
npm run type-check
```

### CI/CD

Os testes rodam automaticamente em:
- Todo Pull Request para `main` ou `dev`
- Todo push para `main` ou `dev`

## 📝 Escrevendo Testes

### Padrão de Teste

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { MyService } from './my.service';
import { MyDependency } from '../my-dependency/my-dependency.service';

describe('MyService', () => {
  let service: MyService;
  let dependency: MyDependency;

  // Mock da dependência
  const mockDependency = {
    someMethod: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MyService,
        {
          provide: MyDependency,
          useValue: mockDependency,
        },
      ],
    }).compile();

    service = module.get<MyService>(MyService);
    dependency = module.get<MyDependency>(MyDependency);

    // Limpar mocks entre testes
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('myMethod', () => {
    it('should do something successfully', async () => {
      // Arrange
      mockDependency.someMethod.mockResolvedValue('result');
      
      // Act
      const result = await service.myMethod();
      
      // Assert
      expect(result).toBe('expected');
      expect(dependency.someMethod).toHaveBeenCalledWith('args');
    });

    it('should throw error when something fails', async () => {
      // Arrange
      mockDependency.someMethod.mockRejectedValue(new Error('Failed'));
      
      // Act & Assert
      await expect(service.myMethod()).rejects.toThrow('Expected error');
    });
  });
});
```

### Boas Práticas

#### ✅ Faça

- **Arrange-Act-Assert**: Organize testes em 3 seções claras
- **Um conceito por teste**: Cada teste valida uma coisa
- **Nomes descritivos**: `should throw NotFoundException when user not found`
- **Mock externo**: Mock de banco, APIs, serviços externos
- **Teste edge cases**: Valores null, undefined, empty arrays
- **Teste erros**: Valide comportamento em cenários de erro

#### ❌ Não Faça

- **Não teste implementação**: Teste comportamento, não detalhes internos
- **Não compartilhe estado**: Cada teste deve ser independente
- **Não use timers reais**: Use `jest.useFakeTimers()`
- **Não ignore testes**: Fix ou delete, nunca deixe `xit` ou `xdescribe`
- **Não teste código de terceiros**: Confie que libs funcionam

### Exemplos de Casos de Teste

#### 1. Teste de Criação

```typescript
it('should create a new contribution', async () => {
  mockPrismaService.contribution.create.mockResolvedValue(mockContribution);
  
  const result = await service.createContribution(userId, dto);
  
  expect(result).toEqual(mockContribution);
  expect(prismaService.contribution.create).toHaveBeenCalledWith({
    data: expect.objectContaining({
      userId,
      amount: dto.amount,
    }),
  });
});
```

#### 2. Teste de Exceção

```typescript
it('should throw NotFoundException if portfolio not found', async () => {
  mockPrismaService.portfolio.findUnique.mockResolvedValue(null);
  
  await expect(service.getPortfolio('user-1')).rejects.toThrow(NotFoundException);
  await expect(service.getPortfolio('user-1')).rejects.toThrow('Portfolio not found');
});
```

#### 3. Teste de Cálculo

```typescript
it('should calculate contribution correctly with escalation', () => {
  const result = service.calculateContributionForMonth(
    1000, // base
    24,   // month 24
    ContributionEscalationType.ANNUAL,
    100,  // escalation amount
    12,   // frequency
  );
  
  // 24 months / 12 = 2 escalations = 1000 + (2 * 100)
  expect(result).toBe(1200);
});
```

## 📊 Coverage

### Metas de Coverage

- **Services**: 90%+ (lógica de negócio crítica)
- **Controllers**: 80%+ (validação e roteamento)
- **DTOs/Entities**: N/A (sem lógica)
- **Global**: 80%+

### Ver Coverage

```bash
npm run test:cov
# Abre coverage/lcov-report/index.html no browser
```

### CI/CD Coverage

O GitHub Actions automaticamente:
- Gera relatório de coverage
- Comenta no PR com % de coverage
- Falha se coverage cair abaixo do mínimo

## 🔧 Configuração

### Jest Config (backend/package.json)

```json
{
  "jest": {
    "moduleFileExtensions": ["js", "json", "ts"],
    "rootDir": "src",
    "testRegex": ".*\\.spec\\.ts$",
    "transform": {
      "^.+\\.(t|j)s$": "ts-jest"
    },
    "collectCoverageFrom": [
      "**/*.(t|j)s"
    ],
    "coverageDirectory": "../coverage",
    "testEnvironment": "node",
    "coverageThreshold": {
      "global": {
        "branches": 70,
        "functions": 80,
        "lines": 80,
        "statements": 80
      }
    }
  }
}
```

## 🐛 Debugging Testes

### VS Code

Adicione em `.vscode/launch.json`:

```json
{
  "type": "node",
  "request": "launch",
  "name": "Jest Current File",
  "program": "${workspaceFolder}/node_modules/.bin/jest",
  "args": [
    "${fileBasenameNoExtension}",
    "--config",
    "jest.config.js"
  ],
  "console": "integratedTerminal",
  "internalConsoleOptions": "neverOpen"
}
```

### Rodar teste específico

```bash
# Por arquivo
npm test -- auth.service.spec.ts

# Por describe
npm test -- --testNamePattern="AuthService"

# Por it
npm test -- --testNamePattern="should login user"
```

## 📚 Recursos Adicionais

- [Jest Documentation](https://jestjs.io/)
- [NestJS Testing](https://docs.nestjs.com/fundamentals/testing)
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)

## 🤝 Contribuindo

Ao adicionar novo código:

1. ✅ Escreva testes primeiro (TDD)
2. ✅ Rode `npm test` antes de commitar
3. ✅ Mantenha coverage acima de 80%
4. ✅ Documente casos de teste complexos
5. ✅ Revise testes em code review

---

**Lembre-se**: Testes são documentação executável. Escreva-os pensando em quem vai ler!
