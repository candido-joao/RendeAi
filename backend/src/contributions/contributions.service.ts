import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ContributionEscalationType } from '@prisma/client';
import { CreateContributionDto } from './dto/create-contribution.dto';
import { UpdateContributionDto } from './dto/update-contribution.dto';
import { GoalsService } from '../goals/goals.service';

@Injectable()
export class ContributionsService {
  private readonly logger = new Logger(ContributionsService.name);

  constructor(
    private prisma: PrismaService,
    private goalsService: GoalsService,
  ) {}

  /**
   * Calculate contribution amount for a specific month index
   * Based on escalation rules
   */
  calculateContributionForMonth(
    baseAmount: number,
    monthIndex: number,
    escalationType: ContributionEscalationType,
    escalationAmount: number,
    escalationFrequency: number,
  ): number {
    if (escalationType === ContributionEscalationType.NONE) {
      return baseAmount;
    }

    const escalations = Math.floor(monthIndex / escalationFrequency);

    if (
      escalationType === ContributionEscalationType.ANNUAL ||
      escalationType === ContributionEscalationType.BIANNUAL
    ) {
      return baseAmount + escalations * escalationAmount;
    }

    if (escalationType === ContributionEscalationType.MILESTONE_BASED) {
      // Milestone-based escalation logic can be customized
      return baseAmount + escalations * escalationAmount;
    }

    return baseAmount;
  }

  /**
   * Record a contribution for a specific month
   */
  async recordContribution(userId: string, monthIndex: number) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: { contributionRules: true },
    });

    if (!profile || !profile.contributionRules) {
      throw new NotFoundException('Perfil ou regras de contribuição não encontrados');
    }

    // Check for duplicate contribution
    const existingContribution = await this.prisma.contribution.findFirst({
      where: {
        userId,
        monthIndex,
        isProjected: false,
      },
    });

    if (existingContribution) {
      throw new ForbiddenException(
        `Já existe uma contribuição registrada para o mês ${monthIndex}. ` +
          `Use o endpoint de atualização (PUT /contributions/${existingContribution.id}) para modificá-la.`,
      );
    }

    const rules = profile.contributionRules;
    const amount = this.calculateContributionForMonth(
      Number(rules.monthlyAmount),
      monthIndex,
      rules.escalationType,
      Number(rules.escalationAmount),
      rules.escalationFrequency,
    );

    const startDate = new Date(rules.startDate);
    const contributionDate = new Date(startDate);
    contributionDate.setMonth(startDate.getMonth() + monthIndex);

    const contribution = await this.prisma.contribution.create({
      data: {
        userId,
        contributionRulesId: rules.id,
        amount,
        monthIndex,
        contributionDate,
        isProjected: false,
      },
    });

    // Update portfolio
    await this.updatePortfolioWithContribution(userId, amount);

    return contribution;
  }

  /**
   * Project contributions for the next N months
   */
  async projectContributions(userId: string, months: number) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: { contributionRules: true },
    });

    if (!profile || !profile.contributionRules) {
      throw new NotFoundException('Perfil ou regras de contribuição não encontrados');
    }

    const rules = profile.contributionRules;
    const lastContribution = await this.prisma.contribution.findFirst({
      where: { userId, isProjected: false },
      orderBy: { monthIndex: 'desc' },
    });

    const startMonthIndex = lastContribution ? lastContribution.monthIndex + 1 : 0;
    const projections = [];

    for (let i = 0; i < months; i++) {
      const monthIndex = startMonthIndex + i;
      const amount = this.calculateContributionForMonth(
        Number(rules.monthlyAmount),
        monthIndex,
        rules.escalationType,
        Number(rules.escalationAmount),
        rules.escalationFrequency,
      );

      const startDate = new Date(rules.startDate);
      const contributionDate = new Date(startDate);
      contributionDate.setMonth(startDate.getMonth() + monthIndex);

      projections.push({
        monthIndex,
        amount,
        contributionDate,
      });
    }

    return projections;
  }

  /**
   * Get contribution history with pagination
   */
  async getHistory(
    userId: string,
    pagination?: { page?: number; limit?: number; skip?: number; take?: number },
  ) {
    // Default pagination values
    const page = pagination?.page || 1;
    const limit = pagination?.limit || 10;
    const skip = pagination?.skip !== undefined ? pagination.skip : (page - 1) * limit;
    const take = pagination?.take || limit;

    const [data, total] = await Promise.all([
      this.prisma.contribution.findMany({
        where: { userId, isProjected: false },
        orderBy: { monthIndex: 'desc' },
        skip: skip,
        take: take,
      }),
      this.prisma.contribution.count({
        where: { userId, isProjected: false },
      }),
    ]);

    return {
      data,
      meta: {
        page: page,
        limit: limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    };
  }

  /**
   * Get contribution statistics
   */
  async getStatistics(userId: string) {
    const contributions = await this.prisma.contribution.findMany({
      where: { userId, isProjected: false },
    });

    const total = contributions.reduce((sum, c) => sum + Number(c.amount), 0);
    const count = contributions.length;
    const average = count > 0 ? total / count : 0;

    const lastContribution =
      contributions.length > 0 ? contributions[contributions.length - 1] : null;

    return {
      totalContributed: total,
      contributionCount: count,
      averageContribution: average,
      lastContribution: lastContribution
        ? {
            amount: Number(lastContribution.amount),
            date: lastContribution.contributionDate,
            monthIndex: lastContribution.monthIndex,
          }
        : null,
    };
  }

  private async updatePortfolioWithContribution(userId: string, amount: number) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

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

    if (!profile || !profile.allocationRules || profile.allocationRules.length === 0) {
      throw new NotFoundException('Regras de alocação não encontradas');
    }

    const allocation = profile.allocationRules[0];
    const stocksAmount = (amount * allocation.stocksPercentage) / 100;
    const fundsAmount = (amount * allocation.fundsPercentage) / 100;
    const fixedIncomeAmount = (amount * allocation.fixedIncomePercentage) / 100;

    await this.prisma.portfolio.update({
      where: { userId },
      data: {
        totalContributed: { increment: amount },
        totalValue: { increment: amount },
        stocksValue: { increment: stocksAmount },
        fundsValue: { increment: fundsAmount },
        fixedIncomeValue: { increment: fixedIncomeAmount },
        lastCalculatedAt: new Date(),
      },
    });
  }

  /**
   * Create a new contribution with custom allocation
   */
  async createContribution(userId: string, dto: CreateContributionDto) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: { contributionRules: true },
    });

    if (!profile || !profile.contributionRules) {
      throw new NotFoundException('Perfil ou regras de contribuição não encontrados');
    }

    // Check for duplicate contribution
    const existingContribution = await this.prisma.contribution.findFirst({
      where: {
        userId,
        monthIndex: dto.monthIndex,
        isProjected: false,
      },
    });

    if (existingContribution) {
      throw new ForbiddenException(
        `Já existe uma contribuição registrada para o mês ${dto.monthIndex}. ` +
          `Use o endpoint de atualização (PUT /contributions/${existingContribution.id}) para modificá-la.`,
      );
    }

    // Validate that amounts add up
    const totalAllocated = dto.stocksAmount + dto.fundsAmount + dto.fixedIncomeAmount;
    if (Math.abs(totalAllocated - dto.amount) > 0.01) {
      throw new ForbiddenException('Allocation amounts must add up to total amount');
    }

    // Use the provided date or calculate based on monthIndex
    let contributionDate: Date;
    if (dto.contributionDate) {
      contributionDate = new Date(dto.contributionDate);
    } else {
      const startDate = new Date(profile.contributionRules.startDate);
      contributionDate = new Date(startDate);
      contributionDate.setMonth(startDate.getMonth() + dto.monthIndex);
    }

    const contribution = await this.prisma.contribution.create({
      data: {
        userId,
        contributionRulesId: profile.contributionRules.id,
        amount: dto.amount,
        stocksAmount: dto.stocksAmount,
        fundsAmount: dto.fundsAmount,
        fixedIncomeAmount: dto.fixedIncomeAmount,
        monthIndex: dto.monthIndex,
        contributionDate,
        isProjected: false,
      },
    });

    // Update portfolio with custom allocation
    await this.updatePortfolioWithCustomAllocation(
      userId,
      dto.amount,
      dto.stocksAmount,
      dto.fundsAmount,
      dto.fixedIncomeAmount,
    );

    // Recalculate goal progress after contribution
    try {
      await this.goalsService.calculateProgress(userId);
    } catch (error) {
      this.logger.warn('Failed to calculate goal progress after contribution', {
        userId,
        contributionId: contribution.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return contribution;
  }

  /**
   * Update an existing contribution
   */
  async updateContribution(userId: string, id: string, dto: UpdateContributionDto) {
    const contribution = await this.prisma.contribution.findUnique({
      where: { id },
    });

    if (!contribution) {
      throw new NotFoundException('Contribuição não encontrada');
    }

    if (contribution.userId !== userId) {
      throw new ForbiddenException('Você só pode atualizar suas próprias contribuições');
    }

    // Calculate differences for portfolio update
    const oldAmount = Number(contribution.amount);
    const oldStocks = Number(contribution.stocksAmount);
    const oldFunds = Number(contribution.fundsAmount);
    const oldFixedIncome = Number(contribution.fixedIncomeAmount);

    const newAmount = dto.amount ?? oldAmount;
    const newStocks = dto.stocksAmount ?? oldStocks;
    const newFunds = dto.fundsAmount ?? oldFunds;
    const newFixedIncome = dto.fixedIncomeAmount ?? oldFixedIncome;

    // Validate that amounts add up
    const totalAllocated = newStocks + newFunds + newFixedIncome;
    if (Math.abs(totalAllocated - newAmount) > 0.01) {
      throw new ForbiddenException('Allocation amounts must add up to total amount');
    }

    const updated = await this.prisma.contribution.update({
      where: { id },
      data: {
        amount: dto.amount,
        stocksAmount: dto.stocksAmount,
        fundsAmount: dto.fundsAmount,
        fixedIncomeAmount: dto.fixedIncomeAmount,
        contributionDate: dto.contributionDate ? new Date(dto.contributionDate) : undefined,
        monthIndex: dto.monthIndex,
      },
    });

    // Update portfolio with differences
    const amountDiff = newAmount - oldAmount;
    const stocksDiff = newStocks - oldStocks;
    const fundsDiff = newFunds - oldFunds;
    const fixedIncomeDiff = newFixedIncome - oldFixedIncome;

    if (amountDiff !== 0 || stocksDiff !== 0 || fundsDiff !== 0 || fixedIncomeDiff !== 0) {
      await this.updatePortfolioWithCustomAllocation(
        userId,
        amountDiff,
        stocksDiff,
        fundsDiff,
        fixedIncomeDiff,
      );
    }

    // Recalculate goal progress after update
    try {
      await this.goalsService.calculateProgress(userId);
    } catch (error) {
      this.logger.warn('Failed to calculate goal progress after update', {
        userId,
        contributionId: updated.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return updated;
  }

  /**
   * Delete a contribution
   */
  async deleteContribution(userId: string, id: string) {
    const contribution = await this.prisma.contribution.findUnique({
      where: { id },
    });

    if (!contribution) {
      throw new NotFoundException('Contribuição não encontrada');
    }

    if (contribution.userId !== userId) {
      throw new ForbiddenException('Você só pode excluir suas próprias contribuições');
    }

    // Revert portfolio values
    await this.updatePortfolioWithCustomAllocation(
      userId,
      -Number(contribution.amount),
      -Number(contribution.stocksAmount),
      -Number(contribution.fundsAmount),
      -Number(contribution.fixedIncomeAmount),
    );

    await this.prisma.contribution.delete({
      where: { id },
    });

    // Recalculate goal progress after delete
    try {
      await this.goalsService.calculateProgress(userId);
    } catch (error) {
      this.logger.warn('Failed to calculate goal progress after deletion', {
        userId,
        contributionId: id,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return { message: 'Contribuição excluída com sucesso' };
  }

  /**
   * Update portfolio with custom allocation amounts
   */
  private async updatePortfolioWithCustomAllocation(
    userId: string,
    amount: number,
    stocksAmount: number,
    fundsAmount: number,
    fixedIncomeAmount: number,
  ) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    await this.prisma.portfolio.update({
      where: { userId },
      data: {
        totalContributed: { increment: amount },
        totalValue: { increment: amount },
        stocksValue: { increment: stocksAmount },
        fundsValue: { increment: fundsAmount },
        fixedIncomeValue: { increment: fixedIncomeAmount },
        lastCalculatedAt: new Date(),
      },
    });
  }

  /**
   * Recalculate portfolio from scratch based on all contributions
   */
  async recalculatePortfolio(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Perfil não encontrado');
    }

    // Get all contributions
    const contributions = await this.prisma.contribution.findMany({
      where: { userId, isProjected: false },
    });

    // Calculate totals from contributions
    const totalAmount = contributions.reduce((sum, c) => sum + Number(c.amount), 0);
    const totalStocks = contributions.reduce((sum, c) => sum + Number(c.stocksAmount || 0), 0);
    const totalFunds = contributions.reduce((sum, c) => sum + Number(c.fundsAmount || 0), 0);
    const totalFixedIncome = contributions.reduce(
      (sum, c) => sum + Number(c.fixedIncomeAmount || 0),
      0,
    );

    // Add currentSavings (initial investment) to the totals
    const currentSavings = Number(profile.currentSavings);

    // Get allocation rules to distribute currentSavings
    const allocation = await this.prisma.allocationRules.findFirst({
      where: { profileId: profile.id, isActive: true },
    });

    let initialStocks = 0;
    let initialFunds = 0;
    let initialFixedIncome = 0;

    if (allocation && currentSavings > 0) {
      initialStocks = (currentSavings * allocation.stocksPercentage) / 100;
      initialFunds = (currentSavings * allocation.fundsPercentage) / 100;
      initialFixedIncome = (currentSavings * allocation.fixedIncomePercentage) / 100;
    }

    // Update portfolio with recalculated values
    await this.prisma.portfolio.update({
      where: { userId },
      data: {
        totalContributed: totalAmount,
        totalValue: currentSavings + totalAmount,
        stocksValue: initialStocks + totalStocks,
        fundsValue: initialFunds + totalFunds,
        fixedIncomeValue: initialFixedIncome + totalFixedIncome,
        lastCalculatedAt: new Date(),
      },
    });

    return { message: 'Portfolio recalculated successfully' };
  }
}
