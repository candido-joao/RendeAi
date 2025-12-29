'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { profileApi } from '@/lib/api';

const riskProfiles = [
  {
    type: 'CONSERVATIVE',
    name: 'Conservador',
    description: 'Baixo risco, retornos estáveis. Foco na preservação de capital.',
    emoji: '🛡️',
    color: 'bg-blue-100 border-blue-300',
  },
  {
    type: 'MODERATE',
    name: 'Moderado',
    description: 'Risco balanceado. Mix de crescimento e renda.',
    emoji: '⚖️',
    color: 'bg-green-100 border-green-300',
  },
  {
    type: 'AGGRESSIVE',
    name: 'Agressivo',
    description: 'Alto risco, máximo potencial de crescimento.',
    emoji: '🚀',
    color: 'bg-orange-100 border-orange-300',
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [selectedProfile, setSelectedProfile] = useState('MODERATE');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [currentSavings, setCurrentSavings] = useState('');
  const [monthlyContribution, setMonthlyContribution] = useState('');

  const handleSubmit = async () => {
    setError('');
    setLoading(true);

    try {
      await profileApi.createProfile({
        riskProfileType: selectedProfile,
        monthlyIncome: parseFloat(monthlyIncome),
        currentSavings: parseFloat(currentSavings) || 0,
        monthlyContribution: parseFloat(monthlyContribution) || undefined,
      });

      await profileApi.completeOnboarding();
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao criar perfil');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary-600 mb-2">Bem-vindo ao RendeAí!</h1>
          <p className="text-gray-600">Vamos configurar seu perfil de investimento</p>
        </div>

        {/* Progress */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center space-x-4">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
              1
            </div>
            <div className="w-24 h-1 bg-gray-300"></div>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
              2
            </div>
            <div className="w-24 h-1 bg-gray-300"></div>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-primary-600 text-white' : 'bg-gray-300'}`}>
              3
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Step 1: Select Risk Profile */}
        {step === 1 && (
          <div className="card">
            <h2 className="text-2xl font-bold mb-6">Escolha seu perfil de risco</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {riskProfiles.map((profile) => (
                <button
                  key={profile.type}
                  onClick={() => setSelectedProfile(profile.type)}
                  className={`p-6 border-2 rounded-lg text-left transition-all ${
                    selectedProfile === profile.type
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-gray-300 hover:border-primary-400'
                  }`}
                >
                  <div className="text-4xl mb-4">{profile.emoji}</div>
                  <h3 className="text-xl font-semibold mb-2">{profile.name}</h3>
                  <p className="text-gray-600 text-sm">{profile.description}</p>
                </button>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setStep(2)}
                className="btn btn-primary"
              >
                Próximo
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Financial Information */}
        {step === 2 && (
          <div className="card">
            <h2 className="text-2xl font-bold mb-6">Informações Financeiras</h2>
            <div className="space-y-4">
              <div>
                <label className="label">Renda Mensal (R$)</label>
                <input
                  type="number"
                  className="input"
                  placeholder="5000.00"
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label">Economia Atual (R$) - Opcional</label>
                <input
                  type="number"
                  className="input"
                  placeholder="10000.00"
                  value={currentSavings}
                  onChange={(e) => setCurrentSavings(e.target.value)}
                />
              </div>

              <div>
                <label className="label">Contribuição Mensal Desejada (R$) - Opcional</label>
                <input
                  type="number"
                  className="input"
                  placeholder="750.00"
                  value={monthlyContribution}
                  onChange={(e) => setMonthlyContribution(e.target.value)}
                />
                <p className="text-sm text-gray-500 mt-1">
                  Se não especificado, usaremos o valor padrão do perfil selecionado
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-between">
              <button
                onClick={() => setStep(1)}
                className="btn btn-secondary"
              >
                Voltar
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!monthlyIncome}
                className="btn btn-primary disabled:opacity-50"
              >
                Próximo
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Review */}
        {step === 3 && (
          <div className="card">
            <h2 className="text-2xl font-bold mb-6">Revisão</h2>
            <div className="space-y-4 mb-6">
              <div className="border-b pb-4">
                <p className="text-sm text-gray-600">Perfil de Risco</p>
                <p className="text-lg font-semibold">
                  {riskProfiles.find(p => p.type === selectedProfile)?.name}
                </p>
              </div>
              <div className="border-b pb-4">
                <p className="text-sm text-gray-600">Renda Mensal</p>
                <p className="text-lg font-semibold">R$ {parseFloat(monthlyIncome).toFixed(2)}</p>
              </div>
              {currentSavings && (
                <div className="border-b pb-4">
                  <p className="text-sm text-gray-600">Economia Atual</p>
                  <p className="text-lg font-semibold">R$ {parseFloat(currentSavings).toFixed(2)}</p>
                </div>
              )}
              {monthlyContribution && (
                <div className="border-b pb-4">
                  <p className="text-sm text-gray-600">Contribuição Mensal</p>
                  <p className="text-lg font-semibold">R$ {parseFloat(monthlyContribution).toFixed(2)}</p>
                </div>
              )}
            </div>

            <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-primary-800">
                ✨ Tudo pronto! Você pode ajustar esses valores a qualquer momento nas configurações.
              </p>
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setStep(2)}
                className="btn btn-secondary"
              >
                Voltar
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="btn btn-primary disabled:opacity-50"
              >
                {loading ? 'Criando...' : 'Começar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
