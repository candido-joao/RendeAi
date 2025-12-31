// User and Auth Types
export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

// Profile Types
export interface RiskProfile {
  id: string;
  name: string;
  description: string;
  riskLevel: number;
  recommendedAllocation: {
    stocks: number;
    bonds: number;
    international: number;
  };
}

export interface UserProfile {
  id: string;
  userId: string;
  riskProfileId: string;
  monthlyContributionGoal: number;
  currentAge: number;
  retirementAge: number;
  currentSavings: number;
  isOnboardingComplete: boolean;
  createdAt: string;
  updatedAt: string;
  riskProfile?: RiskProfile;
}

export interface ProfileCreateRequest {
  riskProfileId: string;
  monthlyIncome: number;
  currentSavings?: number;
  monthlyContribution?: number;
}

export interface ProfileUpdateRequest {
  riskProfileId?: string;
  monthlyContributionGoal?: number;
  currentAge?: number;
  retirementAge?: number;
  currentSavings?: number;
}

// Contribution Types
export interface Contribution {
  id: string;
  userId: string;
  amount: number;
  date: string;
  monthIndex: number;
  stocksAmount: number;
  bondsAmount: number;
  internationalAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContributionCreateRequest {
  amount: number;
  date?: string;
  monthIndex?: number;
}

export interface ContributionUpdateRequest {
  amount?: number;
  date?: string;
}

export interface ContributionStatistics {
  totalContributions: number;
  averageMonthly: number;
  currentStreak: number;
  longestStreak: number;
  thisYearTotal: number;
  lastMonthAmount: number;
}

// Portfolio Types
export interface PortfolioSummary {
  totalValue: number;
  stocksValue: number;
  bondsValue: number;
  internationalValue: number;
  totalContributions: number;
  totalGrowth: number;
  growthPercentage: number;
}

export interface PortfolioSnapshot {
  id: string;
  userId: string;
  totalValue: number;
  stocksValue: number;
  bondsValue: number;
  internationalValue: number;
  monthIndex: number;
  date: string;
  createdAt: string;
}

export interface PortfolioGrowth {
  date: string;
  value: number;
  contributions: number;
  growth: number;
}

export interface PortfolioMetrics {
  totalReturn: number;
  totalReturnPercentage: number;
  annualizedReturn: number;
  bestMonth: number;
  worstMonth: number;
  volatility: number;
}

// Dividend Types
export interface Dividend {
  id: string;
  userId: string;
  amount: number;
  source: string;
  date: string;
  isReinvested: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DividendCreateRequest {
  amount: number;
  source: string;
  date?: string;
  isReinvested?: boolean;
}

export interface DividendUpdateRequest {
  amount?: number;
  source?: string;
  date?: string;
  isReinvested?: boolean;
}

export interface DividendStatistics {
  totalDividends: number;
  totalReinvested: number;
  averageMonthly: number;
  thisYearTotal: number;
  lastMonthAmount: number;
  reinvestmentRate: number;
}

export interface DividendProjection {
  monthlyProjected: number;
  yearlyProjected: number;
  fiveYearProjected: number;
}

// Goal Types
export interface Goal {
  id: string;
  userId: string;
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  isActive: boolean;
  progress: number;
  monthlyRequired: number;
  createdAt: string;
  updatedAt: string;
}

export interface GoalCreateRequest {
  title: string;
  description?: string;
  targetAmount: number;
  targetDate: string;
  category: string;
  priority?: 'low' | 'medium' | 'high';
}

export interface GoalUpdateRequest {
  title?: string;
  description?: string;
  targetAmount?: number;
  targetDate?: string;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  isActive?: boolean;
}

export interface GoalProjection {
  monthsToTarget: number;
  requiredMonthlyContribution: number;
  projectedCompletionDate: string;
  likelihood: number;
}

// Simulation Types
export interface Simulation {
  id: string;
  userId: string;
  name: string;
  description?: string;
  parameters: SimulationParameters;
  results: SimulationResults;
  createdAt: string;
  updatedAt: string;
}

export interface SimulationParameters {
  monthlyContribution: number;
  initialAmount: number;
  timeHorizon: number; // in years
  expectedReturn: number;
  riskLevel: number;
  inflationRate?: number;
  allocation: {
    stocks: number;
    bonds: number;
    international: number;
  };
}

export interface SimulationResults {
  finalAmount: number;
  totalContributions: number;
  totalGrowth: number;
  annualizedReturn: number;
  projectionData: Array<{
    year: number;
    value: number;
    contributions: number;
    growth: number;
  }>;
}

export interface SimulationCreateRequest {
  name: string;
  description?: string;
  parameters: SimulationParameters;
}

export interface SimulationComparison {
  simulations: Simulation[];
  comparisonMetrics: {
    bestPerforming: string; // simulation ID
    mostConservative: string; // simulation ID
    averageFinalAmount: number;
    averageAnnualizedReturn: number;
  };
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}