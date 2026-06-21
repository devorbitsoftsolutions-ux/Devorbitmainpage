import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class LessonsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByModule(moduleId: string) {
    const module = await this.prisma.module.findUnique({
      where: { id: moduleId },
    });

    if (!module) {
      throw new NotFoundException(`Module with ID ${moduleId} not found`);
    }

    return this.prisma.lesson.findMany({
      where: { moduleId },
      include: {
        resources: true,
      },
      orderBy: { order: 'asc' },
    });
  }

  async findOne(id: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        module: {
          select: { id: true, title: true, courseId: true },
        },
        resources: true,
      },
    });

    if (!lesson) {
      throw new NotFoundException(`Lesson with ID ${id} not found`);
    }

    return lesson;
  }

  async create(data: Prisma.LessonCreateInput & { moduleId: string }) {
    const module = await this.prisma.module.findUnique({
      where: { id: data.moduleId },
    });

    if (!module) {
      throw new NotFoundException(`Module with ID ${data.moduleId} not found`);
    }

    const lastLesson = await this.prisma.lesson.findFirst({
      where: { moduleId: data.moduleId },
      orderBy: { order: 'desc' },
    });

    return this.prisma.lesson.create({
      data: {
        title: data.title,
        description: data.description,
        type: data.type,
        content: data.content,
        videoUrl: data.videoUrl,
        videoProvider: data.videoProvider,
        duration: data.duration,
        module: { connect: { id: data.moduleId } },
        order: (lastLesson?.order ?? -1) + 1,
      },
    });
  }

  async update(id: string, data: Prisma.LessonUpdateInput) {
    await this.findOne(id);

    return this.prisma.lesson.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.lesson.delete({
      where: { id },
    });
  }

  async addResource(lessonId: string, data: { title: string; type: string; url?: string; fileSize?: number }) {
    await this.findOne(lessonId);

    return this.prisma.resource.create({
      data: {
        ...data,
        lesson: { connect: { id: lessonId } },
      },
    });
  }

  async removeResource(resourceId: string) {
    const resource = await this.prisma.resource.findUnique({
      where: { id: resourceId },
    });

    if (!resource) {
      throw new NotFoundException(`Resource with ID ${resourceId} not found`);
    }

    return this.prisma.resource.delete({
      where: { id: resourceId },
    });
  }
}
