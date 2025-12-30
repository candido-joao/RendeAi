'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Head from 'next/head'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/auth'
import { useThemeStore } from '@/store/theme'
import { profileApi } from '@/lib/api'
import AppLayout from '@/components/AppLayout'
import { Tooltip } from '@/components/Tooltip'
import { Sun, Moon } from 'lucide-react'
import CurrencyInput from '@/components/CurrencyInput'
import { parseCurrencyInput } from '@/lib/utils'

type RiskProfileType = 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE'
type EscalationType = 'NONE' | 'ANNUAL' | 'BIANNUAL' | 'MILESTONE'

interface RiskProfile {
  type: RiskProfileType
  name: string
  description: string
  defaultMonthlyContribution: number
  defaultDividendYieldGoal: number
  defaultStocksAllocation: number
  defaultFundsAllocation: number
  defaultFixedIncomeAllocation: number
}

interface ProfileData {
  riskProfileType: RiskProfileType
  monthlyIncome: number
  currentSavings: number
  contributionRules: {
    monthlyAmount: number
    escalationType: EscalationType
    escalationAmount: number
    escalationFrequency: number
  }
  allocationRules: Array<{
    stocksPercentage: number
    fundsPercentage: number
    fixedIncomePercentage: number
    isActive: boolean
  }>
}

export default function SettingsPage() {
  const router = useRouter()
  const { user, _hasHydrated } = useAuthStore()
  const { theme, setTheme } = useThemeStore()
  const queryClient = useQueryClient()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [riskProfiles, setRiskProfiles] = useState<RiskProfile[]>([])
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form state
  const [selectedRiskProfile, setSelectedRiskProfile] = useState<RiskProfileType>('MODERATE')
  const [monthlyIncome, setMonthlyIncome] = useState('')
  const [currentSavings, setCurrentSavings] = useState('')
  const [monthlyContribution, setMonthlyContribution] = useState('')
  const [escalationType, setEscalationType] = useState<EscalationType>('NONE')
  const [escalationAmount, setEscalationAmount] = useState('')
  const [escalationFrequency, setEscalationFrequency] = useState('12')
  const [stocksPercentage, setStocksPercentage] = useState('')
  const [fundsPercentage, setFundsPercentage] = useState('')
  const [fixedIncomePercentage, setFixedIncomePercentage] = useState('')

  useEffect(() => {
    document.title = 'Configurações | RendeAí';
  }, []);

  useEffect(() => {
    // Aguarda a hidratação do Zustand antes de verificar autenticação
    if (!_hasHydrated) return;
    
    if (!user) {
      router.push('/login')
      return
    }

    loadData()
  }, [user, router, _hasHydrated])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Load risk profiles
      const profilesResponse = await profileApi.getRiskProfiles()
      setRiskProfiles(profilesResponse.data)

      // Load current profile
      const currentProfileResponse = await profileApi.getProfile()
      const currentProfile = currentProfileResponse.data
      setProfile(currentProfile)

      // Populate form
      setSelectedRiskProfile(currentProfile.riskProfileType)
      setMonthlyIncome(currentProfile.monthlyIncome.toString())
      setCurrentSavings(currentProfile.currentSavings.toString())
      
      if (currentProfile.contributionRules) {
        setMonthlyContribution(currentProfile.contributionRules.monthlyAmount.toString())
        setEscalationType(currentProfile.contributionRules.escalationType)
        setEscalationAmount(currentProfile.contributionRules.escalationAmount.toString())
        setEscalationFrequency(currentProfile.contributionRules.escalationFrequency.toString())
      }

      if (currentProfile.allocationRules && currentProfile.allocationRules.length > 0) {
        const activeAllocation = currentProfile.allocationRules.find(r => r.isActive) || currentProfile.allocationRules[0]
        setStocksPercentage(activeAllocation.stocksPercentage.toString())
        setFundsPercentage(activeAllocation.fundsPercentage.toString())
        setFixedIncomePercentage(activeAllocation.fixedIncomePercentage.toString())
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar dados')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    // Validate allocations sum to 100
    const total = Number(stocksPercentage) + Number(fundsPercentage) + Number(fixedIncomePercentage)
    if (total !== 100) {
      setError('A soma das alocações deve ser 100%')
      return
    }

    try {
      setSaving(true)

      await profileApi.updateProfile({
        riskProfileType: selectedRiskProfile,
        monthlyIncome: Number(monthlyIncome),
        currentSavings: Number(currentSavings),
        monthlyContribution: Number(monthlyContribution),
        escalationType: escalationType,
        escalationAmount: Number(escalationAmount),
        escalationFrequency: Number(escalationFrequency),
        stocksPercentage: Number(stocksPercentage),
        fundsPercentage: Number(fundsPercentage),
        fixedIncomePercentage: Number(fixedIncomePercentage),
      })

      setSuccess('Perfil atualizado com sucesso!')
      // Invalida o cache do portfólio para forçar atualização no dashboard
      queryClient.invalidateQueries({ queryKey: ['portfolio-summary'] })
      queryClient.invalidateQueries({ queryKey: ['contribution-stats'] })
      await loadData() // Reload to get updated data
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao atualizar perfil')
    } finally {
      setSaving(false)
    }
  }

  const applyRiskProfileDefaults = (profileType: RiskProfileType) => {
    const riskProfile = riskProfiles.find(p => p.type === profileType)
    if (riskProfile) {
      setStocksPercentage(riskProfile.defaultStocksAllocation.toString())
      setFundsPercentage(riskProfile.defaultFundsAllocation.toString())
      setFixedIncomePercentage(riskProfile.defaultFixedIncomeAllocation.toString())
      setMonthlyContribution(riskProfile.defaultMonthlyContribution.toString())
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Carregando configurações...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Configurações do Perfil</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                Altere seu perfil de investimento, valores de contribuição e alocação de ativos
              </p>
            </div>

          {error && (
            <div className="mb-6 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Tema */}
            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Aparência</h2>
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tema
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`
                      flex items-center justify-center gap-3 p-4 rounded-lg border-2 transition-all
                      ${
                        theme === 'light'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }
                    `}
                  >
                    <Sun className={`w-5 h-5 ${theme === 'light' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
                    <span className={`font-medium ${theme === 'light' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'}`}>
                      Claro
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`
                      flex items-center justify-center gap-3 p-4 rounded-lg border-2 transition-all
                      ${
                        theme === 'dark'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }
                    `}
                  >
                    <Moon className={`w-5 h-5 ${theme === 'dark' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
                    <span className={`font-medium ${theme === 'dark' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'}`}>
                      Escuro
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Perfil de Risco */}
            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Perfil de Risco</h2>
              <div className="space-y-3">
                {riskProfiles.map((rp) => (
                  <div key={rp.type} className="flex items-start">
                    <input
                      type="radio"
                      id={rp.type}
                      name="riskProfile"
                      value={rp.type}
                      checked={selectedRiskProfile === rp.type}
                      onChange={(e) => {
                        setSelectedRiskProfile(e.target.value as RiskProfileType)
                        applyRiskProfileDefaults(e.target.value as RiskProfileType)
                      }}
                      className="mt-1"
                    />
                    <label htmlFor={rp.type} className="ml-3 flex-1 cursor-pointer">
                      <div className="font-medium text-gray-900 dark:text-gray-100">
                        {rp.type === 'CONSERVATIVE' && 'Conservador'}
                        {rp.type === 'MODERATE' && 'Moderado'}
                        {rp.type === 'AGGRESSIVE' && 'Arrojado'}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {rp.type === 'CONSERVATIVE' && 'Perfil focado em segurança e preservação de capital, com investimentos em renda fixa e menor volatilidade.'}
                        {rp.type === 'MODERATE' && 'Perfil equilibrado entre segurança e crescimento, com diversificação entre renda fixa e variável.'}
                        {rp.type === 'AGGRESSIVE' && 'Perfil focado em crescimento acelerado, com maior exposição em renda variável e maior tolerância a riscos.'}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                        Alocação padrão: {rp.defaultStocksAllocation}% Ações, {rp.defaultFundsAllocation}% Fundos, {rp.defaultFixedIncomeAllocation}% Renda Fixa
                      </div>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Informações Financeiras */}
            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Informações Financeiras</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Tooltip content="Informe sua renda mensal bruta. Este valor é usado para calcular sua capacidade de investimento e fazer recomendações personalizadas.">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                      Renda Mensal (R$) ⓘ
                    </label>
                  </Tooltip>
                  <input
                    type="number"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <Tooltip content="Informe o valor total dos seus investimentos atuais. Este valor será usado como base inicial para cálculos de evolução patrimonial.">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                      Patrimônio Atual (R$) ⓘ
                    </label>
                  </Tooltip>
                  <input
                    type="number"
                    value={currentSavings}
                    onChange={(e) => setCurrentSavings(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
            </div>

            {/* Regras de Contribuição */}
            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Contribuição Mensal</h2>
              <div className="space-y-4">
                <div>
                  <Tooltip content="Defina o valor que você pretende investir mensalmente. Este é o aporte fixo que será usado para projeções futuras.">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                      Valor Mensal (R$) ⓘ
                    </label>
                  </Tooltip>
                  <input
                    type="number"
                    value={monthlyContribution}
                    onChange={(e) => setMonthlyContribution(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <Tooltip content="Defina se suas contribuições irão aumentar ao longo do tempo. Escolha 'Anual' para aumentos anuais, 'Semestral' para aumentos a cada 6 meses, ou 'Por Marcos' para aumentos em intervalos personalizados.">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                      Tipo de Escalação ⓘ
                    </label>
                  </Tooltip>
                  <select
                    value={escalationType}
                    onChange={(e) => setEscalationType(e.target.value as EscalationType)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  >
                    <option value="NONE">Sem Escalação</option>
                    <option value="ANNUAL">Anual</option>
                    <option value="BIANNUAL">Semestral</option>
                    <option value="MILESTONE">Por Marcos</option>
                  </select>
                </div>

                {escalationType !== 'NONE' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Tooltip content="Valor fixo em reais que será adicionado à sua contribuição mensal a cada período de escalação. Por exemplo, se sua contribuição é R$1.000 e o aumento é R$200, passará a ser R$1.200.">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                          Valor de Aumento (R$) ⓘ
                        </label>
                      </Tooltip>
                      <input
                        type="number"
                        value={escalationAmount}
                        onChange={(e) => setEscalationAmount(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        required
                        min="0"
                        step="0.01"
                      />
                    </div>

                    <div>
                      <Tooltip content="Número de meses entre cada aumento de contribuição. Por exemplo, 12 meses para aumentos anuais, 6 meses para aumentos semestrais.">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                          Frequência (meses) ⓘ
                        </label>
                      </Tooltip>
                      <input
                        type="number"
                        value={escalationFrequency}
                        onChange={(e) => setEscalationFrequency(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        required
                        min="1"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Alocação de Ativos */}
            <div className="pb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Alocação de Ativos</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Defina como suas contribuições serão divididas entre os tipos de ativos. A soma deve ser 100%.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Tooltip content="Percentual do seu aporte mensal que será destinado a ações. Ações oferecem maior potencial de retorno, mas com maior volatilidade e risco.">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                      Ações (%) ⓘ
                    </label>
                  </Tooltip>
                  <input
                    type="number"
                    value={stocksPercentage}
                    onChange={(e) => setStocksPercentage(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                    min="0"
                    max="100"
                  />
                </div>

                <div>
                  <Tooltip content="Percentual do seu aporte mensal que será destinado a fundos de investimento. Fundos oferecem diversificação e gestão profissional, com risco e retorno moderados.">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                      Fundos (%) ⓘ
                    </label>
                  </Tooltip>
                  <input
                    type="number"
                    value={fundsPercentage}
                    onChange={(e) => setFundsPercentage(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                    min="0"
                    max="100"
                  />
                </div>

                <div>
                  <Tooltip content="Percentual do seu aporte mensal que será destinado a renda fixa (CDBs, Tesouro Direto, etc). Oferece maior segurança e previsibilidade, com menor potencial de retorno.">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 cursor-help">
                      Renda Fixa (%) ⓘ
                    </label>
                  </Tooltip>
                  <input
                    type="number"
                    value={fixedIncomePercentage}
                    onChange={(e) => setFixedIncomePercentage(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                    min="0"
                    max="100"
                  />
                </div>
              </div>

              <div className="mt-2 text-sm">
                <span className={`font-medium ${
                  Number(stocksPercentage) + Number(fundsPercentage) + Number(fixedIncomePercentage) === 100
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}>
                  Total: {Number(stocksPercentage) + Number(fundsPercentage) + Number(fixedIncomePercentage)}%
                </span>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-md hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed font-medium"
              >
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>

              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
      </div>
    </AppLayout>
  )
}
