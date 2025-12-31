import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ProfilesService } from './profiles.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { RiskProfileType, ContributionEscalationType } from '@prisma/client';

describe('ProfilesService', () => {
  let service: ProfilesService;
  let prismaService: PrismaService;

  const mockRiskProfile = {
    type: RiskProfileType.MODERATE,
    name: 'Moderado',
    description: 'Perfil moderado',
    defaultMonthlyContribution: 1000,
    defaultDividendYieldGoal: 0.5,
    defaultStocksAllocation: 50,
    defaultFundsAllocation: 30,
    defaultFixedIncomeAllocation: 20,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockProfile = {
    id: 'profile-1',
    userId: 'user-1',
    riskProfileType: RiskProfileType.MODERATE,
    monthlyIncome: 5000,
    currentSavings: 10000,
    onboardingComplete: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    riskProfile: mockRiskProfile,
    contributionRules: {
      id: 'rules-1',
      profileId: 'profile-1',
      monthlyAmount: 1000,
      escalationType: ContributionEscalationType.ANNUAL,
      escalationAmount: 100,
      escalationFrequency: 12,
      startDate: new Date(),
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

  const mockPrismaService = {
    profile: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    riskProfile: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    portfolio: {
      create: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn(),
    },
    contributionRules: {
      update: jest.fn(),
    },
    allocationRules: {
      updateMany: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfilesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ProfilesService>(ProfilesService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new profile with defaults from risk profile', async () => {
      const userId = 'user-1';
      const dto: CreateProfileDto = {
        riskProfileType: RiskProfileType.MODERATE,
        monthlyIncome: 5000,
        currentSavings: 10000,
      };

      mockPrismaService.profile.findUnique.mockResolvedValue(null);
      mockPrismaService.riskProfile.findUnique.mockResolvedValue(mockRiskProfile);
      mockPrismaService.profile.create.mockResolvedValue(mockProfile);
      mockPrismaService.portfolio.create.mockResolvedValue({});

      const result = await service.create(userId, dto);

      expect(prismaService.profile.findUnique).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(prismaService.riskProfile.findUnique).toHaveBeenCalledWith({
        where: { type: dto.riskProfileType },
      });
      expect(prismaService.profile.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId,
          riskProfileType: dto.riskProfileType,
          monthlyIncome: dto.monthlyIncome,
          currentSavings: dto.currentSavings,
          onboardingComplete: false,
        }),
        include: {
          riskProfile: true,
          contributionRules: true,
          allocationRules: true,
        },
      });
      expect(prismaService.portfolio.create).toHaveBeenCalledWith({
        data: {
          userId,
          totalContributed: 0,
          totalDividends: 0,
          totalValue: dto.currentSavings,
          stocksValue: 0,
          fundsValue: 0,
          fixedIncomeValue: 0,
        },
      });
      expect(result).toEqual(mockProfile);
    });

    it('should throw BadRequestException if profile already exists', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);

      await expect(
        service.create('user-1', {
          riskProfileType: RiskProfileType.MODERATE,
          monthlyIncome: 5000,
        }),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.create('user-1', {
          riskProfileType: RiskProfileType.MODERATE,
          monthlyIncome: 5000,
        }),
      ).rejects.toThrow('Perfil já existe para este usuário');
    });

    it('should throw NotFoundException if risk profile not found', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(null);
      mockPrismaService.riskProfile.findUnique.mockResolvedValue(null);

      await expect(
        service.create('user-1', {
          riskProfileType: RiskProfileType.MODERATE,
          monthlyIncome: 5000,
        }),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.create('user-1', {
          riskProfileType: RiskProfileType.MODERATE,
          monthlyIncome: 5000,
        }),
      ).rejects.toThrow('Perfil de risco não encontrado');
    });

    it('should use custom contribution values when provided', async () => {
      const userId = 'user-1';
      const dto: CreateProfileDto = {
        riskProfileType: RiskProfileType.MODERATE,
        monthlyIncome: 5000,
        monthlyContribution: 1500,
        escalationType: ContributionEscalationType.BIANNUAL,
        escalationAmount: 200,
        escalationFrequency: 6,
      };

      mockPrismaService.profile.findUnique.mockResolvedValue(null);
      mockPrismaService.riskProfile.findUnique.mockResolvedValue(mockRiskProfile);
      mockPrismaService.profile.create.mockResolvedValue(mockProfile);
      mockPrismaService.portfolio.create.mockResolvedValue({});

      await service.create(userId, dto);

      expect(prismaService.profile.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          contributionRules: {
            create: {
              monthlyAmount: dto.monthlyContribution,
              escalationType: dto.escalationType,
              escalationAmount: dto.escalationAmount,
              escalationFrequency: dto.escalationFrequency,
            },
          },
        }),
        include: expect.any(Object),
      });
    });
  });

  describe('findByUserId', () => {
    it('should return profile by user id', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);

      const result = await service.findByUserId('user-1');

      expect(prismaService.profile.findUnique).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        include: {
          riskProfile: true,
          contributionRules: true,
          allocationRules: {
            where: { isActive: true },
          },
        },
      });
      expect(result).toEqual(mockProfile);
    });

    it('should throw NotFoundException if profile not found', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(null);

      await expect(service.findByUserId('user-1')).rejects.toThrow(NotFoundException);
      await expect(service.findByUserId('user-1')).rejects.toThrow('Perfil não encontrado');
    });
  });

  describe('update', () => {
    it('should update profile basic info', async () => {
      const userId = 'user-1';
      const dto: UpdateProfileDto = {
        monthlyIncome: 6000,
        onboardingComplete: true,
      };

      const updatedProfile = {
        ...mockProfile,
        monthlyIncome: 6000,
        onboardingComplete: true,
      };

      // findByUserId is called first in update method
      mockPrismaService.profile.findUnique
        .mockResolvedValueOnce(mockProfile) // for findByUserId
        .mockResolvedValueOnce(mockProfile); // safety fallback
      mockPrismaService.profile.update.mockResolvedValue(updatedProfile);

      await service.update(userId, dto);

      expect(prismaService.profile.update).toHaveBeenCalledWith({
        where: { userId },
        data: expect.objectContaining({
          monthlyIncome: dto.monthlyIncome,
          onboardingComplete: dto.onboardingComplete,
        }),
        include: {
          riskProfile: true,
          contributionRules: true,
          allocationRules: {
            where: { isActive: true },
          },
        },
      });
    });

    it('should update contribution rules when provided', async () => {
      const userId = 'user-1';
      const dto: UpdateProfileDto = {
        monthlyContribution: 2000,
        escalationType: ContributionEscalationType.NONE,
      };

      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.profile.update.mockResolvedValue(mockProfile);
      mockPrismaService.contributionRules.update.mockResolvedValue({});

      await service.update(userId, dto);

      expect(prismaService.contributionRules.update).toHaveBeenCalledWith({
        where: { id: mockProfile.contributionRules.id },
        data: {
          monthlyAmount: dto.monthlyContribution,
          escalationType: dto.escalationType,
          escalationAmount: undefined,
          escalationFrequency: undefined,
        },
      });
    });

    it('should throw NotFoundException if profile not found on update', async () => {
      mockPrismaService.profile.findUnique.mockResolvedValue(null);

      await expect(
        service.update('user-1', { monthlyIncome: 6000 }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getRiskProfiles', () => {
    it('should return all available risk profiles', async () => {
      const mockRiskProfiles = [
        mockRiskProfile,
        { ...mockRiskProfile, type: RiskProfileType.CONSERVATIVE },
        { ...mockRiskProfile, type: RiskProfileType.AGGRESSIVE },
      ];

      mockPrismaService.riskProfile.findMany.mockResolvedValue(mockRiskProfiles);

      const result = await service.getRiskProfiles();

      expect(prismaService.riskProfile.findMany).toHaveBeenCalledWith({
        orderBy: { type: 'asc' },
      });
      expect(result).toEqual(mockRiskProfiles);
      expect(result).toHaveLength(3);
    });
  });
});
