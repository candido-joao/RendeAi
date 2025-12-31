'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dividendApi, portfolioApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import AppLayout from '@/components/AppLayout';
import CurrencyInput from '@/components/CurrencyInput';
import { parseCurrencyInput } from '@/lib/utils';
import { Dividend } from '@/types';
import { TrendingUp, Calendar, DollarSign, RefreshCw, Plus, X, Edit2, Trash2 } from 'lucide-react';

export default function DividendsPage() {
    const router = useRouter();
    const { token, _hasHydrated } = useAuthStore();
    const queryClient = useQueryClient();
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const assetTypes = ['Ações', 'Fundos Imobiliários', 'Renda Fixa', 'Outros'];

    const months = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];

    const [formData, setFormData] = useState({
        amount: '',
        monthIndex: new Date().getMonth(),
        source: 'Ações',
        paymentDate: new Date().toISOString().split('T')[0],
        reinvested: false,
    });

    useEffect(() => {
        document.title = 'Dividendos | RendeAí';
    }, []);

    useEffect(() => {
        if (!_hasHydrated) return;

        if (!token) {
            router.push('/login');
            return;
        }
    }, [token, router, _hasHydrated]);

    // Query para dividendos
    const { data: dividendsResponse, isLoading: dividendsLoading } = useQuery({
        queryKey: ['dividends'],
        queryFn: async () => {
            const response = await dividendApi.getHistory(50);
            return response.data;
        },
        enabled: !!token && _hasHydrated,
    });

    // Handle paginated response
    const dividends = Array.isArray(dividendsResponse) 
        ? dividendsResponse 
        : (dividendsResponse?.data || []);

    // Query para estatísticas
    const { data: statistics } = useQuery({
        queryKey: ['dividend-stats'],
        queryFn: async () => {
            const response = await dividendApi.getStatistics();
            return response.data;
        },
        enabled: !!token && _hasHydrated,
    });

    // Query para portfólio (para calcular yield)
    const { data: portfolio } = useQuery({
        queryKey: ['portfolio-summary'],
        queryFn: async () => {
            const response = await portfolioApi.getSummary();
            return response.data;
        },
        enabled: !!token && _hasHydrated,
    });

    // Calcular dividend yield (sobre o valor investido, não o valor total)
    const calculateDividendYield = () => {
        if (!statistics || !portfolio || !portfolio.totalContributed) return 0;
        const totalContributed = Number(portfolio.totalContributed);
        const totalDividends = Number(statistics.totalDividends);
        if (totalContributed === 0) return 0;
        return (totalDividends / totalContributed) * 100;
    };

    // Calcular média mensal
    const calculateMonthlyAverage = () => {
        if (!statistics || !statistics.monthlyBreakdown) return 0;
        const months = Object.keys(statistics.monthlyBreakdown);
        if (months.length === 0) return 0;
        const totalDividends = Number(statistics.totalDividends);
        return totalDividends / months.length;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const amount = parseCurrencyInput(formData.amount);

        if (!amount || amount <= 0) {
            alert('Por favor, informe um valor válido.');
            return;
        }

        try {
            const payload = {
                amount,
                monthIndex: formData.monthIndex,
                source: formData.source,
                paymentDate: new Date(formData.paymentDate).toISOString(),
                reinvested: formData.reinvested,
            };

            if (editingId) {
                await dividendApi.update(editingId, payload);
                alert('Dividendo atualizado com sucesso!');
            } else {
                await dividendApi.recordDividend(payload);
                alert('Dividendo registrado com sucesso!');
            }

            // Resetar formulário
            setFormData({
                amount: '',
                monthIndex: new Date().getMonth(),
                source: 'Ações',
                paymentDate: new Date().toISOString().split('T')[0],
                reinvested: false,
            });

            setShowForm(false);
            setEditingId(null);

            // Invalidar queries relacionadas
            queryClient.invalidateQueries({ queryKey: ['dividends'] });
            queryClient.invalidateQueries({ queryKey: ['dividend-stats'] });
            queryClient.invalidateQueries({ queryKey: ['portfolio-summary'] });
            queryClient.invalidateQueries({ queryKey: ['contribution-stats'] });
            queryClient.invalidateQueries({ queryKey: ['goals'] });
        } catch (error: unknown) {
            const err = error as { response?: { data?: { message?: string } } };
            console.error('Erro ao registrar dividendo:', error);
            alert(err.response?.data?.message || 'Erro ao registrar dividendo. Tente novamente.');
        }
    };

    const handleEdit = (dividend: Dividend) => {
        setEditingId(dividend.id);
        const formatValue = (value: number) => {
            if (!value) return '';
            return parseFloat(value).toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });
        };

        setFormData({
            amount: formatValue(dividend.amount),
            monthIndex: dividend.monthIndex,
            source: dividend.source,
            paymentDate: dividend.paymentDate ? new Date(dividend.paymentDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            reinvested: dividend.reinvested,
        });

        setShowForm(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir este dividendo?')) return;

        try {
            await dividendApi.delete(id);
            alert('Dividendo excluído com sucesso!');

            // Invalidar queries relacionadas
            queryClient.invalidateQueries({ queryKey: ['dividends'] });
            queryClient.invalidateQueries({ queryKey: ['dividend-stats'] });
            queryClient.invalidateQueries({ queryKey: ['portfolio-summary'] });
            queryClient.invalidateQueries({ queryKey: ['contribution-stats'] });
            queryClient.invalidateQueries({ queryKey: ['goals'] });
        } catch (error: unknown) {
            const err = error as { response?: { data?: { message?: string } }; message?: string };
            alert('Erro: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleCancelEdit = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({
            amount: '',
            monthIndex: new Date().getMonth(),
            source: 'Ações',
            paymentDate: new Date().toISOString().split('T')[0],
            reinvested: false,
        });
    };

    const toggleSelection = (id: string) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(selectedId => selectedId !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        if (selectedIds.length === dividends.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(dividends.map((d) => d.id));
        }
    };

    const handleBulkReinvest = async (reinvested: boolean) => {
        if (selectedIds.length === 0) return;

        const action = reinvested ? 'marcar como reinvestidos' : 'desmarcar como reinvestidos';
        if (!confirm(`Tem certeza que deseja ${action} ${selectedIds.length} dividendo(s)?`)) return;

        try {
            await dividendApi.bulkUpdateReinvested(selectedIds, reinvested);
            alert(`${selectedIds.length} dividendo(s) atualizado(s) com sucesso!`);
            setSelectedIds([]);

            // Invalidar queries relacionadas
            queryClient.invalidateQueries({ queryKey: ['dividends'] });
            queryClient.invalidateQueries({ queryKey: ['dividend-stats'] });
            queryClient.invalidateQueries({ queryKey: ['portfolio-summary'] });
        } catch (error: unknown) {
            const err = error as { response?: { data?: { message?: string } }; message?: string };
            alert('Erro: ' + (err.response?.data?.message || err.message));
        }
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return '';
        const datePart = dateString.split('T')[0];
        const [year, month, day] = datePart.split('-');
        return `${day}/${month}/${year}`;
    };

    const formatCurrency = (value: number) => {
        return Number(value).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    if (!_hasHydrated || dividendsLoading) {
        return (
            <AppLayout>
                <div className="flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                        <p className="mt-4 text-gray-600 dark:text-gray-400">Carregando dividendos...</p>
                    </div>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <div className="py-5 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto">
                    <div className="mb-5 flex justify-between items-center">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dividendos</h1>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                Registre e acompanhe os rendimentos dos seus investimentos
                            </p>
                        </div>
                        <button
                            onClick={() => setShowForm(!showForm)}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            {showForm ? (
                                <>
                                    <X className="w-5 h-5" />
                                    Cancelar
                                </>
                            ) : (
                                <>
                                    <Plus className="w-5 h-5" />
                                    Registrar Dividendo
                                </>
                            )}
                        </button>
                    </div>

                    {/* Estatísticas */}
                    {statistics && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
                            <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                                        <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
                                    </div>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Recebido</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {formatCurrency(statistics.totalDividends || 0)}
                                </p>
                            </div>

                            <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                                        <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                                    </div>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Média Mensal</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {formatCurrency(calculateMonthlyAverage())}
                                </p>
                            </div>

                            <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                                        <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                                    </div>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Yield Médio</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {calculateDividendYield().toFixed(2)}%
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Formulário de Registro */}
                    {showForm && (
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-8">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                                {editingId ? 'Editar Dividendo' : 'Registrar Novo Dividendo'}
                            </h2>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            Valor Recebido *
                                        </label>
                                        <CurrencyInput
                                            id="amount"
                                            value={formData.amount}
                                            onChange={(formatted) => setFormData({ ...formData, amount: formatted })}
                                            required
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="paymentDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            Data de Pagamento *
                                        </label>
                                        <input
                                            type="date"
                                            id="paymentDate"
                                            value={formData.paymentDate}
                                            onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                                            required
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="source" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            Tipo de Ativo *
                                        </label>
                                        <select
                                            id="source"
                                            value={formData.source}
                                            onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                                            required
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                        >
                                            {assetTypes.map((type) => (
                                                <option key={type} value={type}>
                                                    {type}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="monthIndex" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            Mês de Referência *
                                        </label>
                                        <select
                                            id="monthIndex"
                                            value={formData.monthIndex}
                                            onChange={(e) => setFormData({ ...formData, monthIndex: parseInt(e.target.value) })}
                                            required
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                        >
                                            {months.map((month, index) => (
                                                <option key={index} value={index}>
                                                    {month}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="flex items-center">
                                    <input
                                        type="checkbox"
                                        id="reinvested"
                                        checked={formData.reinvested}
                                        onChange={(e) => setFormData({ ...formData, reinvested: e.target.checked })}
                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                    />
                                    <label htmlFor="reinvested" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                                        Dividendo foi reinvestido
                                    </label>
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="submit"
                                        className="flex-1 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                                    >
                                        {editingId ? 'Atualizar Dividendo' : 'Registrar Dividendo'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Histórico de Dividendos */}
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                            Histórico de Dividendos
                        </h2>
                        <div className="flex items-center gap-2">
                            {selectedIds.length > 0 && (
                                <>
                                    <span className="text-sm text-gray-600 dark:text-gray-400">
                                        {selectedIds.length} selecionado(s)
                                    </span>
                                    <button
                                        onClick={() => handleBulkReinvest(true)}
                                        className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                                    >
                                        Marcar Reinvestidos
                                    </button>
                                    <button
                                        onClick={() => handleBulkReinvest(false)}
                                        className="px-3 py-1.5 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors"
                                    >
                                        Desmarcar
                                    </button>
                                    <button
                                        onClick={() => setSelectedIds([])}
                                        className="p-1.5 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                        title="Limpar seleção"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </>
                            )}
                            <button
                                onClick={() => queryClient.invalidateQueries({ queryKey: ['dividends'] })}
                                className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                title="Atualizar"
                            >
                                <RefreshCw className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
                        {dividends.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 mb-3">
                                    <DollarSign className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                                </div>
                                <h3 className="text-base font-medium text-gray-900 dark:text-white mb-1">
                                    Nenhum dividendo registrado ainda
                                </h3>
                                <p className="text-gray-600 dark:text-gray-400 text-sm">
                                    Clique em &quot;Registrar Dividendo&quot; para adicionar seu primeiro rendimento
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                    <thead className="bg-gray-50 dark:bg-gray-900">
                                        <tr>
                                            <th className="px-4 py-3 text-left">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.length === dividends.length && dividends.length > 0}
                                                    onChange={toggleSelectAll}
                                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded cursor-pointer"
                                                />
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                Data
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                Tipo de Ativo
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                Mês Ref.
                                            </th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                Valor
                                            </th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                Reinvestido
                                            </th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                Ações
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {dividends.map((dividend) => (
                                            <tr key={dividend.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.includes(dividend.id)}
                                                        onChange={() => toggleSelection(dividend.id)}
                                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded cursor-pointer"
                                                    />
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                                    {formatDate(dividend.paymentDate || dividend.createdAt)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                                    <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded text-xs font-medium">
                                                        {dividend.source}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                                    {months[dividend.monthIndex]}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-right text-green-600 dark:text-green-400">
                                                    {formatCurrency(Number(dividend.amount) || 0)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                                                    {dividend.reinvested ? (
                                                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded text-xs font-medium">
                                                            Sim
                                                        </span>
                                                    ) : (
                                                        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded text-xs font-medium">
                                                            Não
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => handleEdit(dividend)}
                                                            className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                                                            title="Editar"
                                                        >
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(dividend.id)}
                                                            className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                                            title="Excluir"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
