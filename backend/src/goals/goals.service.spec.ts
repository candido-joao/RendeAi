import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { GoalsService } from './goals.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGoalDto } from './dto/create-goal.dto';
import { UpdateGoalDto } from './dto/update-goal.dto';

describe('GoalsService', () => {
  let service: GoalsService;
  let prismaService: PrismaService;

  const mockGoal = {
    id: 'goal-1',
    userId: 'user-1',
    title: 'Aposentadoria',
    targetAmount: 1000000,
    targetMonthlyDividend: 5000,
    targetDate: new Date('2050-01-01'),
    isActive: true,
    achieved: false,
    achievedAt: null,
    progress: 10,
    createdAt: new Date(),
    updatedAt: new Date(),
    milestones: [],
  };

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

  const mockMilestone = {
    id: 'milestone-1',
    goalId: 'goal-1',
    title: 'Primeiro R$ 100k',
    targetAmount: 100000,
    achieved: false,
    achievedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrismaService = {
    goal: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    milestone: {
      create: jest.fn(),
      update: jest.fn(),
    },
    portfolio: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoalsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<GoalsService>(GoalsService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a goal without milestones', async () => {
      const dto: CreateGoalDto = {
        title: 'Aposentadoria',
        targetAmount: 1000000,
        targetMonthlyDividend: 5000,
        targetDate: new Date('2050-01-01'),
      };

      mockPrismaService.goal.create.mockResolvedValue(mockGoal);
      mockPrismaService.goal.findUnique.mockResolvedValue({
        ...mockGoal,
        milestones: [],
      });

      const result = await service.create('user-1', dto);

      expect(prismaService.goal.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          title: dto.title,
          targetAmount: dto.targetAmount,
          targetMonthlyDividend: dto.targetMonthlyDividend,
          targetDate: expect.any(Date),
          isActive: true,
          progress: 0,
        },
        include: {
          milestones: true,
        },
      });
      expect(result.milestones).toEqual([]);
    });

    it('should create a goal with milestones', async () => {
      const dto: CreateGoalDto = {
        title: 'Aposentadoria',
        targetAmount: 1000000,
        milestones: [
          { title: 'Primeiro R$ 100k', targetAmount: 100000 },
          { title: 'R$ 500k', targetAmount: 500000 },
        ],
      };

      mockPrismaService.goal.create.mockResolvedValue(mockGoal);
      mockPrismaService.milestone.create.mockResolvedValue(mockMilestone);
      mockPrismaService.goal.findUnique.mockResolvedValue({
        ...mockGoal,
        milestones: [mockMilestone],
      });

      const result = await service.create('user-1', dto);

      expect(prismaService.milestone.create).toHaveBeenCalledTimes(2);
      expect(result).toHaveProperty('milestones');
    });
  });

  describe('findAll', () => {
    it('should return all goals with current value', async () => {
      const userId = 'user-1';
      mockPrismaService.goal.findMany.mockResolvedValue([mockGoal]);
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);

      const result = await service.findAll(userId);

      expect(prismaService.goal.findMany).toHaveBeenCalledWith({
        where: { userId },
        include: {
          milestones: {
            orderBy: { targetAmount: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      expect(result[0]).toHaveProperty('currentValue', 105000);
    });

    it('should return zero current value if portfolio not found', async () => {
      mockPrismaService.goal.findMany.mockResolvedValue([mockGoal]);
      mockPrismaService.portfolio.findUnique.mockResolvedValue(null);

      const result = await service.findAll('user-1');

      expect(result[0].currentValue).toBe(0);
    });
  });

  describe('findOne', () => {
    it('should return a goal by id with current value', async () => {
      const goalId = 'goal-1';
      mockPrismaService.goal.findUnique.mockResolvedValue(mockGoal);
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);

      const result = await service.findOne(goalId);

      expect(prismaService.goal.findUnique).toHaveBeenCalledWith({
        where: { id: goalId },
        include: {
          milestones: {
            orderBy: { targetAmount: 'asc' },
          },
        },
      });
      expect(result).toHaveProperty('currentValue', 105000);
    });

    it('should throw NotFoundException if goal not found', async () => {
      mockPrismaService.goal.findUnique.mockResolvedValue(null);

      await expect(service.findOne('goal-1')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('goal-1')).rejects.toThrow('Meta não encontrada');
    });
  });

  describe('update', () => {
    it('should update a goal', async () => {
      const goalId = 'goal-1';
      const dto: UpdateGoalDto = {
        title: 'Nova Aposentadoria',
        targetAmount: 2000000,
      };

      mockPrismaService.goal.findUnique.mockResolvedValue(mockGoal);
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.goal.update.mockResolvedValue({
        ...mockGoal,
        ...dto,
      });

      const result = await service.update(goalId, dto);

      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: goalId },
        data: {
          title: dto.title,
          targetAmount: dto.targetAmount,
          targetMonthlyDividend: undefined,
          targetDate: undefined,
          isActive: undefined,
        },
        include: {
          milestones: true,
        },
      });
      expect(result.title).toBe(dto.title);
    });
  });

  describe('delete', () => {
    it('should delete a goal', async () => {
      const goalId = 'goal-1';

      mockPrismaService.goal.findUnique.mockResolvedValue(mockGoal);
      mockPrismaService.portfolio.findUnique.mockResolvedValue(mockPortfolio);
      mockPrismaService.goal.delete.mockResolvedValue(mockGoal);

      const result = await service.delete(goalId);

      expect(prismaService.goal.delete).toHaveBeenCalledWith({
        where: { id: goalId },
      });
      expect(result).toEqual({ message: 'Meta excluída com sucesso' });
    });
  });

  describe('calculateProgress', () => {
    it('should calculate and update progress for all goals', async () => {
      const userId = 'user-1';
      const goals = [
        {
          ...mockGoal,
          targetAmount: 100000,
          achieved: false,
          milestones: [
            {
              ...mockMilestone,
              targetAmount: 50000,
              achieved: false,
            },
          ],
        },
      ];

      mockPrismaService.goal.findMany.mockResolvedValue(goals);
      mockPrismaService.portfolio.findUnique
        .mockResolvedValueOnce(mockPortfolio) // for findAll
        .mockResolvedValueOnce(mockPortfolio); // for calculateProgress
      mockPrismaService.goal.update.mockResolvedValue(mockGoal);
      mockPrismaService.milestone.update.mockResolvedValue(mockMilestone);

      await service.calculateProgress(userId);

      // Progress = (105000 / 100000) * 100 = 105, capped at 100
      expect(prismaService.goal.update).toHaveBeenCalledWith({
        where: { id: mockGoal.id },
        data: {
          progress: 100,
          achieved: true,
          achievedAt: expect.any(Date),
          isActive: false,
        },
      });

      // Milestone should also be marked as achieved
      expect(prismaService.milestone.update).toHaveBeenCalledWith({
        where: { id: mockMilestone.id },
        data: {
          achieved: true,
          achievedAt: expect.any(Date),
        },
      });
    });

    it('should throw NotFoundException if portfolio not found', async () => {
      mockPrismaService.goal.findMany.mockResolvedValue([mockGoal]);
      mockPrismaService.portfolio.findUnique
        .mockResolvedValueOnce(mockPortfolio) // for findAll
        .mockResolvedValueOnce(null); // for calculateProgress

      await expect(service.calculateProgress('user-1')).rejects.toThrow(NotFoundException);
    });

    it('should skip already achieved goals', async () => {
      const achievedGoal = {
        ...mockGoal,
        achieved: true,
        isActive: false,
        milestones: [],
      };

      mockPrismaService.goal.findMany.mockResolvedValue([achievedGoal]);
      mockPrismaService.portfolio.findUnique
        .mockResolvedValueOnce(mockPortfolio) // for findAll
        .mockResolvedValueOnce(mockPortfolio); // for calculateProgress

      await service.calculateProgress('user-1');

      expect(prismaService.goal.update).not.toHaveBeenCalled();
    });
  });
});
