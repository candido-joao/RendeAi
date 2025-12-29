'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Head from 'next/head';
import { goalApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import AppLayout from '@/components/AppLayout';

export default function GoalsPage() {
  const router = useRouter();
  const { token, _hasHydrated } = useAuthStore();
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    targetAmount: '',
    targetDate: '',
    targetMonthlyDividend: '',
  });

  useEffect(() => {
    document.title = 'Metas | RendeAí';
  }, []);

  useEffect(() => {
    // Aguarda a hidratação do Zustand antes de verificar autenticação
    if (!_hasHydrated) return;
    
    if (!token) {
      router.push('/login');
      return;
    }
    loadGoals();
  }, [token, router, _hasHydrated]);

  const loadGoals = async () => {
    try {
      const response = await goalApi.getAll();
      setGoals(response.data);
    } catch (error) {
      console.error('Error loading goals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        title: formData.title,
        targetAmount: parseFloat(formData.targetAmount),
      };

      if (formData.targetDate) {
        payload.targetDate = formData.targetDate;
      }

      if (formData.targetMonthlyDividend) {
        payload.targetMonthlyDividend = parseFloat(formData.targetMonthlyDividend);
      }

      await goalApi.create(payload);
      alert('Meta criada com sucesso!');
      setShowForm(false);
      setFormData({
        title: '',
        targetAmount: '',
        targetDate: '',
        targetMonthlyDividend: '',
      });
      loadGoals();
    } catch (error: any) {
      alert('Erro: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta meta?')) return;
    try {
      await goalApi.delete(id);
      alert('Meta excluída com sucesso!');
      loadGoals();
    } catch (error: any) {
      alert('Erro: ' + (error.response?.data?.message || error.message));
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-gray-600 dark:text-gray-400">Carregando...</div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Metas Financeiras</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Defina e acompanhe seus objetivos financeiros
              </p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition"
            >
              {showForm ? 'Cancelar' : '+ Nova Meta'}
            </button>
          </div>

          {/* Form */}
          {showForm && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Criar Nova Meta</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Nome da Meta *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="Ex: Aposentadoria, Casa própria"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Valor Alvo *
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={formData.targetAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, targetAmount: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="100000.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Data Alvo (opcional)
                  </label>
                  <input
                    type="date"
                    value={formData.targetDate}
                    onChange={(e) =>
                      setFormData({ ...formData, targetDate: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Dividendo Mensal Alvo (opcional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.targetMonthlyDividend}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        targetMonthlyDividend: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="5000.00"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition font-medium"
                >
                  Criar Meta
                </button>
              </form>
            </div>
          )}

          {/* Goals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {goals.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
                <p className="text-gray-500 dark:text-gray-400">Nenhuma meta criada ainda</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-4 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-500 font-medium"
                >
                  Criar primeira meta
                </button>
              </div>
            ) : (
              goals.map((goal: any) => (
                <div key={goal.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {goal.name}
                    </h3>
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-500 text-sm"
                    >
                      Excluir
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Progresso</div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all"
                          style={{
                            width: `${Math.min(
                              (goal.currentProgress / goal.targetAmount) * 100,
                              100
                            )}%`,
                          }}
                        ></div>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        R${' '}
                        {parseFloat(goal.currentProgress).toLocaleString(
                          'pt-BR',
                          { minimumFractionDigits: 2 }
                        )}{' '}
                        / R${' '}
                        {parseFloat(goal.targetAmount).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                        })}
                      </div>
                    </div>

                    {goal.targetDate && (
                      <div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Data Alvo</div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                          {new Date(goal.targetDate).toLocaleDateString('pt-BR')}
                        </div>
                      </div>
                    )}

                    {goal.targetMonthlyDividend && (
                      <div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          Dividendo Mensal Alvo
                        </div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                          R${' '}
                          {parseFloat(goal.targetMonthlyDividend).toLocaleString(
                            'pt-BR',
                            { minimumFractionDigits: 2 }
                          )}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Status</div>
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          goal.achieved
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                            : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400'
                        }`}
                      >
                        {goal.achieved ? '✓ Alcançada' : 'Em progresso'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
