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

    // Update portfolio totals - sempre soma, pois totalDividends = quanto rendeu
    // Flag reinvested é apenas para controle (saber que foi reaplicado)
    await this.prisma.portfolio.update({
      where: { userId },
      data: {
        totalDividends: { increment: dto.amount },
        lastCalculatedAt: new Date(),
      },
    });

    return dividend;
  }

  async getDividendHistory(
    userId: string,
    pagination?: { page?: number; limit?: number; skip?: number; take?: number },
  ) {
    const page = pagination?.page || 1;
    const limit = pagination?.limit || 10;
    const skip = pagination?.skip !== undefined ? pagination.skip : (page - 1) * limit;
    const take = pagination?.take || limit;

    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const [data, total] = await Promise.all([
      this.prisma.dividend.findMany({
        where: { portfolioId: portfolio.id },
        orderBy: { paymentDate: 'desc' },
        skip: skip,
        take: take,
      }),
      this.prisma.dividend.count({
        where: { portfolioId: portfolio.id },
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

    const monthlyDividends = dividends.reduce(
      (acc, d) => {
        const month = d.monthIndex;
        if (!acc[month]) {
          acc[month] = 0;
        }
        acc[month] += Number(d.amount);
        return acc;
      },
      {} as Record<number, number>,
    );

    const lastDividend = dividends.length > 0 ? dividends[dividends.length - 1] : null;

    return {
      totalDividends,
      dividendCount: count,
      averageDividend,
      monthlyBreakdown: monthlyDividends,
      lastDividend: lastDividend
        ? {
            amount: Number(lastDividend.amount),
            date: lastDividend.paymentDate,
            source: lastDividend.source,
          }
        : null,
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

  async updateDividend(userId: string, dividendId: string, dto: RecordDividendDto) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const existingDividend = await this.prisma.dividend.findUnique({
      where: { id: dividendId },
    });

    if (!existingDividend || existingDividend.portfolioId !== portfolio.id) {
      throw new NotFoundException('Dividend not found');
    }

    const oldAmount = Number(existingDividend.amount);
    const newAmount = dto.amount;
    const difference = newAmount - oldAmount;

    const updatedDividend = await this.prisma.dividend.update({
      where: { id: dividendId },
      data: {
        amount: dto.amount,
        monthIndex: dto.monthIndex,
        source: dto.source,
        paymentDate: dto.paymentDate || existingDividend.paymentDate,
        reinvested: dto.reinvested ?? existingDividend.reinvested,
      },
    });

    // Update portfolio totals - ajustar pela diferença de valor
    // Flag reinvested não interfere, é apenas controle visual
    if (difference !== 0) {
      await this.prisma.portfolio.update({
        where: { userId },
        data: {
          totalDividends: { increment: difference },
          lastCalculatedAt: new Date(),
        },
      });
    }

    return updatedDividend;
  }

  async deleteDividend(userId: string, dividendId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const dividend = await this.prisma.dividend.findUnique({
      where: { id: dividendId },
    });

    if (!dividend || dividend.portfolioId !== portfolio.id) {
      throw new NotFoundException('Dividend not found');
    }

    await this.prisma.dividend.delete({
      where: { id: dividendId },
    });

    // Update portfolio totals - sempre decrementar
    // Flag reinvested não interfere, é apenas controle visual
    await this.prisma.portfolio.update({
      where: { userId },
      data: {
        totalDividends: { decrement: Number(dividend.amount) },
        lastCalculatedAt: new Date(),
      },
    });

    return { message: 'Dividend deleted successfully' };
  }

  async bulkUpdateReinvested(userId: string, dividendIds: string[], reinvested: boolean) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    // Verificar se todos os dividendos pertencem ao usuário
    const dividends = await this.prisma.dividend.findMany({
      where: {
        id: { in: dividendIds },
        portfolioId: portfolio.id,
      },
    });

    if (dividends.length !== dividendIds.length) {
      throw new NotFoundException('Some dividends not found or do not belong to user');
    }

    // Atualizar todos de uma vez
    await this.prisma.dividend.updateMany({
      where: {
        id: { in: dividendIds },
        portfolioId: portfolio.id,
      },
      data: {
        reinvested,
      },
    });

    return {
      message: `${dividends.length} dividend(s) updated successfully`,
      updated: dividends.length,
    };
  }

  private async reinvestDividend(_userId: string, _amount: number, _source: string) {
    // Método mantido apenas para compatibilidade, mas não faz nada
    // O flag reinvested é apenas para controle/saber que foi reaplicado (bola de neve)
    // totalDividends = quanto rendeu (sempre soma)
    // totalContributed = quanto colocou (próprio + reinvestido, lançado manualmente)
    return;
  }
}
