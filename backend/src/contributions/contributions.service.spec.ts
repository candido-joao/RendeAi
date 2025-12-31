import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { ContributionsService } from './contributions.service';
import { PrismaService } from '../prisma/prisma.service';
import { GoalsService } from '../goals/goals.service';
import { ContributionEscalationType } from '@prisma/client';

describe('ContributionsService', () => {
  let service: ContributionsService;
  let prismaService: PrismaService;
  let _goalsService: GoalsService;

  const mockProfile = {
    id: 'profile-1',
    userId: 'user-1',
    riskProfileType: 'MODERATE',
    monthlyIncome: 5000,
    currentSavings: 10000,
    onboardingComplete: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    contributionRules: {
      id: 'rules-1',
      profileId: 'profile-1',
      monthlyAmount: 1000,
      escalationType: ContributionEscalationType.ANNUAL,
      escalationAmount: 100,
      escalationFrequency: 12,
      startDate: new Date('2024-01-01'),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    allocationRules: [
      {
        id: 'allocation-1',
        profileId: 'profile-1',
        stocksPercentage: 50,
        fundsPercentage: 30,
        fixedIncomePercentage: 20,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
  };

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

  const mockContribution = {
    id: 'contribution-1',
    userId: 'user-1',
    contributionRulesId: 'rules-1',
    amount: 1000,
    monthIndex: 0,
    contributionDate: new Date('2024-01-01'),
    isProjected: false,
    stocksAmount: 500,
    fundsAmount: 300,
    fixedIncomeAmount: 200,
    createdAt: new Date(),
  };

  const mockPrismaService = {
    profile: {
      findUnique: jest.fn(),
    },
    portfolio: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    contribution: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  const mockGoalsService = {
    calculateProgress: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContributionsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: GoalsService,
          useValue: mockGoalsService,
        },
      ],
    }).compile();

    service = module.get<ContributionsService>(ContributionsService);
    prismaService = module.get<PrismaService>(PrismaService);
    _goalsService = module.get<GoalsService>(GoalsService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculateContributionForMonth', () => {
    it('should return base amount when escalation type is NONE', () => {
      const result = service.calculateContributionForMonth(
        1000,
        12,
        ContributionEscalationType.NONE,
        100,
        12,
      );
      expect(result).toBe(1000);
    });

    it('should calculate escalation for ANNUAL type', () => {
      const result = service.calculateContributionForMonth(
        1000,
        24,
        ContributionEscalationType.ANNUAL,
        100,
        12,
      );
      // 24 months / 12 frequency = 2 escalations
      expect(result).toBe(1200);
    });

    it('should calculate escalation for BIANNUAL type', () => {
      const result = service.calculateContributionForMonth(
        1000,
        6,
        ContributionEscalationType.BIANNUAL,
        50,
        6,
      );
      // 6 months / 6 frequency = 1 escalation
      expect(result).toBe(1050);
    });

    it('should handle partial escalation periods correctly', () => {
      const result = service.calculateContributionForMonth(
        1000,
        10,
        ContributionEscalationType.ANNUAL,
        100,
        12,
      );
      // 10 months / 12 frequency = 0 escalations
      expect(result).toBe(1000);
    });
  });

  describe('recordContribution', () => {
    it('should record a contribution and update portfolio', async () => {
      const userId = 'user-1';
      const monthIndex = 0;

      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.contribution.findFirst.mockResolvedValue(null); // No duplicate
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.contribution.create.mockResolvedValue(mockContribution);
      mockPrismaService.portfolio.update.mockResolvedValue(mockPortfolio);

      const result = await service.recordContribution(userId, monthIndex);

      expect(prismaService.profile.findUnique).toHaveBeenCalledWith({
        where: { userId },
        include: { contributionRules: true },
      });
      expect(prismaService.contribution.findFirst).toHaveBeenCalledWith({
        where: {
          userId,
          monthIndex,
          isProjected: false,
        },
      });
      expect(prismaService.contribution.create).toHaveBeenCalled();
      expect(result).toEqual(mockContribution);
    });

    it('should throw ForbiddenException if contribution already exists for month', async () => {
      const userId = 'user-1';
      const monthIndex = 0;

      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.contribution.findFirst.mockResolvedValue(mockContribution); // Duplicate found

      await expect(service.recordContribution(userId, monthIndex)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.recordContribution(userId, monthIndex)).rejects.toThrow(
        /Já existe uma contribuição registrada para o mês/,
      );
    });

    it('should throw NotFoundException if profile not found', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(null);

      await expect(service.recordContribution('user-1', 0)).rejects.toThrow(NotFoundException);
      await expect(service.recordContribution('user-1', 0)).rejects.toThrow(
        'Perfil ou regras de contribuição não encontrados',
      );
    });

    it('should throw NotFoundException if contribution rules not found', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue({
        ...mockProfile,
        contributionRules: null,
      });

      await expect(service.recordContribution('user-1', 0)).rejects.toThrow(NotFoundException);
    });
  });

  describe('projectContributions', () => {
    it('should project contributions for next N months', async () => {
      const userId = 'user-1';
      const months = 3;

      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.contribution.findFirst.mockResolvedValue(mockContribution);

      const result = await service.projectContributions(userId, months);

      expect(result).toHaveLength(months);
      expect(result[0]).toHaveProperty('monthIndex');
      expect(result[0]).toHaveProperty('amount');
      expect(result[0]).toHaveProperty('contributionDate');
    });

    it('should start from month 0 if no previous contributions', async () => {
      const userId = 'user-1';
      const months = 3;

      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.contribution.findFirst.mockResolvedValue(null);

      const result = await service.projectContributions(userId, months);

      expect(result[0].monthIndex).toBe(0);
      expect(result[1].monthIndex).toBe(1);
      expect(result[2].monthIndex).toBe(2);
    });

    it('should continue from last contribution month', async () => {
      const userId = 'user-1';
      const months = 2;

      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.contribution.findFirst.mockResolvedValue({
        ...mockContribution,
        monthIndex: 5,
      });

      const result = await service.projectContributions(userId, months);

      expect(result[0].monthIndex).toBe(6);
      expect(result[1].monthIndex).toBe(7);
    });

    it('should throw NotFoundException if profile not found', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(null);

      await expect(service.projectContributions('user-1', 3)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getHistory', () => {
    it('should return contribution history', async () => {
      const userId = 'user-1';
      const mockContributions = [mockContribution];

      mockPrismaService.contribution.findMany.mockResolvedValue(mockContributions);
      mockPrismaService.contribution.count.mockResolvedValue(1);

      const result = await service.getHistory(userId);

      expect(prismaService.contribution.findMany).toHaveBeenCalledWith({
        where: { userId, isProjected: false },
        orderBy: { monthIndex: 'desc' },
        skip: 0,
        take: 10,
      });
      expect(prismaService.contribution.count).toHaveBeenCalledWith({
        where: { userId, isProjected: false },
      });
      expect(result.data).toEqual(mockContributions);
      expect(result.meta.total).toBe(1);
    });

    it('should return contribution history with limit', async () => {
      const userId = 'user-1';
      const limit = 10;

      mockPrismaService.contribution.findMany.mockResolvedValue([mockContribution]);
      mockPrismaService.contribution.count.mockResolvedValue(1);

      const result = await service.getHistory(userId, { limit: 10, page: 1, skip: 0, take: 10 });

      expect(prismaService.contribution.findMany).toHaveBeenCalledWith({
        where: { userId, isProjected: false },
        orderBy: { monthIndex: 'desc' },
        skip: 0,
        take: limit,
      });
      expect(result.data).toBeDefined();
    });
  });

  describe('getStatistics', () => {
    it('should calculate contribution statistics correctly', async () => {
      const userId = 'user-1';
      const mockContributions = [
        { ...mockContribution, amount: 1000, monthIndex: 0 },
        { ...mockContribution, amount: 1100, monthIndex: 1 },
        { ...mockContribution, amount: 1200, monthIndex: 2 },
      ];

      mockPrismaService.contribution.findMany.mockResolvedValue(mockContributions);

      const result = await service.getStatistics(userId);

      expect(result).toEqual({
        totalContributed: 3300,
        contributionCount: 3,
        averageContribution: 1100,
        lastContribution: {
          amount: 1200,
          date: mockContributions[2].contributionDate,
          monthIndex: 2,
        },
      });
    });

    it('should return zero statistics when no contributions exist', async () => {
      mockPrismaService.contribution.findMany.mockResolvedValue([]);

      const result = await service.getStatistics('user-1');

      expect(result).toEqual({
        totalContributed: 0,
        contributionCount: 0,
        averageContribution: 0,
        lastContribution: null,
      });
    });
  });

  describe('createContribution', () => {
    const createDto = {
      monthIndex: 0,
      amount: 300,
      stocksAmount: 150,
      fundsAmount: 90,
      fixedIncomeAmount: 60,
    };

    it('should create a contribution with custom allocation', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.contribution.findFirst.mockResolvedValue(null); // No duplicate
      mockPrismaService.contribution.create.mockResolvedValue(mockContribution);
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.portfolio.update.mockResolvedValue(mockPortfolio);
      mockGoalsService.calculateProgress.mockResolvedValue(undefined);

      const result = await service.createContribution('user-1', createDto);

      expect(prismaService.contribution.findFirst).toHaveBeenCalledWith({
        where: {
          userId: 'user-1',
          monthIndex: 0,
          isProjected: false,
        },
      });
      expect(prismaService.contribution.create).toHaveBeenCalled();
      expect(result).toEqual(mockContribution);
    });

    it('should throw ForbiddenException if contribution already exists for month', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.contribution.findFirst.mockResolvedValue(mockContribution); // Duplicate found

      await expect(service.createContribution('user-1', createDto)).rejects.toThrow(
        /Já existe uma contribuição registrada para o mês/,
      );
    });

    it('should throw ForbiddenException if allocation amounts do not add up', async () => {
      const invalidDto = {
        ...createDto,
        stocksAmount: 100,
        fundsAmount: 100,
        fixedIncomeAmount: 50, // Total = 250, not 300
      };

      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.contribution.findFirst.mockResolvedValue(null);

      await expect(service.createContribution('user-1', invalidDto)).rejects.toThrow(
        'Allocation amounts must add up to total amount',
      );
    });
  });
});
