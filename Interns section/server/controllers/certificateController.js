import { prisma } from '../config/db.js'
import config from '../config/index.js'
import QRCode from 'qrcode'
import { verifyMentorEnrollmentAccess } from '../middleware/batchAccess.js'

export const getMyCertificate = async (req, res) => {
  try {
    const { courseId } = req.params
    if (!courseId) return res.status(400).json({ message: 'courseId is required' })

    const course = await prisma.course.findUnique({ where: { id: courseId } })
    if (!course) return res.status(404).json({ message: 'Course not found' })

    const mentor = course.mentorId
      ? await prisma.user.findUnique({ where: { id: course.mentorId } })
      : null

    const cert = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    })

    const activeTemplate = await prisma.certificateTemplate.findFirst({
      where: { isActive: true, isDraft: false },
    })

    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    })

    res.json({
      certificate: cert || null,
      courseName: course.title,
      mentorName: mentor?.name || 'Mentor',
      mentorId: course.mentorId,
      enrollmentStatus: enrollment?.status || 'none',
      template: activeTemplate
        ? { id: activeTemplate.id, name: activeTemplate.name, config: activeTemplate.config }
        : null,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const grantCertificateEligibility = async (req, res) => {
  try {
    const { enrollmentId } = req.params

    const { allowed, error, enrollment } = await verifyMentorEnrollmentAccess(req.user, enrollmentId)
    if (!allowed) return res.status(enrollment ? 403 : 404).json({ message: error })

    const [internUser, mentorUser] = await Promise.all([
      prisma.user.findUnique({ where: { id: enrollment.userId } }),
      prisma.user.findUnique({ where: { id: req.user.id } }),
    ])

    let batchName = null
    if (enrollment.batchId) {
      const batch = await prisma.batch.findFirst({
        where: { OR: [{ id: enrollment.batchId }, { batchId: enrollment.batchId }] },
      })
      batchName = batch?.name || null
    }

    const existing = await prisma.deletionRequest.findFirst({
      where: { applicantId: internUser?.applicantId || enrollment.internId || '', type: 'certificate_grant', status: 'pending' },
    })
    if (existing) {
      return res.status(409).json({ message: 'A certificate grant request is already pending for this intern' })
    }

    const request = await prisma.deletionRequest.create({
      data: {
        applicantId: internUser?.applicantId || enrollment.internId || '',
        internName: internUser?.name || 'Unknown',
        mentorId: req.user.id,
        mentorName: mentorUser?.name || 'Unknown',
        batchId: enrollment.batchId || null,
        batchName,
        type: 'certificate_grant',
        status: 'pending',
      },
    })

    const io = req.app.locals.io
    if (io) {
      io.emit('admin-notification', {
        type: 'deletion-request',
        message: `New certificate grant request from ${mentorUser?.name || 'a mentor'}`,
        request: {
          id: request.id,
          internName: request.internName,
          mentorName: request.mentorName,
          batchName: request.batchName,
          createdAt: request.createdAt,
          requestType: 'certificate_grant',
        },
      })
    }

    res.status(201).json(request)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const revokeCertificateEligibility = async (req, res) => {
  try {
    const { enrollmentId } = req.params

    // Use BatchMentor-level access check instead of weak Course.mentorId
    const { allowed, error, enrollment } = await verifyMentorEnrollmentAccess(req.user, enrollmentId)
    if (!allowed) return res.status(enrollment ? 403 : 404).json({ message: error })

    const cert = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId: enrollment.userId, courseId: enrollment.courseId } },
    })
    if (!cert) return res.status(404).json({ message: 'No certificate record found' })

    const updated = await prisma.certificate.update({
      where: { id: cert.id },
      data: { eligibilityStatus: 'not_eligible' },
    })

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const markCertificateIssued = async (req, res) => {
  try {
    const { enrollmentId } = req.params

    // Use BatchMentor-level access check instead of weak Course.mentorId
    const { allowed, error, enrollment } = await verifyMentorEnrollmentAccess(req.user, enrollmentId)
    if (!allowed) return res.status(enrollment ? 403 : 404).json({ message: error })

    let cert = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId: enrollment.userId, courseId: enrollment.courseId } },
    })

    if (!cert) {
      const { v4: uuidv4 } = await import('uuid')
      cert = await prisma.certificate.create({
        data: {
          userId: enrollment.userId,
          courseId: enrollment.courseId,
          mentorId: req.user.id,
          eligibilityStatus: 'issued',
          certificateStatus: 'issued',
          certId: `CERT-${uuidv4().slice(0, 8).toUpperCase()}`,
          issuedAt: new Date(),
        },
      })
    } else {
      cert = await prisma.certificate.update({
        where: { id: cert.id },
        data: {
          eligibilityStatus: 'issued',
          certificateStatus: 'issued',
          issuedAt: new Date(),
        },
      })
    }

    const mentor = await prisma.user.findUnique({ where: { id: req.user.id } })
    const baseUrl = `${config.clientUrl}`
    const verificationUrl = `${baseUrl}/verify/${cert.certId}`

    let qrDataUrl = null
    try {
      qrDataUrl = await QRCode.toDataURL(verificationUrl, { width: 200, margin: 2 })
    } catch { }

    const certData = {
      internName: enrollment.user.name,
      courseName: enrollment.course.title,
      mentorName: mentor?.name || 'Mentor',
      issueDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      certId: cert.certId,
      verificationUrl,
    }

    const { generateCertificatePdf } = await import('../utils/pdfGenerator.js')
    const pdfUrl = await generateCertificatePdf(certData, qrDataUrl)

    cert = await prisma.certificate.update({
      where: { id: cert.id },
      data: { pdfUrl, verificationUrl, qrCode: qrDataUrl },
    })

    res.json(cert)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const generateAndDownloadPdf = async (req, res) => {
  try {
    const { courseId } = req.params
    if (!courseId) return res.status(400).json({ message: 'courseId is required' })

    const cert = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    })
    if (!cert) return res.status(404).json({ message: 'No certificate found' })
    if (cert.eligibilityStatus !== 'issued' && cert.eligibilityStatus !== 'eligible') {
      return res.status(403).json({ message: 'Certificate not available' })
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } })
    const mentor = course?.mentorId
      ? await prisma.user.findUnique({ where: { id: course.mentorId } })
      : null
    const user = await prisma.user.findUnique({ where: { id: req.user.id } })
    const baseUrl = `${config.clientUrl}`
    const verificationUrl = cert.verificationUrl || `${baseUrl}/verify/${cert.certId}`

    let qrDataUrl = cert.qrCode
    if (!qrDataUrl) {
      try {
        qrDataUrl = await QRCode.toDataURL(verificationUrl, { width: 200, margin: 2 })
      } catch { }
    }

    const certData = {
      internName: user?.name || 'Student',
      courseName: course?.title || 'Course',
      mentorName: mentor?.name || 'Mentor',
      issueDate: cert.issuedAt
        ? new Date(cert.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      certId: cert.certId,
      verificationUrl,
    }

    const { generateCertificatePdf } = await import('../utils/pdfGenerator.js')
    const pdfUrl = await generateCertificatePdf(certData, qrDataUrl)

    await prisma.certificate.update({
      where: { id: cert.id },
      data: { pdfUrl, qrCode: qrDataUrl, downloadedAt: new Date(), verificationUrl },
    })

    const fullPath = pdfUrl.startsWith('/') ? `.${pdfUrl}` : pdfUrl
    res.download(fullPath, `certificate-${cert.certId}.pdf`)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const buyCertificate = async (req, res) => {
  try {
    const { courseId } = req.body
    if (!courseId) return res.status(400).json({ message: 'courseId is required' })

    const course = await prisma.course.findUnique({ where: { id: courseId } })
    if (!course) return res.status(404).json({ message: 'Course not found' })

    let cert = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    })
    if (cert && cert.eligibilityStatus === 'issued') {
      return res.status(400).json({ message: 'Certificate already issued' })
    }

    if (!config.stripeSecretKey || config.stripeSecretKey === 'sk_test_placeholder') {
      const { v4: uuidv4 } = await import('uuid')
      const mentor = course.mentorId
        ? await prisma.user.findUnique({ where: { id: course.mentorId } })
        : null
      const user = await prisma.user.findUnique({ where: { id: req.user.id } })
      const baseUrl = `${config.clientUrl}`
      const newCertId = `CERT-${uuidv4().slice(0, 8).toUpperCase()}`
      const verificationUrl = `${baseUrl}/verify/${newCertId}`

      let qrDataUrl = null
      try {
        qrDataUrl = await QRCode.toDataURL(verificationUrl, { width: 200, margin: 2 })
      } catch { }

      if (cert) {
        cert = await prisma.certificate.update({
          where: { id: cert.id },
          data: {
            isPaid: true,
            eligibilityStatus: 'issued',
            certificateStatus: 'issued',
            issuedAt: new Date(),
            certId: newCertId,
            verificationUrl,
          },
        })
      } else {
        cert = await prisma.certificate.create({
          data: {
            userId: req.user.id,
            courseId,
            mentorId: course.mentorId,
            isPaid: true,
            eligibilityStatus: 'issued',
            certificateStatus: 'issued',
            certId: newCertId,
            issuedAt: new Date(),
            price: config.certificatePriceCents / 100,
            verificationUrl,
          },
        })
      }

      const certData = {
        internName: user?.name || 'Student',
        courseName: course.title,
        mentorName: mentor?.name || 'Mentor',
        issueDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        certId: cert.certId,
        verificationUrl,
      }

      const { generateCertificatePdf } = await import('../utils/pdfGenerator.js')
      const pdfUrl = await generateCertificatePdf(certData, qrDataUrl)

      cert = await prisma.certificate.update({
        where: { id: cert.id },
        data: { pdfUrl, qrCode: qrDataUrl },
      })

      return res.json({ ...cert, courseName: course.title })
    }

    const stripe = await import('stripe').then(m => m.default(config.stripeSecretKey))
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: `Certificate - ${course.title}` },
          unit_amount: config.certificatePriceCents || 999,
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${config.clientUrl}/earn-certificate?paid=true&courseId=${courseId}`,
      cancel_url: `${config.clientUrl}/earn-certificate`,
      metadata: { userId: req.user.id, courseId },
    })

    res.json({ url: session.url })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const verifyCertificate = async (req, res) => {
  try {
    const { certId } = req.params
    if (!certId) return res.status(400).json({ message: 'Certificate ID is required' })

    const cert = await prisma.certificate.findUnique({ where: { certId } })
    if (!cert) {
      return res.status(404).json({ valid: false, message: 'Certificate not found' })
    }

    const user = await prisma.user.findUnique({ where: { id: cert.userId } })
    const course = await prisma.course.findUnique({ where: { id: cert.courseId } })
    const mentor = cert.mentorId
      ? await prisma.user.findUnique({ where: { id: cert.mentorId } })
      : null

    res.json({
      valid: cert.eligibilityStatus === 'issued' || cert.eligibilityStatus === 'eligible',
      holderName: user?.name || 'Unknown',
      courseName: course?.title || 'Unknown',
      mentorName: mentor?.name || 'Mentor',
      completionDate: cert.issuedAt,
      certificateStatus: cert.certificateStatus,
      issuingOrganization: 'DevOrbit',
      certId: cert.certId,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
