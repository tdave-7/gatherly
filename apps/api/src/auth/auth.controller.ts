import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SupabaseAuthGuard } from './supabase-auth.guard';
import { CurrentUser } from './current-user.decorator';
import type { AuthUser } from './auth.types';

@Controller('auth')
export class AuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  @UseGuards(SupabaseAuthGuard)
  async getMe(@CurrentUser() user: AuthUser) {
    const dbUser = await this.prisma.user.upsert({
      where: { id: user.id },
      update: {
        ...(user.email ? { email: user.email } : {}),
      },
      create: {
        id: user.id,
        email: user.email ?? '',
        fullName: user.fullName ?? user.email ?? 'User',
      },
    });

    return {
      authenticated: true,
      user: dbUser,
    };
  }
}