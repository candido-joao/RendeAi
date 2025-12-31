import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGoalDto } from './dto/create-goal.dto';
import { UpdateGoalDto } from './dto/update-goal.dto';

@Injectable()
export class GoalsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateGoalDto) {
    const goal = await this.prisma.goal.create({
      data: {
        userId,
        title: dto.title,
        targetAmount: dto.targetAmount,
        targetMonthlyDividend: dto.targetMonthlyDividend,
        targetDate: dto.targetDate ? new Date(dto.targetDate) : undefined,
        isActive: true,
        progress: 0,
      },
      include: {
        milestones: true,
      },
    });

    // Create milestones if provided
    if (dto.milestones && dto.milestones.length > 0) {
      for (const milestone of dto.milestones) {
        await this.prisma.milestone.create({
          data: {
            goalId: goal.id,
            title: milestone.title,
            targetAmount: milestone.targetAmount,
            achieved: false,
          },
        });
      }
    }

    return this.findOne(goal.id);
  }

  async findAll(
    userId: string,
    pagination?: { page?: number; limit?: number; skip?: number; take?: number },
  ) {
    if (!pagination) {
      // Return all goals without pagination (for backward compatibility)
      const goals = await this.prisma.goal.findMany({
        where: { userId },
        include: {
          milestones: {
            orderBy: { targetAmount: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      const portfolio = await this.prisma.portfolio.findUnique({
        where: { userId },
      });

      const currentValue = portfolio ? Number(portfolio.totalValue) : 0;

      return goals.map((goal) => ({
        ...goal,
        currentValue: currentValue,
      }));
    }

    // With pagination
    const [goals, total] = await Promise.all([
      this.prisma.goal.findMany({
        where: { userId },
        include: {
          milestones: {
            orderBy: { targetAmount: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.goal.count({
        where: { userId },
      }),
    ]);

    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    const currentValue = portfolio ? Number(portfolio.totalValue) : 0;

<<<<<<< HEAD
    const data = goals.map((goal) => ({
=======
    const data = goals.map(goal => ({
>>>>>>> origin/main
      ...goal,
      currentValue: currentValue,
    }));

    return {
      data,
      meta: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
        hasNextPage: pagination.page * pagination.limit < total,
        hasPrevPage: pagination.page > 1,
      },
    };
  }

  async findOne(id: string) {
    const goal = await this.prisma.goal.findUnique({
      where: { id },
      include: {
        milestones: {
          orderBy: { targetAmount: 'asc' },
        },
      },
    });

    if (!goal) {
      throw new NotFoundException('Meta não encontrada');
    }

    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId: goal.userId },
    });

    const currentValue = portfolio ? Number(portfolio.totalValue) : 0;

    return {
      ...goal,
      currentValue: currentValue,
    };
  }

  async update(id: string, dto: UpdateGoalDto) {
    const _goal = await this.findOne(id);

    return this.prisma.goal.update({
      where: { id },
      data: {
        title: dto.title,
        targetAmount: dto.targetAmount,
        targetMonthlyDividend: dto.targetMonthlyDividend,
        targetDate: dto.targetDate ? new Date(dto.targetDate) : undefined,
        isActive: dto.isActive,
      },
      include: {
        milestones: true,
      },
    });
  }

  async delete(id: string) {
    const _goal = await this.findOne(id);
<<<<<<< HEAD

=======
    
>>>>>>> origin/main
    await this.prisma.goal.delete({
      where: { id },
    });

    return { message: 'Meta excluída com sucesso' };
  }

  async calculateProgress(userId: string) {
    const goals = await this.findAll(userId);
<<<<<<< HEAD

    // Check if goals is an array (without pagination) or object (with pagination)
    const goalsToProcess = Array.isArray(goals) ? goals : goals.data;

=======
    
    // Check if goals is an array (without pagination) or object (with pagination)
    const goalsToProcess = Array.isArray(goals) ? goals : goals.data;
    
>>>>>>> origin/main
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    const currentValue = Number(portfolio.totalValue);

    for (const goal of goalsToProcess) {
      if (!goal.isActive && goal.achieved) continue; // Pula metas já completadas

      const progress = (currentValue / Number(goal.targetAmount)) * 100;
      const cappedProgress = Math.min(progress, 100);
      const isAchieved = cappedProgress >= 100;

      await this.prisma.goal.update({
        where: { id: goal.id },
<<<<<<< HEAD
        data: {
=======
        data: { 
>>>>>>> origin/main
          progress: cappedProgress,
          achieved: isAchieved,
          achievedAt: isAchieved && !goal.achieved ? new Date() : goal.achievedAt,
          isActive: !isAchieved, // Desativa quando alcançada
        },
      });

      // Check milestones
      for (const milestone of goal.milestones) {
        if (!milestone.achieved && currentValue >= Number(milestone.targetAmount)) {
          await this.prisma.milestone.update({
            where: { id: milestone.id },
            data: {
              achieved: true,
              achievedAt: new Date(),
            },
          });
        }
      }
    }

    // Return goals with currentValue added
    const updatedGoals = await this.findAll(userId);
    const updatedGoalsArray = Array.isArray(updatedGoals) ? updatedGoals : updatedGoals.data;
<<<<<<< HEAD

    return updatedGoalsArray.map((goal) => ({
=======
    
    return updatedGoalsArray.map(goal => ({
>>>>>>> origin/main
      ...goal,
      currentValue: currentValue,
    }));
  }

  async getGoalProjection(userId: string, goalId: string) {
    const goal = await this.findOne(goalId);

    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: { contributionRules: true },
    });

    if (!profile || !profile.contributionRules) {
      throw new NotFoundException('Perfil não encontrado');
    }

    const currentValue = Number(portfolio.totalValue);
    const targetAmount = Number(goal.targetAmount);
    const monthlyContribution = Number(profile.contributionRules.monthlyAmount);
    const remaining = targetAmount - currentValue;

    if (remaining <= 0) {
      return {
        goalReached: true,
        monthsToGoal: 0,
        projectedDate: new Date(),
      };
    }

    // Simple projection: remaining / monthly contribution
    // In production, this should account for growth, dividends, etc.
    const monthsToGoal = Math.ceil(remaining / monthlyContribution);
    const projectedDate = new Date();
    projectedDate.setMonth(projectedDate.getMonth() + monthsToGoal);

    return {
      goalReached: false,
      monthsToGoal,
      projectedDate,
      currentValue,
      targetAmount,
      remaining,
      monthlyContribution,
    };
  }
}
