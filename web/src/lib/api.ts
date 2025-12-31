import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Only redirect to login if we're not already on login/register pages
      const isAuthPage = window.location.pathname === '/login' || 
                        window.location.pathname === '/register';
      
      if (!isAuthPage) {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: (data: { email: string; name: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => 
    api.post('/auth/login', data),
};

// User API
export const userApi = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (data: { name?: string }) => api.patch('/users/me', data),
};

// Profile API
export const profileApi = {
  getRiskProfiles: () => api.get('/profiles/risk-profiles'),
  createProfile: (data: any) => api.post('/profiles', data),
  getProfile: () => api.get('/profiles'),
  updateProfile: (data: any) => api.patch('/profiles', data),
  completeOnboarding: () => api.post('/profiles/complete-onboarding'),
};

// Contribution API
export const contributionApi = {
  recordContribution: (data: { monthIndex: number }) => 
    api.post('/contributions/record', data),
  create: (data: any) => api.post('/contributions', data),
  update: (id: string, data: any) => api.patch(`/contributions/${id}`, data),
  delete: (id: string) => api.delete(`/contributions/${id}`),
  getHistory: (limit?: number) => 
    api.get('/contributions/history', { params: { limit } }),
  getProjections: (months: number) => 
    api.get('/contributions/projections', { params: { months } }),
  getStatistics: () => api.get('/contributions/statistics'),
  recalculatePortfolio: () => api.post('/contributions/recalculate-portfolio'),
};

// Portfolio API
export const portfolioApi = {
  getPortfolio: () => api.get('/portfolios'),
  getSummary: () => api.get('/portfolios/summary'),
  createSnapshot: (data: { monthIndex: number }) => 
    api.post('/portfolios/snapshot', data),
  getGrowth: (months?: number) => 
    api.get('/portfolios/growth', { params: { months } }),
  getMetrics: () => api.get('/portfolios/metrics'),
};

// Dividend API
export const dividendApi = {
  recordDividend: (data: any) => api.post('/dividends/record', data),
  getHistory: (limit?: number) => 
    api.get('/dividends/history', { params: { limit } }),
  getStatistics: () => api.get('/dividends/statistics'),
  getProjection: () => api.get('/dividends/projection'),
  update: (id: string, data: any) => api.patch(`/dividends/${id}`, data),
  delete: (id: string) => api.delete(`/dividends/${id}`),
  bulkUpdateReinvested: (ids: string[], reinvested: boolean) =>
    api.patch('/dividends/bulk-reinvest', { ids, reinvested }),
};

// Goal API
export const goalApi = {
  create: (data: any) => api.post('/goals', data),
  getAll: () => api.get('/goals'),
  getOne: (id: string) => api.get(`/goals/${id}`),
  update: (id: string, data: any) => api.patch(`/goals/${id}`, data),
  delete: (id: string) => api.delete(`/goals/${id}`),
  calculateProgress: () => api.post('/goals/calculate-progress'),
  getProjection: (id: string) => api.get(`/goals/${id}/projection`),
};

// Simulation API
export const simulationApi = {
  create: (data: any) => api.post('/simulations', data),
  getAll: () => api.get('/simulations'),
  getOne: (id: string) => api.get(`/simulations/${id}`),
  delete: (id: string) => api.delete(`/simulations/${id}`),
  compare: () => api.get('/simulations/compare'),
};
