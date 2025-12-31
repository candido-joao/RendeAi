'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { portfolioApi, contributionApi, dividendApi, goalApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { formatCurrency, formatPercentage } from '@/lib/utils';
import { TrendingUp, DollarSign, Target, PiggyBank } from 'lucide-react';
import AppLayout from '@/components/AppLayout';

interface Goal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  targetMonthlyDividend?: number;
  targetDate?: string;
  isActive: boolean;
  achieved: boolean;
  achievedAt?: string;
  progress: number;
  currentValue?: number;
  createdAt: string;
  updatedAt: string;
}

interface GoalsResponse {
  data: Goal[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  useEffect(() => {
    document.title = 'Dashboard | RendeAí';
  }, []);

  useEffect(() => {
    // Aguarda a hidratação do Zustand antes de verificar autenticação
    if (!_hasHydrated) return;
    
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router, _hasHydrated]);

  const { data: portfolio, isLoading: portfolioLoading } = useQuery({
    queryKey: ['portfolio-summary'],
    queryFn: async () => {
      const response = await portfolioApi.getSummary();
      return response.data;
    },
    enabled: isAuthenticated,
  });

  const { data: contributionStats } = useQuery({
    queryKey: ['contribution-stats'],
    queryFn: async () => {
      const response = await contributionApi.getStatistics();
      return response.data;
    },
    enabled: isAuthenticated,
  });

  const { data: dividendStats } = useQuery({
    queryKey: ['dividend-stats'],
    queryFn: async () => {
      const response = await dividendApi.getStatistics();
      return response.data;
    },
    enabled: isAuthenticated,
  });

  const { data: goalsResponse } = useQuery<GoalsResponse | Goal[]>({
    queryKey: ['goals'],
    queryFn: async () => {
      const response = await goalApi.getAll();
      return response.data;
    },
    enabled: isAuthenticated,
  });

  if (portfolioLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Carregando...</p>
      </div>
    );
  }

  // Handle both paginated and non-paginated responses
  const goals = Array.isArray(goalsResponse) ? goalsResponse : (goalsResponse?.data || []);
  const activeGoals = goals.filter((g: Goal) => g.isActive && !g.achieved);
  const completedGoals = goals.filter((g: Goal) => g.achieved);

  return (
    <AppLayout>
      <div className="py-5 px-4 sm:px-6 lg:px-8 w-full h-full">
        <div className="max-w-7xl mx-auto w-full h-full flex flex-col">
          {/* Header */}
          <div className="mb-5">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Olá, {user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Bem-vindo ao seu painel financeiro</p>
          </div>
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-5">
          {/* Total Value */}
          <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                <DollarSign className="w-6 h-6 text-primary-600 dark:text-primary-400" />
              </div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Valor Total</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(Number(portfolio?.totalValue) || 0)}
            </p>
            <p className={`text-sm mt-2 ${portfolio?.returnPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatPercentage(Number(portfolio?.returnPercentage) || 0)} de retorno
            </p>
          </div>

          {/* Total Contributed */}
          <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <PiggyBank className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Investido</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(Number(portfolio?.totalContributed) || 0)}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              {contributionStats?.contributionCount || 0} contribuições
            </p>
          </div>

          {/* Total Dividends */}
          <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                <TrendingUp className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Dividendos Totais</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(Number(portfolio?.totalDividends) || 0)}
            </p>
            <p className="text-sm text-gray-600 mt-2">
              {dividendStats?.dividendCount || 0} pagamentos
            </p>
          </div>

          {/* Active Goals */}
          <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Target className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Metas Ativas</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {activeGoals.length}
            </p>
            <p className="text-sm text-green-600 dark:text-green-400 mt-2">
              {completedGoals.length} completadas
            </p>
          </div>
        </div>

        {/* Allocation */}
        {portfolio && (
          <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm mb-5">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Alocação do Portfólio</h2>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Ações</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatCurrency(portfolio.allocation.stocks.value)} ({formatPercentage(portfolio.allocation.stocks.percentage)})
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full"
                    style={{ width: `${portfolio.allocation.stocks.percentage}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">Fundos</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatCurrency(portfolio.allocation.funds.value)} ({formatPercentage(portfolio.allocation.funds.percentage)})
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-green-600 dark:bg-green-500 h-2 rounded-full"
                    style={{ width: `${portfolio.allocation.funds.percentage}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Renda Fixa</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatCurrency(portfolio.allocation.fixedIncome.value)} ({formatPercentage(portfolio.allocation.fixedIncome.percentage)})
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-orange-600 dark:bg-orange-500 h-2 rounded-full"
                    style={{ width: `${portfolio.allocation.fixedIncome.percentage}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="mb-5">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Ações Rápidas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <button
              onClick={() => router.push('/contributions')}
              className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm hover:shadow-lg transition-shadow text-left"
            >
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-2">💰 Contribuições</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Registre aportes mensais e acompanhe o crescimento
              </p>
            </button>

            <button
              onClick={() => router.push('/goals')}
              className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm hover:shadow-lg transition-shadow text-left"
            >
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-2">🎯 Metas</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Defina objetivos e acompanhe seu progresso
              </p>
            </button>

            <button
              onClick={() => router.push('/simulations')}
              className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm hover:shadow-lg transition-shadow text-left"
            >
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-2">📊 Simulações</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Visualize cenários de crise e recuperação
              </p>
            </button>
          </div>
        </div>
        </div>
      </div>
    </AppLayout>
  );
}

