# 🔧 Guia de Configuração do GitHub - RendeAí

Este guia detalha todas as configurações necessárias no GitHub para aproveitar completamente o CI/CD, proteções de branch e automações implementadas.

## 📋 Índice

1. [Secrets e Variáveis](#secrets-e-variáveis)
2. [Proteções de Branch](#proteções-de-branch)
3. [Configurações de Repositório](#configurações-de-repositório)
4. [Dependabot](#dependabot)
5. [GitHub Actions](#github-actions)
6. [Relatórios de Coverage](#relatórios-de-coverage-100-gratuito)

---

## 🔐 Secrets e Variáveis

**Nenhum secret é obrigatório!** O projeto está configurado para funcionar 100% sem secrets externos.

### Configuração de Coverage (Já Configurado)

**✅ GitHub Actions + Artifacts** - 100% Gratuito para repos privados
- Relatórios salvos como artifacts por 30 dias
- Coverage visível nos logs do workflow
- Relatório HTML completo para download
- **Já está funcionando!** Nada mais a configurar.

### Opções Pagas (NÃO Recomendadas para Repo Privado)

⚠️ **Codecov e Coveralls** custam $10/mês para repositórios privados. Como seu repo é privado e você busca soluções gratuitas, continue usando GitHub Artifacts.

---

## 🛡️ Proteções de Branch

### Proteger a Branch `main`

1. Acesse: `Settings > Branches`
2. Clique em "Add branch protection rule"
3. **Branch name pattern**: `main`

### Configurações Recomendadas:

#### ✅ Require a pull request before merging
- **Require approvals**: 1
- ✅ Dismiss stale pull request approvals when new commits are pushed
- ✅ Require review from Code Owners (se houver CODEOWNERS file)

#### ✅ Require status checks to pass before merging
- ✅ Require branches to be up to date before merging
- **Status checks required**:
  - `backend-tests / Backend Tests & Lint`
  - `web-tests / Web Tests & Lint`
  - `mobile-tests / Mobile Tests & Lint`
  - `security-scan / Security Scan`
  - `summary / Tests Summary`

#### ✅ Require conversation resolution before merging
- Força resolver todos os comentários de review

#### ✅ Require signed commits (Opcional)
- Para maior segurança

#### ✅ Require linear history
- Mantém histórico git limpo

#### ✅ Include administrators
- Mesmo admins devem seguir as regras

#### ❌ Allow force pushes
- **Desligado** para proteger histórico

#### ❌ Allow deletions
- **Desligado** para evitar exclusão acidental

**Salvar**: Clique em "Create" no final da página

### Proteger a Branch `dev`

Repita o processo acima para a branch `dev`, mas com regras um pouco mais relaxadas:

- **Require approvals**: Opcional (0 ou 1)
- Mesmos status checks da main
- Pode permitir força push para dev (opcional)

---

## ⚙️ Configurações de Repositório

### Settings > General

#### Features
- ✅ Issues
- ✅ Projects
- ✅ Discussions (opcional)
- ✅ Wiki (opcional)

#### Pull Requests
- ✅ Allow squash merging
  - **Default to pull request title and description**
- ❌ Allow merge commits (desabilitado para histórico limpo)
- ❌ Allow rebase merging
- ✅ Always suggest updating pull request branches
- ✅ Automatically delete head branches

---

## 🤖 Dependabot

Já está configurado via `.github/dependabot.yml`, mas você pode ajustar:

### Settings > Code security and analysis

#### Dependabot
- ✅ Dependabot alerts (vulnerabilidades)
- ✅ Dependabot security updates (correções automáticas)
- ✅ Dependabot version updates (atualizações de versão)

#### Configurar notificações:

`Settings > Notifications > Dependabot`

- ✅ Email quando PRs são abertos
- ✅ Notificar sobre vulnerabilidades críticas

---

## 🔄 GitHub Actions

### Settings > Actions > General

#### Actions permissions
- ✅ Allow all actions and reusable workflows

#### Workflow permissions
- ✅ Read and write permissions
- ✅ Allow GitHub Actions to create and approve pull requests

#### Artifact and log retention
- **Days**: 30 (ou menos para economizar)

### Configurar Minutos de Execução

**Plano Free**: 2,000 minutos/mês
**Plano Pro**: 3,000 minutos/mês

**Monitorar uso**:
```
Settings > Billing and plans > Plans and usage
```

### Otimizar Uso de Minutos

Nosso workflow está otimizado com:
- ✅ Cache de dependências npm
- ✅ Jobs paralelos
- ✅ Execução apenas em PRs e branches principais

---

## 📊 Relatórios de Coverage (100% Gratuito)

### Opção Recomendada: GitHub Actions + Artifacts

**✅ Já configurado!** O workflow atual já gera relatórios de coverage:

1. **Visualizar Coverage**
   ```bash
   # Localmente
   cd backend
   npm run test:cov
   ```

2. **No GitHub Actions**
   - Acesse: `Actions > Workflow Run > backend-tests`
   - Veja o log completo com tabela de coverage
   - Baixe o artifact `coverage-report` (HTML completo)

3. **Como usar o Coverage Report HTML**
   ```
   Actions > [Seu Workflow Run] > Artifacts > coverage-report.zip
   Baixe > Extraia > Abra index.html no navegador
   ```

### Opção Alternativa: Codecov (Se repo for público)

**💰 Custo**: Gratuito para repos públicos, $10/mês para privados

**Configuração** (apenas se o repo for público):

1. **Acessar Codecov**
   ```
   https://codecov.io/gh/candido-joao/RendeAi
   ```

2. **Configurar Coverage Targets**
   
   Em `Settings` no Codecov:
   
   - **Target**: 80% (mínimo aceitável)
   - **Threshold**: 5% (variação permitida)
   - **Status checks**: Enabled

3. **Comentários automáticos em PRs**
   
   Codecov comenta automaticamente nos PRs com:
   - % de coverage geral
   - % de coverage por arquivo
   - Comparação com branch base
   - Linhas não cobertas

### Opção Alternativa 2: Coveralls (Gratuito para Públicos)

1. **Acessar**: https://coveralls.io
2. Conecte com GitHub
3. Adicione o repositório
4. Copie o token para `COVERALLS_REPO_TOKEN`

5. **Modificar workflow**:
   ```yaml
   - name: Upload coverage to Coveralls
     uses: coverallsapp/github-action@v2
     with:
       github-token: ${{ secrets.GITHUB_TOKEN }}
       path-to-lcov: ./backend/coverage/lcov.info
   ```

### Comparação de Opções

| Solução | Custo | Dashboard | Comentários PR | Configuração |
|---------|-------|-----------|----------------|--------------|
| **GitHub Artifacts** | 🟢 Grátis | ❌ | ❌ | ✅ Já configurado |
| **Codecov** | 🟡 $10/mês privado | ✅ | ✅ | Simples |
| **Coveralls** | 🟢 Grátis público | ✅ | ✅ | Simples |
| **Self-hosted** | 🟢 Grátis | ✅ | Configurável | Complexo |

**Recomendação**: Use GitHub Artifacts (já configurado) e só adicione serviço externo se precisar de dashboard visual ou se o repo for público.

---

## 👥 Colaboradores e Permissões

### Settings > Collaborators

#### Adicionar Colaboradores:

1. Clique em "Add people"
2. Digite o username do GitHub
3. Escolha nível de acesso:
   - **Write**: Pode fazer push, mas deve seguir proteções
   - **Maintain**: Write + pode gerenciar issues/PRs
   - **Admin**: Controle total

#### Recomendação de Níveis:

- **Desenvolvedores**: Write
- **Tech Leads**: Maintain
- **Project Owner**: Admin

---

## 🏷️ Labels

### Settings > Labels

#### Labels Recomendadas:

**Por Tipo**:
- `feat` (azul): Nova funcionalidade
- `fix` (vermelho): Correção de bug
- `docs` (cinza): Documentação
- `refactor` (amarelo): Refatoração
- `test` (verde): Testes
- `chore` (roxo): Manutenção

**Por Prioridade**:
- `priority: critical` (vermelho escuro)
- `priority: high` (laranja)
- `priority: medium` (amarelo)
- `priority: low` (verde)

**Por Status**:
- `status: in-progress` (amarelo)
- `status: blocked` (vermelho)
- `status: review-needed` (laranja)
- `status: ready-to-merge` (verde)

**Especiais**:
- `good first issue` (roxo claro)
- `help wanted` (verde claro)
- `dependencies` (cinza)
- `breaking-change` (vermelho escuro)

---

## 📧 Notificações

### Settings > Notifications

#### Recomendações:

✅ **Habilitar**:
- Pull request reviews
- Pull request pushes
- CI activity
- Dependabot alerts
- Security advisories

❌ **Desabilitar** (para não receber spam):
- Watching
- All repository activity

#### Configurar por Tipo:

```
Your notifications > Custom routing
```

- **Security**: Email imediato
- **CI failures**: Email resumo diário
- **PRs**: Notificação web
- **Issues**: Notificação web

---

## 🔍 Code Scanning (Opcional)

### Settings > Code security and analysis

#### CodeQL analysis
- ✅ Enable (grátis para repos públicos)
- **Languages**: JavaScript, TypeScript
- **Schedule**: Weekly

Isso adiciona análise adicional de segurança automaticamente.

---

## ✅ Checklist de Configuração

Use este checklist para verificar se tudo está configurado:

### Secrets
- [ ] ✅ Nenhum secret necessário (100% gratuito com GitHub Artifacts)

### Branch Protection (main)
- [ ] Require pull request reviews (1 approval)
- [ ] Dismiss stale reviews
- [ ] Require status checks
  - [ ] backend-tests
  - [ ] web-tests
  - [ ] mobile-tests
  - [ ] security-scan
  - [ ] summary
- [ ] Require conversation resolution
- [ ] Require linear history
- [ ] Include administrators
- [ ] Block force pushes
- [ ] Block deletions

### Repository Settings
- [ ] Allow squash merging only
- [ ] Auto-delete head branches
- [ ] Require branches to be up to date

### Security
- [ ] Dependabot alerts enabled
- [ ] Dependabot security updates enabled
- [ ] Code scanning enabled (optional)

### Actions
- [ ] Workflow permissions: Read and write
- [ ] Allow Actions to create PRs

### Coverage
- [ ] ✅ GitHub Artifacts já configurado (100% gratuito)
- [ ] Testar visualização de coverage nos logs do workflow
- [ ] Testar download do artifact HTML
- [ ] Verificar que coverage target (80%) está sendo monitorado

### Collaborators
- [ ] Níveis de acesso configurados

### Labels
- [ ] Labels de tipo criadas
- [ ] Labels de prioridade criadas
- [ ] Labels de status criadas

---

## 🆘 Troubleshooting

### Status checks não aparecem

**Problema**: Os checks do CI não aparecem nas opções de branch protection.

**Solução**:
1. Faça um PR qualquer para disparar o workflow
2. Aguarde o workflow completar
3. Os checks agora aparecerão nas opções

### Coverage report não aparece

**Problema**: Não consigo ver o relatório de coverage nos artifacts.

**Solução**:
1. Verifique se o workflow completou com sucesso
2. Acesse: `Actions > [Workflow Run]`
3. Scroll até "Artifacts" no final da página
4. Se não aparecer, verifique se o job `backend-tests` passou
5. Verifique logs da etapa "Upload Coverage Report as Artifact"
6. Artifacts ficam disponíveis por 30 dias após o workflow

### Workflow falhando por permissões

**Problema**: `Error: Resource not accessible by integration`

**Solução**:
```
Settings > Actions > General > Workflow permissions
✅ Read and write permissions
✅ Allow GitHub Actions to create and approve pull requests
```

### Dependabot não abrindo PRs

**Problema**: Dependabot configurado mas sem PRs.

**Solução**:
1. Verifique se está habilitado em Code security
2. Aguarde a primeira execução (pode levar 24h)
3. Verifique o schedule em `.github/dependabot.yml`

---

## 📚 Recursos Adicionais

- [GitHub Docs - Branch Protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/defining-the-mergeability-of-pull-requests/about-protected-branches)
- [GitHub Actions Best Practices](https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions)
- [Jest Coverage Reports](https://jestjs.io/docs/cli#--coverageboolean)
- [Dependabot Configuration](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file)

---

## 🎓 Próximos Passos

Após concluir todas as configurações:

1. ✅ Teste criando um PR de teste
2. ✅ Verifique se todos os checks executam (backend-tests, web-tests, mobile-tests, security-scan)
3. ✅ Baixe o artifact de coverage e abra o relatório HTML
4. ✅ Tente fazer merge sem approval (deve ser bloqueado)
5. ✅ Adicione um reviewer e obtenha approval
6. ✅ Faça o merge e verifique se a branch é deletada automaticamente
7. ✅ Monitore o uso de minutos do GitHub Actions em `Settings > Billing`

---

**Dúvidas?** Abra uma issue ou consulte o time! 🚀
