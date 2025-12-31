# Health Checks - Documentação

## Visão Geral

A API possui endpoints de health check para monitorar o status da aplicação, banco de dados e recursos do sistema.

## Endpoints

Todos os endpoints de health check estão disponíveis **sem autenticação** e **sem rate limiting**.

### 1. Health Check Completo

**Endpoint:** `GET /health`

Verifica todos os componentes da aplicação:
- ✅ Conexão com banco de dados (Prisma)
- ✅ Uso de memória (Heap e RSS)
- ✅ Espaço em disco

**Response (200 OK):**
```json
{
  "status": "ok",
  "info": {
    "database": {
      "status": "up"
    },
    "memory_heap": {
      "status": "up"
    },
    "memory_rss": {
      "status": "up"
    },
    "storage": {
      "status": "up"
    }
  },
  "error": {},
  "details": {
    "database": {
      "status": "up"
    },
    "memory_heap": {
      "status": "up"
    },
    "memory_rss": {
      "status": "up"
    },
    "storage": {
      "status": "up"
    }
  }
}
```

**Response (503 Service Unavailable):**
```json
{
  "status": "error",
  "info": {
    "memory_heap": {
      "status": "up"
    }
  },
  "error": {
    "database": {
      "status": "down",
      "message": "Connection failed"
    }
  },
  "details": {
    "database": {
      "status": "down",
      "message": "Connection failed"
    },
    "memory_heap": {
      "status": "up"
    }
  }
}
```

### 2. Health Check de Banco de Dados

**Endpoint:** `GET /health/database`

Verifica apenas a conexão com o PostgreSQL.

**Response (200 OK):**
```json
{
  "status": "ok",
  "info": {
    "database": {
      "status": "up"
    }
  },
  "error": {},
  "details": {
    "database": {
      "status": "up"
    }
  }
}
```

### 3. Health Check de Memória

**Endpoint:** `GET /health/memory`

Verifica o uso de memória da aplicação:
- **memory_heap**: Memória heap não deve exceder 300MB
- **memory_rss**: Resident Set Size não deve exceder 300MB

**Response (200 OK):**
```json
{
  "status": "ok",
  "info": {
    "memory_heap": {
      "status": "up"
    },
    "memory_rss": {
      "status": "up"
    }
  },
  "error": {},
  "details": {
    "memory_heap": {
      "status": "up"
    },
    "memory_rss": {
      "status": "up"
    }
  }
}
```

## Status Codes

| Código | Descrição |
|--------|-----------|
| 200 | Todos os checks passaram |
| 503 | Um ou mais checks falharam |

## Uso em Produção

### Docker Health Check

Adicione ao `docker-compose.yml`:

```yaml
services:
  backend:
    image: rendeai-backend
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

### Kubernetes Probes

Configure liveness e readiness probes:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: rendeai-backend
spec:
  containers:
  - name: backend
    image: rendeai-backend:latest
    ports:
    - containerPort: 3001
    livenessProbe:
      httpGet:
        path: /health
        port: 3001
      initialDelaySeconds: 30
      periodSeconds: 10
      timeoutSeconds: 5
      failureThreshold: 3
    readinessProbe:
      httpGet:
        path: /health/database
        port: 3001
      initialDelaySeconds: 10
      periodSeconds: 5
      timeoutSeconds: 3
      failureThreshold: 2
```

### Monitoramento Externo

Use ferramentas como UptimeRobot, Pingdom ou New Relic para monitorar os endpoints:

```bash
# Verificação a cada 5 minutos
curl -f http://api.rendeai.com/health

# Verificação específica do banco
curl -f http://api.rendeai.com/health/database
```

### AWS ELB/ALB

Configure Target Groups com health checks:

```hcl
resource "aws_lb_target_group" "backend" {
  name     = "rendeai-backend-tg"
  port     = 3001
  protocol = "HTTP"
  vpc_id   = aws_vpc.main.id

  health_check {
    enabled             = true
    healthy_threshold   = 2
    interval            = 30
    matcher             = "200"
    path                = "/health"
    port                = "traffic-port"
    protocol            = "HTTP"
    timeout             = 5
    unhealthy_threshold = 2
  }
}
```

## Thresholds Configurados

### Memória
- **Heap**: Máximo 300MB
- **RSS**: Máximo 300MB

### Disco
- **Threshold**: 90% de uso
- Alerta quando o disco atingir 90% de capacidade

### Banco de Dados
- Ping check simples
- Timeout padrão do Prisma

## Customização

Para ajustar os thresholds, edite [health.service.ts](../src/health/health.service.ts):

```typescript
// Aumentar limite de memória para 500MB
() => this.memory.checkHeap('memory_heap', 500 * 1024 * 1024),

// Ajustar threshold de disco para 95%
() => this.disk.checkStorage('storage', {
  path: '/',
  thresholdPercent: 0.95,
}),
```

## Logs

Os health checks não geram logs por padrão para evitar poluição. Para habilitar logs:

```typescript
@Get()
async check() {
  this.logger.debug('Health check requested');
  return this.healthService.check();
}
```

## Alertas

Configure alertas baseados nos status codes:

1. **Alerta Crítico** (503 no /health):
   - Aplicação com problemas graves
   - Pode estar inacessível
   - Requer ação imediata

2. **Alerta Warning** (503 no /health/memory):
   - Uso de memória alto
   - Possível memory leak
   - Investigar e reiniciar se necessário

3. **Alerta Database** (503 no /health/database):
   - Banco de dados inacessível
   - Verificar conectividade
   - Pode afetar todas as operações

## Testes

Teste os endpoints localmente:

```bash
# Health check completo
curl http://localhost:3001/health

# Apenas database
curl http://localhost:3001/health/database

# Apenas memória
curl http://localhost:3001/health/memory

# Com formatação JSON (jq)
curl -s http://localhost:3001/health | jq
```

## Integração com CI/CD

Execute health checks após deploy:

```yaml
# GitHub Actions
- name: Wait for deployment
  run: sleep 30

- name: Health check
  run: |
    response=$(curl -s -o /dev/null -w "%{http_code}" https://api.rendeai.com/health)
    if [ $response != "200" ]; then
      echo "Health check failed with status $response"
      exit 1
    fi
```

## Troubleshooting

### Health check sempre retorna 503

1. Verifique se o banco de dados está acessível
2. Verifique se há recursos suficientes (memória/disco)
3. Verifique logs da aplicação para erros

### Timeout nos health checks

1. Aumente o timeout do load balancer
2. Otimize queries do banco de dados
3. Considere aumentar recursos do servidor

### Memory check sempre falha

1. Identifique memory leaks
2. Aumente o threshold se necessário
3. Configure garbage collection do Node.js
