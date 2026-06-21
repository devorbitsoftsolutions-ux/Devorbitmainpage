import { prisma } from '../config/db.js';
import bcrypt from 'bcryptjs';

const COURSE_MAP = {
  'Web Development': 'Full Stack Web Development Internship',
  'Mobile Development': 'Full Stack Web Development Internship',
  'UI/UX Design': 'Full Stack Web Development Internship',
  'QA Testing': 'Full Stack Web Development Internship',
  'Data Science': 'Python for Data Science Internship',
  'AI/ML': 'Python for Data Science Internship',
  'Digital Marketing': 'Full Stack Web Development Internship',
};

function getDefaultPassword() {
  return 'password123';
}

export async function syncEnrollment(req, res) {
  try {
    const { name, email, phone, program, mentorName, mentorEmail, mentorStaffId, batchName, batchId: extBatchId, applicantId, status: appStatus } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: 'name and email are required' });
    }

    const hashedPassword = await bcrypt.hash(getDefaultPassword(), 12);

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      const data = { name, email, password: hashedPassword, role: 'intern' };
      if (applicantId) data.applicantId = applicantId;
      if (phone) data.phone = phone;
      user = await prisma.user.create({ data });
    } else {
      const data = {};
      if (applicantId) data.applicantId = applicantId;
      if (phone) data.phone = phone;
      // Sync name/email updates from applicant-portal
      if (name && user.name !== name) data.name = name;
      if (Object.keys(data).length) {
        user = await prisma.user.update({ where: { email }, data });
      }
    }

    const courseTitle = COURSE_MAP[program] || 'Full Stack Web Development Internship';
    let course = await prisma.course.findFirst({ where: { title: courseTitle } });
    if (!course) {
      course = await prisma.course.findFirst({ orderBy: { createdAt: 'asc' } });
    }
    if (!course) {
      return res.status(500).json({ message: 'No course available for enrollment' });
    }

    const existingEnrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
    });

    // Map applicant-portal status to LMS status
    // Only truly approved/enrolled interns become 'active'; pending ones stay 'applied'
    const mappedStatus = appStatus === 'enrolled' || appStatus === 'approved' ? 'active'
      : appStatus === 'suspended' ? 'suspended'
      : appStatus === 'removed' || appStatus === 'rejected' ? 'removed'
      : 'applied';

    let enrollment;
    if (existingEnrollment) {
      enrollment = await prisma.enrollment.update({
        where: { id: existingEnrollment.id },
        data: {
          status: mappedStatus,
          mentorId: existingEnrollment.mentorId,
          batchId: extBatchId || existingEnrollment.batchId,
          approvedAt: mappedStatus === 'active' ? (existingEnrollment.approvedAt || new Date()) : existingEnrollment.approvedAt,
          suspendedAt: mappedStatus === 'suspended' ? new Date() : null,
          removedAt: mappedStatus === 'removed' ? new Date() : null,
        },
        include: { course: true, user: true },
      });
    } else {
      enrollment = await prisma.enrollment.create({
        data: {
          userId: user.id,
          courseId: course.id,
          status: mappedStatus,
          batchId: extBatchId || null,
          internId: extBatchId ? `${extBatchId}-${user.id.slice(0, 6)}` : null,
          approvedAt: new Date(),
        },
        include: { course: true, user: true },
      });
    }

    let mentor = null;
    if (mentorStaffId) {
      mentor = await prisma.user.findFirst({ where: { staffId: mentorStaffId, role: 'mentor' } });
    }
    if (!mentor && mentorEmail) {
      mentor = await prisma.user.findUnique({ where: { email: mentorEmail } });
    }
    if (!mentor && mentorName) {
      mentor = await prisma.user.findFirst({ where: { name: mentorName, role: 'mentor' } });
    }
    if (!mentor) {
      mentor = await prisma.user.findFirst({ where: { role: 'mentor' } });
    }

    if (mentor) {
      await prisma.enrollment.update({
        where: { id: enrollment.id },
        data: { mentorId: mentor.id },
      });
      enrollment.mentorId = mentor.id;

      // Ensure Course.mentorId is set so mentor dashboard can find this course
      await prisma.course.update({
        where: { id: course.id },
        data: { mentorId: mentor.id },
      });

      // Create/update Batch and BatchMentor for proper mentor-batch assignment
      let batch;
      if (extBatchId) {
        batch = await prisma.batch.findUnique({ where: { batchId: extBatchId } });
        if (!batch) {
          batch = await prisma.batch.create({
            data: {
              batchId: extBatchId,
              name: batchName || extBatchId,
              program: program || course.title,
              courseId: course.id,
              startDate: null,
              endDate: null,
              maxCapacity: 20,
              status: 'active',
            },
          });
        } else if (!batch.courseId) {
          await prisma.batch.update({
            where: { batchId: extBatchId },
            data: { courseId: course.id },
          });
        }
      } else {
        // No batchId provided — create/find default batch for this mentor+course
        const defaultBatchId = `default-${mentor.id}-${course.id}`;
        batch = await prisma.batch.findUnique({ where: { batchId: defaultBatchId } });
        if (!batch) {
          batch = await prisma.batch.create({
            data: {
              batchId: defaultBatchId,
              name: `${course.title} - ${mentor.name}'s Batch`,
              program: program || course.title,
              courseId: course.id,
              startDate: null,
              endDate: null,
              maxCapacity: 50,
              status: 'active',
            },
          });
        }
      }

      if (batch) {
        const isNewEnrollment = !existingEnrollment;
        await prisma.batchMentor.upsert({
          where: { batchId_mentorId: { batchId: batch.id, mentorId: mentor.id } },
          create: {
            batchId: batch.id,
            mentorId: mentor.id,
            capacity: 50,
            assignedCount: isNewEnrollment ? 1 : 0,
          },
          update: isNewEnrollment ? { assignedCount: { increment: 1 } } : {},
        });

        // Update enrollment with batch reference
        if (!enrollment.batchId) {
          await prisma.enrollment.update({
            where: { id: enrollment.id },
            data: { batchId: batch.batchId },
          });
        }
      }
    }

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'enrollment',
        message: `You have been enrolled in ${course.title} (${batchName || 'New Batch'}). Welcome!`,
      },
    });

    if (mentor) {
      await prisma.notification.create({
        data: {
          userId: mentor.id,
          type: 'enrollment',
          message: `New intern ${name} assigned to your batch ${batchName || ''}.`,
        },
      });
    }

    const io = req.app.locals.io;
    if (io) {
      io.to(`user:${user.id}`).emit('enrollment-sync', {
        type: 'enrolled',
        enrollment: {
          id: enrollment.id,
          courseId: enrollment.courseId,
          courseTitle: course.title,
          mentorId: enrollment.mentorId,
          mentorName: mentor?.name || null,
          status: 'active',
        },
        message: `You have been enrolled in a new internship program.`,
      });

      if (mentor) {
        io.to(`user:${mentor.id}`).emit('enrollment-sync', {
          type: 'intern-assigned',
          intern: { id: user.id, name: user.name, email: user.email },
          batch: batchName || 'New Batch',
          message: `New intern assigned to your batch.`,
        });
      }
    }

    res.json({
      success: true,
      enrollmentId: enrollment.id,
      userId: user.id,
      courseId: course.id,
      courseTitle: course.title,
      mentorId: mentor?.id || null,
      mentorName: mentor?.name || null,
      isNewUser: user.createdAt > new Date(Date.now() - 5000),
    });
  } catch (error) {
    console.error('Enrollment sync error:', error);
    res.status(500).json({ message: error.message });
  }
}

export async function syncEnrollmentStatus(req, res) {
  try {
    const { applicantId, status } = req.body;
    if (!applicantId || !status) {
      return res.status(400).json({ message: 'applicantId and status are required' });
    }

    let user = await prisma.user.findUnique({ where: { applicantId } });
    if (!user) {
      return res.status(404).json({ message: 'User not found. Sync enrollment first.' });
    }

    const enrollment = await prisma.enrollment.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    if (!enrollment) {
      return res.status(404).json({ message: 'No enrollment found. Sync enrollment first.' });
    }

    const mappedStatus = status === 'suspended' ? 'suspended'
      : status === 'removed' ? 'removed'
      : status === 'enrolled' ? 'active'
      : 'active';

    const updated = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: {
        status: mappedStatus,
        suspendedAt: mappedStatus === 'suspended' ? new Date() : null,
        removedAt: mappedStatus === 'removed' ? new Date() : null,
        approvedAt: mappedStatus === 'active' ? (enrollment.approvedAt || new Date()) : enrollment.approvedAt,
      },
    });

    const io = req.app.locals.io;
    if (io) {
      io.to(`user:${user.id}`).emit('enrollment-sync', {
        type: 'status-changed',
        status: mappedStatus,
        message: `Your enrollment status has been changed to ${mappedStatus}.`,
      });

      // Notify mentor if assigned
      if (updated.mentorId) {
        io.to(`user:${updated.mentorId}`).emit('enrollment-sync', {
          type: 'status-changed',
          intern: { id: user.id, name: user.name, email: user.email },
          status: mappedStatus,
          message: `Intern ${user.name}'s enrollment status changed to ${mappedStatus}.`,
        });
      }
    }

    res.json({ success: true, enrollment: updated });
  } catch (error) {
    console.error('Enrollment status sync error:', error);
    res.status(500).json({ message: error.message });
  }
}

export async function syncEnrollmentBatch(req, res) {
  try {
    const { applicantId, program, batchId, mentorStaffId, mentorEmail, batchName, name, email, phone } = req.body;
    if (!applicantId) {
      return res.status(400).json({ message: 'applicantId is required' });
    }

    let user = await prisma.user.findUnique({ where: { applicantId } });
    if (!user && name && email) {
      const bcrypt = (await import('bcryptjs')).default;
      const hashedPassword = await bcrypt.hash('password123', 12);
      user = await prisma.user.create({
        data: { name, email, password: hashedPassword, role: 'intern', applicantId, phone: phone || '' },
      });
    }
    if (!user) return res.status(404).json({ message: 'User not found. Provide name+email to create.' });

    const courseTitle = COURSE_MAP[program] || 'Full Stack Web Development Internship';
    let course = await prisma.course.findFirst({ where: { title: courseTitle } });
    if (!course) {
      course = await prisma.course.findFirst({ orderBy: { createdAt: 'asc' } });
    }
    if (!course) return res.status(500).json({ message: 'No course available' });

    let mentor = null;
    if (mentorStaffId) {
      mentor = await prisma.user.findFirst({ where: { staffId: mentorStaffId, role: 'mentor' } });
    }
    if (!mentor && mentorEmail) {
      mentor = await prisma.user.findUnique({ where: { email: mentorEmail } });
    }

    const existingEnrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
    });

    let enrollment;
    const enrollmentData = {
      batchId: batchId || null,
      mentorId: mentor?.id || null,
    };

    if (existingEnrollment) {
      enrollment = await prisma.enrollment.update({
        where: { id: existingEnrollment.id },
        data: { ...enrollmentData, status: 'active', suspendedAt: null, removedAt: null },
        include: { course: true },
      });
    } else {
      // Find and deactivate old enrollment, create new one
      const oldEnrollment = await prisma.enrollment.findFirst({
        where: { userId: user.id, status: { in: ['active', 'approved', 'applied'] } },
      });
      if (oldEnrollment) {
        await prisma.enrollment.update({
          where: { id: oldEnrollment.id },
          data: { status: 'removed', removedAt: new Date() },
        });
      }
      enrollment = await prisma.enrollment.create({
        data: {
          userId: user.id,
          courseId: course.id,
          status: 'active',
          ...enrollmentData,
          internId: user.applicantId,
          approvedAt: new Date(),
        },
        include: { course: true },
      });
    }

    if (mentor && enrollment.course) {
      await prisma.course.update({
        where: { id: enrollment.course.id },
        data: { mentorId: mentor.id },
      });

      // Create/update Batch and BatchMentor for proper mentor-batch assignment
      if (batchId) {
        let batch = await prisma.batch.findUnique({ where: { batchId } });
        if (!batch) {
          batch = await prisma.batch.create({
            data: {
              batchId,
              name: batchName || batchId,
              program: program || course.title,
              courseId: course.id,
              startDate: null,
              endDate: null,
              maxCapacity: 20,
              status: 'active',
            },
          });
        } else if (!batch.courseId) {
          await prisma.batch.update({
            where: { batchId },
            data: { courseId: course.id },
          });
        }

        await prisma.batchMentor.upsert({
          where: { batchId_mentorId: { batchId: batch.id, mentorId: mentor.id } },
          create: {
            batchId: batch.id,
            mentorId: mentor.id,
            capacity: 10,
            assignedCount: 0,
          },
          update: {},
        });
      }
    }

    const io = req.app.locals.io;
    if (io) {
      io.to(`user:${user.id}`).emit('enrollment-sync', {
        type: 'batch-changed',
        enrollment: { id: enrollment.id, courseId: course.id, courseTitle: course.title },
        message: `Your batch has been changed to ${batchName || courseTitle}.`,
      });
      if (mentor) {
        io.to(`user:${mentor.id}`).emit('enrollment-sync', {
          type: 'intern-assigned',
          intern: { id: user.id, name: user.name, email: user.email },
          message: `New intern assigned from batch change.`,
        });
      }
    }

    res.json({ success: true, enrollment, course: { id: course.id, title: course.title } });
  } catch (error) {
    console.error('Enrollment batch sync error:', error);
    res.status(500).json({ message: error.message });
  }
}

export async function syncBatch(req, res) {
  try {
    const { batchId, name, program, courseId, mentors } = req.body;
    if (!batchId || !name) {
      return res.status(400).json({ message: 'batchId and name are required' });
    }

    const batchIdStr = String(batchId);
    let resolvedCourse = null;
    if (courseId) {
      resolvedCourse = await prisma.course.findUnique({ where: { id: courseId } });
    } else if (program) {
      const courseTitle = COURSE_MAP[program] || 'Full Stack Web Development Internship';
      resolvedCourse = await prisma.course.findFirst({ where: { title: courseTitle } });
    }

    let batch = await prisma.batch.findUnique({ where: { batchId: batchIdStr } });

    if (!batch) {
      const course = resolvedCourse;
      batch = await prisma.batch.create({
        data: {
          batchId: batchIdStr,
          name,
          program: program || '',
          courseId: course?.id || null,
          startDate: null,
          endDate: null,
          maxCapacity: 20,
          status: 'active',
        },
      });
    } else {
      const updateData = {};
      if (name) updateData.name = name;
      if (program) updateData.program = program;
      if (courseId) updateData.courseId = courseId;
      if (Object.keys(updateData).length) {
        batch = await prisma.batch.update({
          where: { batchId: batchIdStr },
          data: updateData,
        });
      }
    }

    let firstMentorId = null;
    if (Array.isArray(mentors) && mentors.length > 0) {
      for (const mentorData of mentors) {
        if (!mentorData.staffId) continue;

        let mentor = await prisma.user.findFirst({
          where: { staffId: mentorData.staffId, role: 'mentor' },
        });
        if (!mentor && mentorData.email) {
          mentor = await prisma.user.findFirst({
            where: { email: mentorData.email, role: 'mentor' },
          });
        }
        if (!mentor) {
          const hashedPassword = await bcrypt.hash(getDefaultPassword(), 12);
          mentor = await prisma.user.create({
            data: {
              name: mentorData.name || mentorData.staffId,
              email: mentorData.email || `${mentorData.staffId}@devorbit.local`,
              password: hashedPassword,
              role: 'mentor',
              staffId: mentorData.staffId,
              phone: mentorData.phone || '',
            },
          });
        } else if (mentorData.name && mentor.name !== mentorData.name) {
          mentor = await prisma.user.update({
            where: { id: mentor.id },
            data: { name: mentorData.name, email: mentorData.email || mentor.email },
          });
        }

        if (!firstMentorId) firstMentorId = mentor.id;

        await prisma.batchMentor.upsert({
          where: { batchId_mentorId: { batchId: batch.id, mentorId: mentor.id } },
          create: {
            batchId: batch.id,
            mentorId: mentor.id,
            capacity: mentorData.capacity || 10,
            assignedCount: 0,
          },
          update: {
            capacity: mentorData.capacity || 10,
          },
        });

        // Set course.mentorId so mentor dashboard can find courses
        if (resolvedCourse && !resolvedCourse.mentorId) {
          await prisma.course.update({
            where: { id: resolvedCourse.id },
            data: { mentorId: mentor.id },
          });
          resolvedCourse.mentorId = mentor.id;
        }
      }
    }

    // Fix existing enrollments in this batch that have no mentor assigned
    if (resolvedCourse && firstMentorId) {
      await prisma.enrollment.updateMany({
        where: {
          courseId: resolvedCourse.id,
          batchId: batch.batchId,
          mentorId: null,
          status: { in: ['active', 'approved'] },
        },
        data: { mentorId: firstMentorId },
      });
    }

    res.json({ success: true, batch });
  } catch (error) {
    console.error('Batch sync error:', error);
    res.status(500).json({ message: error.message });
  }
}

export async function deleteSync(req, res) {
  try {
    const { applicantId } = req.body;
    if (!applicantId) return res.status(400).json({ message: 'applicantId is required' });

    const user = await prisma.user.findUnique({ where: { applicantId } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Delete all related records
    await prisma.enrollment.deleteMany({ where: { userId: user.id } });
    await prisma.progress.deleteMany({ where: { userId: user.id } });
    await prisma.contentProgress.deleteMany({ where: { userId: user.id } });
    await prisma.quizAttempt.deleteMany({ where: { userId: user.id } });
    await prisma.assignmentSubmission.deleteMany({ where: { userId: user.id } });
    await prisma.project.deleteMany({ where: { userId: user.id } });
    await prisma.certificate.deleteMany({ where: { userId: user.id } });
    await prisma.feedback.deleteMany({ where: { userId: user.id } });
    await prisma.otp.deleteMany({ where: { userId: user.id } });
    await prisma.auditLog.deleteMany({ where: { userId: user.id } });
    await prisma.notification.deleteMany({ where: { userId: user.id } });
    // Delete discussion comments and messages referencing this user
    await prisma.discussion.deleteMany({ where: { authorId: user.id } });
    await prisma.message.deleteMany({ where: { OR: [{ senderId: user.id }, { receiverId: user.id }] } });
    // Delete the user
    await prisma.user.delete({ where: { id: user.id } });

    console.log(`Deleted LMS user ${applicantId} (${user.email})`);

    const io = req.app.locals.io;
    if (io) {
      io.to(`user:${user.id}`).emit('enrollment-sync', {
        type: 'deleted',
        message: 'Your account has been removed.',
      });
    }

    res.json({ success: true, applicantId });
  } catch (error) {
    console.error('LMS delete sync error:', error);
    res.status(500).json({ message: error.message });
  }
}
