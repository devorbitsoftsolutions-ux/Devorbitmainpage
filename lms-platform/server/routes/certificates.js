import express from 'express'
import {
  getMyCertificate,
  grantCertificateEligibility,
  revokeCertificateEligibility,
  markCertificateIssued,
  generateAndDownloadPdf,
  buyCertificate,
  verifyCertificate,
} from '../controllers/certificateController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

router.get('/my/:courseId', authenticate, getMyCertificate)

router.put('/grant/:enrollmentId', authenticate, authorize('mentor'), grantCertificateEligibility)
router.put('/revoke/:enrollmentId', authenticate, authorize('mentor'), revokeCertificateEligibility)
router.put('/mark-issued/:enrollmentId', authenticate, authorize('mentor'), markCertificateIssued)

router.post('/download/:courseId', authenticate, authorize('intern'), generateAndDownloadPdf)

router.post('/buy', authenticate, authorize('intern'), buyCertificate)

router.get('/verify/:certId', verifyCertificate)

export default router
