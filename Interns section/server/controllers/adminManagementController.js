import { prisma } from '../config/db.js'
import bcrypt from 'bcryptjs'

const COURSE_MAP = {
  'Web Development': 'Full Stack Web Development Internship',
  'Mobile Development': 'Full Stack Web Development Internship',
  'UI/UX Design': 'Full Stack Web Development Internship',
  'QA Testing': 'Full Stack Web Development Internship',
  'Data Science': 'Python for Data Science Internship',
  'AI/ML': 'Python for Data Science Internship',
  'Digital Marketing': 'Full Stack Web Development Internship',
}

async function ensureCourse(program) {
  const courseTitle = COURSE_MAP[program] || 'Full Stack Web Development Internship'
  let course = await prisma.course.findFirst({ where: { title: courseTitle } })
  if (!course) {
    course = await prisma.course.create({
      data: { title: courseTitle, description: `${program} Internship Program` },
    })
  }
  return course
}

// ─── BATCH CRUD ───────────────────────────────────────────────────────────────

export async function getBatches(req, res) {
  try {
    const batches = await prisma.batch.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        mentors: {
          include: { mentor: { select: { id: true, name: true, email: true, staffId: true } } },
        },
        _count: { select: { announcements: true } },
      },
    })
    const enrolledCounts = await prisma.enrollment.groupBy({
      by: ['batchId'],
      where: { status: { in: ['active', 'approved'] } },
      _count: true,
    })
    const countMap = Object.fromEntries(enrolledCounts.map(e => [e.batchId, e._count]))
    const enriched = batches.map(b => ({
      ...b,
      enrolledCount: countMap[b.batchId] || 0,
    }))
    res.json(enriched)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function getBatchById(req, res) {
  try {
    const batch = await prisma.batch.findUnique({
      where: { id: req.params.id },
      include: {
        mentors: {
          include: { mentor: { select: { id: true, name: true, email: true, staffId: true, phone: true } } },
        },
      },
    })
    if (!batch) return res.status(404).json({ message: 'Batch not found' })
    const enrollments = await prisma.enrollment.findMany({
      where: { batchId: batch.batchId, status: { in: ['active', 'approved'] } },
      include: { user: { select: { id: true, name: true, email: true, applicantId: true } } },
    })
    res.json({ ...batch, enrollments })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function createBatch(req, res) {
  try {
    const { name, description, program, mentorIds, maxCapacity, startDate, endDate, schedule } = req.body
    if (!name || !name.trim()) return res.status(400).json({ message: 'Batch name is required' })

    const lastBatch = await prisma.batch.findFirst({ orderBy: { createdAt: 'desc' } })
    let batchNum = 1001
    if (lastBatch) {
      const match = lastBatch.batchId.match(/BATCH-(\d+)/)
      if (match) batchNum = parseInt(match[1]) + 1
    }
    const batchId = `BATCH-${batchNum}`
    const course = await ensureCourse(program)

    const batch = await prisma.batch.create({
      data: {
        batchId,
        name: name.trim(),
        description: description || '',
        program: program || '',
        courseId: course.id,
        maxCapacity: parseInt(maxCapacity) || 20,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        status: 'upcoming',
      },
    })

    if (Array.isArray(mentorIds) && mentorIds.length > 0) {
      for (const mentorId of mentorIds) {
        const mentor = await prisma.user.findUnique({ where: { id: mentorId } })
        if (!mentor || mentor.role !== 'mentor') continue
        await prisma.batchMentor.create({
          data: { batchId: batch.id, mentorId: mentor.id, capacity: 10 },
        })
        // Always set course.mentorId to first assigned mentor so curriculum access works
        if (!course.mentorId) {
          await prisma.course.update({ where: { id: course.id }, data: { mentorId: mentor.id } })
          course.mentorId = mentor.id
        }
      }
    }

    const result = await prisma.batch.findUnique({
      where: { id: batch.id },
      include: { mentors: { include: { mentor: { select: { id: true, name: true, email: true, staffId: true } } } } },
    })

    res.status(201).json(result)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function updateBatch(req, res) {
  try {
    const { id } = req.params
    const { name, description, program, maxCapacity, startDate, endDate, schedule, status } = req.body
    const data = {}
    if (name !== undefined) data.name = name.trim()
    if (description !== undefined) data.description = description
    if (program !== undefined) { data.program = program; const course = await ensureCourse(program); data.courseId = course.id }
    if (maxCapacity !== undefined) data.maxCapacity = parseInt(maxCapacity)
    if (startDate !== undefined) data.startDate = startDate ? new Date(startDate) : null
    if (endDate !== undefined) data.endDate = endDate ? new Date(endDate) : null
    if (status !== undefined) data.status = status

    const batch = await prisma.batch.update({ where: { id }, data })
    res.json(batch)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function deleteBatch(req, res) {
  try {
    const { id } = req.params
    const batch = await prisma.batch.findUnique({ where: { id } })
    if (!batch) return res.status(404).json({ message: 'Batch not found' })
    await prisma.enrollment.updateMany({
      where: { batchId: batch.batchId },
      data: { batchId: null, mentorId: null, status: 'removed' },
    })

    const batchMentors = await prisma.batchMentor.findMany({
      where: { batchId: id },
      select: { mentorId: true },
    })
    const mentorIds = [...new Set(batchMentors.map(bm => bm.mentorId))]

    await prisma.batch.delete({ where: { id } })

    let deletedCount = 0
    for (const mentorId of mentorIds) {
      const remaining = await prisma.batchMentor.count({ where: { mentorId } })
      if (remaining === 0) {
        await prisma.user.delete({ where: { id: mentorId } }).catch(() => {})
        deletedCount++
      }
    }

    res.json({ success: true, deletedMentors: deletedCount })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ─── MENTOR MANAGEMENT ────────────────────────────────────────────────────────

export async function getMentors(req, res) {
  try {
    const mentors = await prisma.user.findMany({
      where: { role: 'mentor' },
      select: {
        id: true, name: true, email: true, phone: true, staffId: true, status: true,
        profilePhoto: true, description: true, profession: true, fieldOfStudy: true, keySkills: true,
        createdAt: true,
        batchMentors: { include: { batch: { select: { id: true, batchId: true, name: true, program: true, status: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Get REAL intern counts per batch (handles both batch.batchId and batch.id as keys)
    const batchCounts = await prisma.enrollment.groupBy({
      by: ['batchId'],
      where: { status: { in: ['active', 'approved'] } },
      _count: true,
    })
    const countMap = Object.fromEntries(batchCounts.map(e => [e.batchId, e._count]))

    const enriched = mentors.map(m => {
      let totalAssigned = 0
      const assignedBatches = m.batchMentors.map(bm => {
        // Check both batch.batchId (human-readable) and batch.id (cuid)
        const realCount = (countMap[bm.batch.batchId] || 0) + (countMap[bm.batch.id] || 0)
        totalAssigned += realCount
        return {
          ...bm.batch,
          internCount: realCount,
          capacity: bm.capacity,
        }
      })
      return {
        ...m,
        assignedBatches,
        assignedCount: totalAssigned,
        batchMentors: undefined,
      }
    })
    res.json(enriched)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function createMentor(req, res) {
  try {
    const { name, email, phone, password, description, profession, fieldOfStudy, keySkills } = req.body
    if (!name || !name.trim()) return res.status(400).json({ message: 'Mentor name is required' })
    if (!email) return res.status(400).json({ message: 'Email is required' })

    const existing = await prisma.user.findFirst({ where: { email, role: 'mentor' } })
    if (existing) return res.status(400).json({ message: 'Mentor with this email already exists' })

    const lastMentor = await prisma.user.findFirst({
      where: { role: 'mentor', staffId: { not: null } },
      orderBy: { createdAt: 'desc' },
    })
    let staffNum = 1
    if (lastMentor && lastMentor.staffId) {
      const match = lastMentor.staffId.match(/MEN-(\d+)/)
      if (match) staffNum = parseInt(match[1]) + 1
    }
    const staffId = `MEN-${String(staffNum).padStart(6, '0')}`
    const hashedPassword = await bcrypt.hash(password || 'ChangeMe123!', 12)

    const mentor = await prisma.user.create({
      data: {
        name: name.trim(),
        email,
        phone: phone || '',
        password: hashedPassword,
        role: 'mentor',
        staffId,
        description: description || null,
        profession: profession || null,
        fieldOfStudy: fieldOfStudy || null,
        keySkills: keySkills || null,
      },
      select: {
        id: true, name: true, email: true, phone: true, staffId: true, status: true,
        description: true, profession: true, fieldOfStudy: true, keySkills: true,
        createdAt: true,
      },
    })

    res.status(201).json(mentor)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function updateMentor(req, res) {
  try {
    const { id } = req.params
    const { name, email, phone, status, password, description, profession, fieldOfStudy, keySkills } = req.body
    const data = {}
    if (name !== undefined) data.name = name.trim()
    if (email !== undefined) data.email = email
    if (phone !== undefined) data.phone = phone
    if (status !== undefined) data.status = status
    if (description !== undefined) data.description = description
    if (profession !== undefined) data.profession = profession
    if (fieldOfStudy !== undefined) data.fieldOfStudy = fieldOfStudy
    if (keySkills !== undefined) data.keySkills = keySkills
    if (password !== undefined && password !== '') {
      data.password = await bcrypt.hash(password, 12)
    }
    const mentor = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true, name: true, email: true, phone: true, staffId: true, status: true,
        description: true, profession: true, fieldOfStudy: true, keySkills: true,
        createdAt: true,
      },
    })
    res.json(mentor)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function deleteMentor(req, res) {
  try {
    const { id } = req.params
    const hasAssigned = await prisma.batchMentor.count({ where: { mentorId: id, assignedCount: { gt: 0 } } })
    if (hasAssigned > 0) return res.status(400).json({ message: 'Cannot delete mentor with assigned interns' })
    await prisma.batchMentor.deleteMany({ where: { mentorId: id } })
    await prisma.user.delete({ where: { id } })
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function assignMentorToBatch(req, res) {
  try {
    const { mentorId, batchId } = req.body
    if (!mentorId || !batchId) return res.status(400).json({ message: 'mentorId and batchId are required' })
    const existing = await prisma.batchMentor.findUnique({
      where: { batchId_mentorId: { batchId, mentorId } },
    })
    if (existing) return res.status(400).json({ message: 'Mentor already assigned to this batch' })
    await prisma.batchMentor.create({ data: { batchId, mentorId, capacity: 10 } })
    const batch = await prisma.batch.findUnique({ where: { id: batchId } })
    if (batch) {
      let resolvedCourseId = batch.courseId
      if (!resolvedCourseId) {
        const enrollment = await prisma.enrollment.findFirst({
          where: { batchId: batch.batchId, status: { in: ['active', 'approved'] } },
          select: { courseId: true },
        })
        if (enrollment?.courseId) {
          await prisma.batch.update({ where: { id: batchId }, data: { courseId: enrollment.courseId } })
          resolvedCourseId = enrollment.courseId
        }
      }
      if (resolvedCourseId) {
        const course = await prisma.course.findUnique({ where: { id: resolvedCourseId } })
        if (course && !course.mentorId) {
          await prisma.course.update({ where: { id: course.id }, data: { mentorId } })
        }
      }
    }
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function removeMentorFromBatch(req, res) {
  try {
    const { mentorId, batchId } = req.body
    await prisma.batchMentor.delete({ where: { batchId_mentorId: { batchId, mentorId } } })
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function resetMentorPassword(req, res) {
  try {
    const { id, password } = req.body
    if (!id || !password) return res.status(400).json({ message: 'id and password are required' })
    const hashedPassword = await bcrypt.hash(password, 12)
    await prisma.user.update({ where: { id }, data: { password: hashedPassword, tokenVersion: { increment: 1 } } })
    res.json({ success: true, password })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ─── INTERN MANAGEMENT ────────────────────────────────────────────────────────

export async function getInterns(req, res) {
  try {
    const interns = await prisma.user.findMany({
      where: { role: 'intern' },
      select: {
        id: true, name: true, email: true, phone: true, applicantId: true, status: true,
        profilePhoto: true, createdAt: true,
        enrollments: {
          where: { status: { in: ['active', 'approved'] } },
          include: { course: { select: { id: true, title: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Collect all unique batchId strings and mentorIds from enrollments
    const batchIdStrs = new Set()
    const mentorIds = new Set()
    for (const intern of interns) {
      for (const e of intern.enrollments) {
        if (e.batchId) batchIdStrs.add(e.batchId)
        if (e.mentorId) mentorIds.add(e.mentorId)
      }
    }

    // Batch lookup: batchId string → batch details
    const batchMap = {}
    if (batchIdStrs.size > 0) {
      const batches = await prisma.batch.findMany({
        where: { batchId: { in: [...batchIdStrs] } },
        select: { id: true, batchId: true, name: true, program: true, status: true },
      })
      for (const b of batches) batchMap[b.batchId] = b
    }

    // Mentor lookup: mentorId → mentor details
    const mentorMap = {}
    if (mentorIds.size > 0) {
      const mentorsList = await prisma.user.findMany({
        where: { id: { in: [...mentorIds] } },
        select: { id: true, name: true, email: true, staffId: true },
      })
      for (const m of mentorsList) mentorMap[m.id] = m
    }

    // Enrich enrollments with batch and mentor info
    const enriched = interns.map(intern => ({
      ...intern,
      enrollments: intern.enrollments.map(e => ({
        ...e,
        batch: e.batchId ? batchMap[e.batchId] || null : null,
        mentor: e.mentorId ? mentorMap[e.mentorId] || null : null,
      })),
    }))

    res.json(enriched)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function createIntern(req, res) {
  try {
    const { name, email, phone, password, batchId, mentorId } = req.body
    if (!name || !email) return res.status(400).json({ message: 'Name and email are required' })
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return res.status(400).json({ message: 'User with this email already exists' })
    const hashedPassword = await bcrypt.hash(password || 'password123', 12)
    const lastIntern = await prisma.user.findFirst({
      where: { role: 'intern', applicantId: { not: null } },
      orderBy: { createdAt: 'desc' },
    })
    let internNum = 1
    if (lastIntern && lastIntern.applicantId) {
      const match = lastIntern.applicantId.match(/INT-(\d+)/)
      if (match) internNum = parseInt(match[1]) + 1
    }
    const applicantId = `INT-${String(internNum).padStart(6, '0')}`
    const user = await prisma.user.create({
      data: { name, email, phone: phone || '', password: hashedPassword, role: 'intern', applicantId },
    })
    if (batchId) {
      const batch = await prisma.batch.findUnique({ where: { id: batchId } })
      if (batch) {
        await prisma.enrollment.create({
          data: {
            userId: user.id,
            courseId: batch.courseId || (await ensureCourse(batch.program)).id,
            batchId: batch.batchId,
            mentorId: mentorId || undefined,
            status: 'active',
            internId: applicantId,
            approvedAt: new Date(),
          },
        })
        if (mentorId) {
          const bm = await prisma.batchMentor.findUnique({
            where: { batchId_mentorId: { batchId: batch.id, mentorId } },
          })
          if (bm) {
            await prisma.batchMentor.update({
              where: { id: bm.id },
              data: { assignedCount: { increment: 1 } },
            })
          }
        }
      }
    }
    res.status(201).json(user)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function updateIntern(req, res) {
  try {
    const { id } = req.params
    const { name, email, phone, status, password } = req.body
    const data = {}
    if (name !== undefined) data.name = name
    if (email !== undefined) data.email = email
    if (phone !== undefined) data.phone = phone
    if (status !== undefined) data.status = status
    // Allow admin to change/set intern password
    if (password !== undefined && password !== '') {
      data.password = await bcrypt.hash(password, 12)
    }
    const user = await prisma.user.update({ where: { id }, data })
    res.json(user)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function resetInternPassword(req, res) {
  try {
    const { id, password } = req.body
    if (!id || !password) return res.status(400).json({ message: 'id and password are required' })
    const hashedPassword = await bcrypt.hash(password, 12)
    await prisma.user.update({ where: { id }, data: { password: hashedPassword, tokenVersion: { increment: 1 } } })
    res.json({ success: true, password })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function deleteIntern(req, res) {
  try {
    const { id } = req.params

    // 1. Find all active enrollments BEFORE deleting (need batchId/mentorId for cleanup)
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: id, status: { in: ['active', 'approved'] } },
    })

    // 2. Decrement BatchMentor.assignedCount for each enrollment being removed
    for (const enrollment of enrollments) {
      if (enrollment.mentorId && enrollment.batchId) {
        const bm = await prisma.batchMentor.findFirst({
          where: {
            mentorId: enrollment.mentorId,
            OR: [
              { batch: { batchId: enrollment.batchId } },
              { batch: { id: enrollment.batchId } },
            ],
          },
        })
        if (bm && bm.assignedCount > 0) {
          await prisma.batchMentor.update({
            where: { id: bm.id },
            data: { assignedCount: { decrement: 1 } },
          })
        }
      }
    }

    // 3. Delete all enrollments (must be before user delete due to FK)
    await prisma.enrollment.deleteMany({ where: { userId: id } })

    // 4. Delete the user
    await prisma.user.delete({ where: { id } })

    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function enrollIntern(req, res) {
  try {
    const { internId, batchId, mentorId } = req.body
    if (!internId || !batchId) return res.status(400).json({ message: 'internId and batchId are required' })
    const user = await prisma.user.findUnique({ where: { id: internId } })
    if (!user || user.role !== 'intern') return res.status(404).json({ message: 'Intern not found' })
    const batch = await prisma.batch.findUnique({ where: { id: batchId } })
    if (!batch) return res.status(404).json({ message: 'Batch not found' })
    const existing = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: internId, courseId: batch.courseId || '' } },
    })
    if (existing) return res.status(400).json({ message: 'Intern already enrolled in this course' })
    const courseId = batch.courseId || (await ensureCourse(batch.program)).id
    await prisma.enrollment.create({
      data: {
        userId: internId,
        courseId,
        batchId: batch.batchId,
        mentorId: mentorId || undefined,
        status: 'active',
        internId: user.applicantId,
        approvedAt: new Date(),
      },
    })
    if (mentorId) {
      const bm = await prisma.batchMentor.findUnique({
        where: { batchId_mentorId: { batchId: batch.id, mentorId } },
      })
      if (bm) {
        await prisma.batchMentor.update({ where: { id: bm.id }, data: { assignedCount: { increment: 1 } } })
      }
      const course = await prisma.course.findUnique({ where: { id: courseId } })
      if (course && !course.mentorId) {
        await prisma.course.update({ where: { id: courseId }, data: { mentorId } })
      }
    }
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function unenrollIntern(req, res) {
  try {
    const { internId, enrollmentId } = req.body
    if (enrollmentId) {
      const enrollment = await prisma.enrollment.findUnique({ where: { id: enrollmentId } })
      if (enrollment && enrollment.mentorId) {
        const bm = await prisma.batchMentor.findFirst({
          where: { mentorId: enrollment.mentorId, batch: { batchId: enrollment.batchId } },
        })
        if (bm && bm.assignedCount > 0) {
          await prisma.batchMentor.update({ where: { id: bm.id }, data: { assignedCount: { decrement: 1 } } })
        }
      }
      await prisma.enrollment.update({ where: { id: enrollmentId }, data: { status: 'removed', removedAt: new Date() } })
    } else if (internId) {
      const enrollments = await prisma.enrollment.findMany({ where: { userId: internId, status: { in: ['active', 'approved'] } } })
      for (const enrollment of enrollments) {
        if (enrollment.mentorId) {
          const bm = await prisma.batchMentor.findFirst({
            where: { mentorId: enrollment.mentorId, batch: { batchId: enrollment.batchId } },
          })
          if (bm && bm.assignedCount > 0) {
            await prisma.batchMentor.update({ where: { id: bm.id }, data: { assignedCount: { decrement: 1 } } })
          }
        }
      }
      await prisma.enrollment.updateMany({
        where: { userId: internId, status: { in: ['active', 'approved'] } },
        data: { status: 'removed', removedAt: new Date() },
      })
    }
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function transferIntern(req, res) {
  try {
    const { internId, enrollmentId, newBatchId, newMentorId } = req.body
    if (!enrollmentId || !newBatchId) return res.status(400).json({ message: 'enrollmentId and newBatchId are required' })
    const enrollment = await prisma.enrollment.findUnique({ where: { id: enrollmentId } })
    if (!enrollment) return res.status(404).json({ message: 'Enrollment not found' })
    if (enrollment.mentorId) {
      const oldBm = await prisma.batchMentor.findFirst({
        where: { mentorId: enrollment.mentorId, batch: { batchId: enrollment.batchId } },
      })
      if (oldBm && oldBm.assignedCount > 0) {
        await prisma.batchMentor.update({ where: { id: oldBm.id }, data: { assignedCount: { decrement: 1 } } })
      }
    }
    const newBatch = await prisma.batch.findUnique({ where: { id: newBatchId } })
    if (!newBatch) return res.status(404).json({ message: 'New batch not found' })
    await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { batchId: newBatch.batchId, mentorId: newMentorId || null },
    })
    if (newMentorId) {
      const newBm = await prisma.batchMentor.findUnique({
        where: { batchId_mentorId: { batchId: newBatch.id, mentorId: newMentorId } },
      })
      if (newBm) {
        await prisma.batchMentor.update({ where: { id: newBm.id }, data: { assignedCount: { increment: 1 } } })
      }
    }
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
