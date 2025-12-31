import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSimulationDto } from './dto/create-simulation.dto';

export interface SimulationResult {
  monthIndex: number;
  portfolioValue: number;
  contributions: number;
  dividends: number;
  isCrashPeriod: boolean;
}

@Injectable()
export class SimulationsService {
  constructor(private prisma: PrismaService) {}

  async createSimulation(userId: string, dto: CreateSimulationDto) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: {
        contributionRules: true,
        riskProfile: true,
      },
    });

    if (!profile || !profile.contributionRules) {
      throw new NotFoundException('Perfil não encontrado');
    }

    // Run simulation
    const results = this.runCrashSimulation(
      Number(portfolio.totalValue),
      Number(profile.contributionRules.monthlyAmount),
      Number(profile.riskProfile.defaultDividendYieldGoal),
      dto.crashPercentage,
      dto.startMonth,
      dto.recoveryMonths,
      dto.simulationMonths,
    );

    // Save simulation
    const simulation = await this.prisma.simulation.create({
      data: {
        userId,
        name: dto.name,
        crashPercentage: dto.crashPercentage,
        recoveryMonths: dto.recoveryMonths,
        startMonth: dto.startMonth,
        results: results as any,
      },
    });

    return simulation;
  }

  async getSimulations(userId: string) {
    return this.prisma.simulation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getSimulation(id: string) {
    const simulation = await this.prisma.simulation.findUnique({
      where: { id },
    });

    if (!simulation) {
      throw new NotFoundException('Simulação não encontrada');
    }

    return simulation;
  }

  async deleteSimulation(id: string) {
    await this.prisma.simulation.delete({
      where: { id },
    });

    return { message: 'Simulação excluída com sucesso' };
  }

  /**
   * Run a market crash simulation
   * This is a visual-only simulation for educational purposes
   */
  private runCrashSimulation(
    initialValue: number,
    monthlyContribution: number,
    monthlyDividendYield: number,
    crashPercentage: number,
    crashStartMonth: number,
    recoveryMonths: number,
    totalMonths: number,
  ): SimulationResult[] {
    const results: SimulationResult[] = [];
    let currentValue = initialValue;
    let totalContributions = 0;
    let totalDividends = 0;

    // Simplified market crash recovery model
    // Crash happens at crashStartMonth
    // Recovery is linear over recoveryMonths
    const crashImpact = crashPercentage / 100;
    const monthlyRecovery = crashImpact / recoveryMonths;

    for (let month = 0; month < totalMonths; month++) {
      // Apply crash
      let crashFactor = 1;
      if (month === crashStartMonth) {
        crashFactor = 1 - crashImpact;
        currentValue *= crashFactor;
      }

      // Apply recovery
      if (month > crashStartMonth && month <= crashStartMonth + recoveryMonths) {
        const monthsSincecrash = month - crashStartMonth;
        const recoveryProgress = monthlyRecovery * monthsSincecrash;
        crashFactor = 1 - crashImpact + recoveryProgress;
      }

      // Add monthly contribution
      currentValue += monthlyContribution;
      totalContributions += monthlyContribution;

      // Calculate and add dividends
      const monthlyDividend = currentValue * (monthlyDividendYield / 100);
      currentValue += monthlyDividend; // Reinvest dividends
      totalDividends += monthlyDividend;

      // Apply simple growth (assuming 0.5% monthly growth when not in crash)
      if (month < crashStartMonth || month > crashStartMonth + recoveryMonths) {
        currentValue *= 1.005;
      }

      results.push({
        monthIndex: month,
        portfolioValue: Number(currentValue.toFixed(2)),
        contributions: Number(totalContributions.toFixed(2)),
        dividends: Number(totalDividends.toFixed(2)),
        isCrashPeriod: month >= crashStartMonth && month <= crashStartMonth + recoveryMonths,
      });
    }

    return results;
  }

  async compareScenarios(userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfólio não encontrado');
    }

    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: {
        contributionRules: true,
        riskProfile: true,
      },
    });

    if (!profile || !profile.contributionRules) {
      throw new NotFoundException('Perfil não encontrado');
    }

    const baseValue = Number(portfolio.totalValue);
    const monthlyContribution = Number(profile.contributionRules.monthlyAmount);
    const monthlyDividendYield = Number(profile.riskProfile.defaultDividendYieldGoal);
    const simulationMonths = 120; // 10 years

    // Run three scenarios
    const normal = this.runCrashSimulation(
      baseValue,
      monthlyContribution,
      monthlyDividendYield,
      0,
      999,
      0,
      simulationMonths,
    );
    const mildCrash = this.runCrashSimulation(
      baseValue,
      monthlyContribution,
      monthlyDividendYield,
      20,
      24,
      12,
      simulationMonths,
    );
    const severeCrash = this.runCrashSimulation(
      baseValue,
      monthlyContribution,
      monthlyDividendYield,
      40,
      24,
      24,
      simulationMonths,
    );

    return {
      normal: {
        name: 'Normal Growth',
        finalValue: normal[normal.length - 1].portfolioValue,
        results: normal,
      },
      mildCrash: {
        name: 'Mild Crisis (-20%)',
        crashMonth: 24,
        recoveryMonths: 12,
        finalValue: mildCrash[mildCrash.length - 1].portfolioValue,
        results: mildCrash,
      },
      severeCrash: {
        name: 'Severe Crisis (-40%)',
        crashMonth: 24,
        recoveryMonths: 24,
        finalValue: severeCrash[severeCrash.length - 1].portfolioValue,
        results: severeCrash,
      },
    };
  }
}
