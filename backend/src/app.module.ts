import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { LoggerModule } from './common/logger/logger.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProfilesModule } from './profiles/profiles.module';
import { ContributionsModule } from './contributions/contributions.module';
import { PortfoliosModule } from './portfolios/portfolios.module';
import { DividendsModule } from './dividends/dividends.module';
import { GoalsModule } from './goals/goals.module';
import { SimulationsModule } from './simulations/simulations.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // Time to live in milliseconds (1 minute)
        limit: 100, // Maximum number of requests within TTL
      },
    ]),
    LoggerModule,
    HealthModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    ProfilesModule,
    ContributionsModule,
    PortfoliosModule,
    DividendsModule,
    GoalsModule,
    SimulationsModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
