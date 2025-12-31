import { Controller, Get, Post, Patch, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { ProfilesService } from './profiles.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@ApiTags('profiles')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('profiles')
export class ProfilesController {
  constructor(private profilesService: ProfilesService) {}

  @Get('risk-profiles')
  @ApiOperation({ summary: 'Obter todos os perfis de risco disponíveis' })
  @ApiResponse({ status: 200, description: 'Perfis de risco recuperados' })
  async getRiskProfiles() {
    return this.profilesService.getRiskProfiles();
  }

  @Post()
  @ApiOperation({ summary: 'Criar perfil de usuário (onboarding)' })
  @ApiResponse({ status: 201, description: 'Perfil criado' })
  @ApiResponse({ status: 400, description: 'Requisição inválida' })
  async create(@Request() req: any, @Body() createProfileDto: CreateProfileDto) {
    return this.profilesService.create(req.user.userId, createProfileDto);
  }

  @Get()
  @ApiOperation({ summary: 'Obter perfil do usuário atual' })
  @ApiResponse({ status: 200, description: 'Perfil recuperado' })
  async getProfile(@Request() req: any) {
    return this.profilesService.findByUserId(req.user.userId);
  }

  @Patch()
  @ApiOperation({ summary: 'Atualizar perfil do usuário' })
  @ApiResponse({ status: 200, description: 'Perfil atualizado' })
  async update(@Request() req: any, @Body() updateProfileDto: UpdateProfileDto) {
    return this.profilesService.update(req.user.userId, updateProfileDto);
  }

  @Post('complete-onboarding')
  @ApiOperation({ summary: 'Concluir processo de onboarding' })
  @ApiResponse({ status: 200, description: 'Onboarding concluído' })
  async completeOnboarding(@Request() req: any) {
    return this.profilesService.completeOnboarding(req.user.userId);
  }
}
