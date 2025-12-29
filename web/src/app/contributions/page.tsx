'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Head from 'next/head';
import { useQueryClient } from '@tanstack/react-query';
import { contributionApi, profileApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import AppLayout from '@/components/AppLayout';

export default function ContributionsPage() {
  const router = useRouter();
  const { token, _hasHydrated } = useAuthStore();
  const queryClient = useQueryClient();
  const [contributions, setContributions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  // Helper para formatar data sem problemas de timezone
  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    // Extrai apenas a parte da data (YYYY-MM-DD) sem conversão de timezone
    const datePart = dateString.split('T')[0];
    const [year, month, day] = datePart.split('-');
    return `${day}/${month}/${year}`;
  };

  // Helper para converter data para input date (YYYY-MM-DD)
  const toInputDate = (dateString: string) => {
    if (!dateString) return new Date().toISOString().split('T')[0];
    // Extrai apenas a parte da data sem conversão de timezone
    return dateString.split('T')[0];
  };
  
  const [formData, setFormData] = useState({
    monthIndex: 0,
    amount: '',
    stocksAmount: '',
    fundsAmount: '',
    fixedIncomeAmount: '',
    contributionDate: new Date().toISOString().split('T')[0], // Data atual no formato YYYY-MM-DD
  });

  useEffect(() => {
    document.title = 'Contribuições | RendeAí';
  }, []);

  useEffect(() => {
    // Aguarda a hidratação do Zustand antes de verificar autenticação
    if (!_hasHydrated) return;
    
    if (!token) {
      router.push('/login');
      return;
    }
    loadContributions();
    loadProfile();
  }, [token, router, _hasHydrated]);

  const loadProfile = async () => {
    try {
      const response = await profileApi.get();
      setProfile(response.data);
      // Sugerir distribuição baseada no perfil
      if (response.data?.allocation) {
        const amount = response.data.monthlyContribution || 0;
        setFormData(prev => ({
          ...prev,
          amount: amount.toString(),
          stocksAmount: ((amount * response.data.allocation.stocksPercentage) / 100).toFixed(2),
          fundsAmount: ((amount * response.data.allocation.fundsPercentage) / 100).toFixed(2),
          fixedIncomeAmount: ((amount * response.data.allocation.fixedIncomePercentage) / 100).toFixed(2),
        }));
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadContributions = async () => {
    try {
      const response = await contributionApi.getHistory();
      setContributions(response.data);
    } catch (error) {
      console.error('Error loading contributions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const total = parseFloat(formData.stocksAmount || '0') + 
                  parseFloat(formData.fundsAmount || '0') + 
                  parseFloat(formData.fixedIncomeAmount || '0');
    
    if (total.toFixed(2) !== parseFloat(formData.amount).toFixed(2)) {
      alert('A soma dos valores de Ações, Fundos e Renda Fixa deve ser igual ao valor total da contribuição');
      return;
    }

    try {
      const payload: any = {
        amount: parseFloat(formData.amount),
        stocksAmount: parseFloat(formData.stocksAmount),
        fundsAmount: parseFloat(formData.fundsAmount),
        fixedIncomeAmount: parseFloat(formData.fixedIncomeAmount),
        contributionDate: formData.contributionDate,
      };

      // monthIndex só é enviado ao criar uma nova contribuição
      if (!editingId) {
        payload.monthIndex = formData.monthIndex;
      }

      if (editingId) {
        await contributionApi.update(editingId, payload);
        alert('Contribuição atualizada com sucesso!');
      } else {
        await contributionApi.create(payload);
        alert('Contribuição registrada com sucesso!');
      }
      
      setShowForm(false);
      setEditingId(null);
      resetForm();
      loadContributions();
    } catch (error: any) {
      alert('Erro: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleEdit = (contribution: any) => {
    setEditingId(contribution.id);
    setFormData({
      monthIndex: contribution.monthIndex,
      amount: (contribution.amount || 0).toString(),
      stocksAmount: (contribution.stocksAmount || 0).toString(),
      fundsAmount: (contribution.fundsAmount || 0).toString(),
      fixedIncomeAmount: (contribution.fixedIncomeAmount || 0).toString(),
      contributionDate: toInputDate(contribution.contributionDate),
    });
    setShowForm(true);
    // Scroll to form
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta contribuição?')) return;
    
    try {
      await contributionApi.delete(id);
      // Recalcula o portfólio após deletar para garantir consistência
      await contributionApi.recalculatePortfolio();
      // Invalida o cache do portfólio para forçar atualização no dashboard
      queryClient.invalidateQueries({ queryKey: ['portfolio-summary'] });
      queryClient.invalidateQueries({ queryKey: ['contribution-stats'] });
      alert('Contribuição excluída com sucesso!');
      loadContributions();
    } catch (error: any) {
      console.error('Error deleting contribution:', error);
      alert('Erro ao excluir: ' + (error.response?.data?.message || error.message));
    }
  };

  const resetForm = () => {
    const amount = profile?.monthlyContribution || 0;
    setFormData({
      monthIndex: 0,
      amount: amount.toString(),
      stocksAmount: profile?.allocation ? ((amount * profile.allocation.stocksPercentage) / 100).toFixed(2) : '',
      fundsAmount: profile?.allocation ? ((amount * profile.allocation.fundsPercentage) / 100).toFixed(2) : '',
      fixedIncomeAmount: profile?.allocation ? ((amount * profile.allocation.fixedIncomePercentage) / 100).toFixed(2) : '',
      contributionDate: new Date().toISOString().split('T')[0],
    });
  };

  const handleAmountChange = (value: string) => {
    const amount = parseFloat(value) || 0;
    setFormData({
      ...formData,
      amount: value,
      stocksAmount: profile?.allocation ? ((amount * profile.allocation.stocksPercentage) / 100).toFixed(2) : '',
      fundsAmount: profile?.allocation ? ((amount * profile.allocation.fundsPercentage) / 100).toFixed(2) : '',
      fixedIncomeAmount: profile?.allocation ? ((amount * profile.allocation.fixedIncomePercentage) / 100).toFixed(2) : '',
    });
  };

  const handleRecord = async () => {
    try {
      await contributionApi.recordContribution({ monthIndex: formData.monthIndex });
      alert('Contribuição registrada com sucesso!');
      loadContributions();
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
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Contribuições</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Gerencie suas contribuições mensais
              </p>
            </div>
            <button
              onClick={() => {
                setShowForm(!showForm);
                if (!showForm) {
                  setEditingId(null);
                  resetForm();
                }
              }}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition"
            >
              {showForm ? 'Cancelar' : '+ Nova Contribuição'}
            </button>
          </div>

          {/* Form */}
          {showForm && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                {editingId ? 'Editar' : 'Registrar'} Contribuição
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Mês *
                    </label>
                    <select
                      required
                      value={formData.monthIndex}
                      onChange={(e) => setFormData({ ...formData, monthIndex: parseInt(e.target.value) })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    >
                      {months.map((month, index) => (
                        <option key={index} value={index}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Valor Total *
                    </label>
                    <input
                      type="number"
                      required
                      step="0.01"
                      value={formData.amount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                      placeholder="300.00"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Data da Contribuição *
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.contributionDate}
                      onChange={(e) => setFormData({ ...formData, contributionDate: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    />
                  </div>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Distribuição dos Valores {profile?.allocation && '(Sugerido baseado no seu perfil)'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Ações * {profile?.allocation && `(${profile.allocation.stocksPercentage}%)`}
                      </label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        value={formData.stocksAmount}
                        onChange={(e) => setFormData({ ...formData, stocksAmount: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        placeholder="60.00"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Fundos * {profile?.allocation && `(${profile.allocation.fundsPercentage}%)`}
                      </label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        value={formData.fundsAmount}
                        onChange={(e) => setFormData({ ...formData, fundsAmount: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        placeholder="90.00"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Renda Fixa * {profile?.allocation && `(${profile.allocation.fixedIncomePercentage}%)`}
                      </label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        value={formData.fixedIncomeAmount}
                        onChange={(e) => setFormData({ ...formData, fixedIncomeAmount: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        placeholder="150.00"
                      />
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    Total: R$ {(parseFloat(formData.stocksAmount || '0') + parseFloat(formData.fundsAmount || '0') + parseFloat(formData.fixedIncomeAmount || '0')).toFixed(2)}
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition font-medium"
                >
                  {editingId ? 'Atualizar' : 'Registrar'} Contribuição
                </button>
              </form>
            </div>
          )}

          {/* Contributions History */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Histórico</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Mês
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Valor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Distribuição
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Data
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {contributions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                        Nenhuma contribuição registrada ainda
                      </td>
                    </tr>
                  ) : (
                    contributions.map((contribution: any) => (
                      <tr key={contribution.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                          {months[contribution.monthIndex] || `Mês ${contribution.monthIndex + 1}`}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                          R$ {parseFloat(contribution.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                          <div className="space-y-1">
                            <div>Ações: R$ {parseFloat(contribution.stocksAmount || 0).toFixed(2)}</div>
                            <div>Fundos: R$ {parseFloat(contribution.fundsAmount || 0).toFixed(2)}</div>
                            <div>Renda Fixa: R$ {parseFloat(contribution.fixedIncomeAmount || 0).toFixed(2)}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(contribution.contributionDate)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            contribution.isProjected
                              ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400'
                              : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                          }`}>
                            {contribution.isProjected ? 'Projetada' : 'Realizada'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => handleEdit(contribution)}
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 mr-3"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => handleDelete(contribution.id)}
                            className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                          >
                            Excluir
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
