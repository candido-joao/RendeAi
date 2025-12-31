'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { simulationApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import AppLayout from '@/components/AppLayout';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export default function SimulationsPage() {
  const router = useRouter();
  const { token, _hasHydrated } = useAuthStore();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '', 
    crashPercentage: 50,
    startMonth: 0,
    recoveryMonths: 12,
    simulationMonths: 120,
    crashYear: new Date().getFullYear() + 1,
    crashMonthName: 0,
  });

  const months = [
    'Janeiro', 'Fevereiro', 'Mar\u00e7o', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  const { data: simulations = [], isLoading: loading } = useQuery({
    queryKey: ['simulations'],
    queryFn: async () => {
      const response = await simulationApi.getAll();
      console.log('Simulações carregadas:', response.data);
      return response.data;
    },
    enabled: !!token,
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
  }, [token, router, _hasHydrated]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Validar que a data da crise é futura
      const selectedDate = new Date(formData.crashYear, formData.crashMonthName);
      const currentDate = new Date(currentYear, currentMonth);
      
      if (selectedDate <= currentDate) {
        alert('A data da crise deve ser no futuro!');
        return;
      }
      
      // Calcular quantos meses da data atual até a data da crise
      const monthsDifference = 
        (formData.crashYear - currentYear) * 12 + 
        (formData.crashMonthName - currentMonth);
      
      await simulationApi.create({
        name: formData.name,
        crashPercentage: formData.crashPercentage,
        startMonth: monthsDifference,
        recoveryMonths: formData.recoveryMonths,
        simulationMonths: formData.simulationMonths,
      });
      alert('Simulação criada com sucesso!');
      
      // Invalida cache para recarregar simulações
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      
      setShowForm(false);
      setFormData({
        name: '',
        crashPercentage: 50,
        startMonth: 0,
        recoveryMonths: 12,
        simulationMonths: 120,
        crashYear: new Date().getFullYear() + 1,
        crashMonthName: 0,
      });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      alert('Erro: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta simulação?')) return;
    try {
      await simulationApi.delete(id);
      alert('Simulação excluída com sucesso!');
      
      // Invalida cache para recarregar simulações
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      alert('Erro: ' + (err.response?.data?.message || err.message));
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
      <div className="py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-4 flex justify-between items-center">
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
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-4">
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
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    placeholder="12"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Início da Crise *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Ano</label>
                      <select
                        required
                        value={formData.crashYear}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            crashYear: parseInt(e.target.value),
                          })
                        }
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                      >
                        {Array.from({ length: 10 }, (_, i) => currentYear + i + 1).map((year) => (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Mês</label>
                      <select
                        required
                        value={formData.crashMonthName}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            crashMonthName: parseInt(e.target.value),
                          })
                        }
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                      >
                        {months.map((month, index) => (
                          <option key={index} value={index}>
                            {month}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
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
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {simulations.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
                <p className="text-gray-500 dark:text-gray-400">Nenhuma simulação criada ainda</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-4 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-500 font-medium"
                >
                  Criar primeira simulação
                </button>
              </div>
            ) : (
              simulations.map((simulation) => (
                <div key={simulation.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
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
                      <div className="text-sm text-gray-600 dark:text-gray-400">Cenário de Crise</div>
                      <div className="font-medium text-red-600 dark:text-red-400">
                        -{simulation.crashPercentage}% de queda
                      </div>
                    </div>
                    
                    <div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Início da Crise</div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">
                        {(() => {
                          const currentDate = new Date();
                          const crisisDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + simulation.startMonth);
                          const monthName = months[crisisDate.getMonth()];
                          const year = crisisDate.getFullYear();
                          return `${monthName} de ${year}`;
                        })()}
                      </div>
                    </div>
                    
                    <div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Recuperação</div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">
                        {simulation.recoveryMonths} meses
                      </div>
                    </div>

                    {simulation.results && simulation.results.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                          Resultados
                        </div>
                        <div className="space-y-2">
                          <div className="text-sm">
                            <span className="text-gray-600 dark:text-gray-400">Total Contribuído: </span>
                            <span className="font-medium text-blue-600 dark:text-blue-400">
                              R${' '}
                              {parseFloat(
                                simulation.results[simulation.results.length - 1]?.contributions || 0
                              ).toLocaleString('pt-BR', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                          </div>
                          <div className="text-sm">
                            <span className="text-gray-600 dark:text-gray-400">Dividendos: </span>
                            <span className="font-medium text-orange-600 dark:text-orange-400">
                              R${' '}
                              {parseFloat(
                                simulation.results[simulation.results.length - 1]?.dividends || 0
                              ).toLocaleString('pt-BR', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                          </div>
                          <div className="text-sm">
                            <span className="text-gray-600 dark:text-gray-400">Valor Final: </span>
                            <span className="font-medium text-green-600 dark:text-green-400">
                              R${' '}
                              {parseFloat(
                                simulation.results[simulation.results.length - 1]?.portfolioValue || 0
                              ).toLocaleString('pt-BR', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                          </div>
                        </div>
                        
                        {/* Chart with tooltip */}
                        <div className="mt-4">
                          <div className="text-xs text-gray-600 dark:text-gray-400 mb-2 flex justify-between">
                            <span>Evolução do Portfólio</span>
                            <div className="flex gap-3">
                              <span className="flex items-center gap-1">
                                <div className="w-3 h-3 bg-blue-500 rounded"></div>
                                Normal
                              </span>
                              <span className="flex items-center gap-1">
                                <div className="w-3 h-3 bg-red-500 rounded"></div>
                                Crise
                              </span>
                            </div>
                          </div>
                          <div className="relative h-32 bg-gray-100 dark:bg-gray-900 rounded-lg p-3">
                            <div className="h-full flex items-end gap-0.5">
                              {simulation.results
                                .filter((_, i: number) => i % Math.ceil(simulation.results.length / 60) === 0)
                                .map((result, i: number) => {
                                  const maxValue = Math.max(...simulation.results.map((r) => r.portfolioValue));
                                  const heightPercent = Math.max((result.portfolioValue / maxValue) * 100, 3);
                                  const monthNum = result.monthIndex + 1;
                                  return (
                                    <div
                                      key={i}
                                      className="flex-1 relative group/bar flex flex-col justify-end h-full"
                                    >
                                      <div
                                        className={`w-full rounded-t cursor-pointer transition-opacity hover:opacity-80 ${
                                          result.isCrashPeriod
                                            ? 'bg-red-500 dark:bg-red-600'
                                            : 'bg-blue-500 dark:bg-blue-600'
                                        }`}
                                        style={{ height: `${heightPercent}%` }}
                                      />
                                      {/* Tooltip on hover */}
                                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover/bar:opacity-100 pointer-events-none transition-opacity z-10">
                                        <div className="bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs rounded-lg py-2 px-3 whitespace-nowrap shadow-lg">
                                          <div className="font-semibold">Mês {monthNum}</div>
                                          <div>R$ {result.portfolioValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                                          {result.isCrashPeriod && (
                                            <div className="text-red-400 dark:text-red-600 text-xs mt-1">Período de crise</div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                            </div>
                            {/* Valores de referência */}
                            <div className="absolute bottom-0 right-2 text-xs text-gray-500 dark:text-gray-400">
                              {simulation.results.length} meses
                            </div>
                          </div>
                        </div>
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
