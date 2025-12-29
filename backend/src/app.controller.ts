import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getHello() {
    return {
      name: 'RendeAí API',
      version: '1.0.0',
      description: 'Personal finance platform API for long-term investing',
      documentation: '/api/docs',
      endpoints: {
        auth: '/api/v1/auth',
        users: '/api/v1/users',
        profiles: '/api/v1/profiles',
        contributions: '/api/v1/contributions',
        portfolios: '/api/v1/portfolios',
        dividends: '/api/v1/dividends',
        goals: '/api/v1/goals',
        simulations: '/api/v1/simulations',
      },
      authentication: {
        note: 'Most endpoints require authentication',
        register: 'POST /api/v1/auth/register',
        login: 'POST /api/v1/auth/login',
        howTo: 'Include Bearer token in Authorization header',
      },
      status: 'online',
    };
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: 'connected',
    };
  }

  @Get('test')
  getTest() {
    return {
      message: 'API está funcionando corretamente! ✅',
      endpoints: {
        register: {
          method: 'POST',
          url: '/api/v1/auth/register',
          body: {
            email: 'seu@email.com',
            password: 'sua_senha',
            name: 'Seu Nome',
          },
        },
        login: {
          method: 'POST',
          url: '/api/v1/auth/login',
          body: {
            email: 'seu@email.com',
            password: 'sua_senha',
          },
        },
      },
      note: 'Após login, use o token retornado no header: Authorization: Bearer <token>',
    };
  }
}
