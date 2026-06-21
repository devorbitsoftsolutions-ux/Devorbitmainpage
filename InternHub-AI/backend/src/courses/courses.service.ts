import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    level?: string;
    isPublished?: boolean;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.CourseWhereInput = {
      isArchived: false,
    };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.level) {
      where.level = query.level as any;
    }

    if (query.isPublished !== undefined) {
      where.isPublished = query.isPublished;
    }

    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        include: {
          mentor: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          _count: {
            select: { modules: true, enrollments: true },
          },
        },
        orderBy: { order: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.course.count({ where }),
    ]);

    return {
      data: courses,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        mentor: {
          select: { id: true, name: true, email: true, avatar: true, bio: true },
        },
        modules: {
          orderBy: { order: 'asc' },
          include: {
            _count: { select: { lessons: true, quizzes: true } },
          },
        },
        _count: {
          select: { enrollments: true, projects: true },
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    return course;
  }

  async create(data: Prisma.CourseCreateInput) {
    const lastCourse = await this.prisma.course.findFirst({
      orderBy: { order: 'desc' },
    });

    return this.prisma.course.create({
      data: {
        ...data,
        order: (lastCourse?.order ?? -1) + 1,
      },
    });
  }

  async update(id: string, data: Prisma.CourseUpdateInput) {
    await this.findOne(id);

    return this.prisma.course.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.course.update({
      where: { id },
      data: { isArchived: true },
    });
  }

  async publish(id: string) {
    await this.findOne(id);

    return this.prisma.course.update({
      where: { id },
      data: { isPublished: true },
    });
  }

  async unpublish(id: string) {
    await this.findOne(id);

    return this.prisma.course.update({
      where: { id },
      data: { isPublished: false },
    });
  }

  async assignMentor(courseId: string, mentorId: string) {
    const mentor = await this.prisma.user.findUnique({
      where: { id: mentorId },
    });

    if (!mentor || (mentor.role !== 'MENTOR' && mentor.role !== 'ADMIN' && mentor.role !== 'SUPER_ADMIN')) {
      throw new BadRequestException('Invalid mentor');
    }

    return this.prisma.course.update({
      where: { id: courseId },
      data: { mentorId },
    });
  }
}
