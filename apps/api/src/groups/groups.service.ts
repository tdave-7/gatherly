import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GroupRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';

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

  async findOneForUser(groupId: string, userId: string) {
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      include: {
        memberships: {
          select: {
            id: true,
            userId: true,
            role: true,
            joinedAt: true,
            user: {
              select: { id: true, email: true, fullName: true },
            },
          },
        },
        _count: {
          select: { plans: true },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('Group not found');
    }

    const isMember = group.memberships.some((m) => m.userId === userId);
    if (!isMember) {
      throw new ForbiddenException('You are not a member of this group');
    }

    return group;
  }

  async update(groupId: string, userId: string, dto: UpdateGroupDto) {
    await this.assertOwner(groupId, userId);

    return this.prisma.group.update({
      where: { id: groupId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
      },
    });
  }

  async remove(groupId: string, userId: string) {
    await this.assertOwner(groupId, userId);

    await this.prisma.group.delete({
      where: { id: groupId },
    });

    return { deleted: true, id: groupId };
  }

  private async assertOwner(groupId: string, userId: string) {
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      select: { id: true, ownerId: true },
    });

    if (!group) {
      throw new NotFoundException('Group not found');
    }

    if (group.ownerId !== userId) {
      throw new ForbiddenException('Only the group owner can perform this action');
    }
  }
}