import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PortfoliosService {
  constructor(private prisma: PrismaService) {}

  async getPortfolio(userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
      include: {
        snapshots: {
          orderBy: { monthIndex: 'desc' },
          take: 12, // Last 12 months
        },
        dividends: {
          orderBy: { paymentDate: 'desc' },
          take: 10, // Last 10 dividends
        },
      },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    return portfolio;
  }

  async getPortfolioSummary(userId: string) {
    const portfolio = await this.getPortfolio(userId);

    // Retorno = Dividendos recebidos (ganhos reais)
    const totalReturn = Number(portfolio.totalDividends);
    const returnPercentage =
      Number(portfolio.totalContributed) > 0
        ? (totalReturn / Number(portfolio.totalContributed)) * 100
        : 0;

    return {
      totalValue: Number(portfolio.totalValue),
      totalContributed: Number(portfolio.totalContributed),
      totalDividends: Number(portfolio.totalDividends),
      totalReturn,
      returnPercentage,
      allocation: {
        stocks: {
          value: Number(portfolio.stocksValue),
          percentage:
            Number(portfolio.totalValue) > 0
              ? (Number(portfolio.stocksValue) / Number(portfolio.totalValue)) * 100
              : 0,
        },
        funds: {
          value: Number(portfolio.fundsValue),
          percentage:
            Number(portfolio.totalValue) > 0
              ? (Number(portfolio.fundsValue) / Number(portfolio.totalValue)) * 100
              : 0,
        },
        fixedIncome: {
          value: Number(portfolio.fixedIncomeValue),
          percentage:
            Number(portfolio.totalValue) > 0
              ? (Number(portfolio.fixedIncomeValue) / Number(portfolio.totalValue)) * 100
              : 0,
        },
      },
      lastUpdated: portfolio.lastCalculatedAt,
    };
  }

  async createSnapshot(userId: string, monthIndex: number) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    const snapshotDate = new Date();

    return this.prisma.snapshot.create({
      data: {
        portfolioId: portfolio.id,
        monthIndex,
        totalValue: portfolio.totalValue,
        totalContributed: portfolio.totalContributed,
        totalDividends: portfolio.totalDividends,
        stocksValue: portfolio.stocksValue,
        fundsValue: portfolio.fundsValue,
        fixedIncomeValue: portfolio.fixedIncomeValue,
        snapshotDate,
      },
    });
  }

  async getGrowthHistory(userId: string, months: number = 12) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    const snapshots = await this.prisma.snapshot.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { monthIndex: 'asc' },
      take: months,
    });

    return snapshots.map((snapshot) => ({
      monthIndex: snapshot.monthIndex,
      date: snapshot.snapshotDate,
      totalValue: Number(snapshot.totalValue),
      totalContributed: Number(snapshot.totalContributed),
      totalDividends: Number(snapshot.totalDividends),
      gain: Number(snapshot.totalValue) - Number(snapshot.totalContributed),
    }));
  }

  async getPerformanceMetrics(userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    const snapshots = await this.prisma.snapshot.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { monthIndex: 'asc' },
    });

    if (snapshots.length < 2) {
      return {
        monthlyAverageReturn: 0,
        totalGrowth: 0,
        dividendYield: 0,
      };
    }

    const firstSnapshot = snapshots[0];
    const lastSnapshot = snapshots[snapshots.length - 1];

    const totalGrowth = Number(lastSnapshot.totalValue) - Number(firstSnapshot.totalValue);
    const monthlyAverageReturn = totalGrowth / snapshots.length;

    const dividendYield =
      Number(portfolio.totalValue) > 0
        ? (Number(portfolio.totalDividends) / Number(portfolio.totalValue)) * 100
        : 0;

    return {
      monthlyAverageReturn,
      totalGrowth,
      dividendYield,
      monthsTracked: snapshots.length,
    };
  }
}
