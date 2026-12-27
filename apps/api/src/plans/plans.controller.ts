import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { PlansService } from './plans.service';

@Controller('groups/:groupId/plans')
@UseGuards(SupabaseAuthGuard)
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Body() dto: CreatePlanDto,
  ) {
    return this.plansService.create(groupId, user.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
  ) {
    return this.plansService.findAllForGroup(groupId, user.id);
  }

  @Get(':planId')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('planId', ParseUUIDPipe) planId: string,
  ) {
    return this.plansService.findOne(groupId, planId, user.id);
  }

  @Patch(':planId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('planId', ParseUUIDPipe) planId: string,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.plansService.update(groupId, planId, user.id, dto);
  }

  @Delete(':planId')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('planId', ParseUUIDPipe) planId: string,
  ) {
    return this.plansService.remove(groupId, planId, user.id);
  }
}