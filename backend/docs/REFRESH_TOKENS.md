# Refresh Tokens - Documentação

## Visão Geral

O sistema de autenticação agora utiliza **access tokens** de curta duração (15 minutos por padrão) e **refresh tokens** de longa duração (7 dias por padrão) para maior segurança.

## Configuração

Adicione as seguintes variáveis ao seu arquivo `.env`:

```env
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d
```

## Endpoints

### 1. Registro (`POST /auth/register`)

Registra um novo usuário e retorna access token e refresh token.

**Request:**
```json
{
  "email": "usuario@example.com",
  "name": "Nome do Usuário",
  "password": "SenhaSegura123!"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "usuario@example.com",
    "name": "Nome do Usuário",
    "createdAt": "2025-12-30T...",
    "updatedAt": "2025-12-30T..."
  },
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "a1b2c3d4e5f6..."
}
```

### 2. Login (`POST /auth/login`)

Autentica um usuário e retorna access token e refresh token.

**Request:**
```json
{
  "email": "usuario@example.com",
  "password": "SenhaSegura123!"
}
```

**Response:**
```json
{
  "user": { ... },
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "a1b2c3d4e5f6..."
}
```

### 3. Renovar Token (`POST /auth/refresh`)

Renova o access token usando um refresh token válido.

**Request:**
```json
{
  "refreshToken": "a1b2c3d4e5f6..."
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "a1b2c3d4e5f6..."
}
```

### 4. Logout (`POST /auth/logout`)

Invalida um refresh token específico (requer autenticação).

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request:**
```json
{
  "refreshToken": "a1b2c3d4e5f6..."
}
```

**Response:**
```json
{
  "message": "Logout realizado com sucesso"
}
```

## Fluxo de Autenticação

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB

    Client->>API: POST /auth/login
    API->>DB: Validar credenciais
    API->>DB: Criar refresh token
    API-->>Client: { access_token, refresh_token }
    
    Note over Client: Armazenar tokens
    
    Client->>API: GET /api/resource (com access_token)
    API-->>Client: Dados do recurso
    
    Note over Client: Access token expira (15min)
    
    Client->>API: POST /auth/refresh (com refresh_token)
    API->>DB: Validar refresh token
    API-->>Client: { access_token, refresh_token }
    
    Client->>API: POST /auth/logout (com refresh_token)
    API->>DB: Deletar refresh token
    API-->>Client: { message: "Logout realizado" }
```

## Implementação no Cliente

### Armazenamento

- **Access Token**: Armazene em memória ou sessionStorage
- **Refresh Token**: Armazene em httpOnly cookie ou localStorage (com cuidado)

### Interceptor de Requisições (Exemplo)

```typescript
// Interceptor para adicionar access token
axios.interceptors.request.use(
  (config) => {
    const token = getAccessToken(); // Pegar do state/storage
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para renovar token quando expirado
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = getRefreshToken();
        const { data } = await axios.post('/auth/refresh', { refreshToken });
        
        setAccessToken(data.access_token);
        originalRequest.headers.Authorization = `Bearer ${data.access_token}`;
        
        return axios(originalRequest);
      } catch (refreshError) {
        // Refresh token inválido, redirecionar para login
        redirectToLogin();
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);
```

## Segurança

### Boas Práticas

1. **Access Token Curto**: Use tokens de curta duração (15 minutos recomendado)
2. **HTTPS**: Sempre use HTTPS em produção
3. **Armazenamento Seguro**: Considere usar httpOnly cookies para refresh tokens
4. **Rotação de Tokens**: Implemente rotação automática de refresh tokens
5. **Limpeza Periódica**: Use o método `cleanupExpiredTokens()` periodicamente

### Limpeza de Tokens Expirados

Execute periodicamente (via cron job ou scheduler):

```typescript
// Exemplo com @nestjs/schedule
@Cron('0 0 * * *') // Diariamente à meia-noite
async cleanupTokens() {
  await this.authService.cleanupExpiredTokens();
}
```

## Schema do Banco de Dados

```prisma
model RefreshToken {
  id        String   @id @default(uuid())
  token     String   @unique
  userId    String
  expiresAt DateTime
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("refresh_tokens")
}
```

## Testes

Execute os testes com:

```bash
npm test -- auth.service.spec.ts
```

## Troubleshooting

### Token Expirado
- **Erro**: `401 Unauthorized`
- **Solução**: Use o endpoint `/auth/refresh` para renovar o access token

### Refresh Token Inválido
- **Erro**: `401 Unauthorized - "Refresh token inválido"`
- **Solução**: Usuário precisa fazer login novamente

### Refresh Token Expirado
- **Erro**: `401 Unauthorized - "Refresh token expirado"`
- **Solução**: Usuário precisa fazer login novamente

## Migration

A tabela de refresh tokens foi criada automaticamente com:

```bash
npx prisma migrate dev --name add_refresh_tokens
```
