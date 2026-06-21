import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class ModulesService {
  constructor(private readonly prisma: PrismaService) {}

  async findByCourse(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    return this.prisma.module.findMany({
      where: { courseId },
      include: {
        _count: { select: { lessons: true, quizzes: true, projects: true } },
      },
      orderBy: { order: 'asc' },
    });
  }

  async findOne(id: string) {
    const module = await this.prisma.module.findUnique({
      where: { id },
      include: {
        course: {
          select: { id: true, title: true },
        },
        lessons: {
          orderBy: { order: 'asc' },
          include: { resources: true },
        },
        quizzes: {
          include: {
            _count: { select: { questions: true } },
          },
        },
        projects: true,
      },
    });

    if (!module) {
      throw new NotFoundException(`Module with ID ${id} not found`);
    }

    return module;
  }

  async create(data: { title: string; description?: string; courseId: string }) {
    const course = await this.prisma.course.findUnique({
      where: { id: data.courseId },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${data.courseId} not found`);
    }

    const lastModule = await this.prisma.module.findFirst({
      where: { courseId: data.courseId },
      orderBy: { order: 'desc' },
    });

    return this.prisma.module.create({
      data: {
        title: data.title,
        description: data.description,
        course: { connect: { id: data.courseId } },
        order: (lastModule?.order ?? -1) + 1,
      },
    });
  }

  async update(id: string, data: Record<string, any>) {
    await this.findOne(id);

    return this.prisma.module.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.module.delete({
      where: { id },
    });
  }

  async reorder(items: { id: string; order: number }[]) {
    const updates = items.map((item) =>
      this.prisma.module.update({
        where: { id: item.id },
        data: { order: item.order },
      }),
    );

    return this.prisma.$transaction(updates);
  }

  async toggleLock(id: string) {
    const module = await this.findOne(id);

    return this.prisma.module.update({
      where: { id },
      data: { isLocked: !module.isLocked },
    });
  }

  async togglePublish(id: string) {
    const module = await this.findOne(id);

    return this.prisma.module.update({
      where: { id },
      data: { isPublished: !module.isPublished },
    });
  }
}
