import { PrismaClient, RiskProfileType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Seed risk profiles
  await prisma.riskProfile.upsert({
    where: { type: RiskProfileType.CONSERVATIVE },
    update: {},
    create: {
      type: RiskProfileType.CONSERVATIVE,
      name: 'Conservative',
      description: 'Low risk, stable returns. Focus on capital preservation with modest growth.',
      defaultMonthlyContribution: 500.00,
      defaultDividendYieldGoal: 0.50, // 0.5% monthly (6% annual)
      defaultStocksAllocation: 20,
      defaultFundsAllocation: 30,
      defaultFixedIncomeAllocation: 50,
    },
  });

  await prisma.riskProfile.upsert({
    where: { type: RiskProfileType.MODERATE },
    update: {},
    create: {
      type: RiskProfileType.MODERATE,
      name: 'Moderate',
      description: 'Balanced risk and reward. Mix of growth and income investments.',
      defaultMonthlyContribution: 750.00,
      defaultDividendYieldGoal: 0.60, // 0.6% monthly (7.2% annual)
      defaultStocksAllocation: 40,
      defaultFundsAllocation: 40,
      defaultFixedIncomeAllocation: 20,
    },
  });

  await prisma.riskProfile.upsert({
    where: { type: RiskProfileType.AGGRESSIVE },
    update: {},
    create: {
      type: RiskProfileType.AGGRESSIVE,
      name: 'Aggressive',
      description: 'High risk, maximum growth potential. Focus on capital appreciation.',
      defaultMonthlyContribution: 1000.00,
      defaultDividendYieldGoal: 0.75, // 0.75% monthly (9% annual)
      defaultStocksAllocation: 60,
      defaultFundsAllocation: 30,
      defaultFixedIncomeAllocation: 10,
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
