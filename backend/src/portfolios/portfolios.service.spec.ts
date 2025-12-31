import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PortfoliosService } from './portfolios.service';
import { PrismaService } from '../prisma/prisma.service';

describe('PortfoliosService', () => {
  let service: PortfoliosService;
  let prismaService: PrismaService;

  const mockPortfolio = {
    id: 'portfolio-1',
    userId: 'user-1',
    totalContributed: 10000,
    totalDividends: 500,
    totalValue: 10500,
    stocksValue: 5250,
    fundsValue: 3150,
    fixedIncomeValue: 2100,
    lastCalculatedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    snapshots: [],
    dividends: [],
  };

  const mockSnapshot = {
    id: 'snapshot-1',
    portfolioId: 'portfolio-1',
    monthIndex: 0,
    totalValue: 10500,
    totalContributed: 10000,
    totalDividends: 500,
    stocksValue: 5250,
    fundsValue: 3150,
    fixedIncomeValue: 2100,
    snapshotDate: new Date(),
    createdAt: new Date(),
  };

  const mockPrismaService = {
    portfolio: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    snapshot: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortfoliosService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PortfoliosService>(PortfoliosService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getPortfolio', () => {
    it('should return portfolio with snapshots and dividends', async () => {
      const userId = 'user-1';
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);

      const result = await service.getPortfolio(userId);

      expect(prismaService.portfolio.findUnique).toHaveBeenCalledWith({
        where: { userId },
        include: {
          snapshots: {
            orderBy: { monthIndex: 'desc' },
            take: 12,
          },
          dividends: {
            orderBy: { paymentDate: 'desc' },
            take: 10,
          },
        },
      });
      expect(result).toEqual(mockPortfolio);
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.getPortfolio('user-1')).rejects.toThrow(NotFoundException);
      await expect(service.getPortfolio('user-1')).rejects.toThrow('Portfólio não encontrado');
    });
  });

  describe('getPortfolioSummary', () => {
    it('should calculate portfolio summary correctly', async () => {
      const userId = 'user-1';
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);

      const result = await service.getPortfolioSummary(userId);

      expect(result).toEqual({
        totalValue: 10500,
        totalContributed: 10000,
        totalDividends: 500,
        totalReturn: 500,
        returnPercentage: 5, // (500 / 10000) * 100
        allocation: {
          stocks: {
            value: 5250,
            percentage: 50, // (5250 / 10500) * 100
          },
          funds: {
            value: 3150,
            percentage: 30, // (3150 / 10500) * 100
          },
          fixedIncome: {
            value: 2100,
            percentage: 20, // (2100 / 10500) * 100
          },
        },
        lastUpdated: mockPortfolio.lastCalculatedAt,
      });
    });

    it('should handle zero total contributed correctly', async () => {
      const portfolioWithZero = {
        ...mockPortfolio,
        totalContributed: 0,
        totalValue: 0,
      };
      mockPrismaService.portfolio.findUnique.mockResolvedValue(portfolioWithZero);

      const result = await service.getPortfolioSummary('user-1');

      expect(result.returnPercentage).toBe(0);
      expect(result.allocation.stocks.percentage).toBe(0);
    });
  });

  describe('createSnapshot', () => {
    it('should create a snapshot of current portfolio state', async () => {
      const userId = 'user-1';
      const monthIndex = 0;

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.snapshot.create.mockResolvedValue(mockSnapshot);

      const result = await service.createSnapshot(userId, monthIndex);

      expect(prismaService.portfolio.findUnique).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(prismaService.snapshot.create).toHaveBeenCalledWith({
        data: {
          portfolioId: mockPortfolio.id,
          monthIndex,
          totalValue: mockPortfolio.totalValue,
          totalContributed: mockPortfolio.totalContributed,
          totalDividends: mockPortfolio.totalDividends,
          stocksValue: mockPortfolio.stocksValue,
          fundsValue: mockPortfolio.fundsValue,
          fixedIncomeValue: mockPortfolio.fixedIncomeValue,
          snapshotDate: expect.any(Date),
        },
      });
      expect(result).toEqual(mockSnapshot);
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.createSnapshot('user-1', 0)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getGrowthHistory', () => {
    it('should return growth history with calculated gains', async () => {
      const userId = 'user-1';
      const mockSnapshots = [
        {
          ...mockSnapshot,
          monthIndex: 0,
          totalValue: 1000,
          totalContributed: 1000,
          totalDividends: 0,
        },
        {
          ...mockSnapshot,
          monthIndex: 1,
          totalValue: 2100,
          totalContributed: 2000,
          totalDividends: 100,
        },
      ];

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.snapshot.findMany.mockResolvedValue(mockSnapshots);

      const result = await service.getGrowthHistory(userId, 12);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        monthIndex: 0,
        date: mockSnapshots[0].snapshotDate,
        totalValue: 1000,
        totalContributed: 1000,
        totalDividends: 0,
        gain: 0, // 1000 - 1000
      });
      expect(result[1]).toEqual({
        monthIndex: 1,
        date: mockSnapshots[1].snapshotDate,
        totalValue: 2100,
        totalContributed: 2000,
        totalDividends: 100,
        gain: 100, // 2100 - 2000
      });
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.getGrowthHistory('user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPerformanceMetrics', () => {
    it('should calculate performance metrics correctly', async () => {
      const userId = 'user-1';
      const mockSnapshots = [
        {
          ...mockSnapshot,
          monthIndex: 0,
          totalValue: 1000,
        },
        {
          ...mockSnapshot,
          monthIndex: 1,
          totalValue: 2000,
        },
        {
          ...mockSnapshot,
          monthIndex: 2,
          totalValue: 3000,
        },
      ];

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.snapshot.findMany.mockResolvedValue(mockSnapshots);

      const result = await service.getPerformanceMetrics(userId);

      expect(result.totalGrowth).toBe(2000); // 3000 - 1000
      expect(result.monthlyAverageReturn).toBe(666.6666666666666); // 2000 / 3
      expect(result.dividendYield).toBeCloseTo(4.76, 1); // (500 / 10500) * 100
    });

    it('should return zero metrics when less than 2 snapshots exist', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.snapshot.findMany.mockResolvedValue([mockSnapshot]);

      const result = await service.getPerformanceMetrics('user-1');

      expect(result).toEqual({
        monthlyAverageReturn: 0,
        totalGrowth: 0,
        dividendYield: 0,
      });
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.getPerformanceMetrics('user-1')).rejects.toThrow(NotFoundException);
    });
  });
});
