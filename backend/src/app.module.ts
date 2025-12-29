import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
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
})
export class AppModule {}
