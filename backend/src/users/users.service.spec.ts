import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UsersService', () => {
  let service: UsersService;
  let prismaService: PrismaService;

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
    password: 'hashedPassword',
    createdAt: new Date(),
    updatedAt: new Date(),
    profile: null,
    portfolio: null,
  };

  const mockUserWithProfile = {
    ...mockUser,
    profile: {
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
      contributionRules: null,
      allocationRules: [],
    },
    portfolio: {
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
    },
  };

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new user', async () => {
      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'hashedPassword',
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue(mockUser);

      const result = await service.create(userData);

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: userData.email },
      });
      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: userData,
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw ConflictException if email already exists', async () => {
      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'hashedPassword',
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await expect(service.create(userData)).rejects.toThrow(ConflictException);
      await expect(service.create(userData)).rejects.toThrow('Email já cadastrado');
      expect(prismaService.user.create).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return user without password', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUserWithProfile);

      const result = await service.findOne('user-1');

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        include: {
          profile: {
            include: {
              riskProfile: true,
              contributionRules: true,
              allocationRules: {
                where: { isActive: true },
              },
            },
          },
          portfolio: true,
        },
      });
      expect(result).not.toHaveProperty('password');
      expect(result).toHaveProperty('id', 'user-1');
      expect(result).toHaveProperty('email', 'test@example.com');
      expect(result).toHaveProperty('profile');
      expect(result).toHaveProperty('portfolio');
    });

    it('should throw NotFoundException if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.findOne('user-1')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('user-1')).rejects.toThrow('Usuário não encontrado');
    });

    it('should include nested profile and portfolio data', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUserWithProfile);

      const result = await service.findOne('user-1');

      expect(result.profile).toBeDefined();
      expect(result.profile?.riskProfile).toBeDefined();
      expect(result.portfolio).toBeDefined();
    });
  });

  describe('findByEmail', () => {
    it('should return user by email', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findByEmail('test@example.com');

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });
      expect(result).toEqual(mockUser);
    });

    it('should return null if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      const result = await service.findByEmail('notfound@example.com');

      expect(result).toBeNull();
    });

    it('should include password field (for authentication)', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findByEmail('test@example.com');

      expect(result).toHaveProperty('password');
    });
  });

  describe('update', () => {
    it('should update user and return without password', async () => {
      const updateData = {
        name: 'Updated Name',
      };

      const updatedUser = {
        ...mockUser,
        name: 'Updated Name',
      };

      mockPrismaService.user.update.mockResolvedValue(updatedUser);

      const result = await service.update('user-1', updateData);

      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: updateData,
      });
      expect(result).not.toHaveProperty('password');
      expect(result).toHaveProperty('name', 'Updated Name');
    });

    it('should handle email updates', async () => {
      const updateData = {
        email: 'newemail@example.com',
      };

      mockPrismaService.user.update.mockResolvedValue({
        ...mockUser,
        email: 'newemail@example.com',
      });

      const result = await service.update('user-1', updateData);

      expect(result.email).toBe('newemail@example.com');
    });
  });
});
