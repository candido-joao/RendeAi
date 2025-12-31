# Validação de Contribuições Duplicadas

## Visão Geral

O sistema agora possui validação contra contribuições duplicadas, impedindo que um usuário registre mais de uma contribuição para o mesmo mês.

## Como Funciona

### Constraint no Banco de Dados

Foi adicionado um índice único composto no modelo `Contribution`:

```prisma
@@unique([userId, monthIndex, isProjected])
```

Este índice garante que:
- Um usuário não pode ter duas contribuições **reais** (`isProjected: false`) para o mesmo `monthIndex`
- Um usuário não pode ter duas contribuições **projetadas** (`isProjected: true`) para o mesmo `monthIndex`
- Mas pode ter UMA contribuição real E UMA projetada para o mesmo mês (casos diferentes)

### Validação na Aplicação

Ambos os métodos de criação de contribuição verificam duplicatas antes de tentar inserir:

#### 1. `createContribution()` - Criação Manual

```typescript
// Verifica se já existe uma contribuição para o mês
const existingContribution = await this.prisma.contribution.findFirst({
  where: {
    userId,
    monthIndex: dto.monthIndex,
    isProjected: false,
  },
});

if (existingContribution) {
  throw new ForbiddenException(
    `Já existe uma contribuição registrada para o mês ${dto.monthIndex}. ` +
    `Use o endpoint de atualização (PUT /contributions/${existingContribution.id}) para modificá-la.`
  );
}
```

#### 2. `recordContribution()` - Criação Automática

```typescript
// Verifica se já existe uma contribuição para o mês
const existingContribution = await this.prisma.contribution.findFirst({
  where: {
    userId,
    monthIndex,
    isProjected: false,
  },
});

if (existingContribution) {
  throw new ForbiddenException(
    `Já existe uma contribuição registrada para o mês ${monthIndex}. ` +
    `Use o endpoint de atualização (PUT /contributions/${existingContribution.id}) para modificá-la.`
  );
}
```

## Comportamento da API

### ✅ Cenário 1: Primeira Contribuição para o Mês

**Request:**
```bash
POST /api/v1/contributions
{
  "monthIndex": 0,
  "amount": 300.00,
  "stocksAmount": 150.00,
  "fundsAmount": 90.00,
  "fixedIncomeAmount": 60.00
}
```

**Response:** `201 Created`
```json
{
  "id": "contribution-123",
  "userId": "user-456",
  "monthIndex": 0,
  "amount": 300.00,
  ...
}
```

### ❌ Cenário 2: Tentativa de Duplicar Contribuição

**Request:**
```bash
POST /api/v1/contributions
{
  "monthIndex": 0,  // Mesmo mês da contribuição anterior
  "amount": 400.00,
  "stocksAmount": 200.00,
  "fundsAmount": 120.00,
  "fixedIncomeAmount": 80.00
}
```

**Response:** `403 Forbidden`
```json
{
  "statusCode": 403,
  "message": "Já existe uma contribuição registrada para o mês 0. Use o endpoint de atualização (PUT /contributions/contribution-123) para modificá-la.",
  "error": "Forbidden"
}
```

### ✅ Cenário 3: Atualização da Contribuição Existente

**Request:**
```bash
PUT /api/v1/contributions/contribution-123
{
  "amount": 400.00,
  "stocksAmount": 200.00,
  "fundsAmount": 120.00,
  "fixedIncomeAmount": 80.00
}
```

**Response:** `200 OK`
```json
{
  "id": "contribution-123",
  "userId": "user-456",
  "monthIndex": 0,
  "amount": 400.00,
  ...
}
```

## Mensagens de Erro

### ForbiddenException (403)

Retornada quando se tenta criar uma contribuição duplicada:

```
Já existe uma contribuição registrada para o mês {monthIndex}.
Use o endpoint de atualização (PUT /contributions/{id}) para modificá-la.
```

A mensagem inclui:
- O `monthIndex` da contribuição duplicada
- O ID da contribuição existente para facilitar a atualização
- Instruções claras sobre como proceder

## Tratamento no Frontend

### Exemplo: React com Axios

```typescript
try {
  await axios.post('/api/v1/contributions', contributionData);
  toast.success('Contribuição registrada com sucesso!');
} catch (error) {
  if (error.response?.status === 403) {
    const message = error.response.data.message;
    
    // Extrair ID da mensagem de erro
    const match = message.match(/PUT \/contributions\/([a-f0-9-]+)/);
    const existingId = match?.[1];
    
    // Perguntar ao usuário se deseja atualizar
    const shouldUpdate = await confirm(
      'Já existe uma contribuição para este mês. Deseja atualizá-la?'
    );
    
    if (shouldUpdate && existingId) {
      // Fazer PUT em vez de POST
      await axios.put(`/api/v1/contributions/${existingId}`, contributionData);
      toast.success('Contribuição atualizada com sucesso!');
    }
  } else {
    toast.error('Erro ao registrar contribuição');
  }
}
```

### Exemplo: Next.js com Server Actions

```typescript
'use server'

export async function createOrUpdateContribution(data: ContributionData) {
  try {
    const response = await fetch('/api/v1/contributions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    if (response.status === 403) {
      const error = await response.json();
      
      // Retornar informações sobre a duplicata
      return {
        status: 'duplicate',
        message: error.message,
        existingId: extractIdFromMessage(error.message),
      };
    }
    
    return { status: 'created', data: await response.json() };
  } catch (error) {
    return { status: 'error', message: 'Erro ao processar contribuição' };
  }
}
```

## Migration

A migration `20251230230952_add_unique_constraint_contribution` foi aplicada para adicionar o índice único:

```sql
CREATE UNIQUE INDEX "contributions_userId_monthIndex_isProjected_key" 
ON "contributions"("userId", "monthIndex", "isProjected");
```

### Verificar Status da Migration

```bash
npx prisma migrate status
```

### Rollback (se necessário)

```bash
# Reverter última migration
npx prisma migrate resolve --rolled-back 20251230230952_add_unique_constraint_contribution

# Remover constraint manualmente
psql -U postgres -d rendeai -c "DROP INDEX IF EXISTS contributions_userId_monthIndex_isProjected_key;"
```

## Testes

Foram adicionados testes para verificar a validação de duplicatas:

### `recordContribution()`

```typescript
it('should throw ForbiddenException if contribution already exists for month', async () => {
  mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
  mockPrismaService.contribution.findFirst.mockResolvedValue(mockContribution);

  await expect(service.recordContribution(userId, monthIndex)).rejects.toThrow(ForbiddenException);
  await expect(service.recordContribution(userId, monthIndex)).rejects.toThrow(
    /Já existe uma contribuição registrada para o mês/,
  );
});
```

### `createContribution()`

```typescript
it('should throw ForbiddenException if contribution already exists for month', async () => {
  mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
  mockPrismaService.contribution.findFirst.mockResolvedValue(mockContribution);

  await expect(service.createContribution('user-1', createDto)).rejects.toThrow(
    /Já existe uma contribuição registrada para o mês/,
  );
});
```

### Executar Testes

```bash
# Testes específicos de contribuições
npm test -- contributions.service.spec.ts

# Todos os testes
npm test

# Testes com cobertura
npm run test:cov
```

## Considerações de Performance

### Índice Otimizado

O índice único composto `[userId, monthIndex, isProjected]` é eficiente porque:

1. **userId** é o primeiro campo (mais seletivo para queries por usuário)
2. **monthIndex** é usado nas buscas e ordenações
3. **isProjected** diferencia contribuições reais de projetadas

### Query Performance

```sql
-- Query otimizada pelo índice
EXPLAIN ANALYZE
SELECT * FROM contributions 
WHERE "userId" = 'user-123' 
  AND "monthIndex" = 5 
  AND "isProjected" = false;

-- Resultado esperado: Index Scan usando contributions_userId_monthIndex_isProjected_key
```

## Boas Práticas

### 1. Verificar Antes de Criar

Sempre verifique se existe uma contribuição antes de tentar criar:

```typescript
// ❌ Não faça isso
try {
  await createContribution(data);
} catch (error) {
  if (error.code === 'P2002') { // Unique constraint violation
    // Tratar erro
  }
}

// ✅ Faça isso
const existing = await checkExistingContribution(userId, monthIndex);
if (existing) {
  // Oferecer opção de atualizar
  await updateContribution(existing.id, data);
} else {
  await createContribution(data);
}
```

### 2. Comunicação Clara com Usuário

Sempre informe o usuário sobre contribuições duplicadas e ofereça alternativas:

```typescript
if (error.status === 403 && error.message.includes('Já existe uma contribuição')) {
  showDialog({
    title: 'Contribuição Duplicada',
    message: 'Você já registrou uma contribuição para este mês.',
    actions: [
      { label: 'Atualizar Existente', onClick: () => updateExisting() },
      { label: 'Ver Detalhes', onClick: () => viewDetails() },
      { label: 'Cancelar', onClick: () => close() },
    ],
  });
}
```

### 3. Validação no Frontend

Previna duplicatas antes de fazer a requisição:

```typescript
const { data: existingContributions } = await getContributions();
const hasContributionForMonth = existingContributions.some(
  c => c.monthIndex === newContribution.monthIndex
);

if (hasContributionForMonth) {
  // Mostrar aviso e opcões
  return;
}
```

## FAQ

**P: Posso ter uma contribuição real e uma projetada para o mesmo mês?**
R: Sim, o índice único permite isso pois inclui o campo `isProjected`.

**P: O que acontece se eu tentar criar uma contribuição duplicada via SQL direto?**
R: O PostgreSQL vai retornar um erro de violação de constraint única.

**P: Como faço para substituir uma contribuição existente?**
R: Use o endpoint `PUT /contributions/{id}` com os novos dados.

**P: A validação funciona em transações?**
R: Sim, tanto a validação na aplicação quanto o índice único funcionam corretamente em transações.

**P: E se eu quiser registrar múltiplas contribuições no mesmo mês?**
R: O sistema não permite isso por design. Se precisar, some os valores e crie uma única contribuição.
