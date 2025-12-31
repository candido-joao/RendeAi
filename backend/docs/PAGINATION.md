# Paginação - Guia de Uso

## Visão Geral

Todos os endpoints que retornam listas agora suportam paginação padronizada usando query parameters.

## Query Parameters

| Parâmetro | Tipo | Padrão | Descrição |
|-----------|------|--------|-----------|
| `page` | number | 1 | Número da página (começa em 1) |
| `limit` | number | 10 | Número de itens por página (máximo: 100) |

## Formato de Resposta

Todos os endpoints paginados retornam o seguinte formato:

```json
{
  "data": [
    // Array de itens
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 150,
    "totalPages": 15,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### Campos de Metadata

- **page**: Página atual
- **limit**: Itens por página
- **total**: Total de itens disponíveis
- **totalPages**: Total de páginas
- **hasNextPage**: Indica se existe próxima página
- **hasPrevPage**: Indica se existe página anterior

## Endpoints com Paginação

### 1. Histórico de Contribuições

**Endpoint:** `GET /api/v1/contributions/history`

**Exemplos:**

```bash
# Primeira página com 10 itens (padrão)
GET /api/v1/contributions/history

# Segunda página com 20 itens
GET /api/v1/contributions/history?page=2&limit=20

# Primeira página com 50 itens
GET /api/v1/contributions/history?limit=50
```

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "amount": "1000.00",
      "monthIndex": 5,
      "date": "2025-05-01T00:00:00.000Z",
      ...
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 48,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### 2. Histórico de Dividendos

**Endpoint:** `GET /api/v1/dividends/history`

**Exemplos:**

```bash
# Primeira página
GET /api/v1/dividends/history

# Terceira página com 25 itens
GET /api/v1/dividends/history?page=3&limit=25
```

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "amount": "50.00",
      "paymentDate": "2025-12-01T00:00:00.000Z",
      "source": "VALE3",
      ...
    }
  ],
  "meta": {
    "page": 3,
    "limit": 25,
    "total": 120,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPrevPage": true
  }
}
```

### 3. Lista de Metas

**Endpoint:** `GET /api/v1/goals`

**Exemplos:**

```bash
# Todas as metas (sem paginação)
GET /api/v1/goals

# Primeira página com 5 metas
GET /api/v1/goals?page=1&limit=5
```

**Response com Paginação:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Aposentadoria",
      "targetAmount": "1000000.00",
      "currentValue": 50000.00,
      "progress": 5.0,
      ...
    }
  ],
  "meta": {
    "page": 1,
    "limit": 5,
    "total": 12,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

## Implementação no Cliente

### React/TypeScript

```typescript
interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// Hook personalizado
function usePagination<T>(
  fetchFn: (page: number, limit: number) => Promise<PaginatedResponse<T>>,
  initialLimit = 10
) {
  const [data, setData] = useState<T[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchPage = async (page: number) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetchFn(page, initialLimit);
      setData(response.data);
      setMeta(response.meta);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  return { data, meta, loading, error, fetchPage };
}

// Uso
function ContributionsHistory() {
  const { data, meta, loading, fetchPage } = usePagination(
    (page, limit) => 
      api.get(`/contributions/history?page=${page}&limit=${limit}`),
    20
  );

  useEffect(() => {
    fetchPage(1);
  }, []);

  return (
    <div>
      {loading && <Spinner />}
      {data.map(item => <Item key={item.id} data={item} />)}
      
      {meta && (
        <Pagination
          currentPage={meta.page}
          totalPages={meta.totalPages}
          onPageChange={fetchPage}
          hasNext={meta.hasNextPage}
          hasPrev={meta.hasPrevPage}
        />
      )}
    </div>
  );
}
```

### Componente de Paginação

```typescript
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  hasNext: boolean;
  hasPrev: boolean;
}

function Pagination({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  hasNext, 
  hasPrev 
}: PaginationProps) {
  return (
    <div className="pagination">
      <button 
        disabled={!hasPrev}
        onClick={() => onPageChange(currentPage - 1)}
      >
        Anterior
      </button>
      
      <span>
        Página {currentPage} de {totalPages}
      </span>
      
      <button 
        disabled={!hasNext}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Próxima
      </button>
    </div>
  );
}
```

## Validações

### Limites

- **Página mínima**: 1
- **Limite mínimo**: 1
- **Limite máximo**: 100

### Erros

Se valores inválidos forem fornecidos, a API retornará um erro 400:

```json
{
  "statusCode": 400,
  "message": [
    "page must not be less than 1",
    "limit must not be greater than 100"
  ],
  "error": "Bad Request"
}
```

## Melhores Práticas

1. **Defina um limite razoável**: Use limites entre 10-50 para melhor performance
2. **Cache de páginas**: Implemente cache no frontend para páginas já visitadas
3. **Loading states**: Sempre mostre indicadores de carregamento
4. **Navegação**: Forneça botões de próxima/anterior e seleção direta de página
5. **Total de itens**: Mostre ao usuário quantos itens existem no total

## Performance

A paginação usa:
- `skip` e `take` do Prisma para queries otimizadas
- `Promise.all` para buscar dados e contagem em paralelo
- Índices no banco de dados para ordenação eficiente

## Compatibilidade

Para endpoints que anteriormente usavam `limit` simples, a paginação mantém compatibilidade:
- Sem parâmetros: retorna dados paginados (página 1, limite 10)
- Com parâmetros: usa a nova estrutura de paginação

## Swagger/OpenAPI

A documentação automática do Swagger mostra todos os parâmetros de paginação com:
- Tipos corretos
- Valores padrão
- Validações
- Exemplos de resposta

Acesse `/api/docs` para ver a documentação interativa.
