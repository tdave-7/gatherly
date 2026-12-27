import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GroupRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddMemberDto } from './dto/add-member.dto';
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

  async addMember(groupId: string, ownerId: string, dto: AddMemberDto) {
    await this.assertOwner(groupId, ownerId);

    const userToAdd = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
      select: { id: true, email: true, fullName: true },
    });

    if (!userToAdd) {
      throw new NotFoundException('No user found with that email');
    }

    const existing = await this.prisma.groupMembership.findUnique({
      where: {
        userId_groupId: { userId: userToAdd.id, groupId },
      },
    });

    if (existing) {
      throw new ConflictException('User is already a member of this group');
    }

    return this.prisma.groupMembership.create({
      data: {
        groupId,
        userId: userToAdd.id,
        role: GroupRole.MEMBER,
      },
      include: {
        user: {
          select: { id: true, email: true, fullName: true },
        },
      },
    });
  }

  async removeMember(groupId: string, ownerId: string, memberUserId: string) {
    await this.assertOwner(groupId, ownerId);

    if (memberUserId === ownerId) {
      throw new ConflictException(
        'Owner cannot remove themselves; delete the group instead',
      );
    }

    const existing = await this.prisma.groupMembership.findUnique({
      where: {
        userId_groupId: { userId: memberUserId, groupId },
      },
    });

    if (!existing) {
      throw new NotFoundException('Member not found in this group');
    }

    await this.prisma.groupMembership.delete({
      where: { id: existing.id },
    });

    return { removed: true, groupId, userId: memberUserId };
  }

  async leaveGroup(groupId: string, userId: string) {
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      select: { id: true, ownerId: true },
    });

    if (!group) {
      throw new NotFoundException('Group not found');
    }

    if (group.ownerId === userId) {
      throw new ConflictException(
        'Owner cannot leave the group; delete it or transfer ownership first',
      );
    }

    const existing = await this.prisma.groupMembership.findUnique({
      where: {
        userId_groupId: { userId, groupId },
      },
    });

    if (!existing) {
      throw new ForbiddenException('You are not a member of this group');
    }

    await this.prisma.groupMembership.delete({
      where: { id: existing.id },
    });

    return { left: true, groupId };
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
      throw new ForbiddenException(
        'Only the group owner can perform this action',
      );
    }
  }
}
