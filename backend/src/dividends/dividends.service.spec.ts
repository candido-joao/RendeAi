import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { DividendsService } from './dividends.service';
import { PrismaService } from '../prisma/prisma.service';
import { RecordDividendDto } from './dto/record-dividend.dto';

describe('DividendsService', () => {
  let service: DividendsService;
  let prismaService: PrismaService;

  const mockPortfolio = {
    id: 'portfolio-1',
    userId: 'user-1',
    totalContributed: 10000,
    totalDividends: 500,
    totalValue: 10500,
    stocksValue: 5000,
    fundsValue: 3000,
    fixedIncomeValue: 2500,
    lastCalculatedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockDividend = {
    id: 'dividend-1',
    portfolioId: 'portfolio-1',
    amount: 150,
    monthIndex: 0,
    source: 'Stocks',
    paymentDate: new Date(),
    reinvested: true,
    createdAt: new Date(),
  };

  const mockProfile = {
    id: 'profile-1',
    userId: 'user-1',
    riskProfileType: 'MODERATE',
    monthlyIncome: 5000,
    currentSavings: 10000,
    onboardingComplete: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    riskProfile: {
      type: 'MODERATE',
      name: 'Moderado',
      description: 'Perfil moderado',
      defaultMonthlyContribution: 1000,
      defaultDividendYieldGoal: 0.5,
      defaultStocksAllocation: 50,
      defaultFundsAllocation: 30,
      defaultFixedIncomeAllocation: 20,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  const mockPrismaService = {
    portfolio: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    dividend: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    profile: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DividendsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<DividendsService>(DividendsService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('recordDividend', () => {
    it('should record a dividend and update portfolio', async () => {
      const userId = 'user-1';
      const dto: RecordDividendDto = {
        amount: 150,
        monthIndex: 0,
        source: 'Stocks',
        paymentDate: new Date(),
        reinvested: true,
      };

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.dividend.create.mockResolvedValue(mockDividend);
      mockPrismaService.portfolio.update.mockResolvedValue({
        ...mockPortfolio,
        totalDividends: 650,
      });

      const result = await service.recordDividend(userId, dto);

      expect(prismaService.portfolio.findUnique).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(prismaService.dividend.create).toHaveBeenCalledWith({
        data: {
          portfolioId: mockPortfolio.id,
          amount: dto.amount,
          monthIndex: dto.monthIndex,
          source: dto.source,
          paymentDate: dto.paymentDate,
          reinvested: true,
        },
      });
      expect(prismaService.portfolio.update).toHaveBeenCalledWith({
        where: { userId },
        data: {
          totalDividends: { increment: dto.amount },
          lastCalculatedAt: expect.any(Date),
        },
      });
      expect(result).toEqual(mockDividend);
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      const userId = 'user-1';
      const dto: RecordDividendDto = {
        amount: 150,
        monthIndex: 0,
        source: 'Stocks',
      };

      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.recordDividend(userId, dto)).rejects.toThrow(NotFoundException);
      await expect(service.recordDividend(userId, dto)).rejects.toThrow('Portfolio not found');
    });
  });

  describe('getDividendHistory', () => {
    it('should return dividend history', async () => {
      const userId = 'user-1';
      const mockDividends = [mockDividend];

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.dividend.findMany.mockResolvedValue(mockDividends);
      mockPrismaService.dividend.count.mockResolvedValue(1);

      const result = await service.getDividendHistory(userId);

      expect(prismaService.portfolio.findUnique).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(prismaService.dividend.findMany).toHaveBeenCalledWith({
        where: { portfolioId: mockPortfolio.id },
        orderBy: { paymentDate: 'desc' },
        skip: 0,
        take: 10,
      });
      expect(result.data).toEqual(mockDividends);
    });

    it('should return dividend history with limit', async () => {
      const userId = 'user-1';
      const limit = 10;

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.dividend.findMany.mockResolvedValue([mockDividend]);
      mockPrismaService.dividend.count.mockResolvedValue(1);

      await service.getDividendHistory(userId, { limit: 10, page: 1, skip: 0, take: 10 });

      expect(prismaService.dividend.findMany).toHaveBeenCalledWith({
        where: { portfolioId: mockPortfolio.id },
        orderBy: { paymentDate: 'desc' },
        skip: 0,
        take: limit,
      });
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.getDividendHistory('user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getDividendStatistics', () => {
    it('should calculate dividend statistics correctly', async () => {
      const userId = 'user-1';
      const mockDividends = [
        { ...mockDividend, amount: 100, monthIndex: 0 },
        { ...mockDividend, amount: 150, monthIndex: 1 },
        { ...mockDividend, amount: 200, monthIndex: 1 },
      ];

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.dividend.findMany.mockResolvedValue(mockDividends);

      const result = await service.getDividendStatistics(userId);

      expect(result).toEqual({
        totalDividends: 450,
        dividendCount: 3,
        averageDividend: 150,
        monthlyBreakdown: {
          0: 100,
          1: 350,
        },
        lastDividend: {
          amount: 200,
          date: mockDividends[2].paymentDate,
          source: mockDividends[2].source,
        },
      });
    });

    it('should return zero statistics when no dividends exist', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.dividend.findMany.mockResolvedValue([]);

      const result = await service.getDividendStatistics('user-1');

      expect(result).toEqual({
        totalDividends: 0,
        dividendCount: 0,
        averageDividend: 0,
        monthlyBreakdown: {},
        lastDividend: null,
      });
    });
  });

  describe('getMonthlyDividendProjection', () => {
    it('should calculate monthly dividend projection', async () => {
      const userId = 'user-1';

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);

      const result = await service.getMonthlyDividendProjection(userId);

      const expectedMonthlyDividend = (10500 * 0.5) / 100;
      expect(result).toEqual({
        currentPortfolioValue: 10500,
        targetMonthlyYield: 0.5,
        projectedMonthlyDividend: expectedMonthlyDividend,
        projectedAnnualDividend: expectedMonthlyDividend * 12,
      });
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.getMonthlyDividendProjection('user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if profile not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.profile.findUnique.mockResolvedValue(null);

      await expect(service.getMonthlyDividendProjection('user-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
