# 🚀 GitHub Actions - Guia de Uso

## 📋 O que foi implementado

O projeto RendeAí agora possui CI/CD completo através do GitHub Actions. Toda vez que você criar um Pull Request ou fazer push para `main` ou `dev`, o pipeline será executado automaticamente.

## 🔄 Workflows Implementados

### 1. CI/CD Pipeline (`.github/workflows/ci.yml`)

Executa em todos os PRs e pushes para `main` e `dev`.

#### Jobs:

**🧪 backend-tests**
- Instala dependências
- Gera Prisma Client
- Roda migrações no banco de teste
- Executa lint
- Roda testes unitários com coverage
- Envia relatório de coverage para Codecov
- Comenta coverage no PR

**🌐 web-tests**
- Instala dependências
- Executa lint
- Type checking com TypeScript
- Build de produção

**📱 mobile-tests**
- Instala dependências
- Type checking com TypeScript

**🔒 security-scan**
- Escaneia vulnerabilidades com Trivy
- Envia resultados para GitHub Security

**✅ pr-quality-check**
- Valida formato do título do PR (Conventional Commits)
- Verifica arquivos grandes (>5MB)
- Escaneia por secrets vazados

**📊 summary**
- Consolida resultados de todos os jobs
- Falha se algum job falhar

### 2. Dependabot (`.github/dependabot.yml`)

Automatiza atualizações de dependências:
- **Backend**: Toda segunda-feira
- **Web**: Toda segunda-feira
- **Mobile**: Toda segunda-feira
- **GitHub Actions**: Mensalmente

## 🎯 Como Usar

### Criando um Pull Request

1. **Crie uma branch**
```bash
git checkout -b feat/minha-feature
```

2. **Faça suas mudanças e commit**
```bash
git add .
git commit -m "feat: adiciona nova funcionalidade"
```

3. **Push para o GitHub**
```bash
git push origin feat/minha-feature
```

4. **Abra um Pull Request**
- Acesse o repositório no GitHub
- Clique em "Pull requests" > "New pull request"
- Selecione sua branch
- Preencha o template do PR
- Clique em "Create pull request"

5. **Aguarde o CI**
- O GitHub Actions vai rodar automaticamente
- Você verá checks aparecendo no PR
- Todos devem passar (✅) antes de fazer merge

### Status dos Checks

Você verá estes checks no seu PR:

```
✅ backend-tests / Backend Tests & Lint
✅ web-tests / Web Tests & Lint
✅ mobile-tests / Mobile Tests & Lint
✅ security-scan / Security Scan
✅ pr-quality-check / PR Quality Check
✅ summary / Tests Summary
```

### Se algum check falhar

#### Backend Tests Failed ❌

```bash
# Rode os testes localmente
cd backend
npm test

# Veja o que falhou e corrija
# Commit e push novamente
git add .
git commit -m "fix: corrige teste falhando"
git push
```

#### Lint Failed ❌

```bash
# Backend
cd backend
npm run lint

# Web
cd web
npm run lint

# Corrija os problemas e commit
```

#### Type Check Failed ❌

```bash
# Web
cd web
npm run type-check

# Mobile
cd mobile
npx tsc --noEmit

# Corrija os erros de tipo
```

#### PR Title Format Failed ❌

Seu título de PR deve seguir o padrão [Conventional Commits](https://www.conventionalcommits.org/):

```
✅ feat: adiciona autenticação OAuth
✅ fix: corrige cálculo de dividendos
✅ docs: atualiza README
✅ refactor: melhora estrutura de portfolios
✅ test: adiciona testes para goals
✅ chore: atualiza dependências

❌ Adiciona nova feature (não segue padrão)
❌ fixed bug (não segue padrão)
```

Tipos válidos:
- `feat`: Nova funcionalidade
- `fix`: Correção de bug
- `docs`: Documentação
- `style`: Formatação, ponto e vírgula, etc
- `refactor`: Refatoração sem mudança de comportamento
- `perf`: Melhoria de performance
- `test`: Adição ou correção de testes
- `chore`: Manutenção, build, etc

#### Security Scan Failed ❌

Se vulnerabilidades forem encontradas:
1. Veja detalhes na aba "Security" do repositório
2. Atualize dependências vulneráveis
3. Se for falso positivo, crie issue para avaliar

### Coverage Report

Após rodar os testes, um comentário será adicionado no PR com:
- % de coverage geral
- % de coverage por arquivo
- Linhas não cobertas

**Meta**: Mantenha coverage acima de 80%

## 🔐 Secrets Necessários

Para o workflow funcionar completamente, configure estes secrets no GitHub:

### Opcionais (mas recomendados):

1. **CODECOV_TOKEN** (para relatórios de coverage)
   - Acesse [codecov.io](https://codecov.io)
   - Conecte seu repositório
   - Copie o token
   - Adicione em Settings > Secrets > Actions

## 🎨 Badges

Adicione badges no README para mostrar status:

```markdown
[![CI/CD](https://github.com/candido-joao/RendeAi/actions/workflows/ci.yml/badge.svg)](https://github.com/candido-joao/RendeAi/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/candido-joao/RendeAi/branch/main/graph/badge.svg)](https://codecov.io/gh/candido-joao/RendeAi)
```

## 🐛 Debugging

### Ver logs detalhados

1. Acesse a aba "Actions" no GitHub
2. Clique no workflow que falhou
3. Clique no job específico
4. Expanda os steps para ver logs

### Rodar localmente (Act)

Você pode rodar GitHub Actions localmente com [Act](https://github.com/nektos/act):

```bash
# Instalar Act
# Windows (Chocolatey)
choco install act-cli

# Mac
brew install act

# Rodar workflow
act pull_request
```

## 📊 Métricas

Você pode ver métricas do CI/CD em:
- **Actions tab**: Tempo de execução, taxa de sucesso
- **Insights > Actions**: Tendências ao longo do tempo
- **Settings > Actions**: Uso de minutos

## 🚨 Proteções de Branch

Configure proteções de branch recomendadas:

1. Acesse **Settings > Branches**
2. Adicione regra para `main`:
   - ✅ Require status checks to pass before merging
     - ✅ backend-tests
     - ✅ web-tests
     - ✅ mobile-tests
     - ✅ security-scan
   - ✅ Require branches to be up to date before merging
   - ✅ Require pull request reviews before merging (1 aprovação)
   - ✅ Dismiss stale pull request approvals when new commits are pushed
   - ✅ Require linear history
   - ✅ Include administrators

## 💡 Dicas

1. **Rode testes localmente antes de push**
```bash
cd backend && npm test
```

2. **Use pre-commit hooks**
```bash
# Instale husky
npm install -D husky
npx husky install

# Adicione hook
npx husky add .husky/pre-commit "cd backend && npm test"
```

3. **Cache de dependências**
O workflow já usa cache do npm para acelerar builds.

4. **Paralelização**
Todos os jobs rodam em paralelo para maior velocidade.

## 📚 Próximos Passos

- [ ] Adicionar testes E2E
- [ ] Configurar deploy automático em staging
- [ ] Adicionar análise de performance
- [ ] Implementar notificações no Slack/Discord
- [ ] Adicionar testes de carga

## 🤝 Contribuindo

Ao adicionar novos checks ou modificar o workflow:

1. Teste localmente com Act (se possível)
2. Documente mudanças neste arquivo
3. Atualize o template de PR se necessário
4. Notifique o time sobre mudanças importantes

---

**Precisa de ajuda?** Abra uma issue ou pergunte no chat do time! 🙋‍♂️
