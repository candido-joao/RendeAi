import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { SimulationsService, SimulationResult } from './simulations.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSimulationDto } from './dto/create-simulation.dto';
import { RiskProfileType, ContributionEscalationType } from '@prisma/client';

describe('SimulationsService', () => {
  let service: SimulationsService;
  let prismaService: PrismaService;

  const mockPortfolio = {
    id: 'portfolio-1',
    userId: 'user-1',
    totalContributed: 100000,
    totalDividends: 5000,
    totalValue: 105000,
    stocksValue: 52500,
    fundsValue: 31500,
    fixedIncomeValue: 21000,
    lastCalculatedAt: new Date(),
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
    riskProfile: {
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
    },
  };

  const mockSimulation = {
    id: 'simulation-1',
    userId: 'user-1',
    name: 'Test Crash Simulation',
    crashPercentage: 30,
    recoveryMonths: 12,
    startMonth: 24,
    results: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrismaService = {
    portfolio: {
      findUnique: jest.fn(),
    },
    profile: {
      findUnique: jest.fn(),
    },
    simulation: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SimulationsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<SimulationsService>(SimulationsService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createSimulation', () => {
    it('should create and run a crash simulation', async () => {
      const userId = 'user-1';
      const dto: CreateSimulationDto = {
        name: 'Test Crash',
        crashPercentage: 30,
        startMonth: 24,
        recoveryMonths: 12,
        simulationMonths: 60,
      };

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);
      mockPrismaService.simulation.create.mockResolvedValue(mockSimulation);

      const result = await service.createSimulation(userId, dto);

      expect(prismaService.portfolio.findUnique).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(prismaService.profile.findUnique).toHaveBeenCalledWith({
        where: { userId },
        include: {
          contributionRules: true,
          riskProfile: true,
        },
      });
      expect(prismaService.simulation.create).toHaveBeenCalledWith({
        data: {
          userId,
          name: dto.name,
          crashPercentage: dto.crashPercentage,
          recoveryMonths: dto.recoveryMonths,
          startMonth: dto.startMonth,
          results: expect.any(Array),
        },
      });
      expect(result).toEqual(mockSimulation);
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(
        service.createSimulation('user-1', {
          name: 'Test',
          crashPercentage: 30,
          startMonth: 24,
          recoveryMonths: 12,
          simulationMonths: 60,
        }),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.createSimulation('user-1', {
          name: 'Test',
          crashPercentage: 30,
          startMonth: 24,
          recoveryMonths: 12,
          simulationMonths: 60,
        }),
      ).rejects.toThrow('Portfólio não encontrado');
    });

    it('should throw NotFoundException if profile not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.profile.findUnique.mockResolvedValue(null);

      await expect(
        service.createSimulation('user-1', {
          name: 'Test',
          crashPercentage: 30,
          startMonth: 24,
          recoveryMonths: 12,
          simulationMonths: 60,
        }),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.createSimulation('user-1', {
          name: 'Test',
          crashPercentage: 30,
          startMonth: 24,
          recoveryMonths: 12,
          simulationMonths: 60,
        }),
      ).rejects.toThrow('Perfil não encontrado');
    });

    it('should throw NotFoundException if contribution rules not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.profile.findUnique.mockResolvedValue({
        ...mockProfile,
        contributionRules: null,
      });

      await expect(
        service.createSimulation('user-1', {
          name: 'Test',
          crashPercentage: 30,
          startMonth: 24,
          recoveryMonths: 12,
          simulationMonths: 60,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getSimulations', () => {
    it('should return all simulations for a user', async () => {
      const userId = 'user-1';
      const mockSimulations = [mockSimulation, { ...mockSimulation, id: 'simulation-2' }];

      mockPrismaService.simulation.findMany.mockResolvedValue(mockSimulations);

      const result = await service.getSimulations(userId);

      expect(prismaService.simulation.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual(mockSimulations);
      expect(result).toHaveLength(2);
    });

    it('should return empty array if no simulations exist', async () => {
      mockPrismaService.simulation.findMany.mockResolvedValue([]);

      const result = await service.getSimulations('user-1');

      expect(result).toEqual([]);
    });
  });

  describe('getSimulation', () => {
    it('should return a simulation by id', async () => {
      mockPrismaService.simulation.findUnique.mockResolvedValue(mockSimulation);

      const result = await service.getSimulation('simulation-1');

      expect(prismaService.simulation.findUnique).toHaveBeenCalledWith({
        where: { id: 'simulation-1' },
      });
      expect(result).toEqual(mockSimulation);
    });

    it('should throw NotFoundException if simulation not found', async () => {
      mockPrismaService.simulation.findUnique.mockResolvedValue(null);

      await expect(service.getSimulation('simulation-1')).rejects.toThrow(NotFoundException);
      await expect(service.getSimulation('simulation-1')).rejects.toThrow(
        'Simulação não encontrada',
      );
    });
  });

  describe('deleteSimulation', () => {
    it('should delete a simulation', async () => {
      mockPrismaService.simulation.delete.mockResolvedValue(mockSimulation);

      const result = await service.deleteSimulation('simulation-1');

      expect(prismaService.simulation.delete).toHaveBeenCalledWith({
        where: { id: 'simulation-1' },
      });
      expect(result).toEqual({ message: 'Simulação excluída com sucesso' });
    });
  });

  describe('compareScenarios', () => {
    it('should compare normal, mild and severe crash scenarios', async () => {
      const userId = 'user-1';

      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);

      const result = await service.compareScenarios(userId);

      expect(result).toHaveProperty('normal');
      expect(result).toHaveProperty('mildCrash');
      expect(result).toHaveProperty('severeCrash');

      expect(result.normal).toHaveProperty('name', 'Normal Growth');
      expect(result.normal).toHaveProperty('finalValue');
      expect(result.normal).toHaveProperty('results');

      expect(result.mildCrash).toHaveProperty('name', 'Mild Crisis (-20%)');
      expect(result.mildCrash).toHaveProperty('crashMonth', 24);
      expect(result.mildCrash).toHaveProperty('recoveryMonths', 12);
      expect(result.mildCrash).toHaveProperty('finalValue');

      expect(result.severeCrash).toHaveProperty('name', 'Severe Crisis (-40%)');
      expect(result.severeCrash).toHaveProperty('crashMonth', 24);
      expect(result.severeCrash).toHaveProperty('recoveryMonths', 24);

      // Normal scenario should have highest final value
      expect(result.normal.finalValue).toBeGreaterThan(result.mildCrash.finalValue);
      expect(result.mildCrash.finalValue).toBeGreaterThan(result.severeCrash.finalValue);
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.compareScenarios('user-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if profile not found', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.profile.findUnique.mockResolvedValue(null);

      await expect(service.compareScenarios('user-1')).rejects.toThrow(NotFoundException);
    });

    it('should generate 120 months of data for each scenario', async () => {
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.profile.findUnique.mockResolvedValue(mockProfile);

      const result = await service.compareScenarios('user-1');

      expect(result.normal.results).toHaveLength(120);
      expect(result.mildCrash.results).toHaveLength(120);
      expect(result.severeCrash.results).toHaveLength(120);
    });
  });
});
