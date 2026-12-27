import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PlanType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService) {}

  async create(groupId: string, userId: string, dto: CreatePlanDto) {
    await this.assertMember(groupId, userId);

    if (dto.type === PlanType.TRIP && !dto.tripDetail) {
      throw new BadRequestException('tripDetail is required for TRIP plans');
    }
    if (dto.type === PlanType.EVENT && !dto.eventDetail) {
      throw new BadRequestException('eventDetail is required for EVENT plans');
    }

    return this.prisma.plan.create({
      data: {
        groupId,
        title: dto.title,
        type: dto.type,
        currency: dto.currency,
        estimatedBudget: dto.estimatedBudget,
        ...(dto.type === PlanType.TRIP && dto.tripDetail
          ? {
              tripDetail: {
                create: {
                  destination: dto.tripDetail.destination,
                  startDate: dto.tripDetail.startDate
                    ? new Date(dto.tripDetail.startDate)
                    : undefined,
                  endDate: dto.tripDetail.endDate
                    ? new Date(dto.tripDetail.endDate)
                    : undefined,
                  transportPreference: dto.tripDetail.transportPreference,
                  accommodationPreference:
                    dto.tripDetail.accommodationPreference,
                },
              },
            }
          : {}),
        ...(dto.type === PlanType.EVENT && dto.eventDetail
          ? {
              eventDetail: {
                create: {
                  eventType: dto.eventDetail.eventType,
                  venue: dto.eventDetail.venue,
                  eventDate: dto.eventDetail.eventDate
                    ? new Date(dto.eventDetail.eventDate)
                    : undefined,
                  expectedGuestCount: dto.eventDetail.expectedGuestCount,
                },
              },
            }
          : {}),
      },
      include: {
        tripDetail: true,
        eventDetail: true,
      },
    });
  }

  async findAllForGroup(groupId: string, userId: string) {
    await this.assertMember(groupId, userId);

    return this.prisma.plan.findMany({
      where: { groupId },
      orderBy: { createdAt: 'desc' },
      include: {
        tripDetail: true,
        eventDetail: true,
      },
    });
  }

  async findOne(groupId: string, planId: string, userId: string) {
    await this.assertMember(groupId, userId);

    const plan = await this.prisma.plan.findFirst({
      where: { id: planId, groupId },
      include: {
        tripDetail: true,
        eventDetail: true,
      },
    });

    if (!plan) {
      throw new NotFoundException('Plan not found');
    }

    return plan;
  }

  async update(
    groupId: string,
    planId: string,
    userId: string,
    dto: UpdatePlanDto,
  ) {
    const existing = await this.findOne(groupId, planId, userId);

    return this.prisma.plan.update({
      where: { id: existing.id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
        ...(dto.estimatedBudget !== undefined
          ? { estimatedBudget: dto.estimatedBudget }
          : {}),
        ...(existing.type === PlanType.TRIP && dto.tripDetail
          ? {
              tripDetail: {
                upsert: {
                  create: {
                    destination: dto.tripDetail.destination,
                    startDate: dto.tripDetail.startDate
                      ? new Date(dto.tripDetail.startDate)
                      : undefined,
                    endDate: dto.tripDetail.endDate
                      ? new Date(dto.tripDetail.endDate)
                      : undefined,
                    transportPreference: dto.tripDetail.transportPreference,
                    accommodationPreference:
                      dto.tripDetail.accommodationPreference,
                  },
                  update: {
                    destination: dto.tripDetail.destination,
                    startDate: dto.tripDetail.startDate
                      ? new Date(dto.tripDetail.startDate)
                      : undefined,
                    endDate: dto.tripDetail.endDate
                      ? new Date(dto.tripDetail.endDate)
                      : undefined,
                    transportPreference: dto.tripDetail.transportPreference,
                    accommodationPreference:
                      dto.tripDetail.accommodationPreference,
                  },
                },
              },
            }
          : {}),
        ...(existing.type === PlanType.EVENT && dto.eventDetail
          ? {
              eventDetail: {
                upsert: {
                  create: {
                    eventType: dto.eventDetail.eventType,
                    venue: dto.eventDetail.venue,
                    eventDate: dto.eventDetail.eventDate
                      ? new Date(dto.eventDetail.eventDate)
                      : undefined,
                    expectedGuestCount: dto.eventDetail.expectedGuestCount,
                  },
                  update: {
                    eventType: dto.eventDetail.eventType,
                    venue: dto.eventDetail.venue,
                    eventDate: dto.eventDetail.eventDate
                      ? new Date(dto.eventDetail.eventDate)
                      : undefined,
                    expectedGuestCount: dto.eventDetail.expectedGuestCount,
                  },
                },
              },
            }
          : {}),
      },
      include: {
        tripDetail: true,
        eventDetail: true,
      },
    });
  }

  async remove(groupId: string, planId: string, userId: string) {
    const existing = await this.findOne(groupId, planId, userId);

    await this.prisma.plan.delete({
      where: { id: existing.id },
    });

    return { deleted: true, id: existing.id };
  }

  private async assertMember(groupId: string, userId: string) {
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      select: {
        id: true,
        memberships: {
          where: { userId },
          select: { id: true },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('Group not found');
    }

    if (group.memberships.length === 0) {
      throw new ForbiddenException('You are not a member of this group');
    }
  }
}