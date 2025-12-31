import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ContributionEscalationType } from '@prisma/client';

@Injectable()
export class ProfilesService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createProfileDto: CreateProfileDto) {
    // Check if profile already exists
    const existingProfile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      throw new BadRequestException('Perfil já existe para este usuário');
    }

    // Get risk profile defaults
    const riskProfile = await this.prisma.riskProfile.findUnique({
      where: { type: createProfileDto.riskProfileType },
    });

    if (!riskProfile) {
      throw new NotFoundException('Perfil de risco não encontrado');
    }

    // Create profile with defaults from risk profile
    const profile = await this.prisma.profile.create({
      data: {
        userId,
        riskProfileType: createProfileDto.riskProfileType,
        monthlyIncome: createProfileDto.monthlyIncome,
        currentSavings: createProfileDto.currentSavings || 0,
        onboardingComplete: false,
        contributionRules: {
          create: {
            monthlyAmount:
              createProfileDto.monthlyContribution || riskProfile.defaultMonthlyContribution,
            escalationType: createProfileDto.escalationType || ContributionEscalationType.ANNUAL,
            escalationAmount: createProfileDto.escalationAmount || 0,
            escalationFrequency: createProfileDto.escalationFrequency || 12,
          },
        },
        allocationRules: {
          create: {
            stocksPercentage: riskProfile.defaultStocksAllocation,
            fundsPercentage: riskProfile.defaultFundsAllocation,
            fixedIncomePercentage: riskProfile.defaultFixedIncomeAllocation,
            isActive: true,
          },
        },
      },
      include: {
        riskProfile: true,
        contributionRules: true,
        allocationRules: true,
      },
    });

    // Create initial portfolio
    await this.prisma.portfolio.create({
      data: {
        userId,
        totalContributed: 0,
        totalDividends: 0,
        totalValue: createProfileDto.currentSavings || 0,
        stocksValue: 0,
        fundsValue: 0,
        fixedIncomeValue: 0,
      },
    });

    return profile;
  }

  async findByUserId(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: {
        riskProfile: true,
        contributionRules: true,
        allocationRules: {
          where: { isActive: true },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Perfil não encontrado');
    }

    return profile;
  }

  async update(userId: string, updateProfileDto: UpdateProfileDto) {
    const profile = await this.findByUserId(userId);

    // Check if currentSavings is being updated
    const isCurrentSavingsUpdated =
      updateProfileDto.currentSavings !== undefined &&
      updateProfileDto.currentSavings !== Number(profile.currentSavings);

    // Update profile basic info (including risk profile type if changed)
    const _updatedProfile = await this.prisma.profile.update({
      where: { userId },
      data: {
        riskProfileType: updateProfileDto.riskProfileType,
        monthlyIncome: updateProfileDto.monthlyIncome,
        currentSavings: updateProfileDto.currentSavings,
        onboardingComplete: updateProfileDto.onboardingComplete,
      },
      include: {
        riskProfile: true,
        contributionRules: true,
        allocationRules: {
          where: { isActive: true },
        },
      },
    });

    // If currentSavings was updated, recalculate portfolio initial value
    if (isCurrentSavingsUpdated) {
      await this.recalculatePortfolio(userId, updateProfileDto.currentSavings);
    }

    // Update contribution rules if provided
    if (
      updateProfileDto.monthlyContribution !== undefined ||
      updateProfileDto.escalationType !== undefined ||
      updateProfileDto.escalationAmount !== undefined ||
      updateProfileDto.escalationFrequency !== undefined
    ) {
      await this.prisma.contributionRules.update({
        where: { id: profile.contributionRules!.id },
        data: {
          monthlyAmount: updateProfileDto.monthlyContribution,
          escalationType: updateProfileDto.escalationType,
          escalationAmount: updateProfileDto.escalationAmount,
          escalationFrequency: updateProfileDto.escalationFrequency,
        },
      });
    }

    // Update allocation rules if provided
    if (
      updateProfileDto.stocksPercentage !== undefined ||
      updateProfileDto.fundsPercentage !== undefined ||
      updateProfileDto.fixedIncomePercentage !== undefined
    ) {
      const total =
        (updateProfileDto.stocksPercentage || 0) +
        (updateProfileDto.fundsPercentage || 0) +
        (updateProfileDto.fixedIncomePercentage || 0);

      if (total !== 100) {
        throw new BadRequestException('Allocation percentages must sum to 100');
      }

      // Deactivate old allocation rules
      await this.prisma.allocationRules.updateMany({
        where: { profileId: profile.id, isActive: true },
        data: { isActive: false },
      });

      // Create new allocation rules
      await this.prisma.allocationRules.create({
        data: {
          profileId: profile.id,
          stocksPercentage: updateProfileDto.stocksPercentage!,
          fundsPercentage: updateProfileDto.fundsPercentage!,
          fixedIncomePercentage: updateProfileDto.fixedIncomePercentage!,
          isActive: true,
        },
      });
    }

    // Return updated profile with all relations
    return this.prisma.profile.findUnique({
      where: { userId },
      include: {
        riskProfile: true,
        contributionRules: true,
        allocationRules: {
          where: { isActive: true },
        },
      },
    });
  }

  /**
   * Recalculate portfolio when initial savings changes
   */
  private async recalculatePortfolio(userId: string, newCurrentSavings: number) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      return;
    }

    // Get sum of all actual contributions
    const contributions = await this.prisma.contribution.findMany({
      where: { userId, isProjected: false },
    });

    const totalContributed = contributions.reduce((sum, c) => sum + Number(c.amount), 0);
    const totalStocksFromContrib = contributions.reduce(
      (sum, c) => sum + Number(c.stocksAmount || 0),
      0,
    );
    const totalFundsFromContrib = contributions.reduce(
      (sum, c) => sum + Number(c.fundsAmount || 0),
      0,
    );
    const totalFixedFromContrib = contributions.reduce(
      (sum, c) => sum + Number(c.fixedIncomeAmount || 0),
      0,
    );

    // Get allocation rules to distribute initial savings
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: {
        allocationRules: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const allocation = profile?.allocationRules?.[0];
    let initialStocks = 0;
    let initialFunds = 0;
    let initialFixed = 0;

    if (allocation) {
      initialStocks = (newCurrentSavings * allocation.stocksPercentage) / 100;
      initialFunds = (newCurrentSavings * allocation.fundsPercentage) / 100;
      initialFixed = (newCurrentSavings * allocation.fixedIncomePercentage) / 100;
    }

    // Update portfolio with recalculated values
    await this.prisma.portfolio.update({
      where: { userId },
      data: {
        totalValue: newCurrentSavings + totalContributed,
        totalContributed: totalContributed,
        stocksValue: initialStocks + totalStocksFromContrib,
        fundsValue: initialFunds + totalFundsFromContrib,
        fixedIncomeValue: initialFixed + totalFixedFromContrib,
        lastCalculatedAt: new Date(),
      },
    });
  }

  async completeOnboarding(userId: string) {
    return this.prisma.profile.update({
      where: { userId },
      data: { onboardingComplete: true },
    });
  }

  async getRiskProfiles() {
    return this.prisma.riskProfile.findMany({
      orderBy: { type: 'asc' },
    });
  }
}
