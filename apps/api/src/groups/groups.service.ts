import { Injectable } from '@nestjs/common';
import { GroupRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGroupDto } from './dto/create-group.dto';

@Injectable()
export class GroupsService {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, dto: CreateGroupDto) {
    return this.prisma.group.create({
      data: {
        name: dto.name,
        description: dto.description,
        ownerId: userId,
        memberships: {
          create: {
            userId,
            role: GroupRole.OWNER,
          },
        },
      },
      include: {
        memberships: {
          select: {
            id: true,
            userId: true,
            role: true,
            joinedAt: true,
          },
        },
      },
    });
  }

  findAllForUser(userId: string) {
    return this.prisma.group.findMany({
      where: {
        memberships: {
          some: { userId },
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        memberships: {
          where: { userId },
          select: { role: true, joinedAt: true },
        },
        _count: {
          select: {
            memberships: true,
            plans: true,
          },
        },
      },
    });
  }
}