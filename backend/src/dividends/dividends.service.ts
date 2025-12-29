import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RecordDividendDto } from './dto/record-dividend.dto';

@Injectable()
export class DividendsService {
  constructor(private prisma: PrismaService) {}

  async recordDividend(userId: string, dto: RecordDividendDto) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const dividend = await this.prisma.dividend.create({
      data: {
        portfolioId: portfolio.id,
        amount: dto.amount,
        monthIndex: dto.monthIndex,
        source: dto.source,
        paymentDate: dto.paymentDate || new Date(),
        reinvested: dto.reinvested ?? true,
      },
    });

    // Update portfolio with dividend (reinvested by default)
    if (dividend.reinvested) {
      await this.reinvestDividend(userId, dto.amount, dto.source);
    }

    await this.prisma.portfolio.update({
      where: { userId },
      data: {
        totalDividends: { increment: dto.amount },
        lastCalculatedAt: new Date(),
      },
    });

    return dividend;
  }

  async getDividendHistory(userId: string, limit?: number) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    return this.prisma.dividend.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { paymentDate: 'desc' },
      take: limit,
    });
  }

  async getDividendStatistics(userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const dividends = await this.prisma.dividend.findMany({
      where: { portfolioId: portfolio.id },
    });

    const totalDividends = dividends.reduce((sum, d) => sum + Number(d.amount), 0);
    const count = dividends.length;
    const averageDividend = count > 0 ? totalDividends / count : 0;

    const monthlyDividends = dividends.reduce((acc, d) => {
      const month = d.monthIndex;
      if (!acc[month]) {
        acc[month] = 0;
      }
      acc[month] += Number(d.amount);
      return acc;
    }, {} as Record<number, number>);

    const lastDividend = dividends.length > 0 ? dividends[dividends.length - 1] : null;

    return {
      totalDividends,
      dividendCount: count,
      averageDividend,
      monthlyBreakdown: monthlyDividends,
      lastDividend: lastDividend ? {
        amount: Number(lastDividend.amount),
        date: lastDividend.paymentDate,
        source: lastDividend.source,
      } : null,
    };
  }

  async getMonthlyDividendProjection(userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: { riskProfile: true },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    const targetYield = Number(profile.riskProfile.defaultDividendYieldGoal);
    const projectedMonthlyDividend = (Number(portfolio.totalValue) * targetYield) / 100;

    return {
      currentPortfolioValue: Number(portfolio.totalValue),
      targetMonthlyYield: targetYield,
      projectedMonthlyDividend,
      projectedAnnualDividend: projectedMonthlyDividend * 12,
    };
  }

  private async reinvestDividend(userId: string, amount: number, source: string) {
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
      throw new NotFoundException('Allocation rules not found');
    }

    const allocation = profile.allocationRules[0];
    
    // Reinvest based on source or allocation rules
    let stocksAmount = 0;
    let fundsAmount = 0;
    let fixedIncomeAmount = 0;

    if (source === 'Stocks') {
      stocksAmount = amount;
    } else if (source === 'Funds') {
      fundsAmount = amount;
    } else if (source === 'Fixed Income') {
      fixedIncomeAmount = amount;
    } else {
      // Distribute according to allocation rules
      stocksAmount = (amount * allocation.stocksPercentage) / 100;
      fundsAmount = (amount * allocation.fundsPercentage) / 100;
      fixedIncomeAmount = (amount * allocation.fixedIncomePercentage) / 100;
    }

    await this.prisma.portfolio.update({
      where: { userId },
      data: {
        totalValue: { increment: amount },
        stocksValue: { increment: stocksAmount },
        fundsValue: { increment: fundsAmount },
        fixedIncomeValue: { increment: fixedIncomeAmount },
      },
    });
  }
}
