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
  @ApiOperation({ summary: 'Get all available risk profiles' })
  @ApiResponse({ status: 200, description: 'Risk profiles retrieved' })
  async getRiskProfiles() {
    return this.profilesService.getRiskProfiles();
  }

  @Post()
  @ApiOperation({ summary: 'Create user profile (onboarding)' })
  @ApiResponse({ status: 201, description: 'Profile created' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async create(@Request() req: any, @Body() createProfileDto: CreateProfileDto) {
    return this.profilesService.create(req.user.userId, createProfileDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved' })
  async getProfile(@Request() req: any) {
    return this.profilesService.findByUserId(req.user.userId);
  }

  @Patch()
  @ApiOperation({ summary: 'Update user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  async update(@Request() req: any, @Body() updateProfileDto: UpdateProfileDto) {
    return this.profilesService.update(req.user.userId, updateProfileDto);
  }

  @Post('complete-onboarding')
  @ApiOperation({ summary: 'Complete onboarding process' })
  @ApiResponse({ status: 200, description: 'Onboarding completed' })
  async completeOnboarding(@Request() req: any) {
    return this.profilesService.completeOnboarding(req.user.userId);
  }
}
