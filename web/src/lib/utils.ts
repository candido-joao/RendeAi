export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatPercentage = (value: number, decimals: number = 2): string => {
  return `${Number(value).toFixed(decimals)}%`;
};

export const formatDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('pt-BR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

export const formatShortDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('pt-BR', {
    year: 'numeric',
    month: 'short',
  });
};

// Função para formatar data sem problemas de timezone
// Usa diretamente os valores de ano, mês e dia da string
export const formatDateWithoutTimezone = (dateString: string): string => {
  if (!dateString) return '';
  
  // Se for uma string ISO (YYYY-MM-DD ou YYYY-MM-DDTHH:mm:ss)
  const datePart = dateString.split('T')[0];
  const [year, month, day] = datePart.split('-').map(Number);
  
  // Cria a data usando os valores locais diretamente
  const date = new Date(year, month - 1, day);
  
  return date.toLocaleDateString('pt-BR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

export const calculateMonthsDifference = (startDate: Date, endDate: Date): number => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
};

// Função para formatar valor como moeda enquanto o usuário digita
export const formatCurrencyInput = (value: string): string => {
  // Remove tudo que não é dígito
  const onlyDigits = value.replace(/\D/g, '');
  
  if (!onlyDigits) return '';
  
  // Converte para número e divide por 100 para ter os centavos
  const numberValue = parseFloat(onlyDigits) / 100;
  
  // Formata como moeda brasileira
  return numberValue.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

// Função para remover a formatação e retornar apenas o número
export const parseCurrencyInput = (value: string): number => {
  if (!value) return 0;
  
  // Remove tudo que não é dígito ou vírgula
  const cleaned = value.replace(/\./g, '').replace(',', '.');
  const numberValue = parseFloat(cleaned);
  
  return isNaN(numberValue) ? 0 : numberValue;
};

// Hook personalizado para input de moeda
export const useCurrencyInput = (_initialValue: number = 0) => {
  const formatValue = (value: number): string => {
    return value.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setValue: (value: string) => void,
    setNumericValue?: (value: number) => void
  ) => {
    const inputValue = e.target.value;
    const formatted = formatCurrencyInput(inputValue);
    setValue(formatted);
    
    if (setNumericValue) {
      setNumericValue(parseCurrencyInput(formatted));
    }
  };

  return { formatValue, handleChange, parseCurrencyInput };
};
