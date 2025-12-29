'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Head from 'next/head';
import { simulationApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import AppLayout from '@/components/AppLayout';

export default function SimulationsPage() {
  const router = useRouter();
  const { token, _hasHydrated } = useAuthStore();
  const [simulations, setSimulations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '', 
    crashPercentage: 50,
    startMonth: 0,
    recoveryMonths: 12,
    simulationMonths: 120,
  });

  useEffect(() => {
    document.title = 'Simulações | RendeAí';
  }, []);

  useEffect(() => {
    // Aguarda a hidratação do Zustand antes de verificar autenticação
    if (!_hasHydrated) return;
    
    if (!token) {
      router.push('/login');
      return;
    }
    loadSimulations();
  }, [token, router, _hasHydrated]);

  const loadSimulations = async () => {
    try {
      const response = await simulationApi.getAll();
      setSimulations(response.data);
    } catch (error) {
      console.error('Error loading simulations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await simulationApi.create({
        name: formData.name,
        crashPercentage: formData.crashPercentage,
        startMonth: formData.startMonth,
        recoveryMonths: formData.recoveryMonths,
        simulationMonths: formData.simulationMonths,
      });
      alert('Simulação criada com sucesso!');
      setShowForm(false);
      setFormData({
        name: '',
        crashPercentage: 50,
        startMonth: 0,
        recoveryMonths: 12,
        simulationMonths: 120,
      });
      loadSimulations();
    } catch (error: any) {
      alert('Erro: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta simulação?')) return;
    try {
      await simulationApi.delete(id);
      alert('Simulação excluída com sucesso!');
      loadSimulations();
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
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Simulações de Crise</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Teste como seu portfólio reagiria em cenários de crise
              </p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition"
            >
              {showForm ? 'Cancelar' : '+ Nova Simulação'}
            </button>
          </div>

          {/* Form */}
          {showForm && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Criar Nova Simulação</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Nome da Simulação *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="Ex: Crise de 2008"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Percentual de Queda (%) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    value={formData.crashPercentage}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        crashPercentage: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Meses para Recuperação *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.recoveryMonths}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        recoveryMonths: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="12"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Mês Inicial da Crise *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.startMonth}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        startMonth: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Total de Meses para Simular *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="600"
                    value={formData.simulationMonths}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        simulationMonths: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="120"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition font-medium"
                >
                  Criar Simulação
                </button>
              </form>
            </div>
          )}

          {/* Simulations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {simulations.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
                <p className="text-gray-500 dark:text-gray-400">Nenhuma simulação criada ainda</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-4 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-500 font-medium"
                >
                  Criar primeira simulação
                </button>
              </div>
            ) : (
              simulations.map((simulation: any) => (
                <div key={simulation.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {simulation.name}
                    </h3>
                    <button
                      onClick={() => handleDelete(simulation.id)}
                      className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-500 text-sm"
                    >
                      Excluir
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Tipo de Cenário</div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">
                        {simulation.scenarioType === 'MARKET_CRASH'
                          ? 'Crise de Mercado'
                          : simulation.scenarioType}
                      </div>
                    </div>

                    {simulation.params && (
                      <>
                        <div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">Queda do Mercado</div>
                          <div className="font-medium text-red-600 dark:text-red-400">
                            -{simulation.params.crashPercentage}%
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">Recuperação</div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">
                            {simulation.params.monthsToRecover} meses
                          </div>
                        </div>
                      </>
                    )}

                    {simulation.results && (
                      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                          Resultados
                        </div>
                        {simulation.results.portfolioLoss && (
                          <div className="text-sm">
                            <span className="text-gray-600 dark:text-gray-400">Perda Total: </span>
                            <span className="font-medium text-red-600 dark:text-red-400">
                              R${' '}
                              {parseFloat(
                                simulation.results.portfolioLoss
                              ).toLocaleString('pt-BR', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-4">
                      Criado em{' '}
                      {new Date(simulation.createdAt).toLocaleDateString('pt-BR')}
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
